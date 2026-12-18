import { lazy, Suspense, useEffect, useState } from 'react';
import Intro, { introSeen } from './components/Intro';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { StoreProvider } from './lib/store';
import { AuthProvider } from './lib/auth';
import AuthReturn from './components/AuthReturn';
import Header from './components/Header';
import Footer from './components/Footer';
import { ChromeProvider, useChrome } from './lib/chrome';
import SherpaAI from './components/SherpaAI';
import Home from './pages/Home';
import { WhatsAppFloat } from './components/WhatsApp';
import { PageLoader } from './components/ui';
import { trackPage } from './lib/track';

// Every page except Home is loaded on demand, so the first visit downloads less.
const Explore = lazy(() => import('./pages/Explore'));
const TourDetail = lazy(() => import('./pages/TourDetail'));
const GuideDetail = lazy(() => import('./pages/GuideDetail'));
const Saved = lazy(() => import('./pages/Saved'));
const About = lazy(() => import('./pages/About'));
const Destinations = lazy(() => import('./pages/Destinations'));
const Place = lazy(() => import('./pages/Place'));
const Stories = lazy(() => import('./pages/Stories'));
const PlanTrip = lazy(() => import('./pages/PlanTrip'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Stays = lazy(() => import('./pages/Stays'));
const StayDetail = lazy(() => import('./pages/StayDetail'));
const Homestays = lazy(() => import('./pages/Homestays'));
const CarRentals = lazy(() => import('./pages/CarRentals'));
const Flights = lazy(() => import('./pages/Flights'));
const Activities = lazy(() => import('./pages/Activities'));
const Contact = lazy(() => import('./pages/Contact'));
const Faq = lazy(() => import('./pages/Faq'));
const Heritage = lazy(() => import('./pages/Heritage'));
const Festivals = lazy(() => import('./pages/Festivals'));
const PhotoCredits = lazy(() => import('./pages/PhotoCredits'));
const Yatra = lazy(() => import('./pages/Yatra'));
const YatraDetail = lazy(() => import('./pages/YatraDetail'));
const IndiaTravel = lazy(() => import('./pages/IndiaTravel'));
const StayBooking = lazy(() => import('./pages/StayBooking'));
const Account = lazy(() => import('./pages/Account'));
const Partner = lazy(() => import('./pages/Partner'));
const Admin = lazy(() => import('./pages/Admin'));
// /login and /register render the same component so the sliding panel can animate between them
const AuthSlider = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.AuthSlider })));
const ForgotPasswordPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('./pages/AuthPages').then((m) => ({ default: m.ResetPasswordPage })));

/** Search-result descriptions for the main pages (the first matching prefix wins). */
const DESCRIPTIONS: [RegExp, string][] = [
  [/^\/flights/, 'Book domestic flights in Nepal (Lukla, Pokhara, Jomsom, Bharatpur and more) and international connections to Kathmandu, with help from a local team.'],
  [/^\/stays/, '3, 4 and 5 star hotels in Kathmandu, Pokhara, Chitwan, Nagarkot and beyond, chosen and booked by a Kathmandu team.'],
  [/^\/homestays/, 'Stay with local families in Nepal: Gurung, Tamang, Tharu and Newar homestay villages such as Ghandruk, Ghalegaun and Bandipur.'],
  [/^\/explore/, 'Nepal holiday packages and tours: Everest and Annapurna treks, cultural tours, wildlife safaris and adventure trips.'],
  [/^\/tour\//, 'Itinerary, highlights, inclusions and price for this Nepal trip, tailored to your dates by Mountain Planet Nepal.'],
  [/^\/yatra/, 'Kailash Mansarovar Yatra 2027 packages from Nepal, plus Muktinath, Pashupatinath, Janakpur and Lumbini pilgrimage tours.'],
  [/^\/heritage/, 'Temples, UNESCO World Heritage Sites, monasteries, museums, lakes and viewpoints across Nepal, with real photos.'],
  [/^\/festivals/, 'Festivals of Nepal: Dashain, Tihar, Holi, Teej, Indra Jatra, Bisket Jatra, Losar and more, with months and places.'],
  [/^\/nepal-travel-for-indians/, 'Nepal travel guide for Indians: no visa needed, accepted ID, border crossings, nearest railway stations and Indian rupees.'],
  [/^\/car-rentals/, 'Cars, jeeps and vans with local drivers in Nepal for airport transfers, sightseeing, trailheads and road trips.'],
  [/^\/activities/, 'Trekking, sightseeing, wildlife safaris, paragliding, rafting and helicopter tours in Nepal.'],
  [/^\/destinations/, 'Destinations in Nepal: Everest, Annapurna, Pokhara, Kathmandu, Chitwan, Lumbini, Janakpur, Mustang and more.'],
];
const DEFAULT_DESCRIPTION = 'Mountain Planet Nepal: Kathmandu-based travel company for treks, holiday packages, hotels, homestays, car rentals, flights and pilgrimages across Nepal.';

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const desc = DESCRIPTIONS.find(([re]) => re.test(pathname))?.[1] ?? DEFAULT_DESCRIPTION;
    document.querySelector('meta[name="description"]')?.setAttribute('content', desc);
    trackPage(pathname);
  }, [pathname]);
  useEffect(() => {
    if (!pathname.startsWith('/tour') && !pathname.startsWith('/guide')) document.title = 'Mountain Planet Nepal · Treks, Tours & Himalayan Adventures';
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    // Links such as /#experiences or #contact: scroll to that section once the page has rendered.
    const id = decodeURIComponent(hash.slice(1));
    let tries = 0;
    const t = window.setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 20) {
        window.clearInterval(t);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 50);
    return () => window.clearInterval(t);
  }, [pathname, hash]);
  return null;
}

