// The parts of an assembly seat's permanent page that come on top of the result: the next election, the seat in plain words,
// older results and five questions. The sentences are in src/lib/words27.js, shared with the page files.
import React from 'react';
import { Link } from 'react-router-dom';
import { IconCalendarEvent, IconChevronRight, IconListCheck, IconListDetails } from '@tabler/icons-react';
import { partyColour, partyShort } from '../data/party';
import { PAGE_LANG, type Language } from '../lib/lang';
import { isNota, num, partyLine, pct1, rankCandidates } from '../lib/seats';
import { dateText, nextLines, plainLines, seatQuestions, type Question, type SeatContext } from '../lib/words27';
import type { RealSeatRecord } from '../services/dataLoader';
import { PartySymbol } from './PartyBadge';

const T = {
  en: {
    next27: 'Next election: 2027',
    next: 'Next election',
    dates: 'Dates',
    notYet: 'Not announced yet',
    last: 'Last time',
    phase: (p: number, n: number) => (n > 1 ? `Phase ${p} of ${n}` : 'One day for the whole state'),
    votes: 'This seat votes',
    list: 'New voter list',
    all: (s: string) => `All about the ${s} election 2027`,
    roll: 'Check your name in the voter list',
    named: 'Named for 2027 so far',
    on: (d: string) => `named ${d}`,
    checked: (d: string) => `Checked ${d}. Names come from party lists and news reports.`,
    plain: 'This seat in plain words',
    qa: 'Questions people ask',
    old: (y: string, bye: boolean) => `${y} ${bye ? 'by-election' : 'general election'}: full result`,
    oldS: (who: string, p: string, m: string) => `${who} (${p}) ${m}`,
    won: (m: number | null) => (m ? `won by ${num(m)} ${m === 1 ? 'vote' : 'votes'}` : 'won'),
    nota: 'None of the above (NOTA)',
  },
  hi: {
    next27: 'अगला चुनाव: 2027',
    next: 'अगला चुनाव',
    dates: 'तारीख',
    notYet: 'अभी घोषित नहीं',
    last: 'पिछली बार',
    phase: (p: number, n: number) => (n > 1 ? `चरण ${p}, कुल ${n}` : 'पूरे राज्य में एक ही दिन'),
    votes: 'इस सीट पर वोटिंग',
    list: 'नई वोटर लिस्ट',
    all: (s: string) => `${s} चुनाव 2027 की पूरी जानकारी`,
    roll: 'वोटर लिस्ट में अपना नाम देखें',
    named: '2027 के लिए अब तक घोषित नाम',
    on: (d: string) => `घोषणा ${d}`,
    checked: (d: string) => `जाँचा गया ${d}। नाम पार्टियों की सूची और ख़बरों से लिए गए हैं।`,
    plain: 'यह सीट, आसान शब्दों में',
    qa: 'लोग ये भी पूछते हैं',
    old: (y: string, bye: boolean) => `${y} ${bye ? 'उपचुनाव' : 'आम चुनाव'}: पूरा नतीजा`,
    oldS: (who: string, p: string, m: string) => `${who} (${p}), ${m}`,
    won: (m: number | null) => (m ? `${num(m)} वोट से जीत` : 'जीत'),
    nota: 'इनमें से कोई नहीं (नोटा)',
  },
};

