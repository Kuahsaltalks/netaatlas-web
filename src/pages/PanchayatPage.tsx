// Sarpanch results of a state or district (phase 2, SP-G1 to SP-G6): /panchayat, /panchayat/<state>, /panchayat/<state>/<district>.
import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  IconAlertTriangle,
  IconArrowsExchange,
  IconBolt,
  IconBrandWhatsapp,
  IconBuildingCommunity,
  IconCalendar,
  IconChevronDown,
  IconChevronRight,
  IconMapPin,
  IconUserCheck,
  IconUsersGroup,
  IconWoman,
} from '@tabler/icons-react';
import { Crumbs, PageMessage, SourceLine, useGo, usePageTitle } from '../components/InnerParts';
import { BandSearch, MoreButton, PAGE_SIZE, RemoveChip, Select, Tile, useListView } from '../components/PeopleList';
import { useApp } from '../context/AppContext';
import { districtName } from '../data/localNamesHi';
import { ELECTION, groupName, marginLine, seatFor } from '../data/localWords';
import { PANCHAYAT_GUIDE } from '../data/panchayatGuide';
import { stateName } from '../data/stateNamesHi';
import type { Language } from '../lib/lang';
import { initials, num, pageUrl } from '../lib/seats';
import {
  CLOSE,
  GROUPS,
  LOCAL_SORTS,
  LOCAL_STATES,
  fromShort,
  loadLocalDistrict,
  loadLocalIndex,
  loadLocalSummary,
  searchLocal,
  type LocalRow,
  type LocalState,
  type LocalSummary,
} from '../services/panchayat';
import './inner.css';

