// Hindi names for seats and people (handoff Part E). Source file: data/names_hi.json (kept in the repo);
// scripts/build-names-hi.mjs cuts it into small files so a page loads only the names it shows:
//   /data/hi/names.json          all seats and winners (lists and search)
//   /data/hi/states/<slug>.json  one state's seats, winners and candidates (seat, state and MLA pages)
//   /data/hi/home.json           names on the home page
// A missing name always falls back to the English one, never a blank (data rule 7).
import { PAGE_LANG } from '../lib/lang';
import { partyShort } from '../data/party';
import { stateName } from '../data/stateNamesHi';

export interface HindiNames {
  seats: Record<string, string>;
  people: Record<string, string>;
  /** MP id -> [profession, education] as published in Hindi by sansad.in */
  mps?: Record<string, [string, string]>;
}

const EMPTY: HindiNames = { seats: {}, people: {} };
/** These files only need Hindi state names, which are already in the app. */
const STATES_ONLY = '';
const cache: Record<string, Promise<HindiNames>> = {};

export function loadHindiNames(file: string): Promise<HindiNames> {
  if (file === STATES_ONLY) return Promise.resolve(EMPTY);
  if (!cache[file]) {
    cache[file] = fetch(`/data/hi/${file}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<HindiNames>) : EMPTY))
      .catch(() => {
        delete cache[file];
        return EMPTY;
      });
  }
  return cache[file];
}

/** Which names file belongs to a data file; null when that file has no names in it. */
export function namesFileFor(path: string): string | null {
  const st = path.match(/^\/data\/(?:states|mlas)\/([^/]+)\.json$/);
  if (st) return `states/${st[1]}`;
  if (path === '/data/home.json') return 'home';
  if (['/data/seats_index.json', '/data/sansad.json', '/data/mlas.json'].includes(path)) return 'names';
  if (['/data/states_summary.json', '/data/assembly_latest.json', '/data/meta.json'].includes(path)) return STATES_ONLY;
  return null;
}

const MONTHS: Record<string, string> = {
  Jan: 'जनवरी', Feb: 'फ़रवरी', Mar: 'मार्च', Apr: 'अप्रैल', May: 'मई', Jun: 'जून',
  Jul: 'जुलाई', Aug: 'अगस्त', Sep: 'सितंबर', Oct: 'अक्टूबर', Nov: 'नवंबर', Dec: 'दिसंबर',
};
export const hindiDate = (v: string) =>
  String(v || '').replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (m) => MONTHS[m]);

const GENDER: Record<string, string> = { Male: 'पुरुष', Female: 'महिला', M: 'पुरुष', F: 'महिला' };

/** Short sentences that come ready-made in the data files. The wording of court cases themselves stays as filed. */
function hindiLabel(key: string, v: string, state: string): string {
  let m: RegExpMatchArray | null;
  switch (key) {
    case 'gender':
      return GENDER[v] || v;
    case 'headline':
      m = v.match(/^(.+) (wins majority|leads coalition) with (\d+) of (\d+) seats$/);
      return m ? `${partyShort(m[1], 'hi')} ${m[2] === 'wins majority' ? 'को बहुमत' : 'सबसे बड़ा दल'}: ${m[4]} में से ${m[3]} सीटें` : v;
    case 'summary':
      m = v.match(/\((\d{4})\) — (\d+) seats verified\. Largest party (.+) \((\d+) seats\)\.$/);
      return m ? `${state} (${m[1]}) — ${m[2]} सीटों की जाँच हुई। सबसे बड़ा दल ${partyShort(m[3], 'hi')} (${m[4]} सीटें)।` : v;
    case 'status':
      if (/^Pending — charges framed/.test(v)) return 'लंबित, आरोप तय (उम्मीदवार द्वारा घोषित)';
      if (/^Pending/.test(v)) return 'लंबित (उम्मीदवार द्वारा घोषित)';
      m = v.match(/^Convicted \(as declared\), order dated (.+)$/);
      return m ? `दोषसिद्ध (उम्मीदवार द्वारा घोषित), आदेश ${hindiDate(m[1])}` : v;
    case 'generatedAt':
    case 'checkedLabel':
    case 'checkedAt':
      return hindiDate(v.replace(/^Verified\s*/i, 'जाँचा गया '));
    default:
      return v;
  }
}
const LABEL_KEYS = ['gender', 'headline', 'summary', 'checkedLabel', 'checkedAt', 'generatedAt'];

/**
 * Puts Hindi names into a loaded data file. The English originals stay next to them in `searchEn`,
 * so typing "Varanasi" on a Hindi page still works. Runs before applyPartyRules (keys are the raw names).
 */
export function localizeData<T>(data: T, names: HindiNames): T {
  const person = (v: unknown) => (typeof v === 'string' ? names.people[v] : undefined);
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) {
      o.forEach(walk);
      return;
    }
    if (!o || typeof o !== 'object') return;
    const r = o as Record<string, unknown>;
    const en: string[] = [];
    const set = (k: string, v: string | undefined) => {
      if (typeof r[k] !== 'string') return;
      en.push(r[k] as string);
      if (v) {
        r[`${k}En`] = r[k];
        r[k] = v;
      }
    };
    const slug = (r.slug || r.seatSlug) as string | undefined;
    const seatHi = slug ? names.seats[slug] : undefined;
    set('title', seatHi);
    set('seat', seatHi);
    for (const k of ['leader', 'leaderName', 'formerMember', 'winner']) set(k, person(r[k]));
    if (typeof r.party === 'string' && typeof r.name === 'string') set('name', person(r.name));
    if (typeof r.state === 'string') {
      const official = stateName(r.state, 'en');
      if (official !== r.state) en.push(official); // typing "keralam" works too
      set('state', stateName(r.state, 'hi'));
    }
    const mp = typeof r.mpsno === 'number' ? names.mps?.[String(r.id)] : undefined;
    if (mp) {
      if (mp[0]) r.profession = mp[0];
      if (mp[1]) {
        r.qualificationEn = r.qualification; // kept for counting graduates
        r.qualification = mp[1];
      }
    }
    for (const k of LABEL_KEYS) if (typeof r[k] === 'string') r[k] = hindiLabel(k, r[k] as string, String(r.state || ''));
    if (typeof r.acts === 'string' && typeof r.status === 'string') r.status = hindiLabel('status', r.status, '');
    if (typeof r.margin === 'string') {
      r.margin = /unopposed/i.test(r.margin) ? 'निर्विरोध' : r.margin.replace(/^\+/, '').replace(/votes?$/i, 'वोट');
    }
    if (en.length) r.searchEn = en.join(' ').toLowerCase();
    for (const v of Object.values(r)) if (v && typeof v === 'object') walk(v);
  };
  walk(data);
  return data;
}

export const IS_HINDI = PAGE_LANG === 'hi';
