// Page titles (phase 4, P4-3): 60 characters or fewer, the key words first, no site name at the end (Google shows it by itself).
// Every rule lists its wordings from full to short and the first one that fits is used. The app and scripts/make-pages.mjs both
// call these functions, so a visitor and a search engine always get the same title. Types: titles.d.ts.

export const MAX_TITLE = 60;
const num = (n) => Number(n).toLocaleString('en-IN');

/** The first wording that fits in 60 characters; when none does, the last one, cut after a whole word. */
export function pick(...wordings) {
  const all = wordings.filter(Boolean);
  const last = all[all.length - 1];
  return all.find((t) => t.length <= MAX_TITLE) || `${last.slice(0, MAX_TITLE - 1).replace(/[\s,;:(|-]+[^\s]*$/, '').trimEnd()}…`;
}

/**
 * One result at a Lok Sabha or Vidhan Sabha seat. Abhhi's order: the whole sentence, then without "votes", then "wins", then only the
 * party. "Lok Sabha" / "Vidhan Sabha" is added wherever there is room for it.
 */
export function resultTitle({ lang, place, house, year, bye, who, f, party, margin, unopposed }) {
  if (lang === 'hi') {
    const H = house === 'LS' ? ' लोकसभा' : ' विधानसभा';
    const R = `${year} ${bye ? 'उपचुनाव' : 'नतीजा'}`;
    const Y = bye ? R : year;
    const won = f ? 'जीतीं' : 'जीते';
    const how = unopposed ? `निर्विरोध ${won}` : margin ? `${num(margin)} वोट से ${won}` : won;
    return pick(
      `${place}${H} ${R}: ${who} (${party}) ${how}`,
      `${place} ${R}: ${who} (${party}) ${how}`,
      margin && `${place} ${R}: ${who} (${party}) ${num(margin)} से ${won}`,
      `${place}${H} ${Y}: ${who} (${party}) ${won}`,
      `${place} ${Y}: ${who} (${party}) ${won}`,
      `${place}${H} ${R}: ${party} की जीत`,
      `${place} ${R}: ${party} की जीत`,
      `${place}${H} ${R}`,
      `${place} ${R}`
    );
  }
  const H = house === 'LS' ? ' Lok Sabha' : ' Vidhan Sabha';
  const R = `${year} ${bye ? 'by-election' : 'result'}`;
  const Y = bye ? R : year;
  const how = unopposed ? 'won unopposed' : margin ? `won by ${num(margin)} ${margin === 1 ? 'vote' : 'votes'}` : 'won';
  return pick(
    `${place}${H} ${R}: ${who} (${party}) ${how}`,
    `${place} ${R}: ${who} (${party}) ${how}`,
    margin && `${place} ${R}: ${who} (${party}) won by ${num(margin)}`,
    `${place}${H} ${Y}: ${who} (${party}) wins`,
    `${place} ${Y}: ${who} (${party}) wins`,
    `${place}${H} ${R}: ${party} wins`,
    `${place} ${R}: ${party} wins`,
    `${place}${H} ${R}`,
    `${place} ${R}`
  );
}

/** A seat of the five states that vote in early 2027. which: the state, for a name that two of these states share. */
export function seat2027Title({ lang, place, placeEn, which, year }) {
  if (lang === 'hi') {
    const P = `${place} विधानसभा 2027${which}`;
    return pick(
      `${P} (${placeEn} Vidhan Sabha): विधायक, उम्मीदवार, ${year} का नतीजा`,
      `${P} (${placeEn} Vidhan Sabha): विधायक, उम्मीदवार`,
      `${P} (${placeEn}): विधायक, उम्मीदवार, नतीजा`,
      `${P} (${placeEn}): विधायक, उम्मीदवार`,
      `${P} (${placeEn}): विधायक`,
      `${P} (${placeEn})`,
      `${P}: विधायक, उम्मीदवार`,
      P
    );
  }
  const P = `${place} Vidhan Sabha 2027`;
  return pick(
    `${P}${which}: MLA, Candidates, ${year} Result`,
    `${P}${which}: MLA, Candidates`,
    `${P}${which}`,
    `${P}: MLA, Candidates`,
    P
  );
}

