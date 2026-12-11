// Types for words27.js (plain JavaScript, because scripts/make-pages.mjs runs it too).
import type { SitItem, Sits } from './whosits';

export type Lang = 'en' | 'hi';

export interface PhaseRow {
  date: string;
  /** "1-7,17-42" */
  seats: string;
}
export interface SeatPhase {
  date: string;
  phase: number;
  phases: number;
}
export interface RollFacts {
  draft: string;
  claimsUntil: string;
  final: string;
  voters: number;
  votersOn: string;
  votersIn: 'draft' | 'sir' | 'final';
  about?: boolean;
  ceo: string;
}
export interface StateFacts {
  short: string;
  shortHi: string;
  termEnds: string;
  last: { announced: string; phases: PhaseRow[]; counting: string };
  next: { announced: string | null; phases: PhaseRow[]; counting: string | null };
  roll: RollFacts;
  news: string[];
  districts: { name: string; hi: string; seats: string }[];
  named: { party: string; on: string; source: string; names: Record<string, string> }[];
  /** A remark under the list of named candidates, with its source. */
  note?: { en: string; hi: string; source: string };
}
export interface Facts27 {
  checked: string;
  expected: { announce: string; from: string; to: string; source: string };
  termsSource: string;
  termEnds: Record<string, string>;
  namesHi?: Record<string, string>;
  states: Record<string, StateFacts>;
  /** who_sits_today.json, added when the facts are loaded. */
  sits?: Sits | null;
}
export interface EmptySeat {
  on: string;
  why: 'died' | 'resigned' | 'disqualified';
  item: SitItem;
}
export interface MovedMla {
  /** The party they joined; NONE = without a party. */
  to: string;
  /** '' when the day is not known. */
  on: string;
  /** The party the totals count them in: the one the House lists them under. */
  counted: string;
  item: SitItem;
}
export interface SeatChange {
  empty: EmptySeat | null;
  moved: MovedMla | null;
  quit: { on: string; item: SitItem } | null;
}
export interface NamedCandidate {
  no: number;
  name: string;
  party: string;
  on: string;
  source: string;
}
export interface SeatVote {
  short: string;
  district: string | null;
  districtEn: string | null;
  termEnds: string;
  announced: string | null;
  next: SeatPhase | null;
  nextCounting: string | null;
  last: SeatPhase | null;
  lastCounting: string;
  roll: RollFacts;
  expected: Facts27['expected'];
  checked: string;
  named: NamedCandidate[];
}
export interface SeatResult {
  year: string;
  bye: boolean;
  unopposed: boolean;
  name: string;
  f: boolean;
  party: string;
  partyFull: string;
  /** for a sentence; "" for a code nobody understands */
  partyName: string;
  votes: number | null;
  margin: number | null;
  /** margin in percent of the votes cast */
  share: number | null;
  /** the winner's share of the votes cast, in percent */
  voteShare: number | null;
  cast: number | null;
  voters: number | null;
  turnout: number | null;
  avg: number | null;
  people: number | null;
  lost: number | null;
  ru: { name: string; f: boolean; party: string; partyName: string; votes: number } | null;
}
export interface SeatContext {
  lang: Lang;
  today: string;
  place: string;
  placeEn: string;
  st: string;
  house: number;
  no: number;
  type: string;
  genYear: string;
  termEnds: string;
  vote: SeatVote | null;
  res: SeatResult;
  gen: { year: string; name: string; f: boolean; party: string } | null;
  change: SeatChange;
}
export interface Question {
  q: string;
  a: string;
  /** true for the question that links to the voter list page */
  list?: boolean;
}
export interface ElectionContext {
  lang: Lang;
  slug: string;
  today: string;
  st: string;
  short: string;
  house: number;
  majority: number;
  sc: number;
  stSeats: number;
  s: StateFacts;
  file: Facts27;
  genYear: string;
  byes: number;
  /** Seats by party today, without the empty ones. */
  now: { p: string; n: number }[];
  then: { p: string; n: number }[];
  /** Addresses of results whose seat is empty today, and how many MLAs changed party. */
  empty: string[];
  moved: number;
  cm: { name: string; party: string } | null;
  partyOf: (code: string) => string;
}
export interface RollSection {
  id: string;
  h: string;
  p?: string[];
  steps?: string[];
  rows?: [string, string][];
  links?: [string, string][];
}

export const ASSEMBLY_STATES: string[];
export const SPELLING: Record<string, string>;
export const OLD_MAP: Set<string>;
export function seatPath(slug: string): string;
export function dateText(iso: string, lang: Lang, withYear?: boolean): string;
export function tidyPlace(title: string): string;
export function numbersIn(ranges: string): number[];
export function changeOf(file: { sits?: Sits | null } | null | undefined, slug: string | null | undefined, year: string | number, bye: boolean | undefined): SeatChange;
export function partyTrail(party: string, moved: MovedMla | null | undefined, lang: Lang, partyOf: (code: string) => string): string;
export function emptyLine(name: string, e: EmptySeat, lang: Lang): string;
export function changeLines(c: { lang: Lang; name: string; f: boolean; change: SeatChange; soon: boolean }, partyOf: (code: string) => string): string[];
export function voteOf(file: Facts27 | null | undefined, stateSlug: string, no: number, lang: Lang): SeatVote | null;
export function namedIn(file: Facts27 | null | undefined, stateSlug: string, lang: Lang): NamedCandidate[];
export function nextLines(c: SeatContext, partyOf: (code: string) => string): string[];
export function plainLines(c: SeatContext, partyOf: (code: string) => string): string[];
export function seatQuestions(c: SeatContext, partyOf: (code: string) => string): Question[];
export function seatHead(c: SeatContext, partyOf: (code: string) => string): { title: string; desc: string; h1: string };
export function depositsLost(candidates: { votes: number | null; won: boolean; nota: boolean }[]): number | null;
export const VOTING_2027: string[];
export function num(n: number | string): string;
export function one(n: number | string, a: string, b: string): string;
