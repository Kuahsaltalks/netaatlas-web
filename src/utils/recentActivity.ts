/**
 * Lightweight client-side history tracker for "Opened recently on this device"
 * continuity strip across Chunav Plus.
 */

export interface RecentVisitItem {
  path: string;
  labelEn: string;
  labelHi: string;
  badgeEn: string;
  badgeHi: string;
  visitedAt: number;
}

const RECENT_VIEWS_KEY = 'chunavplus_recent_views_v1';
const MAX_RECENT_ITEMS = 6;

const ROUTE_TITLES: Record<string, Omit<RecentVisitItem, 'path' | 'visitedAt'>> = {
  '/villages': {
    labelEn: 'Villages & Pincodes',
    labelHi: 'गाँव व पिनकोड',
    badgeEn: '677K+ LGD',
    badgeHi: '6.77 लाख+',
  },
  '/panchayat': {
    labelEn: 'Panchayat & Sarpanch',
    labelHi: 'पंचायत व सरपंच',
    badgeEn: '2026',
    badgeHi: '2026',
  },
  '/sansad': {
    labelEn: 'Sansad Party Balance',
    labelHi: 'संसद दल संतुलन',
    badgeEn: 'All MPs',
    badgeHi: 'सभी सांसद',
  },
  '/elections': {
    labelEn: 'Election Results & Simulator',
    labelHi: 'चुनाव नतीजे व सिमुलेटर',
    badgeEn: '2022–2026',
    badgeHi: '2022–2026',
  },
  '/netas': {
    labelEn: 'MP & MLA Affidavits',
    labelHi: 'सांसद व विधायक हलफनामे',
    badgeEn: '4,662+ Profiles',
    badgeHi: '4,662+ प्रोफ़ाइल',
  },
  '/methodology': {
    labelEn: 'Sources & Verification',
    labelHi: 'स्रोत व सत्यापन',
    badgeEn: 'ECI · SEC',
    badgeHi: 'ECI · SEC',
  },
};

function formatSlugLabel(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/^(ls|ae|local|sarpanch)-\d{4}-(bye-)?/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function resolveRouteMeta(pathname: string): Omit<RecentVisitItem, 'path' | 'visitedAt'> | null {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith('/state/')) {
    const slug = pathname.slice('/state/'.length);
    const name = formatSlugLabel(slug);
    return {
      labelEn: `${name} Seats`,
      labelHi: `${name} की सीटें`,
      badgeEn: 'State',
      badgeHi: 'राज्य',
    };
  }
  if (pathname.startsWith('/seat/')) {
    const slug = pathname.slice('/seat/'.length);
    const name = formatSlugLabel(slug.split('/').pop() || slug); // /seat/uttar-pradesh/khatauli -> "Khatauli"
    return {
      labelEn: name || 'Seat Ledger',
      labelHi: name || 'सीट रिकॉर्ड',
      badgeEn: 'Seat',
      badgeHi: 'सीट',
    };
  }
  if (pathname.startsWith('/neta/')) {
    const id = pathname.slice('/neta/'.length);
    const name = formatSlugLabel(id);
    return {
      labelEn: name || 'Leader Record',
      labelHi: name || 'नेता रिकॉर्ड',
      badgeEn: 'Form 26',
      badgeHi: 'फॉर्म 26',
    };
  }
  return null;
}

export function getRecentRoutes(): RecentVisitItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_VIEWS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is RecentVisitItem => Boolean(x && typeof x.path === 'string'))
      : [];
  } catch {
    return [];
  }
}

export function recordRecentRoute(pathname: string): void {
  if (typeof window === 'undefined') return;
  const meta = resolveRouteMeta(pathname);
  if (!meta) return;
  try {
    const current = getRecentRoutes().filter((item) => item.path !== pathname);
    const updated: RecentVisitItem[] = [
      { path: pathname, ...meta, visitedAt: Date.now() },
      ...current,
    ].slice(0, MAX_RECENT_ITEMS);
    localStorage.setItem(RECENT_VIEWS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearRecentRoutes(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(RECENT_VIEWS_KEY);
  } catch {
    // Ignore
  }
}
