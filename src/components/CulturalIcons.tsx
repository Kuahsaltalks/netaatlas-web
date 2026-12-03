import React from 'react';

export type CulturalMotifType =
  | 'himalaya'
  | 'temple-north'
  | 'taj-ghat'
  | 'stupa-tiger'
  | 'jharokha-pagdi'
  | 'dandiya-coast'
  | 'gateway-warli'
  | 'golden-dhol'
  | 'bodhi-madhubani'
  | 'konark-wheel'
  | 'dhak-bridge'
  | 'gopuram-kolam'
  | 'kathakali-palm'
  | 'charminar'
  | 'hampi-palace'
  | 'northeast-weave'
  | 'hornbill-bamboo'
  | 'shikara-chinar'
  | 'island-coral'
  | 'monument-modern';

export const CulturalMotifArtwork: React.FC<{
  motif: CulturalMotifType;
  accent: string;
  className?: string;
}> = ({ motif, accent, className = 'w-11 h-11' }) => {
  switch (motif) {
    case 'himalaya':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M6 34L17 15L25 27L32 18L42 34H6Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 22L17 15L21 21L17 20L13 22Z" fill="#FFFFFF" />
          <path d="M28.5 22.5L32 18L35.5 23L32 21.5L28.5 22.5Z" fill="#FFFFFF" />
          <path d="M12 37H36" stroke="#13233A" strokeWidth="2" strokeLinecap="round" />
          <path d="M24 30V37M20 33L24 29L28 33" stroke="#0E7A57" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'temple-north':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M24 8V13M21 10.5H27" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M16 33L19 16L24 13L29 16L32 33H16Z" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M11 33H37M14 37C17.5 35.2 20.5 35.2 24 37C27.5 38.8 30.5 38.8 34 37" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="25" r="2.2" fill="#13233A" />
        </svg>
      );
    case 'taj-ghat':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M24 8V11" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M16 25C16 17.5 20 13 24 11.5C28 13 32 17.5 32 25H16Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.9" />
          <path d="M12 25H36V35H12V25Z" fill="#FFFFFF" stroke="#13233A" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M20.5 35V29.5C20.5 27.6 22 26.2 24 26.2C26 26.2 27.5 27.6 27.5 29.5V35" stroke={accent} strokeWidth="1.8" />
          <path d="M9 35V22M39 35V22" stroke="#13233A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'stupa-tiger':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M13 32C13 22 18 17 24 17C30 17 35 22 35 32H13Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2" />
          <rect x="21" y="13" width="6" height="4" rx="1" stroke="#13233A" strokeWidth="1.6" />
          <path d="M9 36H39M16 10H32M18 32V25C18 23.5 19.5 22 24 22C28.5 22 30 23.5 30 25V32" stroke="#13233A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'jharokha-pagdi':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.14" />
          <path d="M12 37V17L18 12L24 15L30 12L36 17V37H12Z" fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M19 37V26C19 23 21 21 24 19.5C27 21 29 23 29 26V37" stroke="#13233A" strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="24" cy="11" r="2" fill="#D98A16" />
        </svg>
      );
    case 'dandiya-coast':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M12 34L33 13" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M36 34L15 13" stroke="#13233A" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="24" cy="23.5" r="3" fill="#D98A16" />
          <path d="M10 38C15 35.5 20 35.5 24 38C28 40.5 33 40.5 38 38" stroke="#0E7A57" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'gateway-warli':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M10 36V19H38V36" fill={accent} fillOpacity="0.16" stroke="#13233A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M18 19L24 11L30 19" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M20 36V27C20 24.8 21.8 23 24 23C26.2 23 28 24.8 28 27V36" stroke={accent} strokeWidth="2" />
          <path d="M13 36V28C13 26.5 14 25.5 15 25.5M35 36V28C35 26.5 34 25.5 33 25.5" stroke="#13233A" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'golden-dhol':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M15 31V21C15 17 19 14 24 11C29 14 33 17 33 21V31H15Z" fill="#D98A16" fillOpacity="0.28" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <path d="M10 35H38" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M21 31V25C21 23.5 22.5 22.5 24 22.5C25.5 22.5 27 23.5 27 25V31" stroke="#13233A" strokeWidth="1.8" />
        </svg>
      );
    case 'bodhi-madhubani':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M24 9C24 9 35 17.5 35 26C35 31.8 30 36 24 36C18 36 13 31.8 13 26C13 17.5 24 9 24 9Z" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 14V39M24 22L29 18.5M24 27L19 23.5M24 31L29 27.5" stroke="#13233A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'konark-wheel':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <circle cx="24" cy="24" r="14" stroke={accent} strokeWidth="2.4" fill={accent} fillOpacity="0.15" />
          <circle cx="24" cy="24" r="4.2" fill="#13233A" />
          <path d="M24 10V38M10 24H38M14.1 14.1L33.9 33.9M33.9 14.1L14.1 33.9" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'dhak-bridge':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M9 33H39M13 33V16L24 24L35 16V33" stroke="#13233A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 22C18 22 20 26 24 26C28 26 30 22 35 22" stroke={accent} strokeWidth="2.2" />
          <circle cx="24" cy="14" r="3" fill={accent} />
        </svg>
      );
    case 'gopuram-kolam':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M13 37L17 13H31L35 37H13Z" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <path d="M15.5 29H32.5M16.2 23H31.8M17 17H31" stroke="#13233A" strokeWidth="1.7" />
          <path d="M20 13L22 9M24 13V8.5M28 13L26 9" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'kathakali-palm':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <circle cx="24" cy="25" r="11" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" />
          <path d="M17 22C17 15.5 20.5 11.5 24 11.5C27.5 11.5 31 15.5 31 22" fill="#D98A16" fillOpacity="0.3" stroke="#13233A" strokeWidth="1.9" />
          <circle cx="20.5" cy="26" r="1.4" fill="#13233A" />
          <circle cx="27.5" cy="26" r="1.4" fill="#13233A" />
          <path d="M20.5 30.5C22 32 26 32 27.5 30.5" stroke="#B91C1C" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'charminar':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M15 36V14M33 36V14M13 14C13 11.5 17 11.5 17 14M31 14C31 11.5 35 11.5 35 14" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <rect x="16" y="21" width="16" height="15" fill={accent} fillOpacity="0.16" stroke="#13233A" strokeWidth="1.9" />
          <path d="M21 36V28C21 26.2 22.3 25 24 25C25.7 25 27 26.2 27 28V36" stroke="#13233A" strokeWidth="1.8" />
        </svg>
      );
    case 'hampi-palace':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M11 35H37M14 35V23L24 14L34 23V35" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="19" cy="35" r="3.5" fill="#FFFFFF" stroke="#13233A" strokeWidth="1.8" />
          <circle cx="29" cy="35" r="3.5" fill="#FFFFFF" stroke="#13233A" strokeWidth="1.8" />
        </svg>
      );
    case 'northeast-weave':
    case 'hornbill-bamboo':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M11 16H37M11 32H37" stroke="#13233A" strokeWidth="2" strokeLinecap="round" />
          <path d="M13 24L18.5 18L24 24L29.5 18L35 24L29.5 30L24 24L18.5 30L13 24Z" fill={accent} fillOpacity="0.26" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'shikara-chinar':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M24 10L27 17L34 15L29 22L36 26L26 27L24 33L22 27L12 26L19 22L14 15L21 17L24 10Z" fill={accent} fillOpacity="0.24" stroke={accent} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10 36C14 38 19 38 24 36C29 34 34 34 38 36" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'island-coral':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M23 32C23 24 21 18 16 14M23 18C26 14 31 13 35 15M23 18C20 14 14 13 11 15" stroke="#0E7A57" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M10 34C14 31.5 19 31.5 24 34C29 36.5 34 36.5 38 34" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'monument-modern':
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill={accent} fillOpacity="0.12" />
          <path d="M15 36V15C15 11.5 19 10 24 10C29 10 33 11.5 33 15V36" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="2" />
          <path d="M20 36V25C20 22.8 21.8 21 24 21C26.2 21 28 22.8 28 25V36M10 36H38" stroke="#13233A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
};
