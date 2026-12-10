// Party names, colours and symbols (handoff Part D, 7 Dec 2026).
// party_colours.json: one colour per party; the top parties of a state never look alike.
// party_symbols.json: top 30 parties + Independent, with the ECI-reserved symbol.
import coloursFile from './party_colours.json';
import symbolsFile from './party_symbols.json';
import namesHiFile from './party_names_hi.json';

export interface PartyInfo {
  code: string;
  name: string;
  hi?: string;
  symbol?: string | null;
  symbolHi?: string | null;
  icon?: string;
  check?: string;
}

const COLOURS: Record<string, string> = (coloursFile as { colours: Record<string, string> }).colours;
const SYMBOLS: Record<string, PartyInfo> = Object.fromEntries(
  (symbolsFile as { parties: PartyInfo[] }).parties.map((p) => [p.code, p])
);

/** Same party written two ways in the source data. */
const ALIASES: Record<string, string> = {
  'ShivSena (Uddhav Balasaheb Thackeray)': 'SS(UBT)',
  'Shiv Sena (Uddhav Balasaheb Thackeray)': 'SS(UBT)',
};

/** Full names for short codes that readers can't decode (from ECI candidate lists). */
const FULL_NAMES: Record<string, string> = {
  YGATLSIP: 'Yuga Thulasi Party',
  APNDLK: 'Apna Dal (Kamerawadi)',
  BSP: 'Bahujan Samaj Party',
  AGP: 'Asom Gana Parishad',
  ADAL: 'Apna Dal (Soneylal)',
  ASPKR: 'Aazad Samaj Party (Kanshi Ram)',
  CPI: 'Communist Party of India',
  SAD: 'Shiromani Akali Dal',
  AIMIM: 'All India Majlis-E-Ittehadul Muslimeen',
  'AD(S)': 'Apna Dal (Soneylal)',
  RLD: 'Rashtriya Lok Dal',
  INLD: 'Indian National Lok Dal',
  VCK: 'Viduthalai Chiruthaigal Katchi',
  KC: 'Kerala Congress',
  'KC(M)': 'Kerala Congress (M)',
  RSP: 'Revolutionary Socialist Party',
  MNF: 'Mizo National Front',
  NPF: 'Naga Peoples Front',
  SBSP: 'Suheldev Bharatiya Samaj Party',
  NISHAD: 'Nirbal Indian Shoshit Hamara Aam Dal',
  'ASP (KR)': 'Aazad Samaj Party (Kanshi Ram)',
  'CPI(ML)L': 'Communist Party of India (Marxist-Leninist) Liberation',
  HAM: 'Hindustani Awam Morcha (Secular)',
  AJSU: 'AJSU Party',
  JJP: 'Jannayak Janta Party',
  MNS: 'Maharashtra Navnirman Sena',
  PMK: 'Pattali Makkal Katchi',
  DMDK: 'Desiya Murpokku Dravida Kazhagam',
  MDMK: 'Marumalarchi Dravida Munnetra Kazhagam',
  BAP: 'Bharat Adivasi Party',
  RLP: 'Rashtriya Loktantrik Party',
  NOTA: 'None of the Above',
};

const NAMES_HI: Record<string, string> = (namesHiFile as { names: Record<string, string> }).names;

const UNREADABLE = new Set(['YGATLSIP', 'APNDLK']);

const GREY = '#64748B';

export function normalizePartyCode(code: string | null | undefined): string {
  const c = String(code ?? '').trim();
  return ALIASES[c] || c;
}

export function partyColour(code: string | null | undefined, fallback?: string): string {
  const c = normalizePartyCode(code);
  return COLOURS[c] || fallback || GREY;
}

export function partyInfo(code: string | null | undefined): PartyInfo {
  const c = normalizePartyCode(code);
  const s = SYMBOLS[c];
  if (s) return s;
  return { code: c, name: FULL_NAMES[c] || c };
}

