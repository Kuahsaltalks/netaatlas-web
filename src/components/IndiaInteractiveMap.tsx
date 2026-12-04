import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  Info,
  Lock,
  Unlock,
  Sparkles,
  ChevronDown,
} from 'lucide-react';
import { INDIA_MAP_VIEWBOX, INDIA_STATE_PATHS } from '../data/indiaMapPaths';
import { STATE_CULTURE_BY_SLUG } from '../data/stateCulture';
import { CulturalMotifArtwork } from './CulturalIcons';
import { CulturalPointerScene } from './CulturalPointerVisuals';
import { useApp } from '../context/AppContext';
import { translations } from '../i18n/translations';
import {
  AssemblyStateSummary,
  loadAssemblyLatest,
  loadStatesSummary,
  StateSummaryMeta,
} from '../services/dataLoader';

const SVG_TO_SLUG: Record<string, string> = {
  'Rajasthan': 'rajasthan',
  'Uttar Pradesh': 'uttar-pradesh',
  'Maharashtra': 'maharashtra',
  'Gujarat': 'gujarat',
  'Madhya Pradesh': 'madhya-pradesh',
  'Bihar': 'bihar',
  'West Bengal': 'west-bengal',
  'Tamil Nadu': 'tamil-nadu',
  'Karnataka': 'karnataka',
  'Kerala': 'kerala',
  'Telangana': 'telangana',
  'Andhra Pradesh': 'andhra-pradesh',
  'Odisha': 'odisha',
  'Punjab': 'punjab',
  'Haryana': 'haryana',
  'Assam': 'assam',
  'Jharkhand': 'jharkhand',
  'Chhattisgarh': 'chhattisgarh',
  'Uttarakhand': 'uttarakhand',
  'Himachal Pradesh': 'himachal-pradesh',
  'Delhi': 'delhi',
  'Jammu and Kashmir': 'jammu-and-kashmir',
  'Goa': 'goa',
  'Tripura': 'tripura',
  'Manipur': 'manipur',
  'Meghalaya': 'meghalaya',
  'Nagaland': 'nagaland',
  'Mizoram': 'mizoram',
  'Arunachal Pradesh': 'arunachal-pradesh',
  'Sikkim': 'sikkim',
  'Ladakh': 'ladakh',
  'Puducherry': 'puducherry',
  'Chandigarh': 'chandigarh',
  'Andaman and Nicobar Islands': 'andaman-and-nicobar-islands',
  'Dadra and Nagar Haveli and Daman and Diu': 'dadra-and-nagar-haveli-and-daman-and-diu',
  'Lakshadweep': 'lakshadweep',
};

const PARTY_COLOR_MAP: Record<string, string> = {
  BJP: '#EA6A1A',
  INC: '#2563EB',
  AITC: '#0D9488',
  DMK: '#B91C1C',
  AAP: '#0284C7',
  TDP: '#CA8A04',
  BJD: '#15803D',
  'JD(U)': '#0F766E',
  JMM: '#16A34A',
  CPI: '#DC2626',
  'CPI(M)': '#DC2626',
  JKN: '#4F46E5',
  ZPM: '#4F46E5',
  SKM: '#0891B2',
  NPF: '#7C3AED',
  NPP: '#7C3AED',
};

const FEATURED_UT_AND_STATE_PILLS: { slug: string; name: string; nameHi: string }[] = [
  { slug: 'rajasthan', name: 'Rajasthan', nameHi: 'राजस्थान' },
  { slug: 'uttar-pradesh', name: 'Uttar Pradesh', nameHi: 'उत्तर प्रदेश' },
  { slug: 'madhya-pradesh', name: 'Madhya Pradesh', nameHi: 'मध्य प्रदेश' },
  { slug: 'himachal-pradesh', name: 'Himachal Pradesh', nameHi: 'हिमाचल प्रदेश' },
  { slug: 'uttarakhand', name: 'Uttarakhand', nameHi: 'उत्तराखंड' },
  { slug: 'maharashtra', name: 'Maharashtra', nameHi: 'महाराष्ट्र' },
  { slug: 'telangana', name: 'Telangana', nameHi: 'तेलंगाना' },
  { slug: 'delhi', name: 'Delhi', nameHi: 'दिल्ली' },
  { slug: 'chandigarh', name: 'Chandigarh', nameHi: 'चंडीगढ़' },
  { slug: 'lakshadweep', name: 'Lakshadweep', nameHi: 'लक्षद्वीप' },
  { slug: 'ladakh', name: 'Ladakh', nameHi: 'लद्दाख' },
];

