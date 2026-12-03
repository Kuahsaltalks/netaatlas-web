import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ZoomIn, ZoomOut, RotateCcw, ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { INDIA_MAP_VIEWBOX, INDIA_STATE_PATHS } from '../data/indiaMapPaths';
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
  { slug: 'maharashtra', name: 'Maharashtra', nameHi: 'महाराष्ट्र' },
  { slug: 'telangana', name: 'Telangana', nameHi: 'तेलंगाना' },
  { slug: 'west-bengal', name: 'West Bengal', nameHi: 'पश्चिम बंगाल' },
  { slug: 'tamil-nadu', name: 'Tamil Nadu', nameHi: 'तमिलनाडु' },
  { slug: 'delhi', name: 'Delhi', nameHi: 'दिल्ली' },
  { slug: 'chandigarh', name: 'Chandigarh', nameHi: 'चंडीगढ़' },
  { slug: 'lakshadweep', name: 'Lakshadweep', nameHi: 'लक्षद्वीप' },
  { slug: 'puducherry', name: 'Puducherry', nameHi: 'पुदुचेरी' },
  { slug: 'ladakh', name: 'Ladakh', nameHi: 'लद्दाख' },
];

export const IndiaInteractiveMap: React.FC = () => {
  const { lang } = useApp();
  const t = translations[lang];
  const [selectedSlug, setSelectedSlug] = useState<string>('rajasthan');
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [mode, setMode] = useState<'coverage' | 'party'>('coverage');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [statesSummary, setStatesSummary] = useState<Record<string, StateSummaryMeta>>({});
  const [assemblyMap, setAssemblyMap] = useState<Record<string, AssemblyStateSummary>>({});

  useEffect(() => {
    let alive = true;
    loadStatesSummary()
      .then((map) => {
        if (!alive) return;
        setStatesSummary(map);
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

  const selectedMeta = statesSummary[selectedSlug];
  const selectedAssembly = assemblyMap[selectedSlug];
  const selectedName =
    selectedMeta?.state ||
    Object.keys(SVG_TO_SLUG).find((k) => SVG_TO_SLUG[k] === selectedSlug) ||
    'Rajasthan';

  const getFill = (svgName: string): string => {
    const slug = SVG_TO_SLUG[svgName];
    const isSel = slug === selectedSlug;
    const isHov = svgName === hoveredName;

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
          <p className="text-xs text-[#526176] mt-0.5">{t.browseMapSub}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div
            role="group"
            aria-label={lang === 'hi' ? 'मानचित्र रंग मोड' : 'Map coloring mode'}
            className="flex bg-[#F2EEE7] p-1 rounded-xl border border-[#E5DFD3] text-xs font-semibold"
          >
            <button
              type="button"
              aria-pressed={mode === 'coverage'}
              onClick={() => setMode('coverage')}
              className={`px-3 py-1.5 min-h-[36px] rounded-lg transition ${
                mode === 'coverage' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176] hover:text-[#13233A]'
              }`}
            >
              {lang === 'hi' ? 'सक्रिय फ़ोकस' : 'Active Focus'}
            </button>
            <button
              type="button"
              aria-pressed={mode === 'party'}
              onClick={() => setMode('party')}
              className={`px-3 py-1.5 min-h-[36px] rounded-lg transition ${
                mode === 'party' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176] hover:text-[#13233A]'
              }`}
            >
              {lang === 'hi' ? 'विधान सभा विजेता' : 'Assembly Winner'}
            </button>
          </div>

          <div className="flex items-center gap-1 bg-[#F2EEE7] p-1 rounded-xl border border-[#E5DFD3]">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 1}
              aria-label={lang === 'hi' ? 'ज़ूम कम करें' : 'Zoom out'}
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-40 text-[#13233A] transition"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 1.6}
              aria-label={lang === 'hi' ? 'ज़ूम बढ़ाएँ' : 'Zoom in'}
              className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white disabled:opacity-40 text-[#13233A] transition"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {(zoom > 1 || pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={handleResetView}
                aria-label={lang === 'hi' ? 'मानचित्र रीसेट करें' : 'Reset map view'}
                className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white text-[#C8501F] transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Map SVG Canvas */}
        <div className="lg:col-span-7 bg-[#FAF8F4] rounded-2xl border border-[#E5DFD3] p-3 relative overflow-hidden">
          {hoveredName && (
            <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-[#13233A] text-white text-xs font-semibold shadow-sm pointer-events-none">
              {hoveredName}
            </div>
          )}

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
              className="w-full max-w-[460px] h-auto select-none"
              role="img"
              aria-label={
                lang === 'hi'
                  ? 'भारत के 36 राज्यों और केंद्र शासित प्रदेशों का इंटरैक्टिव नक्शा'
                  : 'Interactive political map of all 36 States and Union Territories of India'
              }
            >
              {INDIA_STATE_PATHS.map((st) => {
                const slug = SVG_TO_SLUG[st.name] || 'rajasthan';
                return (
                  <path
                    key={st.name}
                    d={st.d}
                    fill={getFill(st.name)}
                    className="india-state-path"
                    onMouseEnter={() => setHoveredName(st.name)}
                    onMouseLeave={() => setHoveredName(null)}
                    onClick={() => setSelectedSlug(slug)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${st.name}${selectedSlug === slug ? (lang === 'hi' ? ' (चयनित)' : ' (Selected)') : ''}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSlug(slug);
                      }
                    }}
                  >
                    <title>{st.name}</title>
                  </path>
                );
              })}
            </svg>
          </div>

          {mode === 'coverage' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526176] pt-3 mt-2 border-t border-[#E5DFD3]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#C8501F]" />{' '}
                  {lang === 'hi' ? 'चयनित' : 'Selected'}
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
                    ? 'किसी भी राज्य पर क्लिक करें'
                    : 'Hover or tap any state'}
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

        {/* Selected State Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FAF8F4] border border-[#E5DFD3] rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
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
            </div>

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
                to={`/state/${selectedSlug}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 min-h-[42px] rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition"
              >
                {lang === 'hi' ? `${selectedName} सीटें खोलें` : `Open ${selectedName} Seats`}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link
                to={`/sansad?state=${encodeURIComponent(selectedName)}`}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 min-h-[42px] rounded-xl bg-white border border-[#E5DFD3] hover:border-[#13233A]/40 text-xs font-bold text-[#13233A] transition"
              >
                {lang === 'hi' ? 'राज्य के सांसद' : 'State MPs'}
              </Link>
            </div>
          </div>

          {/* Quick pills including UTs that are small on SVG */}
          <div className="flex flex-wrap gap-1.5 items-center text-[11px]">
            <Info className="w-3.5 h-3.5 text-[#526176] shrink-0" aria-hidden="true" />
            {FEATURED_UT_AND_STATE_PILLS.map((st) => (
              <button
                key={st.slug}
                type="button"
                aria-pressed={selectedSlug === st.slug}
                onClick={() => setSelectedSlug(st.slug)}
                className={`px-2.5 py-1.5 min-h-[34px] rounded-full font-semibold border transition ${
                  selectedSlug === st.slug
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