/** One gram panchayat. margin: a number, 0 = won after a tie, null = no votes published. */
export function villageTitle({ lang, gp, year, who, margin, unopposed }) {
  const bare = gp.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (lang === 'hi') {
    const how = unopposed ? 'की निर्विरोध जीत' : margin === 0 ? 'की जीत, टाई के बाद' : margin ? `की जीत, ${num(margin)} वोट से` : 'की जीत';
    return pick(
      `${gp} सरपंच ${year} नतीजा: ${who} ${how}`,
      margin && `${gp} सरपंच ${year}: ${who} की ${num(margin)} वोट से जीत`,
      `${gp} सरपंच ${year}: ${who} की जीत`,
      `${gp} सरपंच ${year} नतीजा`,
      `${bare} सरपंच ${year} नतीजा`,
      `${bare} सरपंच ${year}`
    );
  }
  const how = unopposed ? 'won unopposed' : margin === 0 ? 'won after a tie' : margin ? `won by ${num(margin)} ${margin === 1 ? 'vote' : 'votes'}` : 'won';
  return pick(
    `${gp} sarpanch ${year} result: ${who} ${how}`,
    margin && `${gp} sarpanch ${year} result: ${who} won by ${num(margin)}`,
    `${gp} sarpanch ${year}: ${who} wins`,
    `${gp} sarpanch ${year} result`,
    `${bare} sarpanch ${year} result`,
    `${bare} sarpanch ${year}`
  );
}

/** A state. house: what the page counts; party holds n of the seats. */
export function stateTitle({ lang, st, house, party, n, of }) {
  if (lang === 'hi') {
    const ls = house === 'LS' ? 'लोकसभा ' : '';
    return pick(
      of === 1 ? `${st} नतीजे: ${house === 'LS' ? 'लोकसभा की ' : ''}1 सीट ${party} के पास` : `${st} नतीजे: ${of} में से ${n} ${ls}${n === 1 ? 'सीट' : 'सीटें'} ${party} के पास`,
      `${st} नतीजे: ${of} में से ${n} ${n === 1 ? 'सीट' : 'सीटें'} ${party} के पास`,
      `${st}: ${of} में से ${n} ${n === 1 ? 'सीट' : 'सीटें'} ${party} के पास`,
      `${st} चुनाव नतीजे`,
      `${st} नतीजे`
    );
  }
  const ls = house === 'LS' ? 'Lok Sabha ' : '';
  return pick(
    `${st} results: ${party} holds ${n} of ${of} ${ls}seat${of === 1 ? '' : 's'}`,
    `${st} results: ${party} holds ${n} of ${of} seat${of === 1 ? '' : 's'}`,
    `${st}: ${party} holds ${n} of ${of} seat${of === 1 ? '' : 's'}`,
    `${st} election results`,
    `${st} results`
  );
}

/** All MLAs of one state; of: the seats of its assembly. */
export function mlaListTitle({ lang, st, year, n, of }) {
  if (lang === 'hi') {
    const P = `${st} विधायक लिस्ट ${year}`;
    const k = n < of ? `${num(of)} में से ${num(n)} विधायक` : `सभी ${num(n)} विधायक`;
    return pick(`${P}: ${k}, पार्टी और जीत का अंतर`, `${P}: ${num(n)} विधायक, पार्टी और जीत का अंतर`, `${P}: ${k} और पार्टी`, `${P}: ${num(n)} विधायक और पार्टी`, `${P}: ${num(n)} विधायक`, P);
  }
  const P = `${st} MLA list ${year}`;
  const k = n < of ? `${num(n)} of ${num(of)} MLAs` : `all ${num(n)} MLAs`;
  return pick(`${P}: ${k}, party and winning margin`, `${P}: ${num(n)} MLAs, party and winning margin`, `${P}: ${k}, party and margin`, `${P}: ${num(n)} MLAs, party and margin`, `${P}: ${num(n)} MLAs`, P);
}

