import React, { createContext, useContext, useState, useEffect } from 'react';
import { Lang } from '../i18n/translations';
import { apiListAlerts, apiToggleAlert } from '../services/api';

export type DayMode = 'regular' | 'counting';

export interface WhatsAppPayload {
  title: string;
  status: string;
  leaderLine: string;
  margin: string;
  source: string;
  url: string;
}

interface AppContextType {
  lang: Lang;
  toggleLang: () => void;
  dayMode: DayMode;
  setDayMode: (m: DayMode) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  waPayload: WhatsAppPayload | null;
  openWhatsApp: (p: WhatsAppPayload) => void;
  closeWhatsApp: () => void;
  followedSeats: string[];
  toggleFollowSeat: (slug: string, label?: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>('en');
  const [dayMode, setDayMode] = useState<DayMode>('regular');
  const [searchOpen, setSearchOpen] = useState(false);
  const [waPayload, setWaPayload] = useState<WhatsAppPayload | null>(null);
  const [followedSeats, setFollowedSeats] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    apiListAlerts()
      .then((slugs) => {
        if (slugs.length > 0) setFollowedSeats(slugs);
      })
      .catch(() => {});
  }, []);

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === 'en' ? 'hi' : 'en';
      showToast(next === 'hi' ? 'भाषा हिन्दी में बदली गई' : 'Switched to English');
      return next;
    });
  };

  const toggleFollowSeat = (slug: string, label?: string) => {
    const exists = followedSeats.includes(slug);
    const next = exists ? followedSeats.filter((s) => s !== slug) : [...followedSeats, slug];
    setFollowedSeats(next);
    apiToggleAlert(slug, label || slug, !exists).catch(() => {});
    showToast(
      exists
        ? `Stopped following ${label || slug}`
        : `Alert saved for ${label || slug} — we will notify you on official updates.`
    );
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        toggleLang,
        dayMode,
        setDayMode,
        searchOpen,
        setSearchOpen,
        waPayload,
        openWhatsApp: setWaPayload,
        closeWhatsApp: () => setWaPayload(null),
        followedSeats,
        toggleFollowSeat,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
