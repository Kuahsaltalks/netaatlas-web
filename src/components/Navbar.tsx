import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Home, Users, BarChart3, MapPin, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../i18n/translations';

export const Navbar: React.FC = () => {
  const { lang, toggleLang, dayMode, setDayMode, setSearchOpen } = useApp();
  const t = TRANSLATIONS[lang];
  const { pathname } = useLocation();

  const navLinks = [
    { to: '/', label: t.navHome },
    { to: '/villages', label: t.navVillages },
    { to: '/panchayat', label: t.navPanchayat },
    { to: '/sansad', label: t.navSansad },
    { to: '/elections', label: t.navElections },
    { to: '/netas', label: t.navNetas },
    { to: '/methodology', label: t.navMethod },
  ];

  const isActive = (to: string) => {
    if (to === '/') return pathname === '/' || pathname === '/en';
    return pathname.startsWith(to);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5DFD3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-[#13233A] text-white flex items-center justify-center relative shadow-sm group-hover:bg-[#1E3352] transition">
              <span className="font-bold text-base tracking-tight">N</span>
              <span className="w-2 h-2 rounded-full bg-[#C8501F] absolute -top-0.5 -right-0.5 ring-2 ring-white" />
            </div>
            <div>
              <div className="font-extrabold text-[17px] tracking-tight text-[#13233A] leading-none">
                NetaAtlas
              </div>
              <div className="text-[11px] text-[#526176] mt-0.5 hidden sm:block">
                {t.brandSub}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5 bg-[#F4EFE6]/80 p-1 rounded-xl border border-[#E5DFD3] text-xs font-semibold">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
                  isActive(item.to)
                    ? 'bg-white text-[#13233A] shadow-xs'
                    : 'text-[#526176] hover:text-[#13233A]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Search Modal Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] hover:border-[#13233A]/40 text-xs font-medium text-[#526176] transition"
            >
              <Search className="w-3.5 h-3.5 text-[#13233A]" />
              <span className="hidden sm:inline">{t.searchShortcut}</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white border border-[#E5DFD3] rounded text-[#526176]">
                ⌘K
              </kbd>
            </button>

            {/* Regular vs Counting Day Review Switcher */}
            <div className="hidden xl:flex items-center p-0.5 rounded-lg bg-[#F4EFE6] border border-[#E5DFD3] text-[11px] font-semibold">
              <button
                onClick={() => setDayMode('regular')}
                className={`px-2.5 py-1 rounded-md transition ${
                  dayMode === 'regular' ? 'bg-[#13233A] text-white' : 'text-[#526176] hover:text-[#13233A]'
                }`}
              >
                {t.modeRegular}
              </button>
              <button
                onClick={() => setDayMode('counting')}
                className={`px-2.5 py-1 rounded-md transition ${
                  dayMode === 'counting' ? 'bg-[#C8501F] text-white' : 'text-[#526176] hover:text-[#13233A]'
                }`}
              >
                {t.modeCounting}
              </button>
            </div>

            {/* Bilingual Segmented Switch */}
            <button
              onClick={toggleLang}
              aria-label="Switch language between English and Hindi"
              className="flex items-center p-0.5 rounded-full border border-[#E5DFD3] bg-[#FAF8F4] text-xs font-semibold"
            >
              <span
                className={`px-2.5 py-1 rounded-full transition ${
                  lang === 'hi' ? 'bg-[#13233A] text-white' : 'text-[#526176]'
                }`}
              >
                हिन्दी
              </span>
              <span
                className={`px-2.5 py-1 rounded-full transition ${
                  lang === 'en' ? 'bg-[#13233A] text-white' : 'text-[#526176]'
                }`}
              >
                EN
              </span>
            </button>
          </div>
        </div>

        {/* Trust Micro-Ribbon */}
        <div className="border-t border-[#E5DFD3]/70 bg-[#FAF8F4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526176]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1 font-medium text-[#13233A]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7A57]" />
                {t.trustRibbonOfficial}
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7A57]" />
                {t.trustRibbonChecked}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7A57]" />
                {t.trustRibbonMissing}
              </span>
            </div>
            <div className="flex xl:hidden items-center gap-2">
              <button
                onClick={() => setDayMode(dayMode === 'regular' ? 'counting' : 'regular')}
                className="underline font-semibold text-[#C8501F]"
              >
                {dayMode === 'regular' ? 'Preview Counting Day →' : 'Back to Regular Day →'}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Counting Day Conditional Banner */}
      {dayMode === 'counting' && (
        <div className="bg-[#13233A] text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold border border-amber-400/30">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                {t.countingBannerBadge}
              </span>
              <span className="text-xs sm:text-sm text-slate-200">{t.countingBannerText}</span>
            </div>
            <Link
              to="/seat/ae-2023-rajasthan-kotputli"
              className="px-3 py-1 rounded-lg bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-semibold transition"
            >
              View Live Seat Example →
            </Link>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur border-t border-[#E5DFD3] px-2 py-1.5 flex items-center justify-around text-[11px] font-semibold">
        <Link to="/" className={`flex flex-col items-center gap-0.5 px-2 py-1 ${isActive('/') ? 'text-[#C8501F]' : 'text-[#526176]'}`}>
          <Home className="w-4 h-4" />
          <span>{t.navHome}</span>
        </Link>
        <Link to="/villages" className={`flex flex-col items-center gap-0.5 px-2 py-1 ${isActive('/villages') ? 'text-[#C8501F]' : 'text-[#526176]'}`}>
          <MapPin className="w-4 h-4" />
          <span>{t.navVillages}</span>
        </Link>
        <Link to="/panchayat" className={`flex flex-col items-center gap-0.5 px-2 py-1 ${isActive('/panchayat') ? 'text-[#C8501F]' : 'text-[#526176]'}`}>
          <ShieldCheck className="w-4 h-4" />
          <span>{t.navPanchayat}</span>
        </Link>
        <Link to="/sansad" className={`flex flex-col items-center gap-0.5 px-2 py-1 ${isActive('/sansad') ? 'text-[#C8501F]' : 'text-[#526176]'}`}>
          <Users className="w-4 h-4" />
          <span>Sansad</span>
        </Link>
        <button onClick={() => setSearchOpen(true)} className="flex flex-col items-center gap-0.5 px-2 py-1 text-[#526176]">
          <Search className="w-4 h-4" />
          <span>{t.searchShortcut}</span>
        </button>
      </nav>
    </>
  );
};
