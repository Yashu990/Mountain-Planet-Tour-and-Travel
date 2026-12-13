import { Reveal } from '../components/ui';
import { ExploreTheWorld, PeaksAndTrails, TravelLoversExperiences, UnchartedJourneys } from '../components/home/HomeLiveSections';
import { PortalHero, PortalOffers, PortalInfo, PortalStories, PortalQuickLinks } from '../components/home/HomePortal';
import { TopFlightRoutes, FavouritePlacesToStay, HotelsForEveryMood, WhyBookWithUs, TravelGuides, HeritageRail, FestivalsRail } from '../components/portalSections';
import { TrendingDestinationsPastel, KailashPackages, SpecialYatra, NepalTourPackages, TalkToExpert } from '../components/yatraSections';

/**
 * Home page: travel-portal search and sections, plus pilgrimage sections
 * (trending destinations, Kailash Mansarovar, special yatra, Nepal tour packages, talk to an expert).
 */
export default function Home() {
  return (
    <div className="-mb-24 bg-white pb-4">
      <PortalHero />
      <Reveal y={40}><PortalOffers /></Reveal>
      <Reveal y={40}><ExploreTheWorld /></Reveal>
      <Reveal y={40}><PeaksAndTrails /></Reveal>
      <Reveal y={40}><TravelLoversExperiences /></Reveal>
      <Reveal y={40}><UnchartedJourneys /></Reveal>
      <Reveal y={40}><TrendingDestinationsPastel /></Reveal>
      <Reveal y={40}><KailashPackages /></Reveal>
      <Reveal y={40}><SpecialYatra /></Reveal>
      <Reveal y={40}><NepalTourPackages /></Reveal>
      <Reveal y={40}><TopFlightRoutes /></Reveal>
      <Reveal y={40}><PortalInfo /></Reveal>
      <Reveal y={40}><HeritageRail /></Reveal>
      <Reveal y={40}><FavouritePlacesToStay /></Reveal>
      <Reveal y={40}><HotelsForEveryMood /></Reveal>
      <Reveal y={40}><FestivalsRail /></Reveal>
      <Reveal y={40}><TalkToExpert /></Reveal>
      <Reveal y={40}><TravelGuides /></Reveal>
      <Reveal y={40}><WhyBookWithUs /></Reveal>
      <Reveal y={40}><PortalStories /></Reveal>
      <Reveal y={40}><PortalQuickLinks /></Reveal>
    </div>
  );
}