/** All Lok Sabha MPs of one state. only: "Name (PARTY)" of the one MP of a state with one seat, else "". */
export function mpListTitle({ lang, st, year, n, vacant, only }) {
  if (lang === 'hi') {
    if (only) return pick(`${st} के सांसद ${year}: ${only}`, `${st} सांसद ${year}: ${only}`, `${st} के सांसद ${year}`);
    const P = `${st} सांसद लिस्ट ${year}`;
    const all = n === 2 ? 'दोनों' : `सभी ${n}`;
    const v = vacant && `${vacant} ${vacant === 1 ? 'सीट' : 'सीटें'} खाली`;
    return vacant
      ? pick(`${P}: लोकसभा में ${n} सांसद, ${v}`, `${P}: ${n} सांसद, ${v}`, `${P}: ${n} सांसद`, P)
      : pick(`${P}: लोकसभा के ${all} सांसद, पार्टी और जीत का अंतर`, `${P}: ${all} सांसद, पार्टी और जीत का अंतर`, `${P}: लोकसभा के ${all} सांसद और पार्टी`, `${P}: ${all} सांसद और पार्टी`, `${P}: ${all} सांसद`, P);
  }
  if (only) return pick(`${st} MP ${year}: ${only}`, `${st} MP ${year}`);
  const P = `${st} MP list ${year}`;
  const all = n === 2 ? 'both' : `all ${n}`;
  const mps = n === 1 ? 'MP' : 'MPs';
  const v = vacant && `${vacant} ${vacant === 1 ? 'seat' : 'seats'} vacant`;
  return vacant
    ? pick(`${P}: ${n} Lok Sabha ${mps}, ${v}`, `${P}: ${n} ${mps}, ${v}`, `${P}: ${n} ${mps}`, P)
    : pick(`${P}: ${all} Lok Sabha MPs, party and winning margin`, `${P}: ${all} Lok Sabha MPs, party and margin`, `${P}: ${n} Lok Sabha MPs, party and margin`, `${P}: ${all} MPs, party and margin`, `${P}: ${all} Lok Sabha MPs`, P);
}

/** Sarpanch results of a state, or of one district (dist). */
export function panchayatTitle({ lang, st, dist, year, n }) {
  if (lang === 'hi') {
    const full = (a) => `${a} सरपंच चुनाव नतीजे ${year}: ${num(n)} ग्राम पंचायतें`;
    const short = (a) => `${a} सरपंच नतीजे ${year}: ${num(n)} पंचायतें`;
    return dist ? pick(full(`${dist}, ${st}`), full(dist), short(`${dist}, ${st}`), short(dist), `${dist} सरपंच नतीजे ${year}`) : pick(full(st), short(st), `${st} सरपंच नतीजे ${year}`);
  }
  const full = (a) => `${a} sarpanch results ${year}: ${num(n)} villages`;
  return dist ? pick(full(`${dist}, ${st}`), full(dist), `${dist} sarpanch results ${year}`) : pick(full(st), `${st} sarpanch results ${year}`);
}

