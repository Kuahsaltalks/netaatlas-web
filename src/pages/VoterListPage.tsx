// How to check your name in the voter list of a state that votes in 2027: /voter-list/uttar-pradesh, and /voter-list for all five.
// Sentences: src/lib/words27.js (shared with the page files). Dates: public/data/elections-2027.json.
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { IconChevronRight, IconExternalLink, IconListDetails, IconMap2 } from '@tabler/icons-react';
import { Crumbs, MoreLink, PageMessage, ShareRow, SourceLine, usePageTitle } from '../components/InnerParts';
import { PageMissing } from '../components/PageMissing';
import { useApp } from '../context/AppContext';
import { STATE_NAMES_HI, stateName } from '../data/stateNamesHi';
import { todayIso } from '../lib/seatContext';
import { pageUrl } from '../lib/seats';
import { ROLL_LINKS, rollHead, rollIndexHead, rollSections } from '../lib/pages27';
import { VOTING_2027, dateText, type Facts27 } from '../lib/words27';
import { loadFacts27 } from '../services/dataLoader';
import './inner.css';

const nameOf = (slug: string) => Object.keys(STATE_NAMES_HI).find((n) => n.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-') === slug) || slug;

const T = {
  en: {
    home: 'Home',
    list: 'Voter list 2027',
    final: 'Final list',
    kick: (s: string) => `${s} · Vidhan Sabha election 2027`,
    start: 'Search your name now',
    pick: 'Pick your state',
    last: 'Last date for claims',
    msg: (h: string, u: string) => `${h}: is your name on it? How to check in two minutes: ${u}`,
    el: (s: string) => `${s} election 2027`,
    other: 'Voter lists of the other states',
    src: 'Election Commission of India',
    news: 'News',
    loading: 'Loading…',
    err: 'The page could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  hi: {
    home: 'होम',
    list: 'वोटर लिस्ट 2027',
    final: 'फ़ाइनल लिस्ट',
    kick: (s: string) => `${s} · विधानसभा चुनाव 2027`,
    start: 'अभी अपना नाम खोजें',
    pick: 'अपना राज्य चुनें',
    last: 'दावों की आख़िरी तारीख',
    msg: (h: string, u: string) => `${h}: क्या आपका नाम है? दो मिनट में ऐसे देखें: ${u}`,
    el: (s: string) => `${s} चुनाव 2027`,
    other: 'दूसरे राज्यों की वोटर लिस्ट',
    src: 'भारत निर्वाचन आयोग',
    news: 'ख़बरें',
    loading: 'लोड हो रहा है…',
    err: 'पेज लोड नहीं हो सका',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
  },
};

export const VoterListPage: React.FC = () => {
  const { state } = useParams<{ state: string }>();
  if (state && !VOTING_2027.includes(state)) return <PageMissing />;
  return <VoterList key={state || 'all'} slug={state || null} />;
};

const VoterList: React.FC<{ slug: string | null }> = ({ slug }) => {
  const { lang } = useApp();
  const t = T[lang];
  const [file, setFile] = useState<Facts27 | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    loadFacts27()
      .then(setFile)
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const s = file && slug ? file.states[slug] : null;
  const st = slug ? stateName(nameOf(slug), lang) : '';
  const short = s ? (lang === 'hi' ? s.shortHi : s.short) : '';
  const head = s && slug ? rollHead({ lang, slug, st, short, s }) : rollIndexHead(lang);
  usePageTitle(file ? head.title : null);
  const date = (iso: string, y = true) => dateText(iso, lang, y);

  if (failed)
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button type="button" className="btn" onClick={load}>
          {t.retry}
        </button>
      </PageMessage>
    );
  if (!file)
    return (
      <div className="ip">
        <div className="miss" role="status">
          {t.loading}
        </div>
      </div>
    );

  const others = VOTING_2027.filter((x) => x !== slug);
  const url = pageUrl(slug ? `/voter-list/${slug}` : '/voter-list');
  const search = (
    <a className="btn go27" href={ROLL_LINKS.search} target="_blank" rel="noopener noreferrer">
      {t.start}
      <IconExternalLink size={19} aria-hidden="true" />
    </a>
  );

  return (
    <div className="ip go">
      <section className="head lst">
        <div className="wrap">
          <Crumbs items={[{ label: t.home, to: '/' }, ...(slug ? [{ label: t.list, to: '/voter-list' }, { label: st }] : [{ label: t.list }])]} />
          {slug && <p className="kick">{t.kick(st)}</p>}
          <h1>{head.h1}</h1>
          <p className="hsub">{head.desc}</p>
        </div>
      </section>
      <div className="wrap">
        {s && slug ? (
          <>
            <section className="card who roll0">
              <div>
                <p>{t.final}</p>
                <b>{date(s.roll.final)}</b>
              </div>
              {search}
              <ShareRow message={t.msg(head.h1, url)} url={url} />
            </section>
            {rollSections({ lang, st, short, s, today: todayIso() }).map((x) => (
              <section className="sec roll" id={x.id} key={x.id}>
                <h2>{x.h}</h2>
                {x.id !== 'forms' && x.p?.map((p) => <p key={p}>{p}</p>)}
                {x.steps && (
                  <ol className="stp">
                    {x.steps.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ol>
                )}
                {x.rows && (
                  <dl className="rwl">
                    {x.rows.map(([a, b]) => (
                      <div key={a}>
                        <dt>{a}</dt>
                        <dd>{b}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {x.id === 'forms' && x.p?.map((p) => <p key={p}>{p}</p>)}
                {x.links && (
                  <div className="docs">
                    {x.links.map(([label, href]) => (
                      <a key={href} className="doc" href={href} target="_blank" rel="noopener noreferrer">
                        {label}
                        <IconExternalLink size={17} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </>
        ) : (
          <section className="card who">
            <h2 className="t">{t.pick}</h2>
            <div className="cl4" style={{ marginTop: 16 }}>
              {VOTING_2027.map((x) => (
                <Link key={x} className="lk" to={`/voter-list/${x}`}>
                  <span className="lt">
                    <b>{stateName(nameOf(x), lang)}</b>
                    <small>
                      {t.final}: {date(file.states[x].roll.final)}
                    </small>
                  </span>
                  <IconChevronRight size={18} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="sec">
          {slug && <h2>{t.other}</h2>}
          <div className="cl4" style={{ marginTop: 14 }}>
            {slug && <MoreLink to={`/elections/${slug}-2027`} icon={IconListDetails} label={t.el(short)} />}
            {slug
              ? others.map((x) => <MoreLink key={x} to={`/voter-list/${x}`} icon={IconMap2} label={stateName(nameOf(x), lang)} />)
              : VOTING_2027.map((x) => <MoreLink key={x} to={`/elections/${x}-2027`} icon={IconListDetails} label={t.el(lang === 'hi' ? file.states[x].shortHi : file.states[x].short)} />)}
          </div>
        </section>
        <div style={{ marginTop: 28 }}>
          <SourceLine name={t.src} href={ROLL_LINKS.forms} checked={date(file.checked)}>
            {s && (
              <>
                {' · '}
                {t.news}:{' '}
                {s.news.map((u, i) => (
                  <React.Fragment key={u}>
                    {i > 0 && ', '}
                    <a href={u} target="_blank" rel="noopener noreferrer">
                      {new URL(u).hostname.replace(/^www\./, '')}
                    </a>
                  </React.Fragment>
                ))}
              </>
            )}
          </SourceLine>
        </div>
      </div>
    </div>
  );
};
