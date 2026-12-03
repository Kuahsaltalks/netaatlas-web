import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiListAlerts, apiToggleAlert } from '../services/api';

export type Language = 'en' | 'hi';
export type DayMode = 'regular' | 'counting';

export interface WaSharePayload {
  title: string;
  url: string;
  summary: string;
}

interface AppContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  dayMode: DayMode;
  setDayMode: (m: DayMode) => void;
  followedSeats: string[];
  alerts: string[];
  toggleFollowSeat: (slug: string, label?: string) => void;
  toggleAlert: (slug: string, label: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  waPayload: WaSharePayload | null;
  setWaPayload: (p: WaSharePayload | null) => void;
  openWhatsApp: (p: WaSharePayload) => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const LANG_STORAGE_KEY = 'netaatlas_lang';

function readInitialLang(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(readInitialLang);
  const [dayMode, setDayMode] = useState<DayMode>('regular');
  const [followedSeats, setFollowedSeats] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [searchOpen, setSearchOpenRaw] = useState(false);
  const [waPayload, setWaPayloadRaw] = useState<WaSharePayload | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === 'hi'
        ? 'Chunav Plus — भारत का जन चुनाव और जनप्रतिनिधि एटलस'
        : "Chunav Plus — India's Public Election & Representative Atlas";
  }, [lang]);

  useEffect(() => {
    apiListAlerts()
      .then((slugs) => setFollowedSeats(slugs))
      .catch(() => {});
  }, []);

  const setSearchOpen = useCallback((v: boolean | ((prev: boolean) => boolean)) => {
    setSearchOpenRaw((prev) => {
      const next = typeof v === 'function' ? v(prev) : v;
      if (next) setWaPayloadRaw(null);
      return next;
    });
  }, []);

  const setWaPayload = useCallback((p: WaSharePayload | null) => {
    if (p) setSearchOpenRaw(false);
    setWaPayloadRaw(p);
  }, []);

  const openWhatsApp = useCallback((p: WaSharePayload) => {
    setSearchOpenRaw(false);
    setWaPayloadRaw(p);
  }, []);

  const toggleFollowSeat = useCallback(
    (slug: string, label?: string) => {
      const displayLabel = label || slug;
      setFollowedSeats((prev) => {
        const exists = prev.includes(slug);
        const add = !exists;
        apiToggleAlert(slug, displayLabel, add).catch(() => {});
        if (lang === 'hi') {
          showToast(
            exists
              ? `${displayLabel} से सीट अलर्ट हटाया गया`
              : `${displayLabel} के लिए सीट अलर्ट चालू!`,
          );
        } else {
          showToast(exists ? `Unfollowed ${displayLabel}` : `Following ${displayLabel} for verified seat updates`);
        }
        return exists ? prev.filter((x) => x !== slug) : [...prev, slug];
      });
    },
    [lang, showToast],
  );

  // Global Cmd+K / Ctrl+K shortcut and Escape close handler
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (waPayload) {
          setWaPayloadRaw(null);
        } else if (searchOpen) {
          setSearchOpenRaw(false);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, waPayload, setSearchOpen]);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        dayMode,
        setDayMode,
        followedSeats,
        alerts: followedSeats,
        toggleFollowSeat,
        toggleAlert: toggleFollowSeat,
        toast,
        showToast,
        searchOpen,
        setSearchOpen,
        waPayload,
        setWaPayload,
        openWhatsApp,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
