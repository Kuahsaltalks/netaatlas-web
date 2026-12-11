import React from 'react';
import {
  type Icon as TablerIcon,
  IconArmchair,
  IconArrowUpRight,
  IconBike,
  IconBook,
  IconBow,
  IconCar,
  IconClock,
  IconFlame,
  IconHandStop,
  IconHelicopter,
  IconLadder,
  IconLamp2,
  IconSunrise,
  IconUser,
  IconWorld,
} from '@tabler/icons-react';
import { useApp } from '../context/AppContext';
import {
  normalizePartyCode,
  partyColour,
  partyFullName,
  partyInfo,
  partyShort,
  partySymbolName,
} from '../data/party';

// Only the Tabler icons named in party_symbols.json are imported.
const TABLER: Record<string, TablerIcon> = {
  'hand-stop': IconHandStop,
  bike: IconBike,
  'arrow-up-right': IconArrowUpRight,
  sunrise: IconSunrise,
  user: IconUser,
  bow: IconBow,
  clock: IconClock,
  car: IconCar,
  book: IconBook,
  'lamp-2': IconLamp2,
  flame: IconFlame,
  helicopter: IconHelicopter,
  ladder: IconLadder,
  world: IconWorld,
};

/** Not parties: an MLA without one, and a seat without an MLA. */
const PLAIN: Record<string, TablerIcon> = { NONE: IconUser, VAC: IconArmchair };

