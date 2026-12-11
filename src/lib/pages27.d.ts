// Types for pages27.js
import type { ElectionContext, Facts27, Lang, PhaseRow, Question, RollSection, StateFacts } from './words27';

export const ROLL_LINKS: { search: string; pdf: string; forms: string; lateRule: string };
export function electionHead(h: Pick<ElectionContext, 'lang' | 'slug' | 'st' | 'short' | 'house'>): { title: string; desc: string; h1: string };
export function electionLines(h: Pick<ElectionContext, 'lang' | 'st' | 's' | 'file'>): string[];
export function electionQuestions(h: ElectionContext): Question[];
export function houseToday(rows: { slug: string | null; year: string | number; bye: boolean | undefined; party: string }[], file: Facts27 | null | undefined): Pick<ElectionContext, 'now' | 'empty' | 'moved'>;
export function todayNote(h: Pick<ElectionContext, 'lang' | 'genYear' | 'byes' | 'empty' | 'moved'>): string;
export function rollHead(h: Pick<ElectionContext, 'lang' | 'slug' | 'st' | 'short' | 's'>): { title: string; desc: string; h1: string };
export function rollSections(h: Pick<ElectionContext, 'lang' | 'st' | 'short' | 's' | 'today'>): RollSection[];
export function phaseDistricts(s: StateFacts, phases: PhaseRow[], lang: Lang, seatName: (no: number) => string): { date: string; phase: number; seats: number; districts: string[] }[];
export function electionTable(h: Pick<ElectionContext, 'lang' | 's' | 'file'>): { head: string[]; rows: string[][] };
export function rollIndexHead(lang: Lang): { title: string; desc: string; h1: string };
