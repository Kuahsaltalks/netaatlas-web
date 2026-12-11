// Who sits today (phase 4, P4-1): the sentences about what changed in a seat since its election. Used by the app and by
// scripts/make-pages.mjs, so both say the same. Facts: public/data/who_sits_today.json. Types: whosits.d.ts.
// **Two stars** mark the bold words; bold() cuts a sentence at them.

/** "**A** joined **B**." -> ["", "A", " joined ", "B", "."]: every second piece is bold. */
export const bold = (s) => s.split('**');

const MON = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
};
/** "2026-11-08" -> "8 Nov 2026"; without the year "8 Nov". */
export function shortDate(iso, lang, withYear = true) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MON[lang][m - 1]}${withYear ? ` ${y}` : ''}`;
}

const GONE = new Set(['died', 'resigned', 'disqualified']);
/** The seat is empty since this item. */
export const isGone = (i) => GONE.has(i.type);
/** The five states that vote in early 2027: an empty seat there waits for that election, not for a by-election. */
const SOON = new Set(['uttar-pradesh', 'punjab', 'uttarakhand', 'manipur', 'goa']);

/** What may be shown, newest first. h: "LS" or "AS"; st: a state, or "" for all. */
export const changesOf = (sits, h, st = '') =>
  (sits?.items || []).filter((i) => i.ok && i.h === h && (!st || i.st === st)).sort((a, b) => (b.d || '0').localeCompare(a.d || '0'));

/** The name of a source: ["The Week, 8 Nov 2026", url] or ["Lok Sabha members list", url, "the same in Hindi"]. Newspapers keep their own name. */
export const srcLabel = ([label, , labelHi], lang) =>
  lang !== 'hi' ? label : labelHi || label.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})\b/g, (_, m, y) => `${MON.hi[MON.en.indexOf(m)]} ${y}`);

export const seatWord = (i, lang) => (lang === 'hi' ? i.seatHi : i.seat) || '';
const who = (i, lang) => (lang === 'hi' ? i.whoHi : i.who);
const NOT_YET = { en: 'We have not seen a report that it was accepted.', hi: 'मंज़ूर होने की ख़बर हमें अभी नहीं मिली।' };

/** One change as one sentence. P: party code -> short name. */
export function changeSentence(i, lang, P) {
  const d = shortDate(i.d, lang);
  const w = who(i, lang);
  const p = P(i.p);
  const soon = i.h === 'AS' && SOON.has(i.st);
  const hi = lang === 'hi';
  const left = hi
    ? soon ? 'सीट खाली है; नया विधायक 2027 के चुनाव में चुना जाएगा।' : 'सीट खाली है; उपचुनाव की तारीख अभी नहीं आई।'
    : soon ? 'The seat is empty; the 2027 election will fill it.' : 'The seat is empty; no by-election date yet.';
  const alone = i.p === 'IND';
  if (hi) {
    switch (i.type) {
      case 'died': return `**${w}** (${p}) का ${d} को निधन हो गया। ${left}`;
      case 'resigned': return `**${w}** (${p}) ने ${d} को इस्तीफ़ा दिया। ${left}`;
      case 'disqualified': return `**${w}** (${p}) की सदस्यता ${d} को रद्द हुई। ${left}`;
      case 'quit': return `**${w}** (${p}) ने ${d} को विधायक पद से इस्तीफ़ा सौंपा। ${NOT_YET.hi}`;
      case 'switched': {
        const won = `**${w}** ${alone ? 'निर्दलीय' : `${p} से`} ${i.f ? 'जीती थीं' : 'जीते थे'}`;
        const to = i.p2 === 'NONE' ? `${d ? `${d} से ` : 'अब '}किसी पार्टी में नहीं हैं।` : `${d ? `${d} को ` : ''}**${P(i.p2)}** में शामिल ${i.f ? 'हुईं' : 'हुए'}।`;
        return `${won} और ${to}${i.quit ? ` विधायक पद से इस्तीफ़ा भी सौंपा है; ${NOT_YET.hi}` : ''}`;
      }
      case 'split': return `**${p} के ${i.n} सांसदों** ने ${d} को ${P(i.p2)} में विलय की घोषणा की। स्पीकर ने अभी फ़ैसला नहीं दिया, इसलिए सरकारी सूची में वे अब भी ${p} में हैं, और हमारे यहाँ भी।`;
      default: return `उपचुनाव${d ? ` (नतीजा ${d})` : ''}: **${i.who2Hi}** (${P(i.p2)}) ${i.f2 ? 'जीतीं' : 'जीते'}। पहले ${i.h === 'LS' ? 'सांसद' : 'विधायक'}: ${w} (${p})।`;
    }
  }
  switch (i.type) {
    case 'died': return `**${w}** (${p}) died on ${d}. ${left}`;
    case 'resigned': return `**${w}** (${p}) resigned on ${d}. ${left}`;
    case 'disqualified': return `**${w}** (${p}) was disqualified on ${d}. ${left}`;
    case 'quit': return `**${w}** (${p}) handed in a resignation as MLA on ${d}. ${NOT_YET.en}`;
    case 'switched': {
      const to = i.p2 === 'NONE' ? `has been without a party${d ? ` since ${d}` : ''}.` : `joined **${P(i.p2)}**${d ? ` on ${d}` : ''}.`;
      return `**${w}** won ${alone ? 'as an independent' : `for ${p}`} and ${to}${i.quit ? ` A resignation as MLA was handed in too. ${NOT_YET.en}` : ''}`;
    }
    case 'split': return `**${i.n} ${p} MPs** announced a merger with ${P(i.p2)} on ${d}. The Speaker has not ruled yet, so the official list still shows them as ${p}, and so do we.`;
    default: return `By-election${d ? ` (result ${d})` : ''}: **${i.who2}** (${P(i.p2)}) won. Earlier ${i.h === 'LS' ? 'MP' : 'MLA'}: ${w} (${p}).`;
  }
}

/** One change as a short headline, for the strip NOW on the home page (P4-7). The date stands in front of it. S: state address -> its name. */
export function newsLine(i, lang, P, S) {
  const w = who(i, lang);
  const place = `${seatWord(i, lang)} (${S(i.st)})`;
  const ls = i.h === 'LS';
  if (lang === 'hi') {
    const role = ls ? 'सांसद' : 'विधायक';
    const empty = `${place} ${ls ? 'लोकसभा' : 'विधानसभा'} सीट खाली`;
    switch (i.type) {
      case 'died': return `${empty}: ${role} ${w} का निधन।`;
      case 'resigned': return `${empty}: ${role} ${w} का इस्तीफ़ा।`;
      case 'disqualified': return `${empty}: ${role} ${w} की सदस्यता रद्द।`;
      case 'switched': return i.p2 === 'NONE' ? `${place}: ${role} ${w} अब किसी पार्टी में नहीं।` : `${place}: ${role} ${w} (${P(i.p)}) ${P(i.p2)} में शामिल।`;
      case 'quit': return `${place}: ${role} ${w} ने इस्तीफ़ा सौंपा।`;
      case 'split': return `${S(i.st)}: ${P(i.p)} के ${i.n} सांसदों ने ${P(i.p2)} में विलय की घोषणा की।`;
      default: return `${place} उपचुनाव: ${i.who2Hi} (${P(i.p2)}) की जीत।`;
    }
  }
  const role = ls ? 'MP' : 'MLA';
  const empty = `${place} ${ls ? 'Lok Sabha' : 'assembly'} seat is empty`;
  switch (i.type) {
    case 'died': return `${empty}: ${role} ${w} died.`;
    case 'resigned': return `${empty}: ${role} ${w} resigned.`;
    case 'disqualified': return `${empty}: ${role} ${w} was disqualified.`;
    case 'switched': return i.p2 === 'NONE' ? `${place}: ${role} ${w} is now without a party.` : `${place}: ${role} ${w} (${P(i.p)}) joined ${P(i.p2)}.`;
    case 'quit': return `${place}: ${role} ${w} handed in a resignation.`;
    case 'split': return `${S(i.st)}: ${i.n} ${P(i.p)} MPs announced a merger with ${P(i.p2)}.`;
    default: return `${place}: ${i.who2} (${P(i.p2)}) won the by-election.`;
  }
}

/** The box "What changed since the election". */
export const BOX = {
  en: {
    title: 'What changed since the election',
    sub: 'Who holds each seat today. Result pages still show who won.',
    n: {
      empty: (n) => `${n} seat${n > 1 ? 's' : ''} empty`,
      switched: (n) => `${n} changed party`,
      quit: (n) => `${n} resignation${n > 1 ? 's' : ''} not accepted yet`,
      bye: (n) => `${n} by-election${n > 1 ? 's' : ''}`,
      split: (n) => `${n} party split`,
    },
    all: (n) => `See all ${n} changes`,
    few: 'Changes',
    none: 'No changes found since the election.',
    src: 'Source',
    mp: 'Checked against the Lok Sabha members list (sansad.in) and news reports.',
    mla: (s) => `Empty seats: checked in all states. Party changes: checked in ${s}; other states are not checked yet.`,
    notYet: (s) => `Party changes in ${s} are not checked yet. The list shows the MLAs as elected, without the empty seats.`,
    on: (d) => `Checked on ${d}.`,
  },
  hi: {
    title: 'चुनाव के बाद क्या बदला',
    sub: 'आज हर सीट पर कौन है। नतीजे के पन्ने पर अब भी वही दिखता है जो चुनाव में जीता।',
    n: {
      empty: (n) => `${n} सीट${n > 1 ? 'ें' : ''} खाली`,
      switched: (n) => `${n} ने पार्टी बदली`,
      quit: (n) => `${n} इस्तीफ़े की मंज़ूरी बाकी`,
      bye: (n) => `${n} उपचुनाव`,
      split: (n) => `${n} पार्टी में टूट`,
    },
    all: (n) => `सभी ${n} बदलाव देखें`,
    few: 'बदलाव',
    none: 'चुनाव के बाद कोई बदलाव नहीं मिला।',
    src: 'स्रोत',
    mp: 'लोकसभा सदस्यों की सूची (sansad.in) और ख़बरों से जाँचा।',
    mla: (s) => `खाली सीटें: सभी राज्यों में जाँचीं। पार्टी बदलना: ${s} में जाँचा; बाकी राज्य अभी नहीं जाँचे।`,
    notYet: (s) => `${s} में पार्टी बदलने की जाँच अभी नहीं हुई है। सूची में विधायक वैसे ही हैं जैसे चुने गए, खाली सीटें छोड़कर।`,
    on: (d) => `${d} को जाँचा।`,
  },
};

/** [["empty", 4], ["bye", 3], ["split", 1]]: the count chips at the top of the box. */
export function changeCounts(list) {
  const n = { empty: 0, switched: 0, quit: 0, bye: 0, split: 0 };
  for (const i of list) n[isGone(i) ? 'empty' : i.type]++;
  return Object.entries(n).filter(([, k]) => k);
}

/** What was checked, and when. st: "" for all of India; S: state address -> its name. */
export function checkedNote(sits, h, st, lang, S) {
  const t = BOX[lang];
  const on = t.on(shortDate(sits.checked, lang));
  if (h === 'LS') return `${t.mp} ${on}`;
  if (!st) return `${t.mla(sits.scope.as.map(S).join(', '))} ${on}`;
  return sits.scope.as.includes(st) ? on : `${t.notYet(S(st))} ${on}`;
}

/** The banner in the dark header of a seat page: { tone: "empty" | "moved", text }, or null. c: changeOf() for the newest result. F: party code -> full name. */
export function seatBanner(c, lang, F) {
  const i = c.empty?.item || c.moved?.item || c.quit?.item;
  if (!i) return null;
  const d = shortDate(i.d, lang);
  const w = who(i, lang);
  const soon = i.h === 'AS' && SOON.has(i.st);
  const alone = i.p === 'IND';
  if (isGone(i)) {
    return {
      tone: 'empty',
      text:
        lang === 'hi'
          ? `**यह सीट अभी खाली है।** ${w} (${F(i.p)}) ${{ died: 'का निधन', resigned: 'का इस्तीफ़ा', disqualified: 'की सदस्यता रद्द' }[i.type]} ${d} को; ${soon ? 'नया विधायक 2027 के चुनाव में चुना जाएगा' : 'उपचुनाव की तारीख अभी नहीं आई'}। नीचे पिछले चुनाव का नतीजा है।`
          : `**This seat is empty now.** ${w} (${F(i.p)}) ${{ died: 'died', resigned: 'resigned', disqualified: 'was disqualified' }[i.type]} on ${d}; ${soon ? 'the 2027 election will fill it' : 'no by-election date yet'}. Below is the result of the last election.`,
    };
  }
  if (i.type === 'switched') {
    const none = i.p2 === 'NONE';
    const quit = i.quit ? (lang === 'hi' ? ` विधायक पद से इस्तीफ़ा भी सौंपा है; ${NOT_YET.hi}` : ` A resignation as MLA was handed in too. ${NOT_YET.en}`) : '';
    return {
      tone: 'moved',
      text:
        lang === 'hi'
          ? `**${none ? 'अब बिना पार्टी।' : `अब ${F(i.p2)} में।`}** ${w} यह सीट ${alone ? 'निर्दलीय' : `${F(i.p)} से`} ${i.f ? 'जीती थीं' : 'जीते थे'}${none ? '।' : ` और ${d ? `${d} को ` : ''}${F(i.p2)} में शामिल ${i.f ? 'हुईं' : 'हुए'}।`}${quit}`
          : `**${none ? 'Now without a party.' : `Now in ${F(i.p2)}.`}** ${w} won this seat ${alone ? 'as an independent' : `for ${F(i.p)}`}${none ? '.' : ` and joined ${F(i.p2)}${d ? ` on ${d}` : ''}.`}${quit}`,
    };
  }
  return {
    tone: 'empty',
    text: lang === 'hi' ? `**इस्तीफ़ा सौंपा गया।** ${w} ने ${d} को विधायक पद से इस्तीफ़ा दिया। ${NOT_YET.hi}` : `**Resignation handed in.** ${w} resigned as MLA on ${d}. ${NOT_YET.en}`,
  };
}