// Our own drawings (24x24), white on the party colour (phase 2, HP9). Never copies of party logos.
// Classes: f = filled part, k / kf = detail in the party colour (see .pbd in index.css).
const DRAW: Record<string, React.ReactNode> = {
  'BJP': (
    <>
      <path className="f" d="M12 3.2c2.4 2.6 2.7 7 .1 10.4h-.2C9.3 10.2 9.6 5.8 12 3.2z"/>
      <path className="f" d="M11.1 13.7C8 13.1 5.8 10.5 5.6 6.9c3 .9 5 3.6 5.5 6.8zM12.9 13.7c3.1-.6 5.3-3.2 5.5-6.8-3 .9-5 3.6-5.5 6.8z"/>
      <path className="f" d="M10.4 14.5c-3.2.3-6.3-1.2-8-3.7 3.2-.5 6.1 1 8 3.7zM13.6 14.5c3.2.3 6.3-1.2 8-3.7-3.2-.5-6.1 1-8 3.7z"/>
      <path d="M4.6 17.3c4.8-1.6 10-1.6 14.8 0M7.6 20c3-.9 5.8-.9 8.8 0"/>
    </>
  ),
  'INC': (
    <>
      <path className="f" d="M9.4 21.2 9.2 19.2C8.3 18.4 7.4 17.3 6.6 16.1L4.4 12.9C3.9 12.1 4.9 11.2 5.7 11.9L8.3 14.3V6.3C8.3 4.6 10.5 4.6 10.5 6.3V5.3C10.5 3.5 12.8 3.5 12.8 5.3V6C12.8 4.3 15 4.3 15 6V8C15 6.5 17 6.5 17 8V14.8C17 17.2 16.3 18.6 15.6 19.3V21.2Z"/>
      <path className="k" d="M10.5 6.4v6M12.8 6.1v6.1M15 8.1v6"/>
    </>
  ),
  'SP': (
    <>
      <g strokeWidth="1.5">
      <circle cx="5.8" cy="15.6" r="3.9"/>
      <circle cx="18.2" cy="15.6" r="3.9"/>
      <path d="M5.8 15.6 9.7 9.6h6.1M5.8 15.6h5.9L9.7 9.6M11.7 15.6l4.1-6 2.4 6M15.8 9.6l-.7-2.6M13.9 7h2.6M9.7 9.6 9.4 8.3M8 8.3h2.9"/>
      </g>
    </>
  ),
  'DMK': (
    <>
      <path className="f" d="M6.8 16.2a5.2 5.2 0 0 1 10.4 0z"/>
      <path d="M12 5.6v2.4M5.2 8.6l1.7 1.7M18.8 8.6l-1.7 1.7M2.6 13.8h2.3M19.1 13.8h2.3M8.3 6.5l.9 2.1M15.7 6.5l-.9 2.1M3 18.6h18M6.5 21h11"/>
    </>
  ),
  'Shiv Sena': (
    <>
      <g transform="rotate(-38 12 12)">
      <path d="M8.2 3.2c5.6 3.2 5.6 14.4 0 17.6M8.2 3.2v17.6M3.2 12h15"/>
      <path className="f" d="M21.4 12l-4.2-2.5v5z"/>
      <path d="M3.2 12 1.7 10.4M3.2 12l-1.5 1.6M5 12l-1.5-1.6M5 12l-1.5 1.6"/>
      </g>
    </>
  ),
  'JD(U)': (
    <>
      <path d="M4.4 19.6 17 7"/>
      <path className="f" d="M20.2 3.8l-1.4 6.6-5.2-5.2z"/>
      <path d="M6.6 17.4v2.4M6.6 17.4H4.2M8.3 15.7v2.4M8.3 15.7H5.9"/>
    </>
  ),
  'NCP(SP)': (
    <>
      <circle className="f" cx="6.6" cy="6.4" r="2.2"/>
      <path className="f" d="M4.3 9.6c.2-.6.9-.9 2.3-.9s2.1.3 2.3.9l.7 6.4H3.6z"/>
      <path d="M5.6 16v4.6M7.6 16v4.6"/>
      <path d="M8.6 10.8l2.8-2.2" strokeWidth="1.5"/>
      <path className="f" d="M8.4 6.3c4.4.1 8.3-1.4 11-4.2l1.9 1.9c-3.2 3-7.6 4.5-12.8 4.1z"/>
    </>
  ),
  'AAP': (
    <>
      <path d="M18 3.5 12.2 12"/>
      <path d="M9.6 10.6l5 3.6-2.6 6.6c-2.5.6-5.8-.6-7.6-2.6z"/>
      <path d="M8 15.4l-2 3M10.3 16.8l-1.4 3.2"/>
    </>
  ),
  'ADMK': (
    <>
      <path d="M12 21v-8"/>
      <path d="M12 13C7 13 4 9.5 4 5c4.5 0 8 3 8 8zM12 13c5 0 8-3.5 8-8-4.5 0-8 3-8 8z"/>
    </>
  ),
  'RJD': (
    <>
      <path d="M8.5 7.5C8.5 3.5 15.5 3.5 15.5 7.5"/>
      <path d="M8 8h8l1 3v4l-1 3H8l-1-3v-4z"/>
      <path d="M12 10.5c1.1 1 1.1 2.6 0 3.6-1.1-1-1.1-2.6 0-3.6z"/>
      <path d="M7 20.5h10"/>
    </>
  ),
  'YSRCP': (
    <>
      <path d="M12 3v3"/>
      <circle cx="12" cy="12" r="1.6"/>
      <path d="M12 10.4C10.6 7 11 5.5 12 5.5s1.4 1.5 0 4.9zM13.4 12.8c3.6.5 4.7 1.6 4.2 2.5s-2 .6-4.2-2.5zM10.6 12.8c-2.2 3.1-3.7 3.4-4.2 2.5s.6-2 4.2-2.5z"/>
    </>
  ),
  'AITC': (
    <>
      <path d="M7.6 9.6c.6 4 1.6 7.6 3 11M16.4 9.6c-.6 4-1.6 7.6-3 11M12 20.6v-6M3.4 20.6c1.6-2.6 3.5-4 5.7-4.6M20.6 20.6c-1.6-2.6-3.5-4-5.7-4.6"/>
      <g className="f">
      <circle cx="7.3" cy="4.2" r="1.6"/>
      <circle cx="9.2" cy="5.6" r="1.6"/>
      <circle cx="8.5" cy="7.8" r="1.6"/>
      <circle cx="6.1" cy="7.8" r="1.6"/>
      <circle cx="5.4" cy="5.6" r="1.6"/>
      <circle cx="16.7" cy="4.2" r="1.6"/>
      <circle cx="18.6" cy="5.6" r="1.6"/>
      <circle cx="17.9" cy="7.8" r="1.6"/>
      <circle cx="15.5" cy="7.8" r="1.6"/>
      <circle cx="14.8" cy="5.6" r="1.6"/>
      </g>
      <circle className="kf" cx="7.3" cy="6.2" r=".95"/>
      <circle className="kf" cx="16.7" cy="6.2" r=".95"/>
    </>
  ),
  // Conch
  'BJD': (
    <>
      <path className="f" d="M3.4 14.2C4 8.2 8.6 4 14 4c4 0 6.6 2.4 6.6 5.6 0 3.4-2.8 5.4-5.6 5.4-1.4 0-2.4-.5-3-1.2-.9 2.4-3 3.9-5.2 3.9l-2.6 2.7-1.3-1.3 1.6-2.4c-.8-.6-1.2-1.5-1.1-2.5z"/>
      <path className="k" d="M15 11.6c-1.3.1-2.2-.7-2.2-1.8 0-1.2 1-2.1 2.3-2.1 1.6 0 2.7 1.1 2.7 2.5M8.2 8.2c.4 2.6 0 5-1.5 7"/>
    </>
  ),
  // Hammer, sickle and star
  'CPI(M)': (
    <>
      <path className="f" d="M18.3 2.6l.8 1.7 1.9.2-1.4 1.3.4 1.8-1.7-.9-1.6.9.3-1.8-1.3-1.3 1.8-.2z"/>
      <path d="M8.6 5.4c5-.6 9.2 3 9.2 7.6 0 3.8-3 6.6-6.6 6.6-2 0-3.8-.8-5-2.2" strokeWidth="2.1"/>
      <path d="M6.3 17.3 3.8 20.2M7.2 8.4l8.6 10.2" strokeWidth="2"/>
      <path className="f" d="M4.6 8.6 8.4 5l2 2.2-3.8 3.6z"/>
    </>
  ),
  // Plough
  'JKNC': (
    <>
      <path d="M2.8 8.2l11 4.6M13.8 12.8l4.4-7.2M16.6 4.4l3.4 2" strokeWidth="2"/>
      <path className="f" d="M11.6 11.6l3.6 1.6c.5 2.8-.7 5.6-4.3 7.4-.9-2-1.4-3.8-1.4-5.4z"/>
      <path d="M3 21h17"/>
    </>
  ),
  // Lady farmer carrying paddy on her head
  'JD(S)': (
    <>
      <path className="f" d="M5.4 5.8C7 3.2 9.4 2 12 2s5 1.2 6.6 3.8c-4.4 1.2-8.8 1.2-13.2 0z"/>
      <circle className="f" cx="12" cy="8.8" r="2.3"/>
      <path className="f" d="M8.8 12.2h6.4l2.6 8.8H6.2z"/>
      <path d="M9 12.6 6.4 6.6M15 12.6l2.6-6" strokeWidth="1.5"/>
    </>
  ),
};
DRAW.TDP = DRAW.SP; // both parties have the bicycle

