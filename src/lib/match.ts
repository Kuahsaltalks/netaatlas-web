// Name matching for search boxes, in English and Hindi.

/** One spelling for the ways people type the same Hindi word: नरेन्द्र = नरेंद्र, बाँदा = बांदा, पढ़ = पढ. */
export function hindiKey(v: string): string {
  return String(v || '')
    .normalize('NFD')
    .replace(/[़​-‏﻿]/g, '')
    .replace(/ँ/g, 'ं')
    .replace(/[ङञणनम]्(?=[क-ह])/g, 'ं')
    .replace(/[^ऀ-ॿa-zA-Z0-9]+/g, ' ')
    .toLowerCase()
    .trim();
}

export const hasHindi = (v: string) => /[ऀ-ॿ]/.test(v);

/** True when the typed text is inside any of the fields (or the English originals kept in searchEn). */
export function matchesText(query: string, fields: (string | null | undefined)[], searchEn?: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (hasHindi(q)) {
    const k = hindiKey(q);
    return fields.some((f) => f && hindiKey(f).includes(k));
  }
  return fields.some((f) => f && f.toLowerCase().includes(q)) || Boolean(searchEn && searchEn.includes(q));
}
