// Types for titles.js (plain JavaScript, because scripts/make-pages.mjs runs it too).
import type { Lang } from './words27';

export const MAX_TITLE: number;
export function pick(...wordings: (string | false | null | undefined | 0)[]): string;
export function resultTitle(t: {
  lang: Lang;
  place: string;
  house: 'LS' | 'AS';
  year: string;
  bye: boolean;
  who: string;
  f: boolean;
  party: string;
  /** null: no margin published */
  margin: number | null;
  unopposed: boolean;
}): string;
export function seat2027Title(t: { lang: Lang; place: string; placeEn: string; which: string; year: string }): string;
export function villageTitle(t: { lang: Lang; gp: string; year: number; who: string; margin: number | null; unopposed: boolean }): string;
export function stateTitle(t: { lang: Lang; st: string; house: 'LS' | 'AS'; party: string; n: number; of: number }): string;
export function mlaListTitle(t: { lang: Lang; st: string; year: string; n: number; of: number }): string;
export function mpListTitle(t: { lang: Lang; st: string; year: string; n: number; vacant: number; only: string }): string;
export function panchayatTitle(t: { lang: Lang; st: string; dist: string; year: number; n: number }): string;
export function netaTitle(t: { lang: Lang; who: string; party: string; role: 'MP' | 'MLA'; seat: string; margin: string | null | undefined; f: boolean; gone: boolean }): string;
export type PageName =
  | 'home'
  | 'sansad'
  | 'vidhayak'
  | 'netas'
  | 'elections'
  | 'panchayat'
  | 'sarpanch'
  | 'villages'
  | 'methodology'
  | 'disclaimer'
  | 'privacy'
  | 'terms'
  | 'corrections'
  | 'about'
  | 'contact'
  | 'missing';
export function pageTitle(page: PageName, lang: Lang, n?: { mps?: number; mlas?: number; assemblies?: number }): string;
