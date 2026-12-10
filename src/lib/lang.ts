// The page address decides the language (handoff Part E):
//   /seat/x     -> English
//   /hi/seat/x  -> Hindi
// The router runs with basename "/hi" on Hindi pages, so every internal <Link> keeps the prefix by itself.
export type Language = 'en' | 'hi';

export const LANG_STORAGE_KEY = 'netaatlas_lang';

export function langFromPath(pathname: string): Language {
  return pathname === '/hi' || pathname.startsWith('/hi/') ? 'hi' : 'en';
}

/** Fixed for the life of the page: changing language opens the twin address. */
export const PAGE_LANG: Language = typeof window === 'undefined' ? 'en' : langFromPath(window.location.pathname);

/** Router basename for this page. */
export const BASENAME = PAGE_LANG === 'hi' ? '/hi' : '/';

/** "/seat/x" (no prefix) -> address in the given language. */
export function localPath(path: string, lang: Language = PAGE_LANG): string {
  if (lang !== 'hi') return path || '/';
  return path === '/' || path === '' ? '/hi' : `/hi${path}`;
}

/** Address of the same page in the other language, keeping search and hash. path comes from the router (no prefix). */
export function twinPath(path: string, search: string, hash: string, lang: Language): string {
  return localPath(path, lang) + search + hash;
}

/** The language the reader last picked with the switch; null when never picked. */
export function savedLang(): Language | null {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    return v === 'hi' || v === 'en' ? v : null;
  } catch {
    return null;
  }
}

export function saveLang(lang: Language): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}
