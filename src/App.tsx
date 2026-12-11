import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useParams } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { BASENAME } from './lib/lang';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { GlobalSearchModal, WhatsAppShareModal, ToastNotification } from './components/Modals';
import { recordRecentRoute } from './utils/recentActivity';
import { HomePage } from './pages/HomePage';
import { VidhayakPage } from './pages/VidhayakPage';
import { SansadPage } from './pages/SansadPage';
import { ElectionsPage } from './pages/ElectionsPage';
import { NetasPage } from './pages/NetasPage';
import { NetaProfilePage } from './pages/NetaProfilePage';
import { StatePage } from './pages/StatePage';
import { SeatPage } from './pages/SeatPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { VillagesPage } from './pages/VillagesPage';
import { PanchayatPage } from './pages/PanchayatPage';
import { CorrectionsPage, DisclaimerPage, PrivacyPage, TermsPage } from './pages/LegalPages';

function ScrollToTop() {
  const { pathname, hash, state } = useLocation();
  useEffect(() => {
    recordRecentRoute(pathname);
    if ((state as { keep?: boolean } | null)?.keep) return; // another state picked in a list: stay where you are
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function LegacySeatRedirect() {
  const { state, level, seatSlug } = useParams<{ state: string; level: string; seatSlug: string }>();
  const cleanState = (state || '').toLowerCase();
  const cleanLevel = (level || '').toLowerCase();
  const cleanSeat = (seatSlug || '').toLowerCase();
  if (cleanLevel === 'sarpanch' && (cleanSeat === 'bornari' || cleanSeat === 'bornadi')) {
    return <Navigate to="/seat/local-2026-rajasthan-pali-bornari" replace />;
  }
  if (cleanLevel && cleanState && cleanSeat) {
    return <Navigate to={`/seat/${encodeURIComponent(`${cleanLevel}-${cleanState}-${cleanSeat}`)}`} replace />;
  }
  return <Navigate to="/" replace />;
}

function NotFoundPage() {
  const { lang } = useApp();
  const hi = lang === 'hi';
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="font-editorial text-3xl text-[#13233A]">{hi ? 'यह पेज नहीं मिला' : 'Page not found'}</h1>
      <p className="text-base text-[#526176]">
        {hi ? 'यह पता मौजूद नहीं है। अपने सांसद, विधायक या सरपंच को खोजें।' : 'This address does not exist. Search for your MP, MLA or sarpanch instead.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/" className="inline-flex items-center min-h-[44px] px-5 rounded-xl bg-[#13233A] text-white text-sm font-bold">
          {hi ? 'होम पेज' : 'Home page'}
        </Link>
        <Link to="/netas" className="inline-flex items-center min-h-[44px] px-5 rounded-xl border border-[#E5DFD3] bg-white text-[#13233A] text-sm font-bold">
          {hi ? 'नेता खोजें' : 'Find your neta'}
        </Link>
      </div>
    </div>
  );
}

const Layout: React.FC = () => {
  const { lang } = useApp();
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#13233A] overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#13233A] focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        {lang === 'hi' ? 'मुख्य सामग्री पर जाएँ' : 'Skip to main content'}
      </a>
      <ScrollToTop />
      <Navbar />
      {/* At least one screen high: else the footer shows up while the data loads and is then pushed away (Google measures this jump) */}
      <main id="main-content" className="flex-1 min-w-0 min-h-screen">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/en" element={<HomePage />} />
          <Route path="/sansad/:state?" element={<SansadPage />} />
          <Route path="/vidhayak/:state?" element={<VidhayakPage />} />
          <Route path="/en/india/sansad-list" element={<SansadPage />} />
          <Route path="/villages" element={<VillagesPage />} />
          <Route path="/panchayat" element={<PanchayatPage />} />
          <Route path="/panchayat/:state" element={<PanchayatPage />} />
          <Route path="/panchayat/:state/:district" element={<PanchayatPage />} />
          <Route path="/elections" element={<ElectionsPage />} />
          <Route path="/netas" element={<NetasPage />} />
          <Route path="/neta/:id" element={<NetaProfilePage />} />
          <Route path="/state/:slug" element={<StatePage />} />
          <Route path="/seat/:slug" element={<SeatPage />} />
          <Route path="/en/:state/:level/:seatSlug" element={<LegacySeatRedirect />} />
          <Route path="/methodology" element={<MethodologyPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/corrections" element={<CorrectionsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <GlobalSearchModal />
      <WhatsAppShareModal />
      <ToastNotification />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter basename={BASENAME}>
      <AppProvider>
        <Layout />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
