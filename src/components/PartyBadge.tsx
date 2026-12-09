import React from 'react';
import {
  type Icon as TablerIcon,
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

// Our own line drawings (24x24, Tabler style). Never copies of party artwork.
const DRAW: Record<string, React.ReactNode> = {
  BJP: (
    <>
      <path d="M12 5c2.6 3 2.6 7 0 10-2.6-3-2.6-7 0-10z" />
      <path d="M12 15c-3.6-.4-6.2-2.7-6.8-6.4 2.7.4 5.2 2.4 6.8 6.4zM12 15c3.6-.4 6.2-2.7 6.8-6.4-2.7.4-5.2 2.4-6.8 6.4z" />
      <path d="M4 18.5c5-2 11-2 16 0" />
    </>
  ),
  AAP: (
    <>
      <path d="M18 3.5 12.2 12" />
      <path d="M9.6 10.6l5 3.6-2.6 6.6c-2.5.6-5.8-.6-7.6-2.6z" />
      <path d="M8 15.4l-2 3M10.3 16.8l-1.4 3.2" />
    </>
  ),
  ADMK: (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13C7 13 4 9.5 4 5c4.5 0 8 3 8 8zM12 13c5 0 8-3.5 8-8-4.5 0-8 3-8 8z" />
    </>
  ),
  RJD: (
    <>
      <path d="M8.5 7.5C8.5 3.5 15.5 3.5 15.5 7.5" />
      <path d="M8 8h8l1 3v4l-1 3H8l-1-3v-4z" />
      <path d="M12 10.5c1.1 1 1.1 2.6 0 3.6-1.1-1-1.1-2.6 0-3.6z" />
      <path d="M7 20.5h10" />
    </>
  ),
  YSRCP: (
    <>
      <path d="M12 3v3" />
      <circle cx="12" cy="12" r="1.6" />
      <path d="M12 10.4C10.6 7 11 5.5 12 5.5s1.4 1.5 0 4.9zM13.4 12.8c3.6.5 4.7 1.6 4.2 2.5s-2 .6-4.2-2.5zM10.6 12.8c-2.2 3.1-3.7 3.4-4.2 2.5s.6-2 4.2-2.5z" />
    </>
  ),
  AITC: (
    <>
      <circle cx="8" cy="7" r="2.3" />
      <circle cx="16" cy="6" r="2.3" />
      <path d="M8 9.3V20M16 8.3V20M4.5 20l2.2-5M12 20v-5.5M19.5 20l-2.2-5M3.5 20.5h17" />
    </>
  ),
  // Conch (BJD)
  BJD: (
    <>
      <path d="M5 15c0-5 3.5-10 9-10 3 0 5 2 5 4.5 0 3-2.5 4.5-5 4.5-2 0-3-1.2-3-2.6 0-1.3 1-2.2 2.2-2.2" />
      <path d="M5 15c2 3 6 4.5 10 3.5l2 2.5M5 15l-1.5 2" />
    </>
  ),
  // Hammer, sickle and star (CPI(M))
  'CPI(M)': (
    <>
      <path d="M17.5 3.5l.8 1.7 1.8.2-1.3 1.2.4 1.8-1.7-.9-1.6.9.3-1.8-1.3-1.2 1.8-.2z" />
      <path d="M6 20l8-8M11.5 9.5l3 3 1.5-1.5-3-3z" />
      <path d="M9 6.5c-4 2.5-4.5 8-1 11.5 3.5 3.5 9 3 11.5-1-3 1.5-7 1-9.5-1.5S7.5 9.5 9 6.5z" />
    </>
  ),
  // Plough (JKNC)
  JKNC: (
    <>
      <path d="M3 9l10 3" />
      <path d="M13 12l4-6M17 6l2-1.5" />
      <path d="M13 12l1.5 5.5c-2.5 1-5.5.5-7.5-1.5l3-4" />
      <path d="M4 20h16" />
    </>
  ),
  // Lady farmer carrying paddy on her head (JD(S))
  'JD(S)': (
    <>
      <path d="M8 5.5c1.5-2 6.5-2 8 0M9 5.5l1-2.5M12 5V2.5M15 5.5l-1-2.5" />
      <circle cx="12" cy="8.5" r="2" />
      <path d="M12 10.5v5M9 21l3-5.5 3 5.5M9 13h6" />
    </>
  ),
  // Man blowing turha (NCP(SP))
  'NCP(SP)': (
    <>
      <circle cx="7" cy="7" r="2" />
      <path d="M7 9v6M4.5 21L7 15l2.5 6M7 11.5l2.5-1" />
      <path d="M9 9.5c3-.5 6-2 8.5-5 .5 2 .5 4 2 5.5-3 1-6.5 1-9.5.5" />
    </>
  ),
};

const LETTER_CODES = new Set(['TVK', 'ZPM', 'JSP']);

function lettersFor(code: string): string {
  const caps = code.match(/[A-Z]/g);
  const base = caps && caps.length ? caps.join('') : code.charAt(0).toUpperCase();
  return base.slice(0, code.length > 4 ? 3 : 2);
}

export type BadgeSize = number;

export const PartySymbol: React.FC<{ code: string; size?: BadgeSize; className?: string }> = ({
  code: rawCode,
  size = 30,
  className = '',
}) => {
  const code = normalizePartyCode(rawCode);
  const colour = partyColour(code);
  const info = partyInfo(code);
  const iconSize = Math.round(size * 0.62);
  let inner: React.ReactNode;
  if (code === 'NOTA') {
    inner = <span style={{ fontSize: Math.max(12, Math.round(size * 0.4)), fontWeight: 800 }}>✕</span>;
  } else if (DRAW[code] && !info.check) {
    inner = (
      <svg
        viewBox="0 0 24 24"
        width={iconSize}
        height={iconSize}
        fill="none"
        stroke={colour}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {DRAW[code]}
      </svg>
    );
  } else if (info.icon && TABLER[info.icon] && !info.check && !LETTER_CODES.has(code)) {
    const Icon = TABLER[info.icon];
    inner = <Icon size={iconSize} stroke={1.8} color={colour} />;
  } else {
    const letters = lettersFor(code);
    inner = (
      <span
        style={{
          fontSize: Math.max(11, Math.round(size * (letters.length > 2 ? 0.3 : 0.36))),
          fontWeight: 800,
          letterSpacing: '-0.02em',
          lineHeight: 1,
        }}
      >
        {letters}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        border: `1.5px solid ${colour}`,
        backgroundColor: `${colour}1F`,
        color: colour,
      }}
      title={partyFullName(code)}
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
        {fullLine && <span className="block text-xs text-[#526176] truncate">{fullLine}</span>}
      </span>
    </span>
  );
};
