// Types for whosits.js and public/data/who_sits_today.json. What each field means is written at the top of the data file.
import type { Lang, SeatChange } from './words27';

export interface SitItem {
  h: 'LS' | 'AS';
  st: string;
  no?: number;
  seat?: string;
  seatHi?: string;
  /** The seat's address after /seat/ ("rajasthan/behror"). */
  at?: string;
  type: 'died' | 'resigned' | 'disqualified' | 'switched' | 'quit' | 'bye' | 'split';
  who?: string;
  whoHi?: string;
  f?: 1;
  p: string;
  who2?: string;
  who2Hi?: string;
  f2?: 1;
  p2?: string;
  /** Party the House lists the MLA under today; left out = still "p". */
  house?: string;
  /** The day a resignation was handed in as well. */
  quit?: string;
  n?: number;
  d: string;
  ok: boolean;
  /** [label, link] or [label, link, label in Hindi] */
  src: [string, string, string?][];
}
export interface Sits {
  checked: string;
  scope: { ls: boolean; as: string[] };
  items: SitItem[];
}
export type ChangeKind = 'empty' | 'switched' | 'quit' | 'bye' | 'split';

export function bold(s: string): string[];
export function shortDate(iso: string, lang: Lang, withYear?: boolean): string;
export function isGone(i: SitItem): boolean;
export function changesOf(sits: Sits | null, h: 'LS' | 'AS', st?: string): SitItem[];
export function srcLabel(src: SitItem['src'][number], lang: Lang): string;
export function seatWord(i: SitItem, lang: Lang): string;
export function changeSentence(i: SitItem, lang: Lang, P: (code: string) => string): string;
export function newsLine(i: Omit<SitItem, 'src' | 'ok'>, lang: Lang, P: (code: string) => string, S: (slug: string) => string): string;
export const BOX: Record<
  Lang,
  {
    title: string;
    sub: string;
    n: Record<ChangeKind, (n: number) => string>;
    all: (n: number) => string;
    few: string;
    none: string;
    src: string;
    mp: string;
    mla: (states: string) => string;
    notYet: (state: string) => string;
    on: (date: string) => string;
  }
>;
export function changeCounts(list: SitItem[]): [ChangeKind, number][];
export function checkedNote(sits: Sits, h: 'LS' | 'AS', st: string, lang: Lang, S: (slug: string) => string): string;
export function seatBanner(c: SeatChange, lang: Lang, F: (code: string) => string): { tone: 'empty' | 'moved'; text: string } | null;
