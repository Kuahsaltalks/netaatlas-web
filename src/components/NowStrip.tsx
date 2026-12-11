// Phase 4, P4-7: the strip NOW under the four number boxes. The nearest coming date with a countdown (data/now.json) and the three
// newest changes (who_sits_today.json); scripts/build-home-data.mjs puts both into home.json. Nothing to show: no strip.
import React, { useEffect, useState } from 'react';
import { IconCalendarEvent } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { partyShort } from '../data/party';
import { stateNameOf } from '../data/stateNamesHi';
import { newsLine, shortDate, srcLabel } from '../lib/whosits';
import { seatPath } from '../lib/words27';
import type { HomeSnapshot } from '../services/dataLoader';

const T = {
  en: { now: 'Now', next: 'Coming up', latest: 'Latest on Chunav Plus', src: 'Source', in: (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`) },
  hi: { now: 'अभी', next: 'आगे क्या है', latest: 'Chunav Plus पर ताज़ा', src: 'स्रोत', in: (n: number) => (n === 0 ? 'आज' : n === 1 ? 'कल' : `${n} दिन बाद`) },
};
/** "08:00" -> "8 am" / "सुबह 8 बजे" */
function clock(time: string, lang: 'en' | 'hi') {
  const [h, m] = time.split(':').map(Number);
  const t = `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
  return lang === 'hi' ? `${h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'} ${t} बजे` : `${t} ${h < 12 ? 'am' : 'pm'}`;
}
const todayInIndia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

export const NowStrip: React.FC<{ now: HomeSnapshot['now']; lang: 'en' | 'hi' }> = ({ now, lang }) => {
  const t = T[lang];
  // A page that stays open overnight counts on
  const [today, setToday] = useState(todayInIndia);
  useEffect(() => {
    const i = window.setInterval(() => setToday(todayInIndia()), 60_000);
    return () => window.clearInterval(i);
  }, []);
  const next = now.next.filter((x) => x.d >= today).sort((a, b) => a.d.localeCompare(b.d))[0];
  const news = now.news.slice(0, 3);
  if (!next && !news.length) return null;
  const days = next ? Math.round((Date.parse(next.d) - Date.parse(today)) / 86_400_000) : 0;
  return (
    <section className={`now ${next && news.length ? '' : 'one'}`} aria-label={t.now}>
      <p className="nowL">
        <i aria-hidden="true" />
        {t.now}
      </p>
      {next && (
        <div>
          <h2 className="nowH">{t.next}</h2>
          <div className="nowN">
            <span className="nowI" aria-hidden="true">
              <IconCalendarEvent size={22} />
            </span>
            <div>
              <b>
                <em>{t.in(days)}</em> · {shortDate(next.d, lang, false)}
                {next.time && `, ${clock(next.time, lang)}`}
              </b>
              <p>{next.to ? <Link to={next.to}>{next[lang]}</Link> : next[lang]}</p>
              <small>
                {t.src}:{' '}
                {next.src.map((s, i) => (
                  <React.Fragment key={s[1]}>
                    {i > 0 && ' · '}
                    <a href={s[1]} target="_blank" rel="noopener noreferrer">
                      {srcLabel(s, lang)}
                    </a>
                  </React.Fragment>
                ))}
              </small>
            </div>
          </div>
        </div>
      )}
      {news.length > 0 && (
        <div>
          <h2 className="nowH">{t.latest}</h2>
          <ul className="nowU">
            {news.map((i) => (
              <li key={`${i.at || i.st}-${i.type}`}>
                <Link to={i.at ? (i.h === 'AS' ? `/seat/${i.at}` : seatPath(i.at)) : `/sansad/${i.st}`}>
                  <small>{shortDate(i.d, lang, false)}</small>
                  <span>{newsLine(i, lang, (c) => partyShort(c, lang), (s) => stateNameOf(s, lang))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
