import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, Landmark, Building2, Award, Scale, MapPinned } from 'lucide-react';
import { loadMlas, loadSansad, RealMLA, RealMP } from '../services/dataLoader';

interface UnifiedLeaderCard {
  id: string;
  house: 'MP' | 'MLA';
  name: string;
  seat: string;
  constituencyNo: number;
  state: string;
  stateSlug: string;
  party: string;
  color: string;
  margin: string;
  year: string;
  declaredCases?: number;
  hasSeriousDeclared?: boolean;
}

export const NetasPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [houseFilter, setHouseFilter] = useState<'ALL' | 'MP' | 'MLA'>('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [casesOnly, setCasesOnly] = useState(false);
  const [mps, setMps] = useState<RealMP[]>([]);
  const [mlas, setMlas] = useState<RealMLA[]>([]);
  const [limit, setLimit] = useState(48);

  useEffect(() => {
    loadSansad().then((d) => setMps(d.mps)).catch(() => {});
    loadMlas().then((d) => setMlas(d.mlas)).catch(() => {});
  }, []);

  const allLeaders: UnifiedLeaderCard[] = useMemo(() => {
    const mpCards: UnifiedLeaderCard[] = mps.map((m) => ({
      id: m.id,
      house: 'MP',
      name: m.name,
      seat: m.seat,
      constituencyNo: m.constituencyNo,
      state: m.state,
      stateSlug: m.stateSlug,
      party: m.party,
      color: m.color,
      margin: m.margin,
      year: '2024',
      declaredCases: m.declaredCases,
      hasSeriousDeclared: m.hasSeriousDeclared,
    }));
    const mlaCards: UnifiedLeaderCard[] = mlas.map((a) => ({
      id: a.id,
      house: 'MLA',
      name: a.name,
      seat: a.seat,
      constituencyNo: a.constituencyNo,
      state: a.state,
      stateSlug: a.stateSlug,
      party: a.party,
      color: a.color,
      margin: a.margin,
      year: a.year,
    }));
    return [...mpCards, ...mlaCards];
  }, [mps, mlas]);

  const states = useMemo(
    () => Array.from(new Set(allLeaders.map((l) => l.state))).sort(),
    [allLeaders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allLeaders.filter((l) => {
      if (houseFilter !== 'ALL' && l.house !== houseFilter) return false;
      if (stateFilter !== 'ALL' && l.state !== stateFilter) return false;
      if (casesOnly && !(l.declaredCases && l.declaredCases > 0)) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.seat.toLowerCase().includes(q) ||
        l.state.toLowerCase().includes(q) ||
        l.party.toLowerCase().includes(q)
      );
    });
  }, [allLeaders, houseFilter, stateFilter, casesOnly, query]);

  const visible = filtered.slice(0, limit);

  return (
    <div className="space-y-10">
      <section className="bg-[#EEF4FB] border-b border-[#D5E1EE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
          <div className="max-w-3xl space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#C8501F]">
              India&apos;s Elected Representatives Directory
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#13233A]">
              Search <span className="text-[#C8501F]">{allLeaders.length.toLocaleString()}</span> MPs &amp; MLAs
            </h1>
            <p className="text-sm sm:text-base text-[#526176]">
              All {mps.length || 540} sitting Lok Sabha MPs (with ADR / Form 26 disclosures) and {mlas.length.toLocaleString()} sitting Vidhan Sabha MLAs across 31 Indian State &amp; UT Assemblies.
            </p>
          </div>

          <div className="max-w-3xl bg-white border border-[#D5E1EE] rounded-2xl p-2 shadow-sm flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-[#526176] ml-3.5 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(48);
                }}
                placeholder="Search any MP, MLA, constituency, state, or party..."
                className="w-full px-3 py-2.5 text-sm text-[#13233A] placeholder:text-[#526176] focus:outline-none"
              />
            </div>
            <button
              type="button"
              className="px-6 py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-sm font-bold transition"
            >
              Filter Leaders
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center p-0.5 rounded-xl bg-white border border-[#D5E1EE]">
              {(['ALL', 'MP', 'MLA'] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => {
                    setHouseFilter(h);
                    setLimit(48);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition ${
                    houseFilter === h ? 'bg-[#13233A] text-white' : 'text-[#526176] hover:text-[#13233A]'
                  }`}
                >
                  {h === 'ALL'
                    ? `All (${allLeaders.length.toLocaleString()})`
                    : h === 'MP'
                    ? `Lok Sabha MPs (${mps.length})`
                    : `Vidhan Sabha MLAs (${mlas.length.toLocaleString()})`}
                </button>
              ))}
            </div>

            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setLimit(48);
              }}
              className="px-3 py-2 rounded-xl bg-white border border-[#D5E1EE] font-semibold text-[#13233A]"
            >
              <option value="ALL">All States &amp; UTs</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <button
              onClick={() => {
                setCasesOnly((c) => !c);
                if (!casesOnly) setHouseFilter('MP');
                setLimit(48);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border font-semibold transition ${
                casesOnly
                  ? 'bg-amber-50 border-amber-400 text-amber-900'
                  : 'bg-white border-[#D5E1EE] text-[#13233A]'
              }`}
            >
              <Scale className="w-3.5 h-3.5 text-[#C8501F]" />
              MPs with Declared Cases (Form 26)
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/sansad" className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition">
            <Landmark className="w-5 h-5 text-[#C8501F]" />
            <div className="font-bold text-base text-[#13233A]">Sansad MPs Hemicycle</div>
            <div className="text-xs text-[#526176]">{mps.length || 540} sitting 18th Lok Sabha MPs</div>
          </Link>
          <Link to="/villages" className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition">
            <MapPinned className="w-5 h-5 text-[#1E3A8A]" />
            <div className="font-bold text-base text-[#13233A]">Village &amp; Pincode Lookup</div>
            <div className="text-xs text-[#526176]">Map your village to its MLA &amp; MP</div>
          </Link>
          <Link to="/panchayat" className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition">
            <Users className="w-5 h-5 text-[#0E7A57]" />
            <div className="font-bold text-base text-[#13233A]">Sarpanch &amp; Ward Polls</div>
            <div className="text-xs text-[#526176]">23,450+ SEC Sarpanch winners</div>
          </Link>
          <Link to="/elections" className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition">
            <Award className="w-5 h-5 text-[#B45309]" />
            <div className="font-bold text-base text-[#13233A]">31 State Assemblies</div>
            <div className="text-xs text-[#526176]">2022–2026 Vidhan Sabha results</div>
          </Link>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">
              Directory ({filtered.length.toLocaleString()} representatives matched)
            </h2>
            {(query || houseFilter !== 'ALL' || stateFilter !== 'ALL' || casesOnly) && (
              <button
                onClick={() => {
                  setQuery('');
                  setHouseFilter('ALL');
                  setStateFilter('ALL');
                  setCasesOnly(false);
                }}
                className="text-xs font-bold text-[#C8501F] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((l) => (
              <Link
                key={l.id}
                to={`/neta/${l.id}`}
                className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 flex items-start justify-between gap-3 transition shadow-2xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        l.house === 'MP'
                          ? 'bg-[#FDF0E9] text-[#C8501F]'
                          : 'bg-[#EEF2FF] text-[#1E3A8A]'
                      }`}
                    >
                      {l.house === 'MP' ? 'Lok Sabha MP' : `MLA ${l.year}`}
                    </span>
                    {typeof l.declaredCases === 'number' && l.declaredCases > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          l.hasSeriousDeclared
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {l.declaredCases} case{l.declaredCases > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-sm text-[#13233A] truncate">{l.name}</div>
                  <div className="text-xs text-[#526176] truncate">
                    #{l.constituencyNo} {l.seat}, {l.state}
                  </div>
                </div>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 text-white"
                  style={{ backgroundColor: l.color }}
                >
                  {l.party}
                </span>
              </Link>
            ))}
          </div>

          {visible.length < filtered.length && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => setLimit((l) => l + 60)}
                className="px-5 py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                Load more ({(filtered.length - visible.length).toLocaleString()} remaining)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
