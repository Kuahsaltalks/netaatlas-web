// Party names, colours and symbols (handoff Part D, 7 Dec 2026).
// party_colours.json: one colour per party; the top parties of a state never look alike.
// party_symbols.json: top 30 parties + Independent, with the ECI-reserved symbol.
import coloursFile from './party_colours.json';
import symbolsFile from './party_symbols.json';
import namesHiFile from './party_names_hi.json';
import fullNamesFile from './party_full_names.json';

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
  // National People's Party: ECI also writes it as NPEP (phase 2, D5).
  NPEP: 'NPP',
};

/** Full names for short codes that readers can't decode (from ECI candidate lists). */
const FULL_NAMES: Record<string, string> = (fullNamesFile as { names: Record<string, string> }).names;

const NAMES_HI: Record<string, string> = (namesHiFile as { names: Record<string, string> }).names;

// NONE = an MLA without a party, VAC = a seat without an MLA (both only in our own counts).
const UNREADABLE = new Set(['YGATLSIP', 'APNDLK', 'NONE', 'VAC', 'ADWPD']);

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

const DOT_TITLES = /^(dr|adv|prof|smt|shri|er|capt|col|km|miss|late|engr|mohd|shrimati)$/i;

/**
 * "DR. NEELKANTH TIWARI" -> "Dr. Neelkanth Tiwari"; initials like "K.P." stay as they are (handoff C10).
 * Also tidies a title stuck to the name ("DR.Nimmala" -> "Dr. Nimmala") and dots after whole words
 * ("Koujalagi. Mahantesh." -> "Koujalagi Mahantesh") (phase 2, D7). For display only.
 */
export function neatName(name: string): string {
  return String(name ?? '')
    .replace(/\b(Dr|Adv|Prof|Smt|Er)\.(?=[A-Za-z])/gi, '$1. ')
    .split(/(\s+)/)
    .map((w) => {
      if (/^([A-Z]\.)+[A-Z]?$/.test(w)) return w;
      const letters = w.replace(/[^A-Za-z]/g, '');
      const word = letters.length >= 2 && letters === letters.toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w;
      return /^[A-Za-z]{4,}\.$/.test(word) && !DOT_TITLES.test(word.slice(0, -1)) ? word.slice(0, -1) : word;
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
