// Small helpers shared by the seat, state, MP and MLA pages (phase 2, inner pages).
// Everything here works from the data files; no number is typed by hand.
import { partyFullName, partyShort, normalizePartyCode } from '../data/party';
import type { RealCandidate, RealSeatRecord } from '../services/dataLoader';
import { PAGE_LANG, localPath, type Language } from './lang';
import { seatPath } from './words27';

export { seatPath };
export const SITE_URL = 'https://chunavplus.com';
export const pageUrl = (path: string) => `${SITE_URL}${localPath(path)}`;

export const num = (n: number) => Number(n).toLocaleString('en-IN');
export const pct1 = (v: number) => Number(v).toFixed(1);

/** "12,29,455" -> 1229455; "—" or empty -> null. */
export function toNum(v: string | number | null | undefined): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v ?? '').replace(/[^\d.]/g, '');
  return s ? Number(s) : null;
}

export const isNota = (c: { isNota?: boolean; party: string }) =>
  Boolean(c.isNota) || c.party === 'NOTA' || c.party === 'OTH / NOTA';

/** Candidates 1 to n by votes; NOTA is always last and has no number (the data's own rank field is wrong on many seats). */
export function rankCandidates(r: RealSeatRecord): { real: RealCandidate[]; nota: RealCandidate[] } {
  const real = r.candidates
    .filter((c) => !isNota(c))
    .sort((a, b) => Number(b.isWinner) - Number(a.isWinner) || (b.votesNum ?? -1) - (a.votesNum ?? -1));
  return { real, nota: r.candidates.filter(isNota) };
}

/** Two by-elections were held before the general election of the same year, so the general result is the later one. */
const BYE_BEFORE_GENERAL = new Set(['ae-2024-bye-haryana-karnal', 'ae-2024-bye-jharkhand-gandey']);
const when = (r: RealSeatRecord) => Number(r.year) * 4 + (r.isByElection ? (BYE_BEFORE_GENERAL.has(r.slug) ? 0 : 2) : 1);

/** Assembly seats are matched by their permanent address, not by number: Assam gave its numbers to other seats in 2023. */
const sameSeat = (a: RealSeatRecord, b: RealSeatRecord) =>
  a.level === b.level && (a.level === 'Assembly' ? seatPath(a.slug) === seatPath(b.slug) : a.constituencyNo === b.constituencyNo);

/** All results of the same seat, oldest first. */
export function resultsOfSeat(seats: RealSeatRecord[], r: RealSeatRecord): RealSeatRecord[] {
  return seats.filter((x) => sameSeat(x, r)).sort((a, b) => when(a) - when(b));
}
export const isLater = (x: RealSeatRecord, than: RealSeatRecord) => when(x) > when(than);

/** The latest result for every seat: a later by-election replaces the general election (by seat number). */
export function latestPerSeat(seats: RealSeatRecord[], level: RealSeatRecord['level']): RealSeatRecord[] {
  const by = new Map<number, RealSeatRecord>();
  for (const s of seats) {
    if (s.level !== level) continue;
    const old = by.get(s.constituencyNo);
    if (!old || isLater(s, old)) by.set(s.constituencyNo, s);
  }
  return [...by.values()].sort((a, b) => a.constituencyNo - b.constituencyNo);
}

/** The seat name without "(SC)" / "(एसटी)"; the reserved tag is shown separately. */
export const seatTitle = (t: string) => t.replace(/\s*\((SC|ST|BL|GEN|एससी|एसटी|बीएल)\)\s*$/, '').trim() || t;

const TITLES = /^(Dr|Km|Smt|Shri|Sri|Adv|Prof|Er|Md|डॉ|डा|श्री|श्रीमती|कु|कुमारी|प्रो)\.?$/i;
/** "Dr. Vinod Kumar Bind" -> "VK". Only real initials, never a drawn face. */
export function initials(name: string): string {
  const w = name
    .split(/\s+/)
    .filter((x) => /^[A-Za-zऀ-ॿ]/.test(x) && !TITLES.test(x));
  return w
    .slice(0, 2)
    .map((x) => [...x][0].toUpperCase())
    .join('');
}

