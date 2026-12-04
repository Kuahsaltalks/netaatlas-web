/**
 * Client-side utility for persisting recent citizen navigation, milestone reminders,
 * and standard .ics calendar event downloads across Chunav Plus.
 */

export interface RecentVisitItem {
  path: string;
  labelEn: string;
  labelHi: string;
  badgeEn: string;
  badgeHi: string;
  visitedAt: number;
}

export interface CivicMilestoneItem {
  slug: string;
  tagEn: string;
  tagHi: string;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  targetPath: string;
  calendarDateYmd: string;
}

const RECENT_VIEWS_KEY = 'chunavplus_recent_views_v1';
const MAX_RECENT_ITEMS = 6;

const ROUTE_TITLES: Record<string, Omit<RecentVisitItem, 'path' | 'visitedAt'>> = {
  '/villages': {
    labelEn: 'Villages & Pincodes Explorer',
    labelHi: 'गाँव व पिनकोड खोजक',
    badgeEn: '677K+ LGD',
    badgeHi: '6.77 लाख+ LGD',
  },
  '/panchayat': {
    labelEn: 'Panchayat & Sarpanch Tracker',
    labelHi: 'पंचायत व सरपंच रिकॉर्ड',
    badgeEn: '23,450+ Winners',
    badgeHi: '23,450+ विजेता',
  },
  '/sansad': {
    labelEn: 'Sansad Sabha (Lok Sabha MPs)',
    labelHi: 'संसद सभा (लोक सभा सांसद)',
    badgeEn: '540 MPs',
    badgeHi: '540 सांसद',
  },
  '/elections': {
    labelEn: 'Elections & State Hub',
    labelHi: 'चुनाव व राज्य केंद्र',
    badgeEn: '36 States & UTs',
    badgeHi: '36 राज्य व UT',
  },
  '/netas': {
    labelEn: 'MP & MLA Affidavits Directory',
    labelHi: 'सांसद व विधायक निर्देशिका',
    badgeEn: '4,662+ Profiles',
    badgeHi: '4,662+ प्रोफ़ाइल',
  },
  '/methodology': {
    labelEn: 'Official Sources & Audit Ledger',
    labelHi: 'आधिकारिक स्रोत व कार्यप्रणाली',
    badgeEn: 'ECI · SEC · LGD',
    badgeHi: 'ECI · SEC · LGD',
  },
};