/** The profile of an MP or MLA. margin: as in the data ("+24,396 votes", "Unopposed"). gone: the seat is vacant today. */
export function netaTitle({ lang, who, party, role, seat, margin: raw, f, gone }) {
  const hi = lang === 'hi';
  const margin = Number(String(raw || '').match(/\d[\d,]*/)?.[0].replace(/,/g, '')) || null;
  const unopposed = /unopposed|निर्विरोध/i.test(String(raw));
  if (gone) return hi ? pick(`${who} (${party}), ${seat} के पूर्व विधायक`, `${who}, ${seat} के पूर्व विधायक`) : pick(`${who} (${party}), former MLA for ${seat}`, `${who}, former MLA for ${seat}`);
  if (hi) {
    const r = role === 'MP' ? 'सांसद' : 'विधायक';
    const how = unopposed ? `निर्विरोध ${f ? 'चुनी गईं' : 'चुने गए'}` : margin ? `${num(margin)} वोट से ${f ? 'जीतीं' : 'जीते'}` : f ? 'जीतीं' : 'जीते';
    return pick(`${who} (${party}), ${seat} ${r}: ${how}`, `${who} (${party}), ${seat} से ${r}`, `${who}, ${seat} से ${r}`, `${who} (${party}), ${r}`, `${who}, ${r}`);
  }
  const how = unopposed ? 'elected unopposed' : margin ? `won by ${num(margin)} ${margin === 1 ? 'vote' : 'votes'}` : 'won';
  return pick(`${who}, ${party} ${role}, ${seat}: ${how}`, `${who}, ${party} ${role} for ${seat}`, `${who}, ${role} for ${seat}`, `${who}, ${party} ${role}`, `${who}, ${role}`);
}

/** The pages that exist once. n: { mps, mlas, assemblies } */
export const pageTitle = (page, lang, n = {}) =>
  ({
    home: ['Chunav Plus — who is your Sarpanch, MLA and MP?', 'चुनाव प्लस — आपका सरपंच, विधायक और सांसद कौन है?'],
    sansad: [`All ${n.mps} Lok Sabha MPs: party, age and cases`, `लोकसभा के सभी ${n.mps} सांसद: पार्टी, उम्र और केस`],
    vidhayak: [`All ${num(n.mlas)} MLAs: seat, party and winning margin`, `सभी ${num(n.mlas)} विधायक: सीट, पार्टी और जीत का अंतर`],
    netas: [`Find your neta: ${num(n.mps)} MPs and ${num(n.mlas)} MLAs`, `अपना नेता खोजें: ${num(n.mps)} सांसद, ${num(n.mlas)} विधायक`],
    elections: [`Election results: Lok Sabha 2024 and ${n.assemblies} assemblies`, `चुनाव नतीजे: लोकसभा 2024 और ${n.assemblies} विधानसभाएँ`],
    panchayat: ['Sarpanch election results: Rajasthan and Telangana', 'सरपंच चुनाव के नतीजे: राजस्थान और तेलंगाना'],
    sarpanch: ['Sarpanch election result of one gram panchayat', 'सरपंच चुनाव का नतीजा: एक ग्राम पंचायत'],
    villages: ['Village search: find your sarpanch result', 'गाँव खोजें: अपने सरपंच का नतीजा देखें'],
    methodology: ['Sources: results from the Election Commission of India', 'स्रोत: नतीजे भारत निर्वाचन आयोग के रिकॉर्ड से'],
    disclaimer: ['Disclaimer: Chunav Plus is an independent website', 'अस्वीकरण: चुनाव प्लस एक स्वतंत्र वेबसाइट है'],
    privacy: ['Privacy Policy: no account, no personal details', 'गोपनीयता नीति: न खाता चाहिए, न निजी जानकारी'],
    terms: ['Terms of Use: sharing and quoting our figures', 'उपयोग की शर्तें: हमारे आंकड़े शेयर और उद्धृत करना'],
    corrections: ['Corrections log: mistakes we found and fixed', 'सुधार का रिकॉर्ड: मिली और ठीक की गई गलतियाँ'],
    about: ['About Chunav Plus: who runs it, where the facts come from', 'चुनाव प्लस के बारे में: कौन चलाता है, जानकारी कहाँ से'],
    contact: ['Contact Chunav Plus: report a mistake, press', 'चुनाव प्लस से संपर्क: गलती बताएँ, पत्रकार'],
    missing: ['Page not found: search for your MP, MLA or sarpanch', 'यह पेज नहीं मिला: अपना सांसद, विधायक या सरपंच खोजें'],
  })[page][lang === 'hi' ? 1 : 0];