const T = {
  en: {
    india: 'India',
    crumb: 'Sarpanch',
    kick: (s: number, n: number) => `${s} states · ${num(n)} gram panchayats`,
    h1: 'Sarpanch election results',
    ph: 'Panchayat, block, district or name',
    who: (s: string) => `Sarpanch seats in ${s}`,
    noParty: 'Sarpanch polls have no party symbols, so no party is shown.',
    res: 'Sarpanch results',
    inD: (n: number) => `in ${n} districts`,
    wait: (n: number) => `${n} not published yet`,
    uo: 'Won unopposed',
    noUo: 'Not in our data yet',
    close: `Won by ${CLOSE} votes or fewer`,
    closeC: 'Close wins',
    ties: (n: number) => `${n} tie${n === 1 ? '' : 's'}`,
    women: 'Seats reserved for women',
    could: 'Who could stand',
    couldS: 'Each seat is reserved for a group, or open to all.',
    any: 'Anyone in the group',
    wOnly: 'Women only',
    rowS: (a: number, w: number) => `${num(a)} anyone · ${num(w)} women`,
    dist: 'Most gram panchayats',
    distS: (n: number) => `Top 6 of ${n} districts. Tap one to see its results.`,
    dL: 'District',
    allD: 'All districts',
    bL: 'Block',
    allB: 'All blocks',
    sL: 'Sort',
    sorts: { place: 'District and block', close: 'Closest win', big: 'Biggest win' } as Record<string, string>,
    cnt: (a: number, b: number) => (
      <>
        <b>{num(b)}</b> result{b === 1 ? '' : 's'}
        {a < b ? ` · showing ${num(a)}` : ''}
      </>
    ),
    none: 'No gram panchayat matches. Check the spelling, or remove a filter.',
    found: (n: number, s: string) => `${num(n)} found in ${s}`,
    share: 'Share this list',
    blk: (b: string) => `${b} block`,
    lbl: { all: 'Sarpanch results', w: 'Seats reserved for women', cl: `Won by ${CLOSE} votes or fewer` },
    looking: 'Looking through all results…',
    guide: 'Good to know',
    links: 'Official websites',
    title: 'Sarpanch election results: Rajasthan and Telangana | Chunav Plus',
    titleS: (s: string, y: number, n: number) => `Sarpanch election results ${y}, ${s}: ${num(n)} gram panchayats | Chunav Plus`,
    loading: 'Loading the results…',
    err: 'The results could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  hi: {
    india: 'भारत',
    crumb: 'सरपंच',
    kick: (s: number, n: number) => `${s} राज्य · ${num(n)} ग्राम पंचायतें`,
    h1: 'सरपंच चुनाव के नतीजे',
    ph: 'पंचायत, ब्लॉक, ज़िला या नाम',
    who: (s: string) => `${s} में सरपंच की सीटें`,
    noParty: 'सरपंच चुनाव पार्टी चिह्न के बिना होते हैं, इसलिए कोई पार्टी नहीं दिखाई गई।',
    res: 'सरपंच नतीजे',
    inD: (n: number) => `${n} ज़िलों में`,
    wait: (n: number) => `${n} के नतीजे अभी प्रकाशित नहीं`,
    uo: 'निर्विरोध जीते',
    noUo: 'अभी हमारे डेटा में नहीं',
    close: `${CLOSE} या कम वोट से जीत`,
    closeC: 'करीबी जीत',
    ties: (n: number) => `${n} टाई`,
    women: 'महिलाओं के लिए आरक्षित सीटें',
    could: 'कौन खड़ा हो सकता था',
    couldS: 'हर सीट किसी वर्ग के लिए आरक्षित है, या सबके लिए खुली।',
    any: 'वर्ग का कोई भी',
    wOnly: 'सिर्फ़ महिलाएँ',
    rowS: (a: number, w: number) => `${num(a)} कोई भी · ${num(w)} महिलाएँ`,
    dist: 'सबसे ज़्यादा ग्राम पंचायतें',
    distS: (n: number) => `${n} ज़िलों में से ऊपर के 6। किसी पर टैप करें, उसके नतीजे दिखेंगे।`,
    dL: 'ज़िला',
    allD: 'सभी ज़िले',
    bL: 'ब्लॉक',
    allB: 'सभी ब्लॉक',
    sL: 'क्रम',
    sorts: { place: 'ज़िला और ब्लॉक', close: 'सबसे करीबी जीत', big: 'सबसे बड़ी जीत' } as Record<string, string>,
    cnt: (a: number, b: number) => (
      <>
        <b>{num(b)}</b> {b === 1 ? 'नतीजा' : 'नतीजे'}
        {a < b ? ` · ${num(a)} दिखा रहे` : ''}
      </>
    ),
    none: 'कोई ग्राम पंचायत नहीं मिली। स्पेलिंग जाँचें या कोई फ़िल्टर हटाएँ।',
    found: (n: number, s: string) => `${s} में ${num(n)} मिले`,
    share: 'यह सूची भेजें',
    blk: (b: string) => `${b} ब्लॉक`,
    lbl: { all: 'सरपंच नतीजे', w: 'महिलाओं के लिए आरक्षित सीटें', cl: `${CLOSE} या कम वोट से जीत` },
    looking: 'सभी नतीजों में खोज रहे हैं…',
    guide: 'जानने लायक',
    links: 'सरकारी वेबसाइटें',
    title: 'सरपंच चुनाव के नतीजे: राजस्थान और तेलंगाना | Chunav Plus',
    titleS: (s: string, y: number, n: number) => `सरपंच चुनाव नतीजे ${y}, ${s}: ${num(n)} ग्राम पंचायतें | Chunav Plus`,
    loading: 'नतीजे लोड हो रहे हैं…',
    err: 'नतीजे लोड नहीं हो सके',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
  },
};

/** One panchayat in a list. */
export const LocalCard: React.FC<{ r: LocalRow; state: LocalState; lang: Language }> = ({ r, state, lang }) => {
  const hot = r.margin !== null && r.margin <= CLOSE;
  return (
    <li>
      <Link className="gc" to={`/seat/${r.slug}`}>
        <span className="av sm lv" aria-hidden="true">
          {initials(r.winner)}
        </span>
        <span className="pn1">
          <b>{r.gp}</b>
          <small>
            {T[lang].blk(r.block)} · {districtName(r.district, lang)}
          </small>
          <span className="wi">{r.winner}</span>
          <span className="fts">
            <span className={`f ${hot ? 'warnb' : ''}`}>
              {hot && <IconBolt size={14} aria-hidden="true" />}
              {marginLine(r, lang)}
            </span>
            <span className={`f ${r.women ? 'wob' : ''}`}>{seatFor(r, state, lang)}</span>
          </span>
        </span>
        <IconChevronRight className="arw2" size={20} aria-hidden="true" />
      </Link>
    </li>
  );
};

