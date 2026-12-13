// Package reviews written by real travellers.
//
// Stored in the Supabase `reviews` table (tour_slug = the package). A new review is saved with
// approved = false and only appears on the website after staff approve it in /admin → Moderation.

import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

export interface Review {
  id: string;
  name: string;
  country: string;
  rating: number;
  text: string;
  createdAt: string;
}

export interface ReviewInput {
  name: string;
  country: string;
  rating: number;
  text: string;
}

interface Row { id: string; created_at: string; name: string; country: string | null; rating: number; text: string }

export const reviewsEnabled = Boolean(supabase);

export async function fetchTourReviews(slug: string): Promise<Review[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('reviews').select('id, created_at, name, country, rating, text')
    .eq('tour_slug', slug).eq('approved', true).order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return (data as Row[]).map((r) => ({ id: r.id, name: r.name, country: r.country ?? '', rating: r.rating, text: r.text, createdAt: r.created_at }));
}

/** Latest approved reviews across all packages (home page). */
export async function fetchLatestReviews(limit = 12): Promise<(Review & { tourSlug: string })[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('reviews').select('id, created_at, name, country, rating, text, tour_slug')
    .eq('approved', true).not('tour_slug', 'is', null).order('created_at', { ascending: false }).limit(limit);
  if (error) throw error;
  return (data as (Row & { tour_slug: string })[]).map((r) => ({ id: r.id, name: r.name, country: r.country ?? '', rating: r.rating, text: r.text, createdAt: r.created_at, tourSlug: r.tour_slug }));
}

/** Saves the review for approval. The visitor must be logged in. */
export async function submitTourReview(slug: string, userId: string, input: ReviewInput): Promise<void> {
  if (!supabase) throw new Error('Reviews are not available right now.');
  const { error } = await supabase.from('reviews').insert({
    user_id: userId, tour_slug: slug, name: input.name.trim().slice(0, 60), country: input.country.trim().slice(0, 60) || null,
    rating: input.rating, text: input.text.trim(), approved: false,
  });
  if (error) throw error;
}

export function useTourReviews(slug: string) {
  const [state, setState] = useState<{ slug: string; reviews: Review[] } | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    fetchTourReviews(slug).catch(() => [] as Review[]).then((reviews) => { if (live) setState({ slug, reviews }); });
    return () => { live = false; };
  }, [slug, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const reviews = state?.slug === slug ? state.reviews : [];
  const loading = reviewsEnabled && state?.slug !== slug;
  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  return { reviews, loading, average, reload };
}