/** On the first visit (when the intro plays), start from the home page behind it. Later refreshes stay on their page. */
function StartAtHome() {
  const navigate = useNavigate();
  useEffect(() => {
    if (introSeen()) return;
    // Account pages (and emailed reset links) must open where they point.
    if (/^\/(login|register|forgot-password|reset-password|account|book|partner|admin|plan|plan-trip)\b/.test(window.location.pathname)) return;
    if (window.location.pathname !== '/' || window.location.search || window.location.hash) {
      navigate('/', { replace: true });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

/** Routes with a soft fade between pages. */
function AppRoutes() {
  const { pathname } = useLocation();
  return (
    <motion.div key={/^\/(login|register)$/.test(pathname) ? 'auth' : pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/destinations/:slug" element={<Place />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/tour/:slug" element={<TourDetail />} />
          <Route path="/guide/:slug" element={<GuideDetail />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/about" element={<About />} />
          <Route path="/plan" element={<PlanTrip />} />
          <Route path="/plan-trip" element={<PlanTrip />} />
          <Route path="/stays" element={<Stays />} />
          <Route path="/stays/:id" element={<StayDetail />} />
          <Route path="/homestays" element={<Homestays />} />
          <Route path="/car-rentals" element={<CarRentals />} />
          <Route path="/flights" element={<Flights />} />
          <Route path="/activities" element={<Activities />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/heritage" element={<Heritage />} />
          <Route path="/festivals" element={<Festivals />} />
          <Route path="/photo-credits" element={<PhotoCredits />} />
          <Route path="/yatra" element={<Yatra />} />
          <Route path="/yatra/:slug" element={<YatraDetail />} />
          <Route path="/nepal-travel-for-indians" element={<IndiaTravel />} />
          <Route path="/login" element={<AuthSlider />} />
          <Route path="/register" element={<AuthSlider />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/account" element={<Account />} />
          <Route path="/partner" element={<Partner />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/book/:slug" element={<StayBooking />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </motion.div>
  );
}

/** Trip-planner and WhatsApp bubbles are for travellers; on partner and staff pages they cover buttons. */
function CustomerFloats() {
  const { pathname } = useLocation();
  const { bare } = useChrome();
  if (bare || /^\/(partner|admin|plan|plan-trip)\b/.test(pathname)) return null;
  return <><SherpaAI /><WhatsAppFloat /></>;
}

/** Website header + footer around the pages, unless a full-screen workspace turned them off. */
function SiteChrome({ ready }: { ready: boolean }) {
  const { bare } = useChrome();
  return (
    <>
      {!bare && <Header />}
      <main className={bare ? '' : 'min-h-[60vh]'}>
        {ready && <AppRoutes />}
      </main>
      {!bare && <Footer />}
      <CustomerFloats />
    </>
  );
}

export default function App() {
  // The trip-planner chat (e.g. opened from a QR code at an event) skips the intro so it opens at once.
  const [ready, setReady] = useState(() => introSeen() || /^\/plan(-trip)?\b/.test(window.location.pathname));
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
      <AuthProvider>
      <StoreProvider>
        <StartAtHome />
        <AuthReturn />
        <Intro ready={ready} setReady={setReady} />
        <ScrollTop />
        <ChromeProvider>
          <SiteChrome ready={ready} />
        </ChromeProvider>
      </StoreProvider>
      </AuthProvider>
      </MotionConfig>
    </BrowserRouter>
  );
}