export const IndiaInteractiveMap: React.FC = () => {
  const { lang } = useApp();
  const t = translations[lang];

  const [previewSlug, setPreviewSlug] = useState<string>('rajasthan');
  const [lockedSlug, setLockedSlug] = useState<string | null>(null);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const [mode, setMode] = useState<'coverage' | 'party'>('coverage');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const detailsPanelRef = useRef<HTMLDivElement | null>(null);
  const [statesSummary, setStatesSummary] = useState<Record<string, StateSummaryMeta>>({});
  const [assemblyMap, setAssemblyMap] = useState<Record<string, AssemblyStateSummary>>({});

  useEffect(() => {
    let alive = true;
    loadStatesSummary()
      .then((map) => {
        if (alive) setStatesSummary(map);
      })
      .catch(() => {});

    loadAssemblyLatest()
      .then((list) => {
        if (!alive) return;
        const m: Record<string, AssemblyStateSummary> = {};
        list.forEach((a) => {
          m[a.slug] = a;
        });
        setAssemblyMap(m);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  const panelSlug = lockedSlug || previewSlug;
  const hoveredCulture = hoveredSlug ? STATE_CULTURE_BY_SLUG[hoveredSlug] : null;
  const panelCulture = STATE_CULTURE_BY_SLUG[panelSlug];

  const handleStateHover = (svgName: string) => {
    const slug = SVG_TO_SLUG[svgName];
    if (!slug) return;
    setHoveredSlug(slug);
    if (!lockedSlug) {
      setPreviewSlug(slug);
    }
  };

  const handleStateClick = (slug: string) => {
    if (lockedSlug === slug) {
      setLockedSlug(null);
      setPreviewSlug(slug);
      setHoveredSlug(null);
    } else {
      setLockedSlug(slug);
      setPreviewSlug(slug);
      setHoveredSlug(slug);
    }
  };

  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.2).toFixed(2)));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleZoomIn = () => {
    setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(2))));
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const selectedMeta = statesSummary[panelSlug];
  const selectedAssembly = assemblyMap[panelSlug];
  const selectedName =
    lang === 'hi' && panelCulture
      ? panelCulture.nameHi
      : selectedMeta?.state ||
        Object.keys(SVG_TO_SLUG).find((k) => SVG_TO_SLUG[k] === panelSlug) ||
        'Rajasthan';

  const getFill = (svgName: string): string => {
    const slug = SVG_TO_SLUG[svgName];
    const isSel = slug === panelSlug;
    const isHov = slug === hoveredSlug;

    if (mode === 'party') {
      const assem = slug ? assemblyMap[slug] : undefined;
      const topParty = assem?.parties?.[0]?.party;
      const base = topParty ? PARTY_COLOR_MAP[topParty] || '#475569' : '#E5E0D5';
      if (isSel) return '#13233A';
      if (isHov) return base;
      return base;
    }

    if (isSel) return '#C8501F';
    if (isHov) return '#E07A4B';
    if (slug && ['rajasthan', 'uttar-pradesh', 'maharashtra', 'telangana', 'karnataka', 'gujarat'].includes(slug)) {
      return '#F0BCA2';
    }
    return '#E5E0D5';
  };

  let rawPctX = 50;
  let rawPctY = 50;
  let cardLeftPct = 50;
  let cardTopPct = 50;
  let popBelow = false;

  if (hoveredCulture) {
    const baseX = (hoveredCulture.anchorX / 560) * 100;
    const baseY = (hoveredCulture.anchorY / 626) * 100;
    rawPctX = 50 + (baseX - 50) * zoom + (pan.x / 460) * 100;
    rawPctY = 50 + (baseY - 50) * zoom + (pan.y / 514) * 100;
    cardLeftPct = Math.max(33, Math.min(67, rawPctX));
    cardTopPct = Math.max(6, Math.min(92, rawPctY));
    popBelow = rawPctY < 41;
  }

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-3xl p-4 sm:p-7 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
            {t.browseMapEyebrow}
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
            {t.browseMapTitle}
          </h2>
          <p className="hidden lg:block text-xs text-[#526176] mt-0.5">
            {lang === 'hi'
              ? 'राज्य की तस्वीर व सांस्कृतिक पहचान देखने के लिए होवर करें · साइड पैनल लॉक करने के लिए राज्य पर क्लिक करें'
              : 'Hover any state for illustrated cultural cards · Click any state to lock it in the panel'}
          </p>
          <p className="lg:hidden text-xs text-[#526176] mt-0.5">
            {lang === 'hi'
              ? 'किसी राज्य पर टैप करें, फिर नक्शे के ठीक नीचे "सीटें देखें →" बटन दबाएँ'
              : 'Tap any state below, then tap the "Open Seats →" button pinned directly under the map'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-nowrap sm:flex-wrap max-w-full">
          <div
            role="group"
            aria-label={lang === 'hi' ? 'मानचित्र रंग मोड' : 'Map coloring mode'}
            className="flex bg-[#F2EEE7] p-0.5 sm:p-1 rounded-xl border border-[#E5DFD3] text-[11px] sm:text-xs font-semibold shrink-0"
          >
            <button
              type="button"
              aria-pressed={mode === 'coverage'}
              onClick={() => setMode('coverage')}
              className={`px-2 sm:px-3 py-1.5 min-h-[34px] sm:min-h-[36px] rounded-lg transition whitespace-nowrap ${
                mode === 'coverage' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176] hover:text-[#13233A]'
              }`}
            >
              {lang === 'hi' ? 'सक्रिय फ़ोकस' : 'Active Focus'}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'party'}
              onClick={() => setMode('party')}
              className={`px-2 sm:px-3 py-1.5 min-h-[34px] sm:min-h-[36px] rounded-lg transition whitespace-nowrap ${
                mode === 'party' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176] hover:text-[#13233A]'
              }`}
            >
              {lang === 'hi' ? 'विधान सभा विजेता' : 'Assembly Winner'}
            </button>
          </div>

          <div className="flex items-center gap-0.5 sm:gap-1 bg-[#F2EEE7] p-0.5 sm:p-1 rounded-xl border border-[#E5DFD3] shrink-0">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 1}
              aria-label={lang === 'hi' ? 'ज़ूम कम करें' : 'Zoom out'}
              className="p-1.5 sm:p-2 min-w-[32px] sm:min-w-[36px] min-h-[34px] sm:min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-40 text-[#13233A] transition"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 1.6}
              aria-label={lang === 'hi' ? 'ज़ूम बढ़ाएँ' : 'Zoom in'}
              className="p-1.5 sm:p-2 min-w-[32px] sm:min-w-[36px] min-h-[34px] sm:min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-40 text-[#13233A] transition"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {(zoom > 1 || pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={handleResetView}
                aria-label={lang === 'hi' ? 'मानचित्र रीसेट करें' : 'Reset map view'}
                className="p-1.5 sm:p-2 min-w-[32px] sm:min-w-[36px] min-h-[34px] sm:min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white text-[#C8501F] transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Map SVG Canvas + Illustrated Cultural Picture Card Overlay */}
        <div
          className="lg:col-span-7 min-w-0 bg-[#FAF8F4] rounded-2xl border border-[#E5DFD3] p-2.5 sm:p-3 relative overflow-hidden"
          onMouseLeave={() => setHoveredSlug(null)}
        >
          {/* Floating Status Pill Top-Left */}
          <div className="flex items-center justify-between gap-2 mb-1 relative z-10 pointer-events-none">
            {lockedSlug ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#13233A] text-white text-[11px] font-bold shadow-xs">
                <Lock className="w-3 h-3 text-[#F8C49B]" aria-hidden="true" />
                {lang === 'hi' ? `${selectedName} लॉक है` : `Locked: ${selectedName}`}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 border border-[#E5DFD3] text-[#526176] text-[11px] font-semibold">
                <Sparkles className="w-3 h-3 text-[#C8501F]" aria-hidden="true" />
                <span className="hidden lg:inline">
                  {lang === 'hi' ? 'होवर: संस्कृति चित्र · क्लिक: लॉक' : 'Hover: Cultural Picture Cards · Click: Lock'}
                </span>
                <span className="lg:hidden">
                  {lang === 'hi' ? 'किसी राज्य पर टैप करें' : 'Tap any state below'}
                </span>
              </span>
            )}
          </div>

          <div className="relative max-w-[310px] sm:max-w-[460px] mx-auto">
            <div
              className={`flex justify-center transition-transform duration-150 ease-out ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
              onPointerDown={(e) => {
                if (zoom <= 1) return;
                dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
              }}
              onPointerMove={(e) => {
                if (!dragStartRef.current) return;
                const dx = e.clientX - dragStartRef.current.x;
                const dy = e.clientY - dragStartRef.current.y;
                setPan({
                  x: Math.max(-140, Math.min(140, dragStartRef.current.panX + dx)),
                  y: Math.max(-160, Math.min(160, dragStartRef.current.panY + dy)),
                });
              }}
              onPointerUp={() => {
                dragStartRef.current = null;
              }}
              onPointerLeave={() => {
                dragStartRef.current = null;
              }}
            >
              <svg
                viewBox={INDIA_MAP_VIEWBOX}
                className="w-full h-auto select-none"
                role="img"
                aria-label={
                  lang === 'hi'
                    ? 'भारत के 36 राज्यों और केंद्र शासित प्रदेशों का इंटरैक्टिव सांस्कृतिक और चुनावी नक्शा'
                    : 'Interactive political and cultural map of all 36 States and Union Territories of India'
                }
              >
                {INDIA_STATE_PATHS.map((st) => {
                  const slug = SVG_TO_SLUG[st.name] || 'rajasthan';
                  const isLocked = lockedSlug === slug;
                  const isHovered = hoveredSlug === slug;
                  return (
                    <path
                      key={st.name}
                      d={st.d}
                      fill={getFill(st.name)}
                      className="india-state-path"
                      style={
                        isLocked
                          ? { stroke: '#13233A', strokeWidth: 2 }
                          : isHovered
                            ? { stroke: '#13233A', strokeWidth: 1.5 }
                            : undefined
                      }
                      onMouseEnter={() => handleStateHover(st.name)}
                      onFocus={() => handleStateHover(st.name)}
                      onClick={() => handleStateClick(slug)}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isLocked}
                      aria-label={`${st.name}${isLocked ? (lang === 'hi' ? ' (लॉक)' : ' (Locked)') : ''}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleStateClick(slug);
                        }
                      }}
                    />
                  );
                })}
              </svg>
            </div>

            {/* Pulsing Anchor Beacon on Hovered State */}
            {hoveredCulture && rawPctX >= 2 && rawPctX <= 98 && rawPctY >= 2 && rawPctY <= 98 && (
              <div
                aria-hidden="true"
                className="absolute pointer-events-none z-20"
                style={{ left: `${rawPctX}%`, top: `${rawPctY}%`, transform: 'translate(-50%, -50%)' }}
              >
                <span
                  className="cultural-beacon-ring block w-5 h-5 rounded-full"
                  style={{ backgroundColor: hoveredCulture.accent }}
                />
                <span
                  className="absolute inset-0 m-auto w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm"
                  style={{ backgroundColor: hoveredCulture.accent }}
                />
              </div>
            )}

            {/* Smooth Floating Illustrated Cultural Identity Pop-Up (no native browser tooltip overlap) */}
            {hoveredCulture && (
              <div
                key={hoveredCulture.slug}
                aria-hidden="true"
                className="cultural-popup-enter pointer-events-none absolute z-30 w-[274px] sm:w-[322px]"
                style={
                  {
                    left: `${cardLeftPct}%`,
                    top: `${cardTopPct}%`,
                    '--pop-y': popBelow ? '16px' : 'calc(-100% - 14px)',
                  } as React.CSSProperties
                }
              >
                <div
                  className="bg-white/95 backdrop-blur-md rounded-2xl border shadow-2xl p-3 space-y-2.5"
                  style={{ borderColor: `${hoveredCulture.accent}55` }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="shrink-0">
                      <CulturalMotifArtwork
                        motif={hoveredCulture.motif}
                        accent={hoveredCulture.accent}
                        className="w-9 h-9"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[10px] font-extrabold uppercase tracking-wider truncate"
                        style={{ color: hoveredCulture.accent }}
                      >
                        {lang === 'hi' ? hoveredCulture.famousForHi : hoveredCulture.famousForEn}
                      </div>
                      <div className="font-bold text-sm text-[#13233A] truncate">
                        {lang === 'hi' ? hoveredCulture.nameHi : hoveredCulture.nameEn}
                      </div>
                    </div>
                  </div>

                  {/* 3 Pictorial Visual Mini-Cards with label inside each picture tile */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {(lang === 'hi' ? hoveredCulture.highlightsHi : hoveredCulture.highlightsEn).map((item, idx) => (
                      <div
                        key={item}
                        style={{ animationDelay: `${45 + idx * 55}ms` }}
                        className="cultural-chip-enter rounded-xl overflow-hidden border border-[#E5DFD3] bg-[#FAF8F4] shadow-2xs flex flex-col"
                      >
                        <div className="h-11 sm:h-12 w-full overflow-hidden border-b border-[#E5DFD3]/70">
                          <CulturalPointerScene
                            visual={hoveredCulture.visuals[idx]}
                            accent={hoveredCulture.accent}
                          />
                        </div>
                        <div className="px-1 py-1 text-[9.5px] sm:text-[10px] font-bold text-[#13233A] leading-tight text-center min-h-[28px] flex items-center justify-center">
                          <span>{item}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] text-[#526176] pt-1 border-t border-[#E5DFD3]/70 flex items-center justify-between gap-2">
                    <span className="truncate font-medium">
                      {lockedSlug === hoveredCulture.slug
                        ? lang === 'hi'
                          ? '🔒 लॉक है — नीचे "सीटें →" या दाएँ पैनल से खोलें'
                          : '🔒 Locked — tap "Open Seats →" below or inspect panel'
                        : lockedSlug
                          ? lang === 'hi'
                            ? 'क्लिक करें: यह राज्य लॉक करें'
                            : 'Click to switch lock here'
                          : lang === 'hi'
                            ? 'क्लिक करें: राज्य लॉक करें'
                            : 'Click / tap state to lock details'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Direct Action Dock: visible right below the map SVG without hunting down the page */}
          <div className="lg:hidden mt-3 rounded-2xl bg-[#13233A] text-white p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#F8C49B] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0E7A57] animate-pulse shrink-0" />
                {lockedSlug
                  ? lang === 'hi'
                    ? 'लॉक किया गया राज्य'
                    : 'Selected State'
                  : lang === 'hi'
                    ? 'सक्रिय राज्य'
                    : 'Active State'}
              </div>
              <div className="font-bold text-base truncate">{selectedName}</div>
              <div className="text-[11px] text-slate-300 tabular">
                {selectedMeta
                  ? `${selectedMeta.lsSeats} ${lang === 'hi' ? 'लोक सभा' : 'Lok Sabha'}${selectedMeta.vsSeats ? ` · ${selectedMeta.vsSeats} ${lang === 'hi' ? 'विधान सभा' : 'Assembly'}` : ''}`
                  : lang === 'hi'
                    ? 'आधिकारिक चुनावी अभिलेख'
                    : 'Verified electoral record'}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => detailsPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition"
              >
                <span>{lang === 'hi' ? 'विवरण' : 'Summary'}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <Link
                to={`/state/${panelSlug}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold shadow-xs transition"
              >
                <span>{lang === 'hi' ? `${selectedName} सीटें →` : `Open ${selectedName} Seats →`}</span>
              </Link>
            </div>
          </div>

          {mode === 'coverage' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526176] pt-3 mt-2 border-t border-[#E5DFD3]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#C8501F]" />{' '}
                  {lang === 'hi' ? 'चयनित / लॉक' : 'Selected / Locked'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#F0BCA2]" />{' '}
                  {lang === 'hi' ? 'प्रमुख फ़ोकस' : 'Featured Focus'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#E5E0D5]" />{' '}
                  {lang === 'hi' ? 'पूर्ण अभिलेख' : 'Full Archive'}
                </span>
              </div>
              <span>
                {zoom > 1
                  ? lang === 'hi'
                    ? 'पैन करने के लिए ड्रैग करें'
                    : 'Drag map to pan'
                  : lang === 'hi'
                    ? 'होवर: संस्कृति · क्लिक: लॉक'
                    : 'Hover for culture · Click to lock'}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[#526176] pt-3 mt-2 border-t border-[#E5DFD3]">
              {[
                { label: 'BJP', color: '#EA6A1A' },
                { label: 'INC', color: '#2563EB' },
                { label: 'AITC', color: '#0D9488' },
                { label: 'DMK', color: '#B91C1C' },
                { label: 'AAP', color: '#0284C7' },
                { label: 'TDP', color: '#CA8A04' },
                { label: lang === 'hi' ? 'क्षेत्रीय दल' : 'State Party', color: '#4F46E5' },
                { label: lang === 'hi' ? 'केंद्र शासित / कोई विधान सभा नहीं' : 'UT (No Assembly)', color: '#E5E0D5' },
              ].map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: item.color }} />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Selected / Locked State Panel */}
        <div ref={detailsPanelRef} id="state-details-panel" className="lg:col-span-5 min-w-0 space-y-4 scroll-mt-20">
          <div className="bg-[#FAF8F4] border border-[#E5DFD3] rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0E7A57]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {lang === 'hi' ? 'ECI सत्यापित डेटा' : 'ECI Verified Snapshot'}
                </div>
                <h3 className="font-editorial text-3xl font-semibold text-[#13233A] mt-0.5">{selectedName}</h3>
                <p className="text-xs text-[#526176] mt-0.5">
                  {selectedAssembly
                    ? `${selectedAssembly.headline} (${selectedAssembly.year} ${lang === 'hi' ? 'विधान सभा' : 'Assembly'})`
                    : lang === 'hi'
                      ? '2024 लोक सभा और आधिकारिक राज्य चुनावी रिकॉर्ड'
                      : '2024 Lok Sabha & official state electoral records'}
                </p>
              </div>

              {lockedSlug ? (
                <button
                  type="button"
                  onClick={() => setLockedSlug(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-full bg-[#13233A] hover:bg-[#1E3557] text-white text-[11px] font-bold transition shadow-2xs"
                  title={lang === 'hi' ? 'लॉक हटाकर होवर-प्रीव्यू चालू करें' : 'Unlock to re-enable hover preview'}
                >
                  <Lock className="w-3 h-3 text-[#F8C49B]" aria-hidden="true" />
                  <span>{lang === 'hi' ? 'लॉक है · खोलें' : 'Locked · Unlock'}</span>
                  <Unlock className="w-3 h-3 opacity-80" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setLockedSlug(panelSlug)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-full bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-[#526176] hover:text-[#13233A] text-[11px] font-semibold transition"
                >
                  <Unlock className="w-3 h-3 text-[#C8501F]" aria-hidden="true" />
                  <span>{lang === 'hi' ? 'इसे लॉक करें' : 'Lock State'}</span>
                </button>
              )}
            </div>

            {/* Cultural Identity Mini-Gallery synced inside Panel */}
            {panelCulture && (
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-3 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <CulturalMotifArtwork
                    motif={panelCulture.motif}
                    accent={panelCulture.accent}
                    className="w-9 h-9 shrink-0"
                  />
                  <div className="min-w-0">
                    <div
                      className="text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ color: panelCulture.accent }}
                    >
                      {lang === 'hi' ? panelCulture.famousForHi : panelCulture.famousForEn}
                    </div>
                    <div className="text-[11px] text-[#526176] leading-snug">
                      {lang === 'hi' ? panelCulture.taglineHi : panelCulture.taglineEn}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(lang === 'hi' ? panelCulture.highlightsHi : panelCulture.highlightsEn).map((item, idx) => (
                    <div
                      key={item}
                      className="rounded-lg overflow-hidden border border-[#E5DFD3]/90 bg-[#FAF8F4] flex flex-col"
                    >
                      <div className="h-9 w-full overflow-hidden border-b border-[#E5DFD3]/70">
                        <CulturalPointerScene visual={panelCulture.visuals[idx]} accent={panelCulture.accent} />
                      </div>
                      <div className="px-1 py-1 text-[9.5px] font-bold text-[#13233A] leading-tight text-center min-h-[24px] flex items-center justify-center">
                        <span>{item}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-2.5">
                <div className="text-lg font-extrabold text-[#13233A] tabular">{selectedMeta?.lsSeats ?? '—'}</div>
                <div className="text-[11px] text-[#526176] font-medium">
                  {lang === 'hi' ? 'लोक सभा' : 'Lok Sabha'}
                </div>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-2.5">
                <div className="text-lg font-extrabold text-[#13233A] tabular">
                  {selectedMeta?.vsSeats ? selectedMeta.vsSeats : '—'}
                </div>
                <div className="text-[11px] text-[#526176] font-medium">
                  {lang === 'hi' ? 'विधान सभा' : 'Assembly'}
                </div>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-2.5">
                <div className="text-lg font-extrabold text-[#C8501F] tabular">
                  {selectedMeta?.totalRecords ?? '—'}
                </div>
                <div className="text-[11px] text-[#526176] font-medium">
                  {lang === 'hi' ? 'दर्ज सीटें' : 'Seats Indexed'}
                </div>
              </div>
            </div>

            {selectedAssembly && (
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-3 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#526176]">
                  {lang === 'hi' ? 'ताज़ा विधान सभा सारांश' : 'Latest Assembly Summary'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedAssembly.parties.slice(0, 5).map((p) => (
                    <span
                      key={p.party}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] text-[11px] font-bold text-[#13233A]"
                    >
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                      {p.party}: {p.seats}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Link
                to={`/state/${panelSlug}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 min-h-[42px] rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition shadow-xs"
              >
                {lang === 'hi' ? `${selectedName} की सभी सीटें देखें` : `Open ${selectedName} Seats`}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link
                to={`/netas?state=${encodeURIComponent(selectedMeta?.state || 'Rajasthan')}`}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 min-h-[42px] rounded-xl bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-bold text-[#13233A] transition"
              >
                {lang === 'hi' ? 'सांसद व विधायक' : 'MPs & MLAs'}
              </Link>
            </div>
          </div>

          {/* Quick pills including Himachal, Uttarakhand, MP, and small UTs */}
          <div className="flex flex-wrap gap-1.5 items-center text-[11px]">
            <Info className="w-3.5 h-3.5 text-[#526176] shrink-0" aria-hidden="true" />
            {FEATURED_UT_AND_STATE_PILLS.map((st) => (
              <button
                key={st.slug}
                type="button"
                aria-pressed={panelSlug === st.slug}
                onMouseEnter={() => {
                  setHoveredSlug(st.slug);
                  if (!lockedSlug) setPreviewSlug(st.slug);
                }}
                onMouseLeave={() => setHoveredSlug(null)}
                onClick={() => {
                  setLockedSlug(st.slug);
                  setPreviewSlug(st.slug);
                }}
                className={`px-2.5 py-1.5 min-h-[34px] rounded-full font-semibold border transition ${
                  panelSlug === st.slug
                    ? 'bg-[#13233A] text-white border-[#13233A]'
                    : 'bg-white text-[#526176] border-[#E5DFD3] hover:text-[#13233A]'
                }`}
              >
                {lang === 'hi' ? st.nameHi : st.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
