import React from 'react';

interface ChunavPlusLogoProps {
  className?: string;
  variant?: 'light' | 'dark';
}

/**
 * Chunav Plus brand emblem (Option 6 — Sansad Dome Rising Plus, User Selected):
 * Deep navy Sansad colonnade dome & central portal topped by a rising needle spire
 * entering a split saffron-emerald tricolor "+" emblem.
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

    {/* Top Saffron half of Rising "+" */}
    <path
      d="M28 6.5H36V12.5H42V13.3L40.3 15H33.4V9H30.6V15H24.8L22 17.8V12.5H28V6.5Z"
      fill="#C8501F"
    />

    {/* Bottom-Left Emerald wing & leg of Rising "+" */}
    <path
      d="M23.5 17.8H30.8V26.5H28V20.5H22V19.3L23.5 17.8Z"
      fill="#0E7A57"
    />

    {/* Bottom-Right Emerald wing & leg of Rising "+" */}
    <path
      d="M33.2 17.8H39L42 14.8V20.5H36V26.5H33.2V17.8Z"
      fill="#0E7A57"
    />

    {/* Rising Navy Spire into Hollow "+" Core */}
    <path d="M32 14.8L33.3 29.2H30.7L32 14.8Z" fill="#13233A" />

    {/* Cupola Finial Base */}
    <path
      d="M28.6 30.2C28.6 27.8 30.1 26.6 32 26.6C33.9 26.6 35.4 27.8 35.4 30.2H28.6Z"
      fill="#13233A"
    />

    {/* Upper Saucer Dome */}
    <path
      d="M15.2 33.4C21.5 29.2 42.5 29.2 48.8 33.4C41.8 31.2 22.2 31.2 15.2 33.4Z"
      fill="#13233A"
    />

    {/* Main Sansad Cornice Arch */}
    <path
      d="M8 38.1C16.5 32.3 47.5 32.3 56 38.1C57.1 38.9 56.7 40.3 55.4 39.9C46 36.1 18 36.1 8.6 39.9C7.3 40.3 6.9 38.9 8 38.1Z"
      fill="#13233A"
    />

    {/* Curved Architrave Frieze */}
    <path
      d="M9.4 41.2C18.5 38 45.5 38 54.6 41.2V42.4C45.5 39.2 18.5 39.2 9.4 42.4V41.2Z"
      fill="#13233A"
    />

    {/* Left Colonnade Pillars */}
    <rect x="10.2" y="41.4" width="2.5" height="10.4" fill="#13233A" />
    <rect x="15.3" y="40.5" width="2.7" height="11.3" fill="#13233A" />
    <rect x="20.8" y="39.8" width="2.9" height="12" fill="#13233A" />

    {/* Central Pointed Sansad Portal Arch */}
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M27.2 39.6H36.8V51.8H27.2V39.6ZM32 42.3C30.4 43.3 29.6 44.8 29.6 46.8V51.8H34.4V46.8C34.4 44.8 33.6 43.3 32 42.3Z"
      fill="#13233A"
    />

    {/* Right Colonnade Pillars */}
    <rect x="40.3" y="39.8" width="2.9" height="12" fill="#13233A" />
    <rect x="46" y="40.5" width="2.7" height="11.3" fill="#13233A" />
    <rect x="51.3" y="41.4" width="2.5" height="10.4" fill="#13233A" />

    {/* Two-Tier Architectural Plinth */}
    <rect x="8.5" y="51.5" width="47" height="1.8" rx="0.6" fill="#13233A" />
    <rect x="6.5" y="54.4" width="51" height="2" rx="0.8" fill="#13233A" />
  </svg>
);
