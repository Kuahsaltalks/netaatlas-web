import React from 'react';

interface ChunavPlusLogoProps {
  className?: string;
  variant?: 'light' | 'dark';
}

/**
 * Winning Chunav Plus brand emblem (Option 1 — Voter Ink & Civic Plus, 9.1/10):
 * Raised indelible-ink voter finger paired with crisp terracotta "+" and civic emerald bar.
 */
export const ChunavPlusMark: React.FC<ChunavPlusLogoProps> = ({
  className = 'w-10 h-10',
  variant = 'light',
}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="1.5"
      y="1.5"
      width="61"
      height="61"
      rx="15"
      fill={variant === 'dark' ? '#FAF8F4' : '#FFFFFF'}
      stroke={variant === 'dark' ? '#FFFFFF' : '#E5DFD3'}
      strokeWidth="2"
    />
    {/* Indelible Ink Droplet */}
    <path
      d="M25.5 7C25.5 7 30.2 12.6 30.2 15.8C30.2 18.4 28.1 20.5 25.5 20.5C22.9 20.5 20.8 18.4 20.8 15.8C20.8 12.6 25.5 7 25.5 7Z"
      fill="#13233A"
    />
    {/* Voter Hand & Index Finger */}
    <path
      d="M21 22.8C22.3 24.4 23.8 25.2 25.5 25.2C27.2 25.2 28.7 24.4 30 22.8V31.5H34.5V35.2H40.2V42.4L36.8 48.2H20.4L13.5 39.4C12.7 38.4 12.8 36.9 13.7 36L19.6 30.2V36.4H21V22.8Z"
      fill="#13233A"
    />
    {/* Terracotta Civic Plus */}
    <path
      d="M44 13.5H49.8V20.5H56.8V26.3H49.8V33.3H44V26.3H37V20.5H44V13.5Z"
      fill="#C8501F"
    />
    {/* Civic Emerald Bar */}
    <rect x="17.5" y="51.2" width="23" height="5" rx="2" fill="#0E7A57" />
  </svg>
);
