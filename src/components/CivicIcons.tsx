import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Custom civic icons tailored for NetaAtlas navigation items.
 * Crisp duotone styling (using currentColor + warm saffron/slate accents) legible from 16px to 24px.
 */

export const IconHomeCourtyard: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 10.5 12 3l9 7.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 21v-5.2a2.5 2.5 0 0 1 5 0V21"
      fill="#C8501F"
      fillOpacity="0.22"
      stroke="#C8501F"
      strokeWidth="1.7"
    />
  </svg>
);

export const IconVillageCluster: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Village tree & sun */}
    <circle cx="17.5" cy="7.5" r="3" fill="#0E7A57" fillOpacity="0.24" stroke="#0E7A57" strokeWidth="1.6" />
    <path d="M17.5 10.5V15" stroke="#0E7A57" strokeWidth="1.7" strokeLinecap="round" />
    {/* Rural cottage / hut */}
    <path
      d="M3.5 12.5 9 7.5l5.5 5v7a.8.8 0 0 1-.8.8H4.3a.8.8 0 0 1-.8-.8v-7Z"
      fill="currentColor"
      fillOpacity="0.08"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M7.5 20.3v-3.8a1.5 1.5 0 0 1 3 0v3.8" stroke="#C8501F" strokeWidth="1.7" />
    {/* Village path */}
    <path d="M2.5 20.5h19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconPanchayatCircle: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Round Chaupal platform */}
    <circle cx="12" cy="12" r="4.2" fill="#0E7A57" fillOpacity="0.18" stroke="#0E7A57" strokeWidth="1.6" />
    {/* Five Panchayat members seated evenly around the chaupal circle */}
    {/* Top Panch */}
    <circle cx="12" cy="4" r="1.9" fill="#C8501F" stroke="currentColor" strokeWidth="1.2" />
    {/* Top-Right Panch */}
    <circle cx="19.5" cy="9.4" r="1.85" fill="currentColor" fillOpacity="0.85" />
    {/* Bottom-Right Panch */}
    <circle cx="16.7" cy="18.2" r="1.85" fill="currentColor" fillOpacity="0.85" />
    {/* Bottom-Left Panch */}
    <circle cx="7.3" cy="18.2" r="1.85" fill="currentColor" fillOpacity="0.85" />
    {/* Top-Left Panch */}
    <circle cx="4.5" cy="9.4" r="1.85" fill="currentColor" fillOpacity="0.85" />
  </svg>
);

export const IconSansadDome: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Flag finial & central Sansad dome */}
    <path d="M12 2.5v2.2" stroke="#C8501F" strokeWidth="1.8" strokeLinecap="round" />
    <path
      d="M7.5 10a4.5 4.5 0 0 1 9 0"
      fill="#C8501F"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    {/* Circular Parliament colonnade facade */}
    <rect x="4" y="10" width="16" height="9" rx="1.2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M7.5 10v9M10.5 10v9M13.5 10v9M16.5 10v9" stroke="currentColor" strokeWidth="1.4" />
    <path d="M2.5 20h19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IconPoliticianElection: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Politician character head & shoulders in Nehru collar with raised campaign/inked hand */}
    <circle cx="11" cy="7" r="3" fill="#C8501F" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M5.5 20v-2.2c0-2.5 2.4-4.3 5.5-4.3s5.5 1.8 5.5 4.3V20"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {/* Jacket collar V */}
    <path d="m9.2 13.8 1.8 2.4 1.8-2.4" stroke="#C8501F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    {/* Raised voting-ink finger / ballot salute */}
    <path d="M18.5 14.5V8.8a1.1 1.1 0 1 1 2.2 0v5.7" stroke="#0E7A57" strokeWidth="1.7" strokeLinecap="round" />
    <circle cx="19.6" cy="8.2" r="0.9" fill="#0E7A57" />
  </svg>
);

export const IconPoliticianLeaders: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Primary Representative character with Nehru vest */}
    <circle cx="9.2" cy="7.5" r="3" fill="#C8501F" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M3.5 20.5v-2c0-2.6 2.5-4.3 5.7-4.3s5.7 1.7 5.7 4.3v2"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path d="M7.8 14.5 9.2 17l1.4-2.5" stroke="#C8501F" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    {/* Second Leader (MP / MLA companion badge) */}
    <circle cx="17" cy="9" r="2.3" stroke="currentColor" strokeWidth="1.6" />
    <path d="M15.8 14.8c2.6.2 4.7 1.7 4.7 4v1.7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconSourcesSeal: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3 5 6.2v5.4c0 4.6 2.9 8.4 7 9.9 4.1-1.5 7-5.3 7-9.9V6.2L12 3Z"
      fill="#0E7A57"
      fillOpacity="0.16"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="m9.2 12.2 2 2 3.8-4.2"
      stroke="#0E7A57"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
