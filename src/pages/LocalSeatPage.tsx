// One gram panchayat's sarpanch result (phase 2, SP-G7, SP-G8): /seat/local-<year>-<state>-<district>-<panchayat>.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconAlertTriangle,
  IconBolt,
  IconBuildingBank,
  IconBuildingMonument,
  IconCalendar,
  IconFileTypePdf,
  IconList,
  IconUsersGroup,
  IconWoman,
} from '@tabler/icons-react';
import { Crumbs, PageMessage, ShareRow, SourceLine, useGo, usePageTitle } from '../components/InnerParts';
import { ResultPicture } from '../components/ResultPicture';
import { Questions } from '../components/SeatExtras';
import { useApp } from '../context/AppContext';
import { districtName } from '../data/localNamesHi';
import { ELECTION, marginLine, seatFor, seatRule } from '../data/localWords';
import { stateName } from '../data/stateNamesHi';
import { initials, num, pageUrl } from '../lib/seats';
import { CLOSE_FIGHT, closeFight, resultQuestions } from '../lib/questions';
import { villageTitle } from '../lib/titles';
import { safeHttpUrl } from '../services/dataLoader';
import { CLOSE, LOCAL_SORTS, findLocalResult, type LocalResult } from '../services/panchayat';
import { LocalCard } from './PanchayatPage';
import './inner.css';

