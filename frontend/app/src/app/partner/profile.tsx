// Partner: Profile & logo — three brand logos, cover image, brand name, tagline, short bio and a guest preview.
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { colors, fonts } from '@/theme';
import { supabase } from '@/lib/supabase';
import { pickAndUploadPhotos } from '@/lib/listings';
import { usePartnerWs, npr, type BrandListing } from '@/lib/partnerWs';
import { useStore } from '@/lib/store';
import { PartnerScreen } from '@/components/PartnerScreen';
import { Btn, Kpi, KpiGrid, Panel, Pill, Tabs, k } from '@/components/partnerKit';
import { CircleDashedIcon, ImagesIcon, SealCheckIcon, ShieldCheckIcon } from '@/components/icons';

type LogoKey = 'logo_url' | 'logo_wide_url' | 'logo_dark_url';
const LOGOS: { key: LogoKey; title: string; size: string; dark?: boolean }[] = [
  { key: 'logo_url', title: 'Square emblem', size: '512 × 512 px' },
  { key: 'logo_wide_url', title: 'Horizontal wordmark', size: '1200 × 360 px' },
  { key: 'logo_dark_url', title: 'Dark-background logo', size: '512 × 512 px', dark: true },
];

export default function PartnerProfile() {
  const { user, partner, listing, reviews, refreshListing } = usePartnerWs();
  const { toast } = useStore();
  const [tab, setTab] = useState<'logos' | 'cover' | 'content'>('logos');
  const [name, setName] = useState<string | null>(null);
  const [tagline, setTagline] = useState<string | null>(null);
  const [bio, setBio] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  if (!partner || !listing || !user) return <PartnerScreen title="Profile & Logo" tab="menu" back>{null}</PartnerScreen>;
  const b = listing as BrandListing;
  const vName = name ?? listing.name, vTag = tagline ?? b.tagline ?? '', vBio = bio ?? b.short_bio ?? '';
  const save = async (row: Record<string, unknown>, ok: string, label = 'save') => {
    if (!supabase) return;
    setBusy(label);
    const { error } = await supabase.from('stays').update(row).eq('slug', listing.slug);
    setBusy('');
    if (error) return toast(error.message);
    await refreshListing(); toast(ok);
  };
  const upload = async (key: LogoKey | 'cover') => {
    setBusy(key);
    try {
      const [url] = await pickAndUploadPhotos(user.id, 1);
      if (!url) return;
      await save(key === 'cover' ? { images: [url, ...listing.images].slice(0, 20) } : { [key]: url }, key === 'cover' ? 'Cover image saved' : 'Logo saved', key);
    } catch (e) { toast(e instanceof Error ? e.message : 'Upload failed'); } finally { setBusy(''); }
  };
  const logos = LOGOS.filter((l) => b[l.key]).length;
  const checks = [!!b.logo_url, !!b.logo_wide_url, !!b.logo_dark_url, !!b.tagline, (b.short_bio ?? '').length >= 40, listing.images.length >= 5, (listing.description ?? '').length >= 150];
  const rating = reviews && reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;

  return (
    <PartnerScreen title="Profile & Logo" tab="menu" back>
        <Text style={[k.meta, { marginBottom: 12 }]}>Your public profile, logos and cover image.</Text>
        <KpiGrid>
          <Kpi icon={CircleDashedIcon} label="Profile complete" value={`${Math.round((checks.filter(Boolean).length / checks.length) * 100)}%`} note="Logos, tagline, photos" />
          <Kpi icon={SealCheckIcon} label="Brand logos" value={`${logos} of 3`} note={logos ? 'Uploaded' : 'None yet'} />
          <Kpi icon={ImagesIcon} label="Property photos" value={String(listing.images.length)} note={listing.images[0] ? 'Cover set' : 'No cover yet'} />
          <Kpi icon={ShieldCheckIcon} tint="#16A34A" label="Verification" value="Verified" note="Partner badge active" />
        </KpiGrid>

        <Panel title="Guest-facing preview">
          <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden' }}>
            <View style={{ height: 120, backgroundColor: '#EEF2F7' }}>{listing.images[0] ? <Image source={{ uri: listing.images[0] }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
              {b.logo_url ? <View style={{ position: 'absolute', left: 12, bottom: -22, width: 52, height: 52, borderRadius: 10, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}><Image source={{ uri: b.logo_url }} style={{ width: 40, height: 40 }} contentFit="contain" /></View> : null}
            </View>
            <View style={{ padding: 12, paddingTop: b.logo_url ? 30 : 12, gap: 3 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={[k.rowTitle, { flex: 1, fontSize: 16 }]} numberOfLines={1}>{vName}</Text>
                {listing.price_from_npr ? <Text style={k.meta}>from <Text style={k.rowTitle}>{npr(listing.price_from_npr)}</Text></Text> : null}
              </View>
              <Text style={k.meta}>{rating != null ? `${rating.toFixed(1)} ★ (${reviews?.length})` : 'New on Mountain Planet'} · {listing.kind === 'homestay' ? 'Homestay' : 'Hotel'} · {listing.city}</Text>
              {vTag ? <Text style={[k.meta, { fontStyle: 'italic' }]}>{vTag}</Text> : null}
              <View style={{ marginTop: 4 }}><Pill label="✓ Mountain Planet verified partner" tone="green" /></View>
            </View>
          </View>
        </Panel>

        <View style={{ marginBottom: 12 }}><Tabs value={tab} onChange={setTab} tabs={[{ id: 'logos', label: 'Logos' }, { id: 'cover', label: 'Cover image' }, { id: 'content', label: 'Profile content' }]} /></View>
        {tab === 'logos' ? LOGOS.map((l) => (
          <Panel key={l.key}>
            <View style={{ height: 96, borderRadius: 10, backgroundColor: l.dark ? '#0F172A' : '#F7F9FC', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}>
              {b[l.key] ? <Image source={{ uri: b[l.key] as string }} style={{ width: '80%', height: 76 }} contentFit="contain" /> : <Text style={[k.meta, l.dark && { color: 'rgba(255,255,255,0.6)' }]}>No logo yet</Text>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 }}>
              <View style={{ flex: 1 }}><Text style={k.rowTitle}>{l.title}</Text><Text style={k.meta}>{l.size} · PNG or JPG</Text></View>
              <Btn label={busy === l.key ? '…' : b[l.key] ? 'Replace' : 'Upload'} onPress={() => upload(l.key)} disabled={!!busy} />
              {b[l.key] ? <Btn label="Remove" danger onPress={() => save({ [l.key]: null }, 'Logo removed', 'rm')} disabled={!!busy} /> : null}
            </View>
          </Panel>
        )) : null}
        {tab === 'cover' ? (
          <Panel title="Hero cover image">
            {listing.images[0] ? <Image source={{ uri: listing.images[0] }} style={{ width: '100%', height: 180, borderRadius: 10 }} contentFit="cover" /> : <Text style={k.meta}>No cover image yet.</Text>}
            <Btn label={busy === 'cover' ? 'Uploading…' : 'Replace cover image'} primary onPress={() => upload('cover')} disabled={!!busy} style={{ marginTop: 10 }} />
            {listing.images.length > 1 ? <Text style={[k.meta, { marginTop: 12, marginBottom: 6 }]}>Or tap another photo to make it the cover:</Text> : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {listing.images.slice(1).map((src, i) => <Pressable key={src} onPress={() => save({ images: [src, ...listing.images.filter((_, j) => j !== i + 1)] }, 'Cover changed', 'cover')} accessibilityLabel="Make cover"><Image source={{ uri: src }} style={{ width: 96, height: 72, borderRadius: 8 }} contentFit="cover" /></Pressable>)}
            </View>
          </Panel>
        ) : null}
        {tab === 'content' ? (
          <Panel title="Profile content">
            <Text style={k.meta}>Official property brand name</Text>
            <TextInput value={vName} onChangeText={setName} maxLength={120} style={[k.input, { marginTop: 6, marginBottom: 12 }]} />
            <Text style={k.meta}>Brand tagline (max 80)</Text>
            <TextInput value={vTag} onChangeText={setTagline} maxLength={80} placeholder="e.g. Lakeside calm with Annapurna views" placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginTop: 6, marginBottom: 12 }]} />
            <Text style={k.meta}>Short public bio ({vBio.length}/250)</Text>
            <TextInput value={vBio} onChangeText={setBio} maxLength={250} multiline placeholder="Two or three sentences guests see first." placeholderTextColor={colors.onSurfaceVariant} style={[k.input, { marginTop: 6, minHeight: 90, textAlignVertical: 'top' }]} />
            <Btn label={busy === 'save' ? 'Saving…' : 'Save changes'} primary onPress={() => (vName.trim().length < 2 ? toast('Please enter the property name.') : save({ name: vName.trim(), tagline: vTag.trim() || null, short_bio: vBio.trim() || null }, 'Profile saved'))} disabled={!!busy} style={{ marginTop: 12 }} />
          </Panel>
        ) : null}
        <Text style={[k.meta, { marginBottom: 20, fontFamily: fonts.sans }]}>Logos and cover: PNG or JPG, landscape cover at least 1600 px wide, up to 5 MB.</Text>
    </PartnerScreen>
  );
}
