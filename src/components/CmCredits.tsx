// Credits for the Chief Minister photos (HP15): the licences ask for them. Shown only in the closed box at the end of the
// Disclaimer page (owner's wish, 11 Dec 2026). The list is made at build time from data/chief-ministers.json.
import React, { useEffect, useState } from 'react';
import { loadCmCredits, type CmCredit } from '../services/dataLoader';
import { stateName } from '../data/stateNamesHi';

export const CmCredits: React.FC<{ lang: 'en' | 'hi'; className?: string }> = ({ lang, className }) => {
  const [d, setD] = useState<{ licences: Record<string, string>; credits: CmCredit[] } | null>(null);
  useEffect(() => {
    let alive = true;
    loadCmCredits()
      .then((c) => alive && setD(c))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!d) return null;
  return (
    <div className={className}>
      <ul>
        {d.credits.map((c) => (
          <li key={c.slug}>
            {c.n}, {stateName(c.place, lang)}: {c.by}, {c.lic} ·{' '}
            <a href={c.src} target="_blank" rel="noopener noreferrer">
              {c.site || 'Commons'}
            </a>
          </li>
        ))}
      </ul>
      <p>
        {lang === 'hi' ? 'लाइसेंस के नियम' : 'Licence texts'}:{' '}
        {Object.entries(d.licences).map(([name, url], i) => (
          <React.Fragment key={name}>
            {i > 0 && ' · '}
            <a href={url} target="_blank" rel="noopener noreferrer">
              {name}
            </a>
          </React.Fragment>
        ))}
      </p>
    </div>
  );
};
