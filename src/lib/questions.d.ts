// Types for questions.js (plain JavaScript, because scripts/make-pages.mjs runs it too).
import type { Lang, Question } from './words27';

export function closeFight(r: { margin: number | null | undefined; cast: number | null; ru: unknown }): boolean;
export const CLOSE_FIGHT: Record<Lang, { tag: string; tip: string }>;
export function resultQuestions(r: {
  lang: Lang;
  place: string;
  year: string | number;
  bye?: boolean;
  village?: boolean;
  unopposed: boolean;
  who: string;
  f?: boolean;
  /** Short name; "" for a sarpanch. */
  party: string;
  votes: number | null;
  /** The winner's share in percent. */
  share: number | null;
  margin: number | null;
  ru: { name: string; f?: boolean; party: string } | null;
  cast: number | null;
  voters: number | null;
}): Question[];
