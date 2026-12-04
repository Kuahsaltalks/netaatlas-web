import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, Radio, ShieldCheck, CheckCircle2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { translations } from '../i18n/translations';
import {
  IconHomeCourtyard,
  IconVillageCluster,
  IconPanchayatCircle,
  IconSansadDome,
  IconPoliticianElection,
  IconPoliticianLeaders,
  IconSourcesSeal,
} from './CivicIcons';
import { ChunavPlusMark } from './ChunavPlusLogo';

interface NavLinkItem {
  to: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
}

export const Navbar: React.FC = () => {
  const { lang, setLang, dayMode, setDayMode, setSearchOpen } = useApp();
  const t = translations[lang];
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks: NavLinkItem[] = [
    { to: '/', label: t.navHome, icon: <IconHomeCourtyard className="w-4 h-4 shrink-0" /> },
    {
      to: '/villages',
      label: t.navVillages,
      shortLabel: t.navVillagesShort,
      icon: <IconVillageCluster className="w-4 h-4 shrink-0" />,
    },
    { to: '/panchayat', label: t.navPanchayat, icon: <IconPanchayatCircle className="w-4 h-4 shrink-0" /> },
    { to: '/sansad', label: t.navSansad, icon: <IconSansadDome className="w-4 h-4 shrink-0" /> },
    { to: '/elections', label: t.navElections, icon: <IconPoliticianElection className="w-4 h-4 shrink-0" /> },
    { to: '/netas', label: t.navNetas, icon: <IconPoliticianLeaders className="w-4 h-4 shrink-0" /> },
    { to: '/methodology', label: t.navMethod, icon: <IconSourcesSeal className="w-4 h-4 shrink-0" /> },
  ];

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/' || location.pathname === '/en';
    if (to === '/sansad') {
      return location.pathname.startsWith('/sansad') || location.pathname === '/en/india/sansad-list';
    }
    return location.pathname.startsWith(to);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#E5DFD3]">
        <div className="max-w-[1400px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded-lg"
          >
            <ChunavPlusMark className="w-9 h-9 shrink-0 shadow-2xs rounded-xl" />
            <div className="leading-tight">
              <div className="font-editorial font-extrabold text-[#13233A] tracking-[-0.025em] text-[1.05rem] whitespace-nowrap">
                Chunav<span className="text-[#C8501F]"> Plus</span>
              </div>
              <div className="text-[11px] text-[#526176] hidden 2xl:block max-w-[230px] truncate">{t.brandSub}</div>
            </div>
          </Link>

          {/* Desktop Navigation with custom civic icons */}
          <nav
            aria-label={lang === 'hi' ? 'मुख्य नेविगेशन' : 'Primary Navigation'}
            className="hidden lg:flex items-center gap-1 bg-[#F2EEE7]/90 p-1 rounded-2xl border border-[#E5DFD3] text-xs font-semibold"
          >
            {navLinks.map((link) => {
              const active = isActive(link.to);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? 'page' : undefined}
                  className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                    active
                      ? 'bg-white text-[#13233A] shadow-xs border border-[#E5DFD3]/80'
                      : 'text-[#526176] hover:text-[#13233A] hover:bg-white/75'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${
                      active
                        ? 'bg-[#FDF0E9] text-[#C8501F]'
                        : 'bg-white/70 text-[#13233A] group-hover:bg-[#FDF0E9] group-hover:text-[#C8501F]'
                    }`}
                  >
                    {link.icon}
                  </span>
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Search + Language */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={lang === 'hi' ? 'संपूर्ण वेबसाइट खोजें (Cmd+K)' : 'Open global search (Cmd+K)'}
              className="flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-white border border-[#E5DFD3] hover:border-[#C8501F]/50 text-xs font-medium text-[#526176] transition shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
            >
              <Search className="w-3.5 h-3.5 text-[#C8501F]" aria-hidden="true" />
              <span className="hidden sm:inline">{t.searchShortcut}</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] bg-[#FAF8F4] border border-[#E5DFD3] rounded text-[#526176]">
                ⌘K
              </kbd>
            </button>

            {/* Language Switcher */}
            <div
              role="group"
              aria-label={lang === 'hi' ? 'भाषा चुनें' : 'Select language'}
              className="flex items-center bg-[#F2EEE7] p-0.5 rounded-xl border border-[#E5DFD3] text-[11px] font-bold"
            >
              <button
                type="button"
                aria-pressed={lang === 'hi'}
                onClick={() => setLang('hi')}
                className={`px-2.5 py-1.5 min-h-[34px] rounded-lg transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                  lang === 'hi' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176] hover:text-[#13233A]'
                }`}
              >
                हिन्दी
              </button>
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
                className={`px-2.5 py-1.5 min-h-[34px] rounded-lg transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                  lang === 'en' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176] hover:text-[#13233A]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>

        {/* Trust Micro-Ribbon + Counting Day Switcher */}
        <div className="border-t border-[#E5DFD3]/70 bg-white/70">
          <div className="max-w-[1400px] mx-auto px-3 sm:px-6 py-1.5 flex items-center justify-between gap-2 sm:gap-3 text-[11px] text-[#526176] min-w-0">
            <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto no-scrollbar whitespace-nowrap min-w-0">
              <span className="inline-flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3 text-[#0E7A57] shrink-0" aria-hidden="true" />
                {t.trustRibbonEci}
              </span>
              <span className="hidden md:inline-flex items-center gap-1 font-medium">
                <ShieldCheck className="w-3 h-3 text-[#C8501F] shrink-0" aria-hidden="true" />
                {t.trustRibbonAffidavits}
              </span>
              <span className="hidden xl:inline">{t.trustRibbonUpdated}</span>
            </div>

            <div
              role="group"
              aria-label={lang === 'hi' ? 'प्रदर्शन मोड' : 'Display mode'}
              className="hidden sm:flex items-center bg-[#F2EEE7] p-0.5 rounded-lg border border-[#E5DFD3] text-[10px] font-semibold shrink-0"
            >
              <button
                type="button"
                aria-pressed={dayMode === 'regular'}
                onClick={() => setDayMode('regular')}
                className={`px-2 py-1 rounded-md transition whitespace-nowrap ${
                  dayMode === 'regular'
                    ? 'bg-white text-[#13233A] shadow-2xs'
                    : 'text-[#526176] hover:text-[#13233A]'
                }`}
              >
                {t.regularMode}
              </button>
              <button
                type="button"
                aria-pressed={dayMode === 'counting'}
                onClick={() => setDayMode('counting')}
                className={`px-2 py-1 rounded-md transition flex items-center gap-1 whitespace-nowrap ${
                  dayMode === 'counting'
                    ? 'bg-[#C8501F] text-white shadow-2xs'
                    : 'text-[#526176] hover:text-[#13233A]'
                }`}
              >
                <Radio className="w-2.5 h-2.5" aria-hidden="true" />
                {t.countingMode}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDayMode(dayMode === 'regular' ? 'counting' : 'regular')}
              className="sm:hidden text-[#C8501F] font-semibold shrink-0 py-0.5 whitespace-nowrap"
            >
              {dayMode === 'regular' ? t.countingToggleShort : t.countingReturnShort}
            </button>
          </div>
        </div>

        {/* Optional Counting Day Strip */}
        {dayMode === 'counting' && (
          <div className="bg-[#13233A] text-white">
            <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#C8501F] text-[10px] font-bold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  LIVE PREVIEW
                </span>
                <span className="font-medium">{t.countingBannerText}</span>
              </div>
              <Link to="/seat/ls-2024-uttar-pradesh-varanasi" className="text-[#F8C49B] font-semibold hover:underline">
                {t.viewLiveSeatExample}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Mobile More Navigation Sheet (exposes Elections, MPs & MLAs, Sources on 390px) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#13233A]/45 backdrop-blur-xs flex flex-col justify-end"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'hi' ? 'अतिरिक्त नेविगेशन' : 'More civic sections'}
            className="bg-white rounded-t-3xl border-t border-[#E5DFD3] p-5 pb-24 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-[#13233A]">
                {lang === 'hi' ? 'सभी अनुभाग देखें' : 'All Chunav Plus Sections'}
              </div>
              <button
                type="button"
                aria-label={lang === 'hi' ? 'मेनू बंद करें' : 'Close menu'}
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#FAF8F4] text-[#526176]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {navLinks.map((item) => {
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2.5 p-3 min-h-[48px] rounded-2xl border text-xs font-bold transition ${
                      active
                        ? 'bg-[#FDF0E9] border-[#C8501F]/40 text-[#13233A]'
                        : 'bg-[#FAF8F4] border-[#E5DFD3] text-[#13233A] hover:border-[#C8501F]/40'
                    }`}
                  >
                    <span className="w-7 h-7 rounded-xl bg-white flex items-center justify-center text-[#C8501F] border border-[#E5DFD3]/70 shrink-0">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSearchOpen(true);
                }}
                className="flex items-center gap-2.5 p-3 min-h-[48px] rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs font-bold text-[#13233A]"
              >
                <span className="w-7 h-7 rounded-xl bg-white flex items-center justify-center text-[#C8501F] border border-[#E5DFD3]/70 shrink-0">
                  <Search className="w-4 h-4" />
                </span>
                <span className="truncate">{t.searchShortcut} (⌘K)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Nav */}
      <nav
        aria-label={lang === 'hi' ? 'मोबाइल नेविगेशन' : 'Mobile Navigation'}
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-[#E5DFD3] px-1 py-1 grid grid-cols-5 text-[11px] font-semibold"
      >
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          aria-current={isActive('/') ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl ${
            isActive('/') ? 'text-[#C8501F]' : 'text-[#526176]'
          }`}
        >
          <IconHomeCourtyard className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.navHome}</span>
        </Link>
        <Link
          to="/villages"
          onClick={() => setMobileMenuOpen(false)}
          aria-current={isActive('/villages') ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl ${
            isActive('/villages') ? 'text-[#C8501F]' : 'text-[#526176]'
          }`}
        >
          <IconVillageCluster className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.navVillagesShort}</span>
        </Link>
        <Link
          to="/panchayat"
          onClick={() => setMobileMenuOpen(false)}
          aria-current={isActive('/panchayat') ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl ${
            isActive('/panchayat') ? 'text-[#C8501F]' : 'text-[#526176]'
          }`}
        >
          <IconPanchayatCircle className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.navPanchayat}</span>
        </Link>
        <Link
          to="/sansad"
          onClick={() => setMobileMenuOpen(false)}
          aria-current={isActive('/sansad') ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl ${
            isActive('/sansad') ? 'text-[#C8501F]' : 'text-[#526176]'
          }`}
        >
          <IconSansadDome className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.navSansad}</span>
        </Link>
        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className={`flex flex-col items-center justify-center gap-0.5 py-1.5 min-h-[44px] rounded-xl ${
            mobileMenuOpen || isActive('/elections') || isActive('/netas') || isActive('/methodology')
              ? 'text-[#C8501F]'
              : 'text-[#526176]'
          }`}
        >
          <IconPoliticianLeaders className="w-4 h-4" />
          <span className="whitespace-nowrap">{t.navMore}</span>
        </button>
      </nav>
    </>
  );
};