const LETTER_CODES = new Set(['TVK', 'ZPM', 'JSP']);

function lettersFor(code: string): string {
  const caps = code.match(/[A-Z]/g);
  const base = caps && caps.length ? caps.join('') : code.charAt(0).toUpperCase();
  return base.slice(0, code.length > 4 ? 3 : 2);
}

export type BadgeSize = number;

/**
 * The one party badge for the whole site: a white symbol on the solid party colour.
 * Parties without a drawn or confirmed symbol get white letters. Every party gets the same size and style.
 */
export const PartySymbol: React.FC<{ code: string; size?: BadgeSize; className?: string; title?: string }> = ({
  code: rawCode,
  size = 30,
  className = '',
  title,
}) => {
  const code = normalizePartyCode(rawCode);
  const info = partyInfo(code);
  let inner: React.ReactNode;
  if (code === 'NOTA') {
    inner = <span style={{ fontSize: Math.max(12, Math.round(size * 0.42)) }}>✕</span>;
  } else if (DRAW[code] && !info.check) {
    inner = (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {DRAW[code]}
      </svg>
    );
  } else if (PLAIN[code] || (info.icon && TABLER[info.icon] && !info.check && !LETTER_CODES.has(code))) {
    const Icon = PLAIN[code] || TABLER[info.icon!];
    inner = <Icon size={Math.round(size * 0.6)} stroke={1.9} color="#fff" />;
  } else {
    inner = lettersFor(code);
  }
  return (
    <span
      className={`pbd ${className}`}
      style={{ ['--c' as string]: partyColour(code), ['--s' as string]: `${size}px` }}
      title={title ?? partyFullName(code)}
      aria-hidden="true"
    >
      {inner}
    </span>
  );
};

/**
 * Party badge + name. Always shows the name next to the symbol (three symbols are shared by two parties).
 * size 44: winner card (short · full · symbol); 30: lists (short + full under it); 22: dense lists (short only).
 */
export const PartyBadge: React.FC<{
  code: string;
  size?: BadgeSize;
  showFull?: boolean;
  className?: string;
  textClassName?: string;
}> = ({ code: rawCode, size = 30, showFull, className = '', textClassName = '' }) => {
  const { lang } = useApp();
  const l = lang === 'hi' ? 'hi' : 'en';
  const code = normalizePartyCode(rawCode);
  const short = partyShort(code, l);
  const full = partyFullName(code);
  const symbol = partySymbolName(code, l);
  const wantFull = showFull ?? size >= 30;
  // In Hindi mode the English full name is left out; the Hindi short name and symbol name are shown.
  const fullName = l === 'hi' && full !== code ? null : full !== short ? full : null;
  const fullLine = size >= 44 ? [fullName, symbol].filter(Boolean).join(' · ') : wantFull && fullName ? fullName : '';
  return (
    <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
      <PartySymbol code={code} size={size} />
      <span className="min-w-0 leading-tight">
        <span className={`block font-bold text-[#13233A] truncate ${size >= 44 ? 'text-base' : size >= 30 ? 'text-sm' : 'text-xs'} ${textClassName}`}>
          {short}
        </span>
        {/* the big badge wraps a long name ("Jammu and Kashmir National Conference"); the small ones cut it */}
        {fullLine && <span className={`block text-xs text-[#526176] ${size >= 44 ? '' : 'truncate'}`}>{fullLine}</span>}
      </span>
    </span>
  );
};
