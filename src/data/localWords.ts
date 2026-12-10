// Words shared by the sarpanch list and the sarpanch result page.
import type { Group, LocalRow, LocalState } from '../services/panchayat';
import type { Language } from '../lib/lang';

type Words = Record<Language, string>;
const NAMES: Record<Group, Record<LocalState, Words>> = {
  gen: { rajasthan: { en: 'General', hi: 'सामान्य' }, telangana: { en: 'Unreserved', hi: 'अनारक्षित' } },
  obc: { rajasthan: { en: 'OBC', hi: 'ओबीसी' }, telangana: { en: 'BC', hi: 'बीसी' } },
  sc: { rajasthan: { en: 'SC', hi: 'एससी' }, telangana: { en: 'SC', hi: 'एससी' } },
  st: { rajasthan: { en: 'ST', hi: 'एसटी' }, telangana: { en: 'ST', hi: 'एसटी' } },
};
const LONG: Record<Exclude<Group, 'gen'>, Record<LocalState, Words>> = {
  obc: {
    rajasthan: { en: 'Other Backward Classes (OBC)', hi: 'अन्य पिछड़ा वर्ग (ओबीसी)' },
    telangana: { en: 'Backward Classes (BC)', hi: 'पिछड़ा वर्ग (बीसी)' },
  },
  sc: { rajasthan: { en: 'Scheduled Castes (SC)', hi: 'अनुसूचित जाति (एससी)' }, telangana: { en: 'Scheduled Castes (SC)', hi: 'अनुसूचित जाति (एससी)' } },
  st: { rajasthan: { en: 'Scheduled Tribes (ST)', hi: 'अनुसूचित जनजाति (एसटी)' }, telangana: { en: 'Scheduled Tribes (ST)', hi: 'अनुसूचित जनजाति (एसटी)' } },
};
export const groupName = (g: Group, s: LocalState, l: Language) => NAMES[g][s][l];

/** "Open seat", "Women", "SC", "SC women" */
export function seatFor(r: Pick<LocalRow, 'group' | 'women'>, s: LocalState, l: Language): string {
  if (r.group === 'gen') return r.women ? (l === 'hi' ? 'महिला' : 'Women') : l === 'hi' ? 'खुली सीट' : 'Open seat';
  const n = groupName(r.group, s, l);
  return r.women ? `${n} ${l === 'hi' ? 'महिला' : 'women'}` : n;
}
/** Who could stand, in a full sentence. */
export function seatRule(r: Pick<LocalRow, 'group' | 'women'>, s: LocalState, l: Language): string {
  const hi = l === 'hi';
  if (r.group === 'gen')
    return r.women
      ? hi ? 'महिलाओं के लिए आरक्षित। सिर्फ़ महिलाएँ खड़ी हो सकती थीं।' : 'Reserved for women. Only women could stand.'
      : hi ? 'सबके लिए खुली सीट। कोई भी खड़ा हो सकता था।' : 'Open to all. Anyone could stand.';
  const n = groupName(r.group, s, l);
  if (r.women) return hi ? `${n} महिलाओं के लिए आरक्षित। सिर्फ़ ${n} महिलाएँ खड़ी हो सकती थीं।` : `Reserved for ${n} women. Only ${n} women could stand.`;
  const long = LONG[r.group][s][l];
  return hi ? `${long} के लिए आरक्षित। सिर्फ़ ${n} उम्मीदवार खड़े हो सकते थे।` : `Reserved for ${long}. Only ${n} candidates could stand.`;
}

export const ELECTION: Record<LocalState, { era: Words; note?: Words; names?: Words; source: Words; href: string }> = {
  rajasthan: {
    era: { en: 'Oct–Nov 2026 election', hi: 'अक्टूबर–नवंबर 2026 का चुनाव' },
    names: {
      en: 'Names are as the State Election Commission wrote them, some in Hindi and some in English.',
      hi: 'नाम वैसे ही हैं जैसे राज्य निर्वाचन आयोग ने लिखे, कुछ हिंदी में और कुछ अंग्रेज़ी में।',
    },
    source: { en: 'State Election Commission, Rajasthan', hi: 'राज्य निर्वाचन आयोग, राजस्थान' },
    href: 'https://sec.rajasthan.gov.in',
  },
  telangana: {
    era: { en: '2019 election', hi: '2019 का चुनाव' },
    note: {
      en: 'Telangana voted again in December 2025. Those results are not in our data yet, so these are the winners of 2019.',
      hi: 'तेलंगाना में दिसंबर 2025 में फिर से वोट पड़े। वे नतीजे अभी हमारे डेटा में नहीं हैं, इसलिए ये 2019 के विजेता हैं।',
    },
    source: { en: 'State Election Commission, Telangana', hi: 'राज्य निर्वाचन आयोग, तेलंगाना' },
    href: 'https://tsec.gov.in',
  },
};

/** "won by 285 votes", a tie, unopposed, or why there is no margin. Never "won by 0 votes". */
export function marginLine(r: Pick<LocalRow, 'margin' | 'flag'>, l: Language): string {
  const hi = l === 'hi';
  if (r.flag === 1) return hi ? 'निर्विरोध जीत' : 'won unopposed';
  if (r.flag === 2) return hi ? 'SEC के आँकड़े मेल नहीं खाते' : 'SEC’s numbers don’t add up';
  if (r.margin === null) return hi ? 'वोट अभी हमारे डेटा में नहीं' : 'votes not in our data yet';
  if (r.margin === 0) return hi ? 'टाई · SEC ने विजेता बताया' : 'tie · SEC lists as winner';
  const n = r.margin.toLocaleString('en-IN');
  return hi ? `${n} वोट से जीत` : `won by ${n} vote${r.margin === 1 ? '' : 's'}`;
}
