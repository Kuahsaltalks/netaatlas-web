import React from 'react';

export type PointerVisualKey =
  | 'topi-shawl'
  | 'toy-train'
  | 'nati-dance'
  | 'himalayan-shrine'
  | 'ganga-aarti'
  | 'aipan-art'
  | 'taj-mahal'
  | 'silk-weave'
  | 'kathak-awadh'
  | 'sanchi-stupa'
  | 'gond-art'
  | 'tiger-forest'
  | 'hawa-mahal'
  | 'ghoomar-dance'
  | 'blue-pottery'
  | 'garba-dandiya'
  | 'rann-lion'
  | 'gateway-ajanta'
  | 'warli-paithani'
  | 'lavani-ganesh'
  | 'golden-temple'
  | 'bhangra-dhol'
  | 'kurukshetra-chakra'
  | 'akhara-dairy'
  | 'bodhi-nalanda'
  | 'madhubani'
  | 'chhath-sun'
  | 'waterfall'
  | 'durga-puja'
  | 'rabindra-baul'
  | 'konark-wheel'
  | 'odissi-dance'
  | 'dhokra-metal'
  | 'gopuram-temple'
  | 'bharatanatyam'
  | 'kanjeevaram-kolam'
  | 'kathakali'
  | 'backwater-boat'
  | 'hampi-chariot'
  | 'yakshagana'
  | 'charminar'
  | 'bathukamma'
  | 'kuchipudi'
  | 'kalamkari'
  | 'coastal-palm'
  | 'rhino-tea'
  | 'bihu-gamosa'
  | 'monastery-peaks'
  | 'root-bridge'
  | 'drums-fest'
  | 'hornbill-shawl'
  | 'loktak-ras'
  | 'bamboo-dance'
  | 'dal-shikara'
  | 'pashmina'
  | 'pangong-gompa'
  | 'cham-mask'
  | 'india-gate'
  | 'rock-garden'
  | 'matrimandir'
  | 'coral-reef';

interface VisualCardProps {
  visual: PointerVisualKey;
  accent: string;
}

/**
 * Rich miniature illustrated postcard-style SVG artwork rendered directly inside
 * every cultural pointer tile under the hovered State's name.
 */