/** "16" -> "16th" */
export const ordinal = (n: number) => n + (['th', 'st', 'nd', 'rd'][((n % 100) - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
const ORD_HI = ['', 'पहली', 'दूसरी', 'तीसरी', 'चौथी', 'पाँचवीं', 'छठी', 'सातवीं', 'आठवीं', 'नौवीं', 'दसवीं'];
export const timesAsMp = (n: number, lang: Language) =>
  lang === 'hi' ? `${ORD_HI[n] || `${n}वीं`} बार सांसद` : `${ordinal(n)} time as MP`;

/**
 * How a party is written under a name: full name in English, short Hindi name on Hindi pages.
 * A code nobody has confirmed stays as it is, marked "Registered party". Never guessed.
 */
export function partyLine(code: string, lang: Language = PAGE_LANG): { main: string; unknown: boolean } {
  const c = normalizePartyCode(code);
  if (c === 'IND') return { main: lang === 'hi' ? 'निर्दलीय' : 'Independent', unknown: false };
  const short = partyShort(c, lang);
  const full = partyFullName(c);
  if (lang === 'hi') return { main: short !== c ? short : full, unknown: short === c && full === c && !/[a-z]/.test(c) };
  return { main: full, unknown: full === c && !/[a-z]/.test(c) };
}

/** The party in a sentence: "Bharatiya Janata Party", "भाजपा"; "" for a code nobody understands. */
export const partyInWords = (code: string, lang: Language = PAGE_LANG): string => {
  const p = partyLine(code, lang);
  return p.unknown ? '' : p.main;
};

/** "Verified 03 Dec 2026" -> "3 Dec 2026" (Hindi pages get the Hindi date from the data loader). */
export const checkedDate = (v: string) =>
  String(v || '')
    .replace(/^(Verified|जाँचा गया)\s*/i, '')
    .replace(/^0(\d)/, '$1');

/** Source names in plain words. */
export function sourceLine(name: string, lang: Language = PAGE_LANG): string {
  const y = (name.match(/\b(20\d\d)\b/) || [])[1] || '';
  const hi = lang === 'hi';
  const eci = hi ? 'भारत निर्वाचन आयोग' : 'Election Commission of India';
  if (/^ECI Form-20/.test(name)) return hi ? `${eci} — फ़ॉर्म-20 रिपोर्ट, आम चुनाव ${y}` : `${eci} — Form-20 report, General Election ${y}`;
  if (/^ECI Lok Sabha By-Election/.test(name)) return hi ? `${eci} — लोकसभा उपचुनाव ${y} के नतीजे` : `${eci} — Lok Sabha by-election results ${y}`;
  if (/^ECI Assembly By-Election/.test(name)) return hi ? `${eci} — उपचुनाव ${y} के नतीजे` : `${eci} — by-election results ${y}`;
  if (/Top-2/.test(name)) return hi ? `${eci} — विधानसभा ${y}, पहले दो उम्मीदवार` : `${eci} — Vidhan Sabha ${y}, top two candidates`;
  if (/^ECI Vidhan Sabha/.test(name)) return hi ? `${eci} — विधानसभा चुनाव ${y} के नतीजे` : `${eci} — Vidhan Sabha ${y} results`;
  if (/Unopposed/i.test(name)) return hi ? `भारत की संसद और ${eci} — निर्विरोध चुनाव` : `Parliament of India and ${eci} — elected unopposed`;
  return name;
}

/**
 * Court case text: the IPC sections and the "Other Details" (PMLA, Prevention of Corruption Act, POCSO, IT Act ...),
 * then the court. More than half of the cases have other details, so both parts are always shown.
 */
export function caseText(acts: string, court: string): string {
  const ipc = (acts.match(/IPC Sections\s*-\s*(.*?)\s*,\s*Other Details\s*-/) || [])[1] || '';
  let other = (acts.match(/Other Details\s*-\s*(.*?)\s*,\s*Case No\.\s*-/) || [])[1] || '';
  if (other.length > 120) other = `${other.slice(0, 118).replace(/\s+\S*$/, '')}…`;
  const clean = (x: string) => x.replace(/^[\s,]+|[\s,]+$/g, '');
  const law = [clean(ipc) ? `IPC ${clean(ipc)}` : '', clean(other)].filter(Boolean).join('; ');
  return [law, clean(court)].filter(Boolean).join(' · ');
}
