// Parts shared by the inner pages (phase 2): top band, share buttons, source line, link cards.
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconBrandWhatsapp, IconCheck, IconChevronRight, IconCircleCheckFilled, IconLink } from '@tabler/icons-react';
import { PAGE_LANG } from '../lib/lang';
import { caseText } from '../lib/seats';
import type { AffidavitCase } from '../services/dataLoader';

const hi = PAGE_LANG === 'hi';

/** The page title follows the content, also when the reader moves between pages without a reload. */
export function usePageTitle(title: string | null) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}

/** Turns true two frames after the content is there, so bars and lamps animate once from zero. */
export function useGo(key: string | null): boolean {
  const [go, setGo] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let b = 0;
    const a = requestAnimationFrame(() => {
      b = requestAnimationFrame(() => setGo(key));
    });
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, [key]);
  return key !== null && go === key;
}

export const Crumbs: React.FC<{ items: { label: string; to?: string }[] }> = ({ items }) => (
  <nav className="crumbs" aria-label={hi ? 'आप यहाँ हैं' : 'Breadcrumb'}>
    {items.map((it, i) => (
      <React.Fragment key={`${it.label}-${i}`}>
        {i > 0 && <IconChevronRight size={14} aria-hidden="true" />}
        {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
      </React.Fragment>
    ))}
  </nav>
);

/** WhatsApp opens with the message ready; nothing is sent from here. */
export const ShareRow: React.FC<{ message: string; url: string; waLabel?: string; children?: React.ReactNode }> = ({ message, url, waLabel, children }) => {
  const [done, setDone] = useState(false);
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const i = document.createElement('input');
      i.value = url;
      document.body.appendChild(i);
      i.select();
      document.execCommand('copy');
      i.remove();
    }
    setDone(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setDone(false), 2200);
  };
  const label = done ? (hi ? 'लिंक कॉपी हो गया' : 'Link copied') : hi ? 'लिंक कॉपी करें' : 'Copy link';
  return (
    <div className="share">
      <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
        <IconBrandWhatsapp size={20} aria-hidden="true" />
        {waLabel || (hi ? 'WhatsApp पर भेजें' : 'Share on WhatsApp')}
      </a>
      <button className="btn cpy" type="button" onClick={copy} aria-live="polite" title={label}>
        {done ? <IconCheck size={20} aria-hidden="true" /> : <IconLink size={20} aria-hidden="true" />}
        <span>{label}</span>
      </button>
      {children}
    </div>
  );
};

export const SourceLine: React.FC<{ name: string; href: string | null; checked: string; children?: React.ReactNode }> = ({ name, href, checked, children }) => (
  <p className="srcl">
    <IconCircleCheckFilled size={18} aria-hidden="true" />
    <span>
      {hi ? 'स्रोत' : 'Source'}:{' '}
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {name}
        </a>
      ) : (
        name
      )}
      {checked ? ` · ${hi ? 'जाँचा गया' : 'checked'} ${checked}` : ''}
      {children}
    </span>
  </p>
);

/** One link card: an icon, a few words, an arrow. */
export const MoreLink: React.FC<{ to: string; icon: React.ElementType; label: string }> = ({ to, icon: Ic, label }) => (
  <Link className="lk" to={to}>
    <Ic size={22} aria-hidden="true" />
    <span className="lt">
      <b>{label}</b>
    </span>
    <IconChevronRight size={18} aria-hidden="true" />
  </Link>
);

const Person = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="7" r="4.2" />
    <path d="M3.5 21.5c0-4.9 3.8-8.3 8.5-8.3s8.5 3.4 8.5 8.3z" />
  </svg>
);
const TEN = [...Array(10).keys()];
/** 10 people, filled up to the share. */
export const TenPeople: React.FC<{ share: number; colour?: string }> = ({ share, colour }) => (
  <div className="ppl" aria-hidden="true" style={{ ['--r' as string]: `${(100 - share).toFixed(2)}%` }}>
    {TEN.map((i) => (
      <Person key={i} />
    ))}
    <span className="fill" style={colour ? { color: colour } : undefined}>
      {TEN.map((i) => (
        <Person key={i} />
      ))}
    </span>
  </div>
);

export const PageMessage: React.FC<{ title: string; text: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <div className="ip">
    <div className="miss">
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="share" style={{ justifyContent: 'center' }}>
        {children}
      </div>
    </div>
  </div>
);

/** One declared court case: pending or convicted, the sections and the court. Shown as declared, never judged. */
export const CaseRow: React.FC<{ k: AffidavitCase }> = ({ k }) => {
  const conv = /^(Convicted|दोषसिद्ध)/.test(k.status);
  const date = conv ? (k.status.match(/(?:order dated|आदेश)\s+(.+)$/) || [])[1] : '';
  const framed = k.chargesFramed || /charges framed|आरोप तय/.test(k.status);
  const head = conv
    ? `${hi ? 'सज़ा हुई' : 'Convicted'}${date ? ` · ${hi ? 'आदेश' : 'order dated'} ${date.replace(/^0/, '')}` : ''}`
    : hi
      ? `लंबित · ${framed ? 'आरोप तय' : 'आरोप तय नहीं'}`
      : `Pending · ${framed ? 'charges framed' : 'charges not framed'}`;
  return (
    <li>
      <b>{head}</b>
      {caseText(k.acts, k.court)}
    </li>
  );
};
