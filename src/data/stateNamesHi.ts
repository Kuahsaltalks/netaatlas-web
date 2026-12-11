// Hindi names for all 36 states and UTs (from the handoff prototype's STHI list; seeds names_hi.json in Part E).
export const STATE_NAMES_HI: Record<string, string> = {
  'Andaman and Nicobar Islands': 'अंडमान और निकोबार द्वीपसमूह',
  'Andhra Pradesh': 'आंध्र प्रदेश',
  'Arunachal Pradesh': 'अरुणाचल प्रदेश',
  Assam: 'असम',
  Bihar: 'बिहार',
  Chandigarh: 'चंडीगढ़',
  Chhattisgarh: 'छत्तीसगढ़',
  'Dadra and Nagar Haveli and Daman and Diu': 'दादरा और नगर हवेली और दमन और दीव',
  Delhi: 'दिल्ली',
  Goa: 'गोवा',
  Gujarat: 'गुजरात',
  Haryana: 'हरियाणा',
  'Himachal Pradesh': 'हिमाचल प्रदेश',
  'Jammu and Kashmir': 'जम्मू और कश्मीर',
  Jharkhand: 'झारखंड',
  Karnataka: 'कर्नाटक',
  Kerala: 'केरलम (केरल)',
  Ladakh: 'लद्दाख',
  Lakshadweep: 'लक्षद्वीप',
  'Madhya Pradesh': 'मध्य प्रदेश',
  Maharashtra: 'महाराष्ट्र',
  Manipur: 'मणिपुर',
  Meghalaya: 'मेघालय',
  Mizoram: 'मिज़ोरम',
  Nagaland: 'नागालैंड',
  Odisha: 'ओडिशा',
  Puducherry: 'पुडुचेरी',
  Punjab: 'पंजाब',
  Rajasthan: 'राजस्थान',
  Sikkim: 'सिक्किम',
  'Tamil Nadu': 'तमिलनाडु',
  Telangana: 'तेलंगाना',
  Tripura: 'त्रिपुरा',
  'Uttar Pradesh': 'उत्तर प्रदेश',
  Uttarakhand: 'उत्तराखंड',
  'West Bengal': 'पश्चिम बंगाल',
};

const ALT: Record<string, string> = { 'Andaman & Nicobar Islands': 'Andaman and Nicobar Islands', Keralam: 'Kerala', 'Keralam (Kerala)': 'Kerala' };

/**
 * States with a new official name, shown with the name people know. Kerala became Keralam on 25 August 2026.
 * Data files and page addresses keep the old name (/state/kerala), so links never break.
 */
const RENAMED_EN: Record<string, string> = { Kerala: 'Keralam (Kerala)' };

/** State name in the current language; English when no Hindi name is known (data rule 7). */
export function stateName(name: string, lang: 'en' | 'hi' | string): string {
  const key = ALT[name] || name;
  if (lang !== 'hi') return RENAMED_EN[key] || name;
  return STATE_NAMES_HI[key] || name;
}

/** "uttar-pradesh" -> "Uttar Pradesh" or "उत्तर प्रदेश"; '' when there is no such state. */
export function stateNameOf(slug: string, lang: 'en' | 'hi'): string {
  const name = Object.keys(STATE_NAMES_HI).find((n) => n.toLowerCase().replace(/\s+/g, '-') === slug);
  return name ? stateName(name, lang) : '';
}

/** Normalises Hindi text for matching: drops the nukta dot and extra spaces. */
export const normHi = (x: string) => String(x).normalize('NFC').replace(/़/g, '').replace(/\s+/g, ' ').trim();