/** 2027 states get dates, last time's voting day and the names so far. Other states: when the present term ends. */
export const NextVote: React.FC<{ c: SeatContext; stateSlug: string }> = ({ c, stateSlug }) => {
  const t = T[c.lang];
  const v = c.vote;
  const short = (code: string) => partyShort(code, c.lang);
  const lines = nextLines(c, short);
  const d = (iso: string, y = true) => dateText(iso, c.lang, y);
  if (!v) {
    return (
      <section className="card nextv slim" id="next">
        <IconCalendarEvent size={24} aria-hidden="true" />
        <p>
          <b>{t.next}.</b> {lines[0]}
        </p>
      </section>
    );
  }
  return (
    <section className="card nextv" id="next">
      <div className="nvh">
        <h2 className="t">{t.next27}</h2>
        <p>{lines[0]}</p>
      </div>
      <dl className="nvf">
        <div className="hot">
          <dt>{v.next ? t.votes : t.dates}</dt>
          <dd>{v.next ? d(v.next.date) : t.notYet}</dd>
          {v.next && <small>{t.phase(v.next.phase, v.next.phases)}</small>}
        </div>
        {v.last && (
          <div>
            <dt>{t.last}</dt>
            <dd>{d(v.last.date)}</dd>
            <small>{t.phase(v.last.phase, v.last.phases)}</small>
          </div>
        )}
        <div>
          <dt>{t.list}</dt>
          <dd>{d(v.roll.final)}</dd>
        </div>
      </dl>
      {v.named.length > 0 ? (
        <div className="nvn">
          <h3>{t.named}</h3>
          <ul>
            {v.named.map((x) => (
              <li key={`${x.party}-${x.name}`}>
                <PartySymbol code={x.party} size={34} />
                <span>
                  <b>{x.name}</b>
                  <small>
                    {partyLine(x.party, c.lang).main} ·{' '}
                    <a href={x.source} target="_blank" rel="noopener noreferrer">
                      {t.on(d(x.on))}
                    </a>
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="nvx">{lines[lines.length - 1]}</p>
      )}
      <div className="nvl">
        <Link className="btn" to={`/elections/${stateSlug}-2027`}>
          <IconListDetails size={20} aria-hidden="true" />
          {t.all(v.short)}
        </Link>
        <Link className="btn" to={`/voter-list/${stateSlug}`}>
          <IconListCheck size={20} aria-hidden="true" />
          {t.roll}
        </Link>
      </div>
      <p className="fine">{t.checked(d(v.checked))}</p>
    </section>
  );
};

/** One question under the other, always open: people can read them all, and so can a search engine. */
export const Questions: React.FC<{ list: Question[]; title?: string; rollTo?: string }> = ({ list, title = T[PAGE_LANG].qa, rollTo }) => (
  <section className="sec qas" id="questions">
    <h2>{title}</h2>
    <div className="qag">
      {list.map((x) => (
        <div key={x.q}>
          <h3>{x.q}</h3>
          <p>
            {x.a}
            {x.list && rollTo && (
              <>
                {' '}
                <Link to={rollTo}>{PAGE_LANG === 'hi' ? 'पूरा तरीका' : 'Step by step'}</Link>
              </>
            )}
          </p>
        </div>
      ))}
    </div>
  </section>
);

export const SeatWords: React.FC<{ c: SeatContext; stateSlug: string }> = ({ c, stateSlug }) => {
  const t = T[c.lang];
  return (
    <>
      <section className="sec plain" id="about-seat">
        <h2>{t.plain}</h2>
        <p>{plainLines(c, (code) => partyShort(code, c.lang)).join(' ')}</p>
      </section>
      <Questions list={seatQuestions(c, (code) => partyShort(code, c.lang))} rollTo={`/voter-list/${stateSlug}`} />
    </>
  );
};

/** An earlier result of the same seat, closed until someone wants it. */
export const OldResult: React.FC<{ r: RealSeatRecord; lang: Language }> = ({ r, lang }) => {
  const t = T[lang];
  const { real, nota } = rankCandidates(r);
  const w = real[0];
  return (
    <details className="card oldr" id={`r${r.year}${r.isByElection ? 'b' : ''}`}>
      <summary>
        <PartySymbol code={w.party} size={34} />
        <span>
          <b>{t.old(r.year, Boolean(r.isByElection))}</b>
          <small>{t.oldS(w.name, partyShort(w.party, lang), t.won(r.marginNum))}</small>
        </span>
        <IconChevronRight size={20} aria-hidden="true" />
      </summary>
      <ol>
        {[...real, ...nota].map((c, i) => (
          <li key={`${i}-${c.name}`} style={{ ['--c' as string]: isNota(c) ? '#A8A29E' : partyColour(c.party, c.partyColor) }}>
            <span className="no">{isNota(c) ? '' : i + 1}</span>
            <span className="nm">
              <b>{isNota(c) ? t.nota : c.name}</b>
              {!isNota(c) && <small>{partyLine(c.party, lang).main}</small>}
            </span>
            <span className="vt">
              {c.votesNum !== null ? num(c.votesNum) : '—'}
              {c.share !== null && <small>{pct1(c.share)}%</small>}
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
};