const vote = (n: number) => (n === 1 ? 'vote' : 'votes');
const T = {
  en: {
    india: 'India',
    crumb: 'Sarpanch',
    kick: (b: string, d: string) => `Gram panchayat · ${b} block · ${d}`,
    picK: (y: number) => `Sarpanch · ${y} result`,
    picP: (b: string, d: string, s: string) => `${b} block · ${d} · ${s}`,
    picBy: (n: number | null) => (n === null ? 'won unopposed' : `by ${num(n)} ${vote(n)}`),
    picTie: 'after a tie',
    picClose: (p: string) => `Close fight: won by ${p} of every 100 votes`,
    head: 'Sarpanch result',
    el: (y: number) => `Elected ${y}`,
    winner: 'Sarpanch winner',
    ru: 'Runner-up',
    byP: (p: string) => `${p}% of votes`,
    tie: (v: number, w: string) => `Tie: both got ${num(v)} votes. The State Election Commission lists ${w} as the winner.`,
    oth: (n: number) => `${n} other candidate${n === 1 ? '' : 's'} + NOTA`,
    nota: 'NOTA',
    rest: 'Rest of the valid votes',
    to: 'Turnout',
    list: 'Voters on the list',
    cast: 'Votes cast',
    rej: 'Rejected votes',
    cand: 'Candidates',
    toN: 'Turnout here is votes cast ÷ voters on the list. SEC’s own “Poll %” counts only valid votes, so it is a little lower.',
    could: 'Who could stand',
    badT: 'The State Election Commission’s own numbers for this result don’t add up',
    badR: {
      rv: 'the runner-up has more votes than the winner, so no margin is shown',
      pe: 'more votes cast than voters on the list, so no turnout is shown',
      pv: 'votes cast minus rejected votes is not the same as valid votes',
    } as Record<string, string>,
    badE: 'The numbers are shown as SEC published them.',
    notaOff: 'SEC’s NOTA figure for this result doesn’t match its other numbers, so it isn’t shown.',
    pdf: 'Winner’s affidavit on SEC (PDF)',
    prev: (y: string) => `Previous result (${y})`,
    prevN: (n: string) => `Written as “${n}” then.`,
    prevD: (d: string) => `Then in ${d} district.`,
    prevNo: 'The earlier result is not in our data yet.',
    sib: (b: string) => `Other gram panchayats in ${b} block`,
    sibD: (d: string) => `Other results in ${d} district`,
    all: (d: string) => `All results in ${d}`,
    nets: 'Your MLA and MP',
    netsS: 'Which assembly seat this panchayat is in is not in our data yet, so these show the whole state.',
    mlas: (s: string) => `MLAs of ${s}`,
    mps: (s: string) => `MPs from ${s}`,
    share: (g: string, d: string, s: string, w: string, r: LocalResult, y: number, u: string) =>
      `${g} gram panchayat (${d}, ${s}): ${w} won the ${y} sarpanch election${r.flag === 1 ? ' unopposed' : r.margin === null ? '' : r.margin === 0 ? ' after a tie' : ` by ${num(r.margin)} ${vote(r.margin)}`}. ${u}`,
    loading: 'Loading the result…',
    nf: 'This gram panchayat is not in our data yet',
    nfS: 'Check the address, or search for it on the sarpanch page.',
    back: 'See all sarpanch results',
    err: 'The result could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  hi: {
    india: 'भारत',
    crumb: 'सरपंच',
    kick: (b: string, d: string) => `ग्राम पंचायत · ${b} ब्लॉक · ${d}`,
    picK: (y: number) => `सरपंच · ${y} का नतीजा`,
    picP: (b: string, d: string, s: string) => `${b} ब्लॉक · ${d} · ${s}`,
    picBy: (n: number | null) => (n === null ? 'निर्विरोध जीत' : `${num(n)} वोट से`),
    picTie: 'टाई के बाद',
    picClose: (p: string) => `कांटे की टक्कर: हर 100 वोट में ${p} का फ़र्क`,
    head: 'सरपंच चुनाव का नतीजा',
    el: (y: number) => `${y} का चुनाव`,
    winner: 'सरपंच चुनाव में विजेता',
    ru: 'दूसरे स्थान पर',
    byP: (p: string) => `${p}% वोट`,
    tie: (v: number, w: string) => `टाई: दोनों को ${num(v)} वोट मिले। राज्य निर्वाचन आयोग ने ${w} को विजेता बताया है।`,
    oth: (n: number) => `${n} अन्य उम्मीदवार + नोटा`,
    nota: 'नोटा',
    rest: 'बाकी वैध वोट',
    to: 'मतदान',
    list: 'सूची में मतदाता',
    cast: 'डाले गए वोट',
    rej: 'रद्द वोट',
    cand: 'उम्मीदवार',
    toN: 'यहाँ मतदान = डाले गए वोट ÷ सूची में मतदाता। SEC का अपना “Poll %” सिर्फ़ वैध वोट गिनता है, इसलिए वह थोड़ा कम है।',
    could: 'कौन खड़ा हो सकता था',
    badT: 'इस नतीजे के लिए राज्य निर्वाचन आयोग के अपने आँकड़े मेल नहीं खाते',
    badR: {
      rv: 'दूसरे स्थान वाले के वोट विजेता से ज़्यादा हैं, इसलिए अंतर नहीं दिखाया',
      pe: 'सूची के मतदाताओं से ज़्यादा वोट पड़े, इसलिए मतदान % नहीं दिखाया',
      pv: 'डाले गए वोट में से रद्द वोट घटाने पर वैध वोट नहीं बनते',
    } as Record<string, string>,
    badE: 'आँकड़े वैसे ही दिखाए हैं जैसे SEC ने छापे।',
    notaOff: 'इस नतीजे में SEC का नोटा आँकड़ा बाकी आँकड़ों से मेल नहीं खाता, इसलिए नहीं दिखाया।',
    pdf: 'SEC पर विजेता का शपथ-पत्र (PDF)',
    prev: (y: string) => `पिछला नतीजा (${y})`,
    prevN: (n: string) => `तब “${n}” लिखा गया।`,
    prevD: (d: string) => `तब ${d} ज़िले में।`,
    prevNo: 'पिछला नतीजा अभी हमारे डेटा में नहीं है।',
    sib: (b: string) => `${b} ब्लॉक की दूसरी ग्राम पंचायतें`,
    sibD: (d: string) => `${d} ज़िले के दूसरे नतीजे`,
    all: (d: string) => `${d} के सभी नतीजे`,
    nets: 'आपके विधायक और सांसद',
    netsS: 'यह पंचायत किस विधानसभा सीट में है, यह अभी हमारे डेटा में नहीं है, इसलिए यहाँ पूरा राज्य दिखेगा।',
    mlas: (s: string) => `${s} के विधायक`,
    mps: (s: string) => `${s} के सांसद`,
    share: (g: string, d: string, s: string, w: string, r: LocalResult, y: number, u: string) =>
      `${g} ग्राम पंचायत (${d}, ${s}): ${y} के सरपंच चुनाव में ${w} की ${r.flag === 1 ? 'निर्विरोध ' : ''}जीत${r.flag === 1 || r.margin === null ? '' : r.margin === 0 ? ', टाई के बाद' : `, ${num(r.margin)} वोट से`}। ${u}`,
    loading: 'नतीजा लोड हो रहा है…',
    nf: 'यह ग्राम पंचायत अभी हमारे डेटा में नहीं है',
    nfS: 'पता जाँचें, या सरपंच पेज पर खोजें।',
    back: 'सभी सरपंच नतीजे देखें',
    err: 'नतीजा लोड नहीं हो सका',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
  },
};