export const CulturalPointerScene: React.FC<VisualCardProps> = ({ visual, accent }) => {
  switch (visual) {
    case 'topi-shawl':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF7ED" />
          <path d="M0 38L24 20L46 34L70 16L96 38V54H0Z" fill="#DCEFE6" />
          {/* Himachali Topi crown + geometric Kullu weave band */}
          <path d="M26 39C26 24 33 17 48 17C63 17 70 24 70 39H26Z" fill="#334155" />
          <rect x="25" y="33" width="46" height="8" rx="2" fill="#DC2626" />
          <path d="M28 37L33 33.5L38 37L43 33.5L48 37L53 33.5L58 37L63 33.5L68 37" stroke="#FBBF24" strokeWidth="1.8" fill="none" />
          {/* Kullu shawl draped corner */}
          <path d="M12 54L25 41H71L84 54H12Z" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="1.4" />
        </svg>
      );
    case 'toy-train':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#EFF6FF" />
          <path d="M0 32L20 14L44 26L68 10L96 32V54H0Z" fill="#CBE4D5" />
          {/* Masonry viaduct arches */}
          <rect x="4" y="34" width="88" height="20" fill="#D6C7B2" />
          <path d="M14 54V42C14 39 24 39 24 42V54M34 54V42C34 39 44 39 44 42V54M54 54V42C54 39 64 39 64 42V54M74 54V42C74 39 84 39 84 42V54" fill="#8CC5BA" />
          {/* Blue & Cream Kalka-Shimla Train */}
          <rect x="14" y="23" width="22" height="10" rx="2" fill="#0284C7" />
          <rect x="38" y="23" width="22" height="10" rx="2" fill="#C8501F" />
          <rect x="62" y="21" width="18" height="12" rx="2" fill="#13233A" />
          <circle cx="71" cy="14" r="3" fill="#FFFFFF" opacity="0.85" />
          <circle cx="65" cy="10" r="2.2" fill="#FFFFFF" opacity="0.7" />
          <rect x="18" y="25" width="4" height="4" fill="#FEF3C7" />
          <rect x="25" y="25" width="4" height="4" fill="#FEF3C7" />
          <rect x="42" y="25" width="4" height="4" fill="#FEF3C7" />
          <rect x="49" y="25" width="4" height="4" fill="#FEF3C7" />
        </svg>
      );
    case 'nati-dance':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#ECFDF5" />
          <path d="M0 34L26 12L52 28L76 14L96 32V54H0Z" fill="#BAE6FD" fillOpacity="0.6" />
          <rect y="36" width="96" height="18" fill="#10B981" fillOpacity="0.28" />
          {/* Three Nati dancers linking hands */}
          {[28, 48, 68].map((cx, i) => (
            <g key={cx}>
              <circle cx={cx} cy="21" r="4" fill={i % 2 === 0 ? '#C8501F' : '#13233A'} />
              <path d={`M${cx - 6} 39L${cx} 25L${cx + 6} 39Z`} fill={i === 1 ? '#D98A16' : '#0E7A57'} />
            </g>
          ))}
          <path d="M22 30L35 28L48 31L61 28L74 30" stroke="#13233A" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'himalayan-shrine':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#E0F2FE" />
          <path d="M0 36L22 10L48 24L74 8L96 34V54H0Z" fill="#FFFFFF" />
          <path d="M0 36L22 10L34 20L18 36Z" fill="#CBD5E1" fillOpacity="0.45" />
          {/* Kedarnath stone shikhara */}
          <path d="M36 48L41 21L48 15L55 21L60 48H36Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.4" />
          <path d="M48 10V15M44 13H52" stroke="#D98A16" strokeWidth="2" strokeLinecap="round" />
          <path d="M45 48V37C45 35 51 35 51 37V48" fill="#C8501F" />
          <rect x="28" y="47" width="40" height="7" fill="#64748B" />
        </svg>
      );
    case 'ganga-aarti':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#1E293B" />
          <path d="M0 38C18 35 34 41 48 38C62 35 78 41 96 38V54H0Z" fill="#0284C7" fillOpacity="0.55" />
          {/* Bright glowing Aarti lamps */}
          {[24, 48, 72].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="27" r="9" fill="#F59E0B" fillOpacity="0.28" />
              <path d={`M${cx} 19C${cx + 4} 24 ${cx + 3} 29 ${cx} 30C${cx - 3} 29 ${cx - 4} 24 ${cx} 19Z`} fill="#FBBF24" />
              <path d={`M${cx - 8} 31H${cx + 8}L${cx + 5} 36H${cx - 5}Z`} fill="#C8501F" />
            </g>
          ))}
        </svg>
      );
    case 'aipan-art':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#991B1B" />
          <rect x="6" y="6" width="84" height="42" rx="4" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="48" cy="27" r="14" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M48 13L56 27L48 41L40 27Z" fill="none" stroke="#FEF3C7" strokeWidth="1.6" />
          <path d="M34 27L48 19L62 27L48 35Z" fill="none" stroke="#FEF3C7" strokeWidth="1.6" />
          <circle cx="48" cy="27" r="3" fill="#FFFFFF" />
        </svg>
      );
    case 'taj-mahal':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF1E6" />
          <rect y="40" width="96" height="14" fill="#7DD3FC" fillOpacity="0.5" />
          <path d="M38 25C38 15 43 10 48 8C53 10 58 15 58 25H38Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
          <rect x="28" y="25" width="40" height="15" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.3" />
          <path d="M43 40V31C43 28 53 28 53 31V40" fill="#CBD5E1" />
          <rect x="18" y="16" width="4" height="24" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.1" />
          <rect x="74" y="16" width="4" height="24" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.1" />
          <path d="M48 5V8" stroke="#D98A16" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'silk-weave':
    case 'kanjeevaram-kolam':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#7F1D1D" />
          <rect x="0" y="38" width="96" height="16" fill="#D98A16" />
          <path d="M4 42L12 49L20 42L28 49L36 42L44 49L52 42L60 49L68 42L76 49L84 42L92 49" stroke="#7F1D1D" strokeWidth="1.8" fill="none" />
          {[20, 48, 76].map((cx) => (
            <path key={cx} d={`M${cx} 12L${cx + 8} 22L${cx} 32L${cx - 8} 22Z`} fill="#FBBF24" fillOpacity="0.85" />
          ))}
        </svg>
      );
    case 'kathak-awadh':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF3C7" />
          <path d="M44 10C48 10 51 13 48 17C51 20 56 26 58 38H34C37 26 42 20 44 17C41 13 42 10 44 10Z" fill="#C8501F" />
          <circle cx="46" cy="11" r="4" fill="#13233A" />
          <path d="M30 40C38 34 54 34 62 40" stroke="#D98A16" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          {[28, 36, 44, 52, 60, 68].map((x) => (
            <circle key={x} cx={x} cy="45" r="2.2" fill="#B45309" />
          ))}
        </svg>
      );
    case 'sanchi-stupa':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF3C7" />
          <rect y="42" width="96" height="12" fill="#D6C7B2" />
          {/* Great Sanchi Stupa Dome */}
          <path d="M24 42C24 23 34 15 48 15C62 15 72 23 72 42H24Z" fill="#D97706" fillOpacity="0.35" stroke="#92400E" strokeWidth="1.6" />
          <rect x="44" y="10" width="8" height="5" fill="#92400E" />
          {/* Torana Gate */}
          <rect x="41" y="25" width="3" height="19" fill="#78350F" />
          <rect x="52" y="25" width="3" height="19" fill="#78350F" />
          <rect x="37" y="24" width="22" height="3" rx="1" fill="#78350F" />
        </svg>
      );
    case 'gond-art':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFFBEB" />
          {/* Gond Tree of Life + tribal dots */}
          <path d="M48 48V24" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="48" cy="21" r="15" fill="#0E7A57" fillOpacity="0.22" stroke="#0E7A57" strokeWidth="1.8" />
          <circle cx="38" cy="18" r="5" fill="#EA580C" fillOpacity="0.8" />
          <circle cx="58" cy="18" r="5" fill="#D98A16" fillOpacity="0.9" />
          <circle cx="48" cy="12" r="4.5" fill="#1D4ED8" fillOpacity="0.75" />
          {[32, 48, 64].map((x) => (
            <circle key={x} cx={x} cy="42" r="2" fill="#B45309" />
          ))}
        </svg>
      );
    case 'tiger-forest':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#ECFDF5" />
          <path d="M12 0V54M84 0V54M22 0V54" stroke="#0E7A57" strokeWidth="3" strokeOpacity="0.25" />
          {/* Stylized Bengal Tiger Face */}
          <circle cx="48" cy="28" r="15" fill="#F97316" stroke="#13233A" strokeWidth="1.5" />
          <circle cx="37" cy="16" r="4" fill="#F97316" stroke="#13233A" strokeWidth="1.4" />
          <circle cx="59" cy="16" r="4" fill="#F97316" stroke="#13233A" strokeWidth="1.4" />
          <path d="M42 18L48 22L54 18M37 26H42M54 26H59" stroke="#13233A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="42" cy="25" r="1.8" fill="#13233A" />
          <circle cx="54" cy="25" r="1.8" fill="#13233A" />
          <ellipse cx="48" cy="34" rx="6" ry="4" fill="#FFFFFF" />
          <path d="M46 32H50L48 35Z" fill="#13233A" />
        </svg>
      );
    case 'hawa-mahal':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF1F2" />
          {/* Terracotta pink Hawa Mahal facade */}
          <path d="M18 48V24L32 14L48 8L64 14L78 24V48H18Z" fill="#E11D48" fillOpacity="0.72" stroke="#881337" strokeWidth="1.4" />
          {[28, 40, 52, 64].map((x) => (
            <path key={x} d={`M${x} 42V29C${x} 26 ${x + 5} 26 ${x + 5} 29V42Z`} fill="#FEF3C7" />
          ))}
          {[34, 46, 58].map((x) => (
            <circle key={x} cx={x + 2} cy="21" r="2.2" fill="#FEF3C7" />
          ))}
        </svg>
      );
    case 'ghoomar-dance':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF7ED" />
          <circle cx="48" cy="14" r="4.5" fill="#13233A" />
          {/* Twirling colorful Rajasthani ghaghra skirt */}
          <path d="M44 19H52L72 45C60 49 36 49 24 45L44 19Z" fill="#C8501F" />
          <path d="M31 44C42 40 54 40 65 44" stroke="#FBBF24" strokeWidth="2.5" fill="none" />
          <path d="M38 34C44 32 52 32 58 34" stroke="#FFFFFF" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'blue-pottery':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#EFF6FF" />
          {/* Jaipur cobalt blue pottery urn */}
          <ellipse cx="48" cy="31" rx="15" ry="16" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.4" />
          <rect x="42" y="10" width="12" height="6" rx="1.5" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.3" />
          <circle cx="48" cy="31" r="7" fill="#93C5FD" fillOpacity="0.4" stroke="#FFFFFF" strokeWidth="1.3" />
          <circle cx="48" cy="31" r="2.5" fill="#FEF3C7" />
        </svg>
      );
    case 'garba-dandiya':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF7ED" />
          <path d="M26 42L66 12" stroke="#EA580C" strokeWidth="5" strokeLinecap="round" />
          <path d="M70 42L30 12" stroke="#0D9488" strokeWidth="5" strokeLinecap="round" />
          <circle cx="48" cy="27" r="6" fill="#FBBF24" />
          <circle cx="48" cy="27" r="2.5" fill="#FFFFFF" />
        </svg>
      );
    case 'rann-lion':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF3C7" />
          <rect y="38" width="96" height="16" fill="#FFFFFF" />
          <circle cx="48" cy="27" r="14" fill="#B45309" />
          <circle cx="48" cy="27" r="9.5" fill="#F59E0B" />
          <circle cx="44" cy="25" r="1.5" fill="#13233A" />
          <circle cx="52" cy="25" r="1.5" fill="#13233A" />
          <path d="M45 30H51L48 33Z" fill="#78350F" />
        </svg>
      );
    case 'gateway-ajanta':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#F1F5F9" />
          <rect y="42" width="96" height="12" fill="#0284C7" fillOpacity="0.35" />
          <path d="M20 42V21H76V42H57V31C57 26 53 22 48 22C43 22 39 26 39 31V42H20Z" fill="#D97706" fillOpacity="0.45" stroke="#78350F" strokeWidth="1.5" />
          <path d="M36 21L48 11L60 21" fill="#B45309" fillOpacity="0.6" />
        </svg>
      );
    case 'warli-paithani':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#7C2D12" />
          {[26, 48, 70].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="15" r="3" fill="#FFFFFF" />
              <path d={`M${cx - 6} 29L${cx} 20L${cx + 6} 29Z`} fill="#FFFFFF" />
              <path d={`M${cx - 6} 39L${cx} 29L${cx + 6} 39Z`} fill="#FFFFFF" />
            </g>
          ))}
          <path d="M14 45H82" stroke="#FBBF24" strokeWidth="2" />
        </svg>
      );
    case 'lavani-ganesh':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF2F2" />
          <circle cx="48" cy="27" r="16" fill="#EA580C" fillOpacity="0.18" />
          <path d="M48 12C54 12 58 17 58 24C58 29 53 33 48 33C48 38 52 40 55 37" stroke="#C8501F" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="48" cy="20" r="3" fill="#C8501F" />
          <path d="M38 16C34 22 35 28 38 29M58 16C62 22 61 28 58 29" stroke="#C8501F" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'golden-temple':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#EFF6FF" />
          <rect y="37" width="96" height="17" fill="#38BDF8" fillOpacity="0.45" />
          <rect x="28" y="23" width="40" height="15" fill="#FBBF24" stroke="#B45309" strokeWidth="1.4" />
          <path d="M35 23C35 15 41 11 48 8C55 11 61 15 61 23H35Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.4" />
          <rect x="44" y="28" width="8" height="10" fill="#78350F" />
        </svg>
      );
    case 'bhangra-dhol':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFFBEB" />
          <rect x="27" y="16" width="42" height="24" rx="8" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
          <ellipse cx="27" cy="28" rx="6" ry="12" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.5" />
          <ellipse cx="69" cy="28" rx="6" ry="12" fill="#FEF3C7" stroke="#78350F" strokeWidth="1.5" />
          <path d="M32 17L42 39L52 17L62 39" stroke="#FBBF24" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'kurukshetra-chakra':
    case 'akhara-dairy':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#ECFDF5" />
          <circle cx="48" cy="27" r="15" fill="#D98A16" fillOpacity="0.2" stroke="#B45309" strokeWidth="2.2" />
          <circle cx="48" cy="27" r="5" fill="#13233A" />
          <path d="M48 12V42M33 27H63M37.5 16.5L58.5 37.5M58.5 16.5L37.5 37.5" stroke="#B45309" strokeWidth="1.8" />
        </svg>
      );
    case 'bodhi-nalanda':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF3C7" />
          <path d="M48 10C58 17 61 28 58 36C54 41 42 41 38 36C35 28 38 17 48 10Z" fill="#15803D" fillOpacity="0.3" stroke="#15803D" strokeWidth="1.8" />
          <path d="M48 14V46M48 24L54 20M48 30L42 26M48 35L54 31" stroke="#14532D" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'madhubani':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFFBEB" />
          <rect x="6" y="6" width="84" height="42" stroke="#DC2626" strokeWidth="2" fill="none" />
          <path d="M30 27C40 16 56 16 66 27C56 38 40 38 30 27Z" fill="#F59E0B" stroke="#13233A" strokeWidth="1.6" />
          <path d="M66 27L76 20V34Z" fill="#0D9488" stroke="#13233A" strokeWidth="1.4" />
          <circle cx="41" cy="25" r="2" fill="#13233A" />
        </svg>
      );
    case 'chhath-sun':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFEDD5" />
          <circle cx="48" cy="27" r="14" fill="#EA580C" />
          <circle cx="48" cy="27" r="19" fill="none" stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="3 3" />
          <rect y="36" width="96" height="18" fill="#0284C7" fillOpacity="0.55" />
        </svg>
      );
    case 'waterfall':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#ECFDF5" />
          <path d="M8 54V16H36L40 54Z" fill="#475569" />
          <path d="M56 54L60 16H88V54Z" fill="#475569" />
          <path d="M36 16H60V46C55 50 41 50 36 46Z" fill="#38BDF8" />
          <path d="M42 20V42M48 18V45M54 20V42" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'durga-puja':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF2F2" />
          <circle cx="48" cy="27" r="16" fill="#DC2626" fillOpacity="0.16" />
          <path d="M37 20C39 14 44 12 48 12C52 12 57 14 59 20" stroke="#13233A" strokeWidth="2.2" fill="none" />
          <path d="M37 26C41 23 44 23 46 26C44 29 41 29 37 26Z" fill="#13233A" />
          <path d="M59 26C55 23 52 23 50 26C52 29 55 29 59 26Z" fill="#13233A" />
          <circle cx="48" cy="21" r="2.6" fill="#DC2626" />
        </svg>
      );
    case 'rabindra-baul':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFFBEB" />
          {/* Ektara folk instrument */}
          <ellipse cx="48" cy="36" rx="10" ry="11" fill="#C8501F" stroke="#78350F" strokeWidth="1.5" />
          <path d="M45 25L40 9M51 25L56 9" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="48" y1="11" x2="48" y2="36" stroke="#13233A" strokeWidth="1.2" />
        </svg>
      );
    case 'konark-wheel':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF7ED" />
          <circle cx="48" cy="27" r="18" fill="#D97706" fillOpacity="0.2" stroke="#9A3412" strokeWidth="2.5" />
          <circle cx="48" cy="27" r="5" fill="#9A3412" />
          <path d="M48 9V45M30 27H66M35 14L61 40M61 14L35 40" stroke="#9A3412" strokeWidth="1.8" />
        </svg>
      );
    case 'odissi-dance':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FDF2F8" />
          <path d="M48 11C53 11 56 15 52 19L59 42H37L44 19C40 15 43 11 48 11Z" fill="#BE123C" />
          <path d="M42 12L48 6L54 12" stroke="#FFFFFF" strokeWidth="2" fill="none" />
          <path d="M35 26C42 23 54 23 61 26" stroke="#FBBF24" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'dhokra-metal':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF3C7" />
          <path d="M26 39L38 14L48 28L58 14L70 39H26Z" fill="#92400E" fillOpacity="0.25" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="48" cy="24" r="6" fill="#D97706" />
        </svg>
      );
    case 'gopuram-temple':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF2F2" />
          <path d="M28 48L36 12H60L68 48H28Z" fill="#C8501F" stroke="#7F1D1D" strokeWidth="1.4" />
          <path d="M31 39H65M33 30H63M35 21H61" stroke="#FBBF24" strokeWidth="2" />
          <path d="M40 12L44 7M48 12V6M56 12L52 7" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'bharatanatyam':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF7ED" />
          <circle cx="48" cy="14" r="4.5" fill="#13233A" />
          <path d="M34 44L48 21L62 44H34Z" fill="#B91C1C" />
          <path d="M40 44L48 31L56 44Z" fill="#FBBF24" />
          <path d="M28 24C36 20 60 20 68 24" stroke="#B91C1C" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'kathakali':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#ECFDF5" />
          <circle cx="48" cy="29" r="14" fill="#16A34A" stroke="#14532D" strokeWidth="1.4" />
          <path d="M33 22C33 11 40 6 48 6C56 6 63 11 63 22Z" fill="#FBBF24" stroke="#B91C1C" strokeWidth="2" />
          <circle cx="43" cy="27" r="2" fill="#13233A" />
          <circle cx="53" cy="27" r="2" fill="#13233A" />
          <path d="M42 35C45 38 51 38 54 35" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'backwater-boat':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#E0F2FE" />
          <rect y="33" width="96" height="21" fill="#0284C7" fillOpacity="0.45" />
          {/* Kettuvallam boat / snake boat */}
          <path d="M16 36C28 45 68 45 82 32C78 39 20 42 16 36Z" fill="#78350F" />
          <path d="M32 36C36 24 58 24 62 36Z" fill="#D97706" />
        </svg>
      );
    case 'hampi-chariot':
    case 'yakshagana':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FEF3C7" />
          <path d="M26 38V22L48 11L70 22V38H26Z" fill="#D97706" fillOpacity="0.35" stroke="#78350F" strokeWidth="1.6" />
          <circle cx="35" cy="40" r="6" fill="#FFFBEB" stroke="#78350F" strokeWidth="2" />
          <circle cx="61" cy="40" r="6" fill="#FFFBEB" stroke="#78350F" strokeWidth="2" />
        </svg>
      );
    case 'charminar':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#F5F3FF" />
          <rect x="29" y="21" width="38" height="26" fill="#FDE68A" stroke="#78350F" strokeWidth="1.4" />
          <rect x="27" y="10" width="5" height="37" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
          <rect x="64" y="10" width="5" height="37" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
          <path d="M41 47V32C41 28 55 28 55 32V47Z" fill="#7C3AED" fillOpacity="0.25" stroke="#5B21B6" strokeWidth="1.4" />
        </svg>
      );
    case 'bathukamma':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FDF2F8" />
          <rect x="26" y="38" width="44" height="8" rx="3" fill="#EC4899" />
          <rect x="31" y="30" width="34" height="8" rx="3" fill="#F59E0B" />
          <rect x="36" y="22" width="24" height="8" rx="3" fill="#10B981" />
          <circle cx="48" cy="16" r="5" fill="#7C3AED" />
        </svg>
      );
    case 'kuchipudi':
    case 'kalamkari':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFFBEB" />
          <circle cx="48" cy="27" r="14" fill="#CA8A04" fillOpacity="0.25" stroke="#B45309" strokeWidth="1.8" />
          <path d="M36 41L48 16L60 41H36Z" fill="#EA580C" fillOpacity="0.7" />
        </svg>
      );
    case 'coastal-palm':
    case 'coral-reef':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#E0F2FE" />
          <rect y="36" width="96" height="18" fill="#0284C7" fillOpacity="0.5" />
          <circle cx="72" cy="14" r="6" fill="#FBBF24" />
          <path d="M36 42C36 28 40 20 44 16M44 16C34 12 24 14 20 19M44 16C52 10 62 12 66 17M44 16C38 20 33 25 32 29" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'rhino-tea':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#ECFDF5" />
          {/* Kaziranga One-Horned Rhino silhouette */}
          <path d="M22 39V26C22 21 29 19 39 19H58C64 19 68 23 70 28L75 23L74 31C71 34 65 35 62 35V42H55V35H35V42H27V39H22Z" fill="#475569" />
          <circle cx="66" cy="25" r="1.4" fill="#FFFFFF" />
        </svg>
      );
    case 'bihu-gamosa':
    case 'root-bridge':
    case 'drums-fest':
    case 'hornbill-shawl':
    case 'loktak-ras':
    case 'bamboo-dance':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFFFFF" />
          <rect x="6" y="8" width="84" height="38" rx="4" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2" />
          <path d="M16 27L28 17L40 27L28 37Z" fill="#DC2626" />
          <path d="M40 27L52 17L64 27L52 37Z" fill="#13233A" />
          <path d="M64 27L76 17L84 27L76 37Z" fill="#DC2626" />
        </svg>
      );
    case 'monastery-peaks':
    case 'pangong-gompa':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#E0F2FE" />
          <path d="M0 32L24 12L46 28L72 10L96 32V54H0Z" fill="#FFFFFF" />
          <rect y="39" width="96" height="15" fill="#0284C7" fillOpacity="0.65" />
          {/* Hilltop Ladakhi Gompa */}
          <rect x="33" y="23" width="30" height="13" fill="#FFFBEB" stroke="#7F1D1D" strokeWidth="1.3" />
          <rect x="31" y="20" width="34" height="4" fill="#991B1B" />
        </svg>
      );
    case 'dal-shikara':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#E0F2FE" />
          <path d="M0 31L26 12L54 27L78 14L96 31Z" fill="#94A3B8" fillOpacity="0.45" />
          <rect y="31" width="96" height="23" fill="#38BDF8" fillOpacity="0.5" />
          {/* Shikara boat + canopy */}
          <path d="M18 39C36 46 64 46 80 35C71 40 28 41 18 39Z" fill="#78350F" />
          <path d="M37 36V25H59V36" fill="#DC2626" fillOpacity="0.8" />
          <path d="M35 25L48 20L61 25H35Z" fill="#FBBF24" />
        </svg>
      );
    case 'pashmina':
    case 'cham-mask':
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF1F2" />
          <circle cx="48" cy="27" r="15" fill="#B91C1C" fillOpacity="0.85" stroke="#FBBF24" strokeWidth="2" />
          <circle cx="42" cy="24" r="2.2" fill="#FFFFFF" />
          <circle cx="54" cy="24" r="2.2" fill="#FFFFFF" />
          <path d="M40 33H56" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'india-gate':
    case 'rock-garden':
    case 'matrimandir':
    default:
      return (
        <svg viewBox="0 0 96 54" className="w-full h-full" aria-hidden="true">
          <rect width="96" height="54" fill="#FFF7ED" />
          <rect x="28" y="13" width="40" height="33" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.4" />
          <path d="M40 46V27C40 22 56 22 56 27V46Z" fill="#EFF6FF" stroke="#9A3412" strokeWidth="1.4" />
          <rect x="24" y="10" width="48" height="4" fill="#9A3412" />
        </svg>
      );
  }
};
