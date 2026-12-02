import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus, RotateCcw, ArrowRight, CheckCircle2 } from 'lucide-react';
import { INDIA_MAP_VIEWBOX, INDIA_STATE_PATHS } from '../data/indiaMapPaths';
import {
  AssemblyStateSummary,
  loadAssemblyLatest,
  loadStatesSummary,
  StateSummaryMeta,
} from '../services/dataLoader';
import { useApp } from '../context/AppContext';

const FEATURED_SLUGS = new Set(['rajasthan', 'gujarat', 'uttar-pradesh', 'uttarakhand', 'maharashtra', 'west-bengal', 'tamil-nadu', 'bihar']);

function slugifyState(name: string) {
  return name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const IndiaInteractiveMap: React.FC = () => {
  const { lang } = useApp();
  const [selectedName, setSelectedName] = useState<string>('Rajasthan');
  const [zoom, setZoom] = useState<number>(1);
  const [mode, setMode] = useState<'focus' | 'party'>('focus');
  const [summaryMap, setSummaryMap] = useState<Record<string, StateSummaryMeta>>({});
  const [assemblyMap, setAssemblyMap] = useState<Record<string, AssemblyStateSummary>>({});

  useEffect(() => {
    loadStatesSummary().then(setSummaryMap).catch(() => {});
    loadAssemblyLatest()
      .then((list) => {
        const m: Record<string, AssemblyStateSummary> = {};
        list.forEach((a) => {
          m[a.slug] = a;
        });
        setAssemblyMap(m);
      })
      .catch(() => {});
  }, []);

  const selSlug = slugifyState(selectedName);
  const stMeta = summaryMap[selSlug];
  const stAssembly = assemblyMap[selSlug];

  const getFill = (stateName: string) => {
    const slug = slugifyState(stateName);
    if (slug === selSlug) return '#C8501F';
    if (mode === 'party' && assemblyMap[slug]) {
      return assemblyMap[slug].color + '99';
    }
    if (FEATURED_SLUGS.has(slug)) return '#F0BCA2';
    return '#E5E0D5';
  };

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-7 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
            {lang === 'hi' ? 'अखिल भारतीय मानचित्र' : 'Interactive India Atlas'}
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A] mt-0.5">
            {lang === 'hi' ? 'मानचित्र से अपना राज्य चुनें' : 'Explore India by state'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 rounded-lg bg-[#F4EFE6] border border-[#E5DFD3] text-xs font-semibold">
            <button
              onClick={() => setMode('focus')}
              className={`px-2.5 py-1 rounded-md transition ${
                mode === 'focus' ? 'bg-white text-[#13233A] shadow-xs' : 'text-[#526176]'
              }`}
            >
              Active Focus
            </button>
            <button
              onClick={() => setMode('party')}
              className={`px-2.5 py-1 rounded-md transition ${
                mode === 'party' ? 'bg-white text-[#13233A] shadow-xs' : 'text-[#526176]'
              }`}
            >
              Assembly Winner
            </button>
          </div>
          <div className="flex items-center border border-[#E5DFD3] rounded-lg bg-[#FAF8F4] overflow-hidden">
            <button
              onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
              aria-label="Zoom in"
              className="p-1.5 hover:bg-white transition"
            >
              <Plus className="w-3.5 h-3.5 text-[#13233A]" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(1, +(z - 0.15).toFixed(2)))}
              aria-label="Zoom out"
              className="p-1.5 hover:bg-white border-x border-[#E5DFD3] transition"
            >
              <Minus className="w-3.5 h-3.5 text-[#13233A]" />
            </button>
            <button
              onClick={() => setZoom(1)}
              aria-label="Reset map zoom"
              className="p-1.5 hover:bg-white transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#13233A]" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 bg-[#FAF8F4] border border-[#E5DFD3] rounded-xl p-4 flex flex-col items-center justify-center overflow-hidden">
          <div className="w-full max-w-[430px] overflow-hidden flex justify-center">
            <svg
              viewBox={INDIA_MAP_VIEWBOX}
              className="w-full h-auto transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              role="img"
              aria-label="Official Survey of India map boundaries"
            >
              {INDIA_STATE_PATHS.map((st) => (
                <path
                  key={st.name}
                  d={st.d}
                  fill={getFill(st.name)}
                  className="india-state-path"
                  role="button"
                  tabIndex={0}
                  aria-label={st.name}
                  onMouseEnter={() => setSelectedName(st.name)}
                  onClick={() => setSelectedName(st.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedName(st.name);
                    }
                  }}
                >
                  <title>{st.name}</title>
                </path>
              ))}
            </svg>
          </div>
          <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-[#E5DFD3] text-[11px] text-[#526176]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#C8501F]" /> Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#F0BCA2]" /> Featured Focus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#E5E0D5]" /> Full Archive
              </span>
            </div>
            <span>Hover or tap any state</span>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FAF8F4] border border-[#E5DFD3] rounded-xl p-5 space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FDF0E9] text-[#C8501F] text-[11px] font-bold">
                <CheckCircle2 className="w-3 h-3" />
                <span>ECI Verified Snapshot</span>
              </div>
              <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A] mt-2">
                {selectedName}
              </h3>
              <p className="text-xs text-[#526176] mt-0.5">
                {stAssembly
                  ? `${stAssembly.headline} (${stAssembly.year} Assembly)`
                  : '2024 Lok Sabha & official state electoral records'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 tabular text-center">
              <div className="bg-white border border-[#E5DFD3] rounded-lg p-2.5">
                <div className="text-lg font-extrabold text-[#13233A]">{stMeta?.lsSeats ?? '—'}</div>
                <div className="text-[10px] font-semibold uppercase text-[#526176]">Lok Sabha</div>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-lg p-2.5">
                <div className="text-lg font-extrabold text-[#13233A]">
                  {stMeta?.vsSeats ? stMeta.vsSeats : '—'}
                </div>
                <div className="text-[10px] font-semibold uppercase text-[#526176]">
                  {stMeta?.latestAssemblyYear ? `Assembly (${stMeta.latestAssemblyYear})` : 'Assembly'}
                </div>
              </div>
              <div className="bg-white border border-[#E5DFD3] rounded-lg p-2.5">
                <div className="text-lg font-extrabold text-[#0E7A57]">{stMeta?.totalRecords ?? '—'}</div>
                <div className="text-[10px] font-semibold uppercase text-[#526176]">Seats Indexed</div>
              </div>
            </div>

            {stAssembly && (
              <div className="bg-white border border-[#E5DFD3] rounded-lg p-3 text-xs space-y-1">
                <div className="font-bold text-[#13233A]">Latest Assembly Summary ({stAssembly.year})</div>
                <div className="text-[#526176] tabular">{stAssembly.summary}</div>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <Link
                to={`/state/${selSlug}`}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#13233A] hover:bg-[#1E3352] text-white text-xs font-bold transition"
              >
                Open {selectedName} Seats <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to={`/sansad?state=${encodeURIComponent(selectedName)}`}
                className="inline-flex items-center justify-center py-2.5 px-4 rounded-xl border border-[#E5DFD3] bg-white hover:bg-[#F4EFE6] text-xs font-bold text-[#13233A] transition"
              >
                State MPs
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            {['Rajasthan', 'Gujarat', 'Uttar Pradesh', 'Jammu and Kashmir', 'Ladakh', 'Maharashtra', 'Tamil Nadu'].map((s) => (
              <button
                key={s}
                onClick={() => setSelectedName(s)}
                className={`px-2.5 py-1 rounded-full border font-medium transition ${
                  selectedName === s
                    ? 'bg-[#C8501F] text-white border-[#C8501F]'
                    : 'bg-[#FAF8F4] text-[#526176] border-[#E5DFD3] hover:border-[#13233A]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
