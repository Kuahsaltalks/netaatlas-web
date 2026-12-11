// Phase 4, P4-5: the "Close fight" rule and the three short questions under every result. Used by the app and by
// scripts/make-pages.mjs, so a visitor and a search engine read the same. Types: questions.d.ts.

const num = (n) => Number(n).toLocaleString('en-IN');
const pct = (n) => n.toFixed(1);

/** Won by less than 2 of every 100 votes cast, with somebody in second place. */
export const closeFight = ({ margin, cast, ru }) => Boolean(ru) && margin !== null && margin !== undefined && cast > 0 && (margin / cast) * 100 < 2;
export const CLOSE_FIGHT = {
  en: { tag: 'Close fight', tip: 'Won by less than 2 of every 100 votes' },
  hi: { tag: 'कांटे की टक्कर', tip: 'हर 100 में से 2 से भी कम वोट के अंतर से जीत' },
};

/**
 * Who won, how many votes the winner got, how many people voted. Only what the data knows is asked.
 * village: a sarpanch election (no parties; the State Election Commission's share is of the valid votes; gender not known).
 */
export function resultQuestions({ lang, place, year, bye, village, unopposed, who, f, party, votes, share, margin, ru, cast, voters }) {
  const qa = [];
  const turnout = cast && voters && cast <= voters ? pct((cast / voters) * 100) : null;
  const P = (p) => (p ? ` (${p})` : '');
  if (lang === 'hi') {
    const q = village ? `${year} में ${place} के सरपंच चुनाव में कौन जीता?` : `${year} ${bye ? 'के उपचुनाव ' : ''}में ${place} से कौन जीता?`;
    const won = f ? 'जीतीं' : 'जीते';
    let a;
    if (unopposed) a = village ? `${who} की निर्विरोध जीत।` : `${who}${P(party)} निर्विरोध ${won}।`;
    else if (margin === 0 && votes) a = `${who}${P(party)} और ${ru.name}${P(ru.party)} को बराबर वोट मिले (${num(votes)}); टाई के बाद ${who} की जीत हुई।`;
    else if (margin && ru) a = village ? `${who} की ${num(margin)} वोट से जीत। दूसरे नंबर पर: ${ru.name}।` : `${who}${P(party)} ${num(margin)} वोट से ${won}; दूसरे नंबर पर ${ru.name}${P(ru.party)} ${ru.f ? 'रहीं' : 'रहे'}।`;
    else a = village ? `${who} की जीत।` : `${who}${P(party)} ${won}।`;
    qa.push({ q, a });
    if (votes && !unopposed) qa.push({ q: `${who} को कितने वोट मिले?`, a: `${num(votes)} वोट${share ? `, यानी ${village ? 'वैध वोटों' : 'डाले गए वोटों'} का ${pct(share)}%` : ''}।` });
    if (turnout) qa.push({ q: `${place} में कितने लोगों ने वोट डाला?`, a: `${num(voters)} में से ${num(cast)} मतदाताओं ने (${turnout}%)।` });
    return qa;
  }
  const q = village ? `Who won the sarpanch election in ${place} in ${year}?` : `Who won ${place} in ${bye ? `the ${year} by-election` : year}?`;
  let a;
  if (unopposed) a = `${who}${P(party)} won unopposed.`;
  else if (margin === 0 && votes) a = `${who}${P(party)} won after a tie with ${ru.name}${P(ru.party)}: both had ${num(votes)} votes.`;
  else if (margin && ru) a = `${who}${P(party)} won by ${num(margin)} ${margin === 1 ? 'vote' : 'votes'}, ahead of ${ru.name}${P(ru.party)}.`;
  else a = `${who}${P(party)} won.`;
  qa.push({ q, a });
  if (votes && !unopposed) qa.push({ q: `How many votes did ${who} get?`, a: `${num(votes)} ${votes === 1 ? 'vote' : 'votes'}${share ? `, ${pct(share)}% of the ${village ? 'valid votes' : 'votes cast'}` : ''}.` });
  if (turnout) qa.push({ q: `How many people voted in ${place}?`, a: `${num(cast)} of ${num(voters)} registered voters (${turnout}%).` });
  return qa;
}