function formatSlugLabel(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/^(lok-sabha|assembly|local|sarpanch)-\d{4}-/i, '')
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
      labelEn: `${name} Seats & Reps`,
      labelHi: `${name} की सीटें व प्रतिनिधि`,
      badgeEn: 'State Atlas',
      badgeHi: 'राज्य एटलस',
    };
  }
  if (pathname.startsWith('/seat/')) {
    const slug = pathname.slice('/seat/'.length);
    const name = formatSlugLabel(slug);
    return {
      labelEn: `${name} Seat Ledger`,
      labelHi: `${name} सीट रिकॉर्ड`,
      badgeEn: 'Seat Verified',
      badgeHi: 'सत्यापित सीट',
    };
  }
  if (pathname.startsWith('/neta/')) {
    const id = pathname.slice('/neta/'.length);
    const name = formatSlugLabel(id);
    return {
      labelEn: name || 'Representative Profile',
      labelHi: name || 'जनप्रतिनिधि प्रोफ़ाइल',
      badgeEn: 'Form 26 Profile',
      badgeHi: 'फॉर्म 26 प्रोफ़ाइल',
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
    // Ignore storage quota errors cleanly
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

export const CIVIC_MILESTONES: CivicMilestoneItem[] = [
  {
    slug: 'milestone-assembly-cycle-2026',
    tagEn: 'Upcoming Cycle · ECI Watch',
    tagHi: 'आगामी चक्र · ECI निगरानी',
    titleEn: '2026 Vidhan Sabha Cycle (WB · TN · KL · AS · PY)',
    titleHi: '2026 विधान सभा चक्र (बंगाल · तमिलनाडु · केरल · असम · पुडुचेरी)',
    summaryEn: 'Track outgoing MLAs, 2021 party baselines, and pre-poll constituency snapshots before ECI announces schedules.',
    summaryHi: 'चुनाव घोषणा से पहले मौजूदा विधायकों, 2021 के परिणामों और सीटवार विवरण को पहले से सेव रखें।',
    targetPath: '/elections',
    calendarDateYmd: '20260401',
  },
  {
    slug: 'milestone-sansad-constituency-watch',
    tagEn: 'Lok Sabha Term · 2024–2029',
    tagHi: 'लोक सभा कार्यकाल · 2024–2029',
    titleEn: '540 Sitting Sansad MPs & Form 26 Review',
    titleHi: '540 वर्तमान सांसद व फॉर्म 26 समीक्षा',
    summaryEn: 'Verify sitting MPs by party, state, criminal case filings, assets, and bye-election updates in one place.',
    summaryHi: 'सभी वर्तमान सांसदों के दल, संपत्ति, आपराधिक मामलों व उप-चुनाव अपडेट की मासिक जाँच।',
    targetPath: '/sansad',
    calendarDateYmd: '20261215',
  },
  {
    slug: 'milestone-gram-panchayat-audit',
    tagEn: 'Live SEC Audit · Rural Atlas',
    tagHi: 'लाइव SEC ऑडिट · ग्रामीण एटलस',
    titleEn: 'Rajasthan & Telangana Gram Panchayat Winner Index',
    titleHi: 'राजस्थान व तेलंगाना ग्राम पंचायत सरपंच सूचकांक',
    summaryEn: 'Check Sarpanch winners linked directly to 677K+ LGD villages, pincodes, MLA segments, and Lok Sabha seats.',
    summaryHi: '6.77 लाख+ LGD गाँवों व पिनकोड से जुड़े सरपंच परिणाम व उनके ऊपर के विधायक-सांसद रिकॉर्ड देखें।',
    targetPath: '/panchayat',
    calendarDateYmd: '20261220',
  },
  {
    slug: 'milestone-my-constituency-check',
    tagEn: 'Monthly Citizen Reminder',
    tagHi: 'मासिक नागरिक रिमाइंडर',
    titleEn: 'Check My Village, Sarpanch, MLA & MP Record',
    titleHi: 'मेरे गाँव, सरपंच, विधायक व सांसद का रिकॉर्ड जाँचें',
    summaryEn: 'Set a lightweight device & calendar reminder to review your constituency data and ECI/SEC links.',
    summaryHi: 'अपने क्षेत्र के जनप्रतिनिधियों व आधिकारिक ECI/SEC अपडेट की समीक्षा के लिए कैलेंडर रिमाइंडर जोड़ें।',
    targetPath: '/villages',
    calendarDateYmd: '20270105',
  },
];

/**
 * Generates and downloads a valid .ics calendar file so citizens can save election/constituency reminders
 * straight into Google Calendar, Apple Calendar, or Outlook with zero login required.
 */
export function downloadCalendarReminderIcs(opts: {
  title: string;
  description: string;
  startDateYmd: string;
  path: string;
}): void {
  if (typeof window === 'undefined') return;
  const fullUrl = `${window.location.origin}${opts.path}`;
  const cleanTitle = opts.title.replace(/[\r\n,;]/g, ' ').slice(0, 120);
  const cleanDesc = `${opts.description.replace(/[\r\n]/g, ' ')} — Check live: ${fullUrl}`;
  const uid = `chunavplus-${opts.startDateYmd}-${Math.random().toString(36).slice(2, 8)}@chunavplus`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Chunav Plus//Civic Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;VALUE=DATE:${opts.startDateYmd}`,
    `SUMMARY:Chunav Plus: ${cleanTitle}`,
    `DESCRIPTION:${cleanDesc}`,
    `URL:${fullUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `chunav-plus-reminder-${opts.startDateYmd}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
