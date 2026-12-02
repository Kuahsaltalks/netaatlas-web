import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Modals } from './components/Modals';
import { HomePage } from './pages/HomePage';
import { SansadPage } from './pages/SansadPage';
import { ElectionsPage } from './pages/ElectionsPage';
import { SeatPage } from './pages/SeatPage';
import { StatePage } from './pages/StatePage';
import { NetasPage } from './pages/NetasPage';
import { NetaProfilePage } from './pages/NetaProfilePage';
import { MethodologyPage } from './pages/MethodologyPage';
import { VillagesPage } from './pages/VillagesPage';
import { PanchayatPage } from './pages/PanchayatPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#13233A]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/en" element={<HomePage />} />
              <Route path="/sansad" element={<SansadPage />} />
              <Route path="/en/india/sansad-list" element={<SansadPage />} />
              <Route path="/villages" element={<VillagesPage />} />
              <Route path="/panchayat" element={<PanchayatPage />} />
              <Route path="/elections" element={<ElectionsPage />} />
              <Route path="/netas" element={<NetasPage />} />
              <Route path="/neta/:id" element={<NetaProfilePage />} />
              <Route path="/state/:slug" element={<StatePage />} />
              <Route path="/seat/:slug" element={<SeatPage />} />
              <Route path="/methodology" element={<MethodologyPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          <Modals />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
