// Phase 4, P4-1 "Who sits today": the box on the MP and MLA lists and the banner on seat pages. Sentences: src/lib/whosits.js.
import React from 'react';
import { IconArmchairOff, IconArrowsExchange, IconChevronDown, IconCircleCheckFilled, IconDoorExit, IconGavel, IconGitFork, IconHistory, IconHourglass, IconRefresh } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { partyShort } from '../data/party';
import { stateNameOf } from '../data/stateNamesHi';
import { PAGE_LANG as lang } from '../lib/lang';
import { partyLine } from '../lib/seats';
import { BOX, bold, changeCounts, changeSentence, changesOf, checkedNote, seatBanner, seatWord, srcLabel, type SitItem, type Sits } from '../lib/whosits';
import { seatPath, type SeatChange } from '../lib/words27';

const t = BOX[lang];
const short = (code: string) => partyShort(code, lang);
const state = (slug: string) => stateNameOf(slug, lang);
const Rich: React.FC<{ text: string }> = ({ text }) => <>{bold(text).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))}</>;

const LOOK: Record<SitItem['type'], [React.ElementType, string]> = {
  died: [IconArmchairOff, '#B45309'],
  resigned: [IconDoorExit, '#B45309'],
  disqualified: [IconGavel, '#B45309'],
  quit: [IconHourglass, '#B45309'],
  switched: [IconArrowsExchange, '#4338CA'],
  split: [IconGitFork, '#0F766E'],
  bye: [IconRefresh, '#475569'],
};

/** "What changed since the election": counts, then every change with its sources, newest first. st: one state, or "" for India. */
export const ChangesBox: React.FC<{ sits: Sits; h: 'LS' | 'AS'; st: string }> = ({ sits, h, st }) => {
  const list = changesOf(sits, h, st);
  const known = h === 'LS' || !st || sits.scope.as.includes(st);
  return (
    <section className="card chg" aria-label={t.title}>
      <h2 className="t">
        <IconHistory size={24} aria-hidden="true" />
        {t.title}
      </h2>
      <p className="sub">{list.length || known ? t.sub : checkedNote(sits, h, st, lang, state)}</p>
      {list.length > 0 ? (
        <>
          <p className="cgn">
            {changeCounts(list).map(([k, n]) => (
              <span key={k} className={k}>
                {t.n[k](n)}
              </span>
            ))}
          </p>
          <details open={list.length <= 4 || undefined}>
            <summary>
              {list.length > 4 ? t.all(list.length) : t.few}
              <IconChevronDown size={18} aria-hidden="true" />
            </summary>
            <ul>
              {list.map((i) => {
                const [Ic, colour] = LOOK[i.type];
                const place = [seatWord(i, lang), !st || !i.seat ? state(i.st) : ''].filter(Boolean).join(' · ');
                return (
                  <li key={`${i.at || i.st}-${i.type}`} style={{ ['--c' as string]: colour }}>
                    <Ic size={24} aria-hidden="true" />
                    <div>
                      <b className="pl">{i.at ? <Link to={i.h === 'AS' ? `/seat/${i.at}` : seatPath(i.at)}>{place}</Link> : place}</b>
                      <p>
                        <Rich text={changeSentence(i, lang, short)} />
                      </p>
                      <small>
                        {t.src}:{' '}
                        {i.src.map((s, k) => (
                          <React.Fragment key={s[1]}>
                            {k > 0 && ' · '}
                            <a href={s[1]} target="_blank" rel="noopener noreferrer">
                              {srcLabel(s, lang)}
                            </a>
                          </React.Fragment>
                        ))}
                      </small>
                    </div>
                  </li>
                );
              })}
            </ul>
          </details>
        </>
      ) : (
        known && <p className="sub">{t.none}</p>
      )}
      {(list.length > 0 || known) && (
        <p className="cgf">
          <IconCircleCheckFilled size={17} aria-hidden="true" />
          {checkedNote(sits, h, st, lang, state)}
        </p>
      )}
    </section>
  );
};

/** Amber: nobody holds the seat. Indigo: the member changed party. Nothing when the winner still sits there for the same party. */
export const SeatBanner: React.FC<{ change: SeatChange }> = ({ change }) => {
  const b = seatBanner(change, lang, (code) => partyLine(code, lang).main);
  if (!b) return null;
  const Ic = b.tone === 'moved' ? IconArrowsExchange : change.empty ? IconArmchairOff : IconHourglass;
  return (
    <div className={`sban ${b.tone}`} role="note">
      <Ic size={24} aria-hidden="true" />
      <span>
        <Rich text={b.text} />
      </span>
    </div>
  );
};