export const PanchayatPage: React.FC = () => {
  const { state = '', district = '' } = useParams<{ state: string; district: string }>();
  const [params] = useSearchParams();
  // The earlier address was /panchayat?state=telangana
  const old = params.get('state');
  if (!state && old && (LOCAL_STATES as string[]).includes(old)) return <Navigate to={`/panchayat/${old}`} replace />;
  const st = (state || 'rajasthan') as LocalState;
  if (!LOCAL_STATES.includes(st)) return <Navigate to="/panchayat" replace />;
  return <Hub state={st} district={district} main={!state} />;
};

const Hub: React.FC<{ state: LocalState; district: string; main: boolean }> = ({ state, district, main }) => {
  const { lang } = useApp();
  const t = T[lang];
  const navigate = useNavigate();
  const [all, setAll] = useState<Record<LocalState, LocalSummary> | null>(null);
  const [failed, setFailed] = useState(0);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let on = true;
    Promise.all(LOCAL_STATES.map(loadLocalSummary))
      .then(([rajasthan, telangana]) => on && setAll({ rajasthan, telangana }))
      .catch(() => on && setFailed((n) => n + 1));
    return () => {
      on = false;
    };
  }, [tries]);

  const s = all?.[state] || null;
  const d = s?.districts.find((x) => x.slug === district) || null;
  const view = useListView(
    {
      b: (v) => Boolean(d?.blocks.some(([b]) => b === v)),
      c: (v) => (GROUPS as string[]).includes(v),
      w: (v) => v === '1',
      cl: (v) => v === '1' && Boolean(s?.votes),
      sort: (v) => v !== 'place' && Object.hasOwn(LOCAL_SORTS, v) && Boolean(s?.votes),
      q: (v) => v.length <= 80,
    },
    s !== null
  );
  const block = view.get('b');
  const group = view.get('c');
  const women = view.get('w') === '1';
  const close = view.get('cl') === '1';
  // Closest first while the "close wins" box is on.
  const sort = view.get('sort') || (close ? 'close' : 'place');
  const q = view.get('q');

  // The first 20 come with the summary. A district has its own file. Everything else needs the full list of the state.
  const simple = !q && !group && !women && !close && sort === 'place' && view.shown <= PAGE_SIZE;
  const need = !s ? '' : d && !q ? `d:${state}/${d.slug}` : simple && !district ? `f:${state}` : `i:${state}`;
  const [loaded, setLoaded] = useState<{ key: string; rows: LocalRow[] } | null>(null);
  useEffect(() => {
    if (!need || !s) return;
    let on = true;
    const put = (rows: LocalRow[]) => on && setLoaded({ key: need, rows });
    if (need.startsWith('f:')) put(fromShort(s, s.first));
    else (need.startsWith('d:') ? loadLocalDistrict(state, d!.slug) : loadLocalIndex(state)).then(put).catch(() => on && setFailed((n) => n + 1));
    return () => {
      on = false;
    };
  }, [need, s, d, state]);

  const wide = useMemo(() => {
    if (!loaded || loaded.key !== need) return null;
    let xs = loaded.rows;
    if (group) xs = xs.filter((r) => r.group === group);
    if (women) xs = xs.filter((r) => r.women);
    if (close) xs = xs.filter((r) => r.margin !== null && r.margin <= CLOSE);
    if (q) xs = searchLocal(xs, q);
    return xs;
  }, [loaded, need, group, women, close, q]);
  const list = useMemo(() => {
    if (!wide) return null;
    let xs = wide;
    if (d) xs = xs.filter((r) => r.district === d.name);
    if (block) xs = xs.filter((r) => r.block === block);
    return [...xs].sort(LOCAL_SORTS[sort]);
  }, [wide, d, block, sort]);

  // Nothing here, but the other state has it: offer to switch.
  const other = LOCAL_STATES.find((x) => x !== state)!;
  const [elsewhere, setElsewhere] = useState<{ q: string; n: number } | null>(null);
  const empty = Boolean(q && list && !list.length);
  useEffect(() => {
    if (!empty) return;
    let on = true;
    loadLocalIndex(other)
      .then((rows) => on && setElsewhere({ q, n: searchLocal(rows, q).length }))
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [empty, other, q]);

  const stN = stateName(s?.state || '', lang);
  const dN = d ? districtName(d.name, lang) : '';
  const go = useGo(s ? state : null);
  usePageTitle(s ? (main ? t.title : t.titleS(dN ? (lang === 'hi' ? `${dN}, ${stN}` : `${dN}, ${stN}`) : stN, s.year, d ? d.n : s.n)) : null);

  if (failed && (!s || !loaded)) {
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setFailed(0);
            setTries((n) => n + 1);
          }}
        >
          {t.retry}
        </button>
      </PageMessage>
    );
  }
  if (!s || !all) {
    return (
      <div className="ip">
        <section className="head lst">
          <div className="wrap">
            <Crumbs items={[{ label: t.india, to: '/' }, { label: t.crumb }]} />
            <p className="kick">{t.loading}</p>
            <h1>{t.h1}</h1>
          </div>
        </section>
      </div>
    );
  }
  if (district && !d) return <Navigate to={`/panchayat/${state}`} replace />;

  const E = ELECTION[state];
  const keep = () => {
    const p = new URLSearchParams();
    for (const k of ['c', 'w', 'cl', 'sort', 'q']) if (view.get(k)) p.set(k, view.get(k));
    return p.toString() ? `?${p}` : '';
  };
  const goDistrict = (slug: string) => navigate(`/panchayat/${state}${slug ? `/${slug}` : ''}${keep()}`, { preventScrollReset: true });
  const maxG = Math.max(...GROUPS.map((g) => s.cat[g][0] + s.cat[g][1]));
  const topD = [...s.districts].sort((a, b) => b.n - a.n).slice(0, 6);
  const part = list?.slice(0, view.shown) || [];
  const total = simple && !d ? s.n : list?.length || 0;

  const label = [
    women ? t.lbl.w : close ? t.lbl.cl : t.lbl.all,
    stN,
    women && close ? t.closeC : '',
    dN,
    block ? t.blk(block) : '',
    group ? groupName(group as 'gen', state, lang) : '',
    q ? `“${q}”` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const qs = new URLSearchParams(keep().slice(1));
  if (block) qs.set('b', block);
  const url = `${pageUrl(`/panchayat/${state}${d ? `/${d.slug}` : ''}`)}${qs.toString() ? `?${qs}` : ''}`;
  const guide = PANCHAYAT_GUIDE[lang];

  return (
    <div className={`ip ${go ? 'go' : ''}`}>
      {/* G2 */}
      <section className="head lst">
        <div className="wrap">
          <Crumbs
            items={
              d
                ? [{ label: t.india, to: '/' }, { label: t.crumb, to: '/panchayat' }, { label: stN, to: `/panchayat/${state}` }, { label: dN }]
                : main
                  ? [{ label: t.india, to: '/' }, { label: t.crumb }]
                  : [{ label: t.india, to: '/' }, { label: t.crumb, to: '/panchayat' }, { label: stN }]
            }
          />
          <p className="kick">{t.kick(LOCAL_STATES.length, LOCAL_STATES.reduce((a, x) => a + all[x].n, 0))}</p>
          <h1>{t.h1}</h1>
          <BandSearch value={q} label={t.ph} onChange={(v) => view.set({ q: v })} />
        </div>
      </section>

      <div className="wrap">
        {/* G3 */}
        <section className="card who">
          <div className="stabs" role="group" aria-label={LOCAL_STATES.map((x) => stateName(all[x].state, lang)).join(' / ')}>
            {LOCAL_STATES.map((x) => (
              <button key={x} type="button" aria-pressed={x === state} onClick={() => x !== state && navigate(`/panchayat/${x}`, { preventScrollReset: true })}>
                <b>{stateName(all[x].state, lang)}</b>
                <span>{num(all[x].n)}</span>
              </button>
            ))}
          </div>
          <h2 className="t">{t.who(stN)}</h2>
          <p className="sub">
            <span className="era">
              <IconCalendar size={15} aria-hidden="true" />
              {E.era[lang]}
            </span>{' '}
            {t.noParty}
            {E.names ? ` ${E.names[lang]}` : ''}
          </p>
          {E.note && (
            <p className="oran">
              <IconAlertTriangle size={19} aria-hidden="true" />
              <span>{E.note[lang]}</span>
            </p>
          )}
          <div className="lgrid">
            <div className="ltiles">
              <div className="tile flat" style={{ ['--c' as string]: 'var(--sa2)' }}>
                <span className="lab">
                  <IconBuildingCommunity size={19} aria-hidden="true" />
                  {t.res}
                </span>
                <span className="num">
                  <b>{num(s.n)}</b>
                </span>
                <span className="nr">
                  {t.inD(s.districts.length)}
                  {s.waiting.length ? ` · ${t.wait(s.waiting.length)}` : ''}
                </span>
              </div>
              <div className="tile flat" style={{ ['--c' as string]: '#4338CA' }}>
                <span className="lab">
                  <IconUserCheck size={19} aria-hidden="true" />
                  {t.uo}
                </span>
                {s.unopposed !== null ? (
                  <span className="num">
                    <b>{num(s.unopposed)}</b>
                    <span>{Math.round((s.unopposed / s.n) * 100)}%</span>
                  </span>
                ) : (
                  <span className="nr">{t.noUo}</span>
                )}
              </div>
              {s.close !== null && (
                <button
                  className="tile w2"
                  type="button"
                  aria-pressed={close}
                  style={{ ['--c' as string]: '#B45309' }}
                  onClick={() => view.set({ cl: close ? '' : '1', sort: '' })}
                >
                  <span className="lab">
                    <IconBolt size={19} aria-hidden="true" />
                    {t.close}
                  </span>
                  <span className="num">
                    <b>{num(s.close)}</b>
                    <span>
                      {Math.round((s.close / s.n) * 100)}%{s.ties ? ` · ${t.ties(s.ties)}` : ''}
                    </span>
                  </span>
                </button>
              )}
              <div className="w2 wfull">
                <Tile icon={IconWoman} label={t.women} colour="#BE185D" n={s.women} of={s.n} on={women} onClick={() => view.set({ w: women ? '' : '1' })} />
              </div>
            </div>

            {/* G4 */}
            <div className="pty">
              <span className="lab">
                <IconUsersGroup size={19} aria-hidden="true" />
                {t.could}
              </span>
              <p>{t.couldS}</p>
              <ul className="hb">
                {GROUPS.map((g, i) => {
                  const [a, w] = s.cat[g];
                  const name = groupName(g, state, lang);
                  return (
                    <li key={g}>
                      <button
                        type="button"
                        aria-pressed={group === g}
                        aria-label={`${name}: ${t.rowS(a, w)}`}
                        style={{ ['--c' as string]: 'var(--sa2)' }}
                        onClick={() => view.set({ c: group === g ? '' : g })}
                      >
                        <span className="pn2">
                          {name}
                          <small>{t.rowS(a, w)}</small>
                        </span>
                        <span className="n">{num(a + w)}</span>
                        <span className="tr two" aria-hidden="true">
                          <i style={{ ['--w' as string]: `${(((a + w) / maxG) * 100).toFixed(2)}%`, ['--a' as string]: `${((a / (a + w)) * 100).toFixed(2)}%`, ['--d' as string]: `${i * 70}ms` }}>
                            <b />
                            <b />
                          </i>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="keys">
                <span>
                  <i style={{ background: '#526176' }} />
                  {t.any}
                </span>
                <span>
                  <i style={{ background: '#BE185D' }} />
                  {t.wOnly}
                </span>
              </p>
            </div>

            {/* G5 */}
            <div className="pty">
              <span className="lab">
                <IconMapPin size={19} aria-hidden="true" />
                {t.dist}
              </span>
              <p>{t.distS(s.districts.length)}</p>
              <ul className="hb">
                {topD.map((x, i) => (
                  <li key={x.slug}>
                    <button type="button" aria-pressed={x.slug === district} style={{ ['--c' as string]: 'var(--sa)' }} onClick={() => goDistrict(x.slug === district ? '' : x.slug)}>
                      <span className="pn2">{districtName(x.name, lang)}</span>
                      <span className="n">{num(x.n)}</span>
                      <span className="tr" aria-hidden="true">
                        <i style={{ ['--w' as string]: `${((x.n / topD[0].n) * 100).toFixed(2)}%`, ['--d' as string]: `${i * 70}ms` }} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* G6 */}
        <div className="flt">
          <Select
            id="gp-d"
            label={t.dL}
            value={district}
            options={[['', t.allD], ...s.districts.map((x): [string, string] => [x.slug, `${districtName(x.name, lang)} (${num(x.n)})`])]}
            onChange={goDistrict}
          />
          <Select id="gp-b" label={t.bL} value={block} disabled={!d} options={[['', t.allB], ...(d?.blocks || []).map(([b, n]): [string, string] => [b, `${b} (${n})`])]} onChange={(v) => view.set({ b: v })} />
          {s.votes && <Select id="gp-s" label={t.sL} value={sort} options={Object.entries(t.sorts)} onChange={(v) => view.set({ sort: v === 'place' ? '' : v })} />}
        </div>
        <div className="bar2">
          <p className="cnt" aria-live="polite">
            {list ? t.cnt(part.length, total) : t.looking}
          </p>
          <div className="chipsr">
            {women && <RemoveChip label={t.women} onClick={() => view.set({ w: '' })} />}
            {close && <RemoveChip label={t.closeC} onClick={() => view.set({ cl: '', sort: '' })} />}
            {group && <RemoveChip label={groupName(group as 'gen', state, lang)} onClick={() => view.set({ c: '' })} />}
            {q && <RemoveChip label={`“${q}”`} onClick={() => view.set({ q: '' })} />}
          </div>
          <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(`${label}: ${num(total)} — ${url}`)}`} target="_blank" rel="noopener noreferrer">
            <IconBrandWhatsapp size={20} aria-hidden="true" />
            {t.share}
          </a>
        </div>
        <ul className="plist">
          {part.map((r) => (
            <LocalCard key={r.slug} r={r} state={state} lang={lang} />
          ))}
          {list && !part.length && (
            <li className="none">
              {t.none}
              <div className="share" style={{ marginTop: 10 }}>
                {d && wide && wide.length > 0 && (
                  <button className="btn" type="button" onClick={() => goDistrict('')}>
                    <IconMapPin size={20} aria-hidden="true" />
                    {t.found(wide.length, stN)}
                  </button>
                )}
                {q && elsewhere?.q === q && elsewhere.n > 0 && (
                  <button className="btn" type="button" onClick={() => navigate(`/panchayat/${other}?q=${encodeURIComponent(q)}`)}>
                    <IconArrowsExchange size={20} aria-hidden="true" />
                    {t.found(elsewhere.n, stateName(all[other].state, lang))}
                  </button>
                )}
              </div>
            </li>
          )}
        </ul>
        <MoreButton left={total - part.length} onClick={view.showMore} />

        <section className="sec">
          <h2>{t.guide}</h2>
          <p className="sub">{guide.title}</p>
          <div className="gde">
            {guide.parts.map((p) => (
              <details key={p.title}>
                <summary>
                  {p.title}
                  <IconChevronDown size={20} aria-hidden="true" />
                </summary>
                <ul>
                  {p.points.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </details>
            ))}
            <details>
              <summary>
                {t.links}
                <IconChevronDown size={20} aria-hidden="true" />
              </summary>
              <p>{guide.notice}</p>
              <ul>
                {guide.portals.map((p) => (
                  <li key={p.url}>
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      {p.name}
                    </a>
                    {p.desc ? ` — ${p.desc}` : ''}
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </section>

        <div style={{ marginTop: 28 }}>
          <SourceLine name={E.source[lang]} href={E.href} checked={lang === 'hi' ? s.checked.replace('Dec', 'दिसंबर') : s.checked} />
        </div>
      </div>
    </div>
  );
};