/** Short name shown next to the badge; Hindi short name when available. */
export function partyShort(code: string | null | undefined, lang: 'en' | 'hi' = 'en'): string {
  const c = normalizePartyCode(code);
  if (c === 'IND') return lang === 'hi' ? 'निर्दलीय' : 'Independent';
  if (c === 'NOTA') return lang === 'hi' ? 'नोटा' : 'NOTA';
  const s = SYMBOLS[c];
  if (lang === 'hi' && (s?.hi || NAMES_HI[c])) return s?.hi || NAMES_HI[c];
  // Codes nobody understands get their full name instead.
  if (UNREADABLE.has(c)) return FULL_NAMES[c] || c;
  return c;
}

export function partyFullName(code: string | null | undefined): string {
  const c = normalizePartyCode(code);
  return SYMBOLS[c]?.name || FULL_NAMES[c] || c;
}

/** Symbol name to show ("Lotus" / "कमल"); null while a symbol is not confirmed. */
export function partySymbolName(code: string | null | undefined, lang: 'en' | 'hi' = 'en'): string | null {
  const s = SYMBOLS[normalizePartyCode(code)];
  if (!s || s.check || !s.symbol || s.icon === 'letter') return null;
  return lang === 'hi' ? s.symbolHi || s.symbol : s.symbol;
}

/**
 * Applies the party rules to any loaded data file:
 * - merges duplicate party names (SS(UBT))
 * - replaces stored colours with party_colours.json
 * Works on the shapes used in public/data (party+color, party+partyColor, leaderParty+leaderPartyColor, code+color).
 */
export function applyPartyRules<T>(data: T): T {
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) {
      for (const v of o) walk(v);
      return;
    }
    if (!o || typeof o !== 'object') return;
    const r = o as Record<string, unknown>;
    if (typeof r.party === 'string') {
      const party = normalizePartyCode(r.party);
      r.party = party;
      if (typeof r.color === 'string') r.color = partyColour(party, r.color);
      if (typeof r.partyColor === 'string') r.partyColor = partyColour(party, r.partyColor);
    }
    if (typeof r.leaderParty === 'string') {
      const leaderParty = normalizePartyCode(r.leaderParty);
      r.leaderParty = leaderParty;
      if (typeof r.leaderPartyColor === 'string') r.leaderPartyColor = partyColour(leaderParty, r.leaderPartyColor);
    }
    if (typeof r.code === 'string' && typeof r.color === 'string' && typeof r.seats === 'number') {
      const code = normalizePartyCode(r.code);
      r.code = code;
      r.color = partyColour(code, r.color);
    }
    // Neat names and words (C10): "DR. X" -> "Dr. X", "SOCIAL WORKER" -> "Social worker".
    for (const k of ['name', 'leaderName', 'leader', 'winner_name', 'runner_up_name', 'formerMember']) {
      if (typeof r[k] === 'string' && !(k === 'name' && r.isNota)) r[k] = neatName(r[k] as string);
    }
    for (const k of ['profession', 'qualification', 'education']) {
      if (typeof r[k] === 'string') r[k] = neatText(r[k] as string);
    }
    for (const v of Object.values(r)) if (v && typeof v === 'object') walk(v);
  };
  walk(data);
  return data;
}

/** "DR. NEELKANTH TIWARI" / "DR. Neelkanth" -> "Dr. Neelkanth"; single-letter initials stay as they are (handoff C10). */
export function neatName(name: string): string {
  return String(name ?? '')
    .split(/(\s+)/)
    .map((w) => {
      if (/^([A-Z]\.)+[A-Z]?$/.test(w)) return w; // initials like "K.P." stay
      const letters = w.replace(/[^A-Za-z]/g, '');
      if (letters.length >= 2 && letters === letters.toUpperCase()) {
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      }
      return w;
    })
    .join('');
}

/** "SOCIAL WORKER" -> "Social worker" (only when the whole text is in capitals). */
export function neatText(text: string): string {
  const t = String(text ?? '');
  const letters = t.replace(/[^A-Za-z]/g, '');
  if (letters.length < 2 || letters !== letters.toUpperCase()) return t;
  const lower = t.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