const MON_HI: Record<string, string> = { JAN: 'जनवरी', FEB: 'फ़रवरी', MAR: 'मार्च', APR: 'अप्रैल', MAY: 'मई', JUN: 'जून', JUL: 'जुलाई', AUG: 'अगस्त', SEP: 'सितंबर', OCT: 'अक्टूबर', NOV: 'नवंबर', DEC: 'दिसंबर' };
/** "JAN-MAR 2020" -> "2020"; a later by-election keeps its month: "May 2022". */
const electionOf = (when: string, year: number, hi: boolean) => {
  const m = when.match(/^([A-Za-z]{3}) \d{4}$/);
  if (!m || year === 2020) return String(year);
  const mon = m[1].toUpperCase();
  return `${hi ? MON_HI[mon] : mon[0] + mon.slice(1).toLowerCase()} ${year}`;
};

type Found = NonNullable<Awaited<ReturnType<typeof findLocalResult>>>;

export const LocalSeatPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { lang } = useApp();
  const t = T[lang];
  const [x, setX] = useState<{ slug: string; found: Found | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    let on = true;
    setFailed(false);
    findLocalResult(slug)
      .then((found) => on && setX({ slug, found }))
      .catch(() => on && setFailed(true));
    return () => {
      on = false;
    };
  }, [slug]);
  useEffect(load, [load]);

  const found = x?.slug === slug ? x.found : null;
  const r = found?.result || null;
  const go = useGo(r ? r.slug : null);
  usePageTitle(r && found ? villageTitle({ lang, gp: r.gp, year: found.summary.year, who: r.winner, margin: r.margin, unopposed: r.flag === 1 }) : null);

  // The next six in the same block (then the same district), so every panchayat is linked from its neighbours.
  const near = useMemo(() => {
    if (!found) return null;
    const pick = (xs: LocalResult[]) => {
      const s = [...xs].sort(LOCAL_SORTS.place);
      const i = s.findIndex((y) => y.slug === found.result.slug);
      return [...s.slice(i + 1), ...s.slice(0, i)].slice(0, 6);
    };
    const block = pick(found.district.filter((y) => y.block === found.result.block));
    return block.length ? { block: true, rows: block } : { block: false, rows: pick(found.district) };
  }, [found]);

  if (failed) {
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button type="button" className="btn" onClick={load}>
          {t.retry}
        </button>
      </PageMessage>
    );
  }
  if (!x || x.slug !== slug) {
    return (
      <div className="ip">
        <div className="miss" role="status">
          {t.loading}
        </div>
      </div>
    );
  }
  if (!found || !r) {
    return (
      <PageMessage title={t.nf} text={t.nfS}>
        <Link className="btn" to="/panchayat">
          <IconList size={20} aria-hidden="true" />
          {t.back}
        </Link>
      </PageMessage>
    );
  }

  const { summary, districtSlug } = found;
  const state = summary.slug;
  const E = ELECTION[state];
  const stN = stateName(summary.state, lang);
  const dN = districtName(r.district, lang);
  const bad = (k: string) => r.bad.includes(k);
  const share = (v: number) => (r.valid ? `${((v / r.valid) * 100).toFixed(1)}%` : '');
  // Votes of everyone else, only when SEC's numbers fit together.
  const rest = r.valid !== null && r.votes !== null && r.ruVotes !== null && !bad('rv') && r.valid - r.votes - r.ruVotes >= 0 ? r.valid - r.votes - r.ruVotes : null;
  const restName = r.candidates === 2 ? (rest === r.nota ? t.nota : t.rest) : t.oth((r.candidates || 2) - 2);
  const scale = r.valid || r.votes || 1;
  const bars: [string, string, number, string][] =
    r.flag === 1 || r.votes === null
      ? []
      : [
          [r.winner, t.winner, r.votes, 'var(--ok)'],
          ...(r.ruVotes !== null ? [[r.runnerUp, t.ru, r.ruVotes, '#94A3B8'] as [string, string, number, string]] : []),
          ...(rest ? [[restName, '', rest, '#CBD5E1'] as [string, string, number, string]] : []),
        ];
  const turnout = r.electors && r.polled !== null && !bad('pe') ? (r.polled / r.electors) * 100 : null;
  const facts = (
    [
      [t.to, turnout !== null ? `${turnout.toFixed(2)}%` : null],
      [t.list, r.electors !== null ? num(r.electors) : null],
      [t.cast, r.polled !== null ? num(r.polled) : null],
      [t.rej, r.rejected !== null ? num(r.rejected) : null],
      [t.nota, r.nota !== null && !bad('sum') ? num(r.nota) : null],
      [t.cand, r.candidates !== null ? num(r.candidates) : null],
    ] as [string, string | null][]
  ).filter((f) => f[1] !== null);
  const serious = r.bad.filter((k) => t.badR[k]);
  const url = pageUrl(`/seat/${r.slug}`);
  const pdf = safeHttpUrl(r.pdf, true);
  const p = r.previous;
  const prevPdf = p ? safeHttpUrl(p.pdf, true) : null;
  const said = {
    lang,
    place: r.gp,
    year: summary.year,
    village: true,
    unopposed: r.flag === 1,
    who: r.winner,
    party: '',
    votes: r.flag === 1 ? null : r.votes,
    share: r.votes !== null && r.valid ? (r.votes / r.valid) * 100 : null,
    margin: r.margin,
    ru: r.flag !== 1 && r.margin !== null && r.runnerUp ? { name: r.runnerUp, party: '' } : null,
    cast: bad('pe') ? null : r.polled,
    voters: r.electors,
  };

  return (
    <div className={`ip ${go ? 'go' : ''}`}>
      <section className="head">
        <div className="wrap">
          <Crumbs
            items={[
              { label: t.india, to: '/' },
              { label: t.crumb, to: '/panchayat' },
              { label: stN, to: `/panchayat/${state}` },
              { label: dN, to: `/panchayat/${state}/${districtSlug}` },
              { label: r.gp },
            ]}
          />
          <p className="kick">{t.kick(r.block, dN)}</p>
          <h1>{r.gp}</h1>
          {closeFight(said) && (
            <div className="tags">
              <span className="tag hot" title={CLOSE_FIGHT[lang].tip}>
                <IconBolt size={16} aria-hidden="true" />
                {CLOSE_FIGHT[lang].tag}
              </span>
            </div>
          )}
        </div>
      </section>

      <div className="wrap">
        <section className="card who">
          <p className="lsub">
            <b>{t.head}</b>
            <span className="era">
              <IconCalendar size={15} aria-hidden="true" />
              {t.el(summary.year)}
            </span>
          </p>
          <div className="lres">
            <div>
              <div className="winr">
                <span className="av lv" aria-hidden="true">
                  {initials(r.winner)}
                </span>
                <div>
                  <small>{t.winner}</small>
                  <h2 className="wn">{r.winner}</h2>
                  {r.margin === 0 && r.votes !== null ? (
                    <p className="wby">
                      <IconBolt size={18} aria-hidden="true" /> {t.tie(r.votes, r.winner)}
                    </p>
                  ) : (
                    <p className={`wby ${r.margin === null && r.flag !== 1 ? 'mut' : ''}`}>
                      {r.margin !== null && r.margin <= CLOSE && <IconBolt size={18} aria-hidden="true" />} {marginLine(r, lang)}
                      {r.margin !== null && r.valid ? <span> · {t.byP(((r.margin / r.valid) * 100).toFixed(1))}</span> : null}
                    </p>
                  )}
                </div>
              </div>
              {bars.length > 0 && (
                <ul className="vb">
                  {bars.map(([name, role, v, c], i) => (
                    <li key={i}>
                      <span className="vn">
                        {name}
                        {role && <small>{role}</small>}
                      </span>
                      <span className="vv">
                        {num(v)}
                        <small>{share(v)}</small>
                      </span>
                      <span className="tr" aria-hidden="true">
                        <i style={{ ['--w' as string]: `${((v / scale) * 100).toFixed(2)}%`, ['--c' as string]: c, ['--d' as string]: `${i * 90}ms` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              {facts.length > 0 && (
                <dl className="ldl">
                  {facts.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {turnout !== null && <p className="fine">{t.toN}</p>}
              <div className="whyb" style={{ ['--c' as string]: r.women ? '#BE185D' : '#526176' }}>
                {r.women ? <IconWoman size={22} aria-hidden="true" /> : <IconUsersGroup size={22} aria-hidden="true" />}
                <div>
                  <b>
                    {t.could}: {seatFor(r, state, lang)}
                  </b>
                  <span>{seatRule(r, state, lang)}</span>
                </div>
              </div>
            </div>
          </div>
          {serious.length > 0 && (
            <p className="oran">
              <IconAlertTriangle size={19} aria-hidden="true" />
              <span>
                {t.badT}: {serious.map((k) => t.badR[k]).join('; ')}. {t.badE}
              </span>
            </p>
          )}
          {bad('sum') && <p className="fine">{t.notaOff}</p>}
          {E.note && (
            <p className="oran">
              <IconAlertTriangle size={19} aria-hidden="true" />
              <span>{E.note[lang]}</span>
            </p>
          )}
          {E.names && <p className="fine">{E.names[lang]}</p>}
          <div style={{ marginTop: 16 }}>
            <ShareRow message={t.share(r.gp, dN, stN, r.winner, r, summary.year, url)} url={url}>
              <ResultPicture
                file={`chunavplus-${r.slug}.png`}
                text={t.share(r.gp, dN, stN, r.winner, r, summary.year, url)}
                alt={`${r.gp}: ${r.winner}`}
                facts={{
                  lang,
                  kicker: t.picK(summary.year),
                  seat: r.gp,
                  place: t.picP(r.block, dN, stN),
                  won: lang === 'hi' ? 'जीत' : 'won',
                  winner: r.winner,
                  party: '',
                  colour: '#0E7A57',
                  by: r.flag === 1 || r.margin !== null ? (r.margin === 0 ? t.picTie : t.picBy(r.flag === 1 ? null : r.margin)) : '',
                  bars: r.flag !== 1 && r.margin !== null && r.votes !== null && r.ruVotes !== null ? [{ name: r.winner, votes: r.votes }, { name: r.runnerUp, votes: r.ruVotes }] : [],
                  note: closeFight(said) ? t.picClose(((r.margin! / said.cast!) * 100).toFixed(1)) : '',
                  source: E.source[lang],
                }}
              />
              {pdf && (
                <a className="btn" href={pdf} target="_blank" rel="noopener noreferrer">
                  <IconFileTypePdf size={20} aria-hidden="true" />
                  {t.pdf}
                </a>
              )}
            </ShareRow>
          </div>
        </section>

        {state === 'rajasthan' && (
          <section className="sec">
            <h2>{p ? t.prev(electionOf(p.when, p.year, lang === 'hi')) : t.prev(lang === 'hi' ? '2020–22' : '2020–22')}</h2>
            {p ? (
              <div className="prevb">
                <span className="av sm" aria-hidden="true">
                  {initials(p.winner)}
                </span>
                <div>
                  <b>{p.winner}</b>
                  <div className="fts">
                    <span className="f">{marginLine({ margin: p.margin, flag: p.unopposed ? 1 : p.margin === null ? 3 : 0 }, lang)}</span>
                    <span className={`f ${p.women ? 'wob' : ''}`}>{seatFor(p, state, lang)}</span>
                  </div>
                  {(p.gp !== r.gp || p.district !== r.district) && (
                    <p>
                      {p.gp !== r.gp ? t.prevN(p.gp) : ''} {p.district !== r.district ? t.prevD(districtName(p.district, lang)) : ''}
                    </p>
                  )}
                  {prevPdf && (
                    <a className="doc" href={prevPdf} target="_blank" rel="noopener noreferrer">
                      <IconFileTypePdf size={19} aria-hidden="true" />
                      {t.pdf}
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <p className="sub">{t.prevNo}</p>
            )}
          </section>
        )}

        <section className="sec">
          <h2>{near!.block ? t.sib(r.block) : t.sibD(dN)}</h2>
          <ul className="plist" style={{ marginTop: 14 }}>
            {near!.rows.map((y) => (
              <LocalCard key={y.slug} r={y} state={state} lang={lang} />
            ))}
          </ul>
          <div className="share" style={{ marginTop: 12 }}>
            <Link className="btn" to={`/panchayat/${state}/${districtSlug}`}>
              <IconList size={20} aria-hidden="true" />
              {t.all(dN)} →
            </Link>
          </div>
        </section>

        <section className="sec">
          <h2>{t.nets}</h2>
          <p className="sub">{t.netsS}</p>
          <div className="share">
            <Link className="btn" to={`/vidhayak/${state}`}>
              <IconBuildingBank size={20} aria-hidden="true" />
              {t.mlas(stN)} →
            </Link>
            <Link className="btn" to={`/sansad/${state}`}>
              <IconBuildingMonument size={20} aria-hidden="true" />
              {t.mps(stN)} →
            </Link>
          </div>
        </section>

        <Questions list={resultQuestions(said)} />

        <div style={{ marginTop: 28 }}>
          <SourceLine name={E.source[lang]} href={E.href} checked={lang === 'hi' ? summary.checked.replace('Dec', 'दिसंबर') : summary.checked} />
        </div>
      </div>
    </div>
  );
};
