import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import {
  AssemblyStateSummary,
  loadAssemblyLatest,
  loadSansad,
  SansadParty,
} from '../services/dataLoader';
import { LOK_SABHA_HISTORY } from '../data/mockCivicData';
import { IndiaInteractiveMap } from '../components/IndiaInteractiveMap';

export const ElectionsPage: React.FC = () => {
  const [parties, setParties] = useState<SansadParty[]>([]);
  const [assemblyLatest, setAssemblyLatest] = useState<AssemblyStateSummary[]>([]);
  const [fromParty, setFromParty] = useState('BJP');
  const [toParty, setToParty] = useState('INC');
  const [swingPct, setSwingPct] = useState(0);

  useEffect(() => {
    loadSansad().then((d) => setParties(d.parties)).catch(() => {});
    loadAssemblyLatest().then(setAssemblyLatest).catch(() => {});
  }, []);

  const topParties = parties.slice(0, 7);
  const totalSeats = parties.reduce((s, p) => s + p.seats, 0) || 540;
  let cumulative = 0;
  const donutSegments = topParties.map((p) => {
    const start = cumulative;
    const pct = p.seats / totalSeats;
    cumulative += pct;
    return { ...p, start, pct };
  });
  const othersPct = Math.max(0, 1 - cumulative);

  const simulatedSeats = parties.slice(0, 6).map((p) => {
    let seats = p.seats;
    const deltaSeats = Math.round(swingPct * 3.8);
    if (p.code === fromParty) seats = Math.max(0, p.seats - deltaSeats);
    if (p.code === toParty) seats = p.seats + deltaSeats;
    return { ...p, simSeats: seats };
  });

  return (
    <div className="space-y-10">
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/vidhan-sabha.jpg"
            alt="Indian State Legislative Assembly"
            className="w-full h-full object-cover object-right opacity-80"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(19,35,58,0.97) 0%, rgba(19,35,58,0.88) 52%, rgba(19,35,58,0.35) 100%)',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-4">
          <div className="text-xs text-slate-300">Home / Elections Archive</div>
          <h1 className="font-editorial text-3xl sm:text-5xl font-semibold max-w-2xl">
            Every Indian Election, Searchable &amp; Comparable
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
            Real ECI Form-20 records across all 543 Lok Sabha seats and {assemblyLatest.length} state assembly elections (2022–2026).
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Lok Sabha 2024 Seats</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#13233A] mt-1">543</div>
            <div className="text-xs text-[#526176] mt-0.5">272 needed for majority</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Registered Voters</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#13233A] mt-1">97.7 Cr</div>
            <div className="text-xs text-[#526176] mt-0.5">97,76,57,252 electors</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Assembly States</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#13233A] mt-1">{assemblyLatest.length}</div>
            <div className="text-xs text-[#526176] mt-0.5">2022–2026 complete ECI &amp; State data</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-[11px] font-bold uppercase text-[#526176]">National Turnout</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0E7A57] mt-1">66.0%</div>
            <div className="text-xs text-[#526176] mt-0.5">Verified ECI final tally</div>
          </div>
        </div>

        {/* Donut + What If Swing */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">Current Lok Sabha Share</h2>
              <Link to="/sansad" className="text-xs font-bold text-[#C8501F] hover:underline">
                View 540 MPs →
              </Link>
            </div>
            <div className="flex items-center justify-center py-2">
              <svg viewBox="0 0 120 120" className="w-48 h-48 -rotate-90">
                {donutSegments.map((seg) => {
                  const r = 42;
                  const c = 2 * Math.PI * r;
                  return (
                    <circle
                      key={seg.code}
                      cx="60"
                      cy="60"
                      r={r}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="18"
                      strokeDasharray={`${seg.pct * c} ${c}`}
                      strokeDashoffset={-seg.start * c}
                    />
                  );
                })}
                <circle
                  cx="60"
                  cy="60"
                  r="42"
                  fill="transparent"
                  stroke="#64748B"
                  strokeWidth="18"
                  strokeDasharray={`${othersPct * 2 * Math.PI * 42} ${2 * Math.PI * 42}`}
                  strokeDashoffset={-cumulative * 2 * Math.PI * 42}
                />
              </svg>
            </div>
            <div className="flex flex-wrap gap-3 text-xs tabular pt-2 border-t border-[#E5DFD3]">
              {topParties.map((p) => (
                <span key={p.code} className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: p.color }} />
                  <strong>{p.code}</strong> {p.seats}
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Interactive Swing Model
                </div>
                <h2 className="font-editorial text-2xl font-semibold text-[#13233A] mt-0.5">
                  &ldquo;What if?&rdquo; — Vote Swing Simulator
                </h2>
                <p className="text-xs text-[#526176] mt-0.5">
                  Model a uniform seat swing between leading parliamentary parties.
                </p>
              </div>
              <button
                onClick={() => setSwingPct(0)}
                className="text-xs font-semibold text-[#526176] hover:text-[#13233A] underline"
              >
                Reset
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 bg-[#FAF8F4] border border-[#E5DFD3] rounded-xl p-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#526176]">From Party</span>
                <select
                  value={fromParty}
                  onChange={(e) => setFromParty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD3] bg-white text-xs font-bold"
                >
                  {parties.slice(0, 6).map((p) => (
                    <option key={p.code} value={p.code}>{p.code}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#526176]">To Party</span>
                <select
                  value={toParty}
                  onChange={(e) => setToParty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5DFD3] bg-white text-xs font-bold"
                >
                  {parties.slice(0, 6).map((p) => (
                    <option key={p.code} value={p.code}>{p.code}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#526176]">
                  Vote Swing: <strong className="text-[#C8501F]">{swingPct}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={swingPct}
                  onChange={(e) => setSwingPct(Number(e.target.value))}
                  className="w-full accent-[#C8501F] mt-2"
                />
              </label>
            </div>

            <div className="space-y-2.5 tabular">
              {simulatedSeats.map((p) => (
                <div key={p.code} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{p.code}</span>
                    <span>
                      <strong>{p.simSeats}</strong> seats
                      {p.simSeats !== p.seats && (
                        <span className={`ml-1.5 ${p.simSeats > p.seats ? 'text-[#0E7A57]' : 'text-rose-600'}`}>
                          ({p.simSeats > p.seats ? '+' : ''}
                          {p.simSeats - p.seats})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#F4EFE6] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${Math.min(100, (p.simSeats / 320) * 100)}%`, backgroundColor: p.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Real State Assembly Results 2023-2026 */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
            State Assembly Election Results (2023–2026)
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {assemblyLatest.map((item) => (
              <Link
                key={item.slug}
                to={`/state/${item.slug}`}
                className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-4 space-y-2 transition shadow-2xs"
                style={{ borderTop: `3px solid ${item.color}` }}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#526176]">
                  {item.state} · {item.year}
                </div>
                <div className="font-bold text-sm text-[#13233A]">{item.headline}</div>
                <div className="text-xs text-[#526176] tabular">{item.summary}</div>
              </Link>
            ))}
          </div>
        </section>

        <IndiaInteractiveMap />

        <section className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-[#E5DFD3] flex items-center justify-between">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#13233A]">
              Lok Sabha Elections (1952–2024)
            </h2>
            <span className="text-xs text-[#526176]">Source: ECI Archives</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular">
              <thead className="bg-[#F4EFE6] border-b border-[#E5DFD3] text-[11px] uppercase text-[#526176]">
                <tr>
                  <th className="px-5 py-3 font-bold">Year</th>
                  <th className="px-5 py-3 font-bold text-right">Seats</th>
                  <th className="px-5 py-3 font-bold text-right">Turnout</th>
                  <th className="px-5 py-3 font-bold">Largest Party</th>
                  <th className="px-5 py-3 font-bold text-right">Seats Won</th>
                  <th className="px-5 py-3 font-bold text-right">Vote %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD3]">
                {LOK_SABHA_HISTORY.map((row) => (
                  <tr key={row.year} className="hover:bg-[#FAF8F4]">
                    <td className="px-5 py-3 font-bold text-[#13233A]">{row.year}</td>
                    <td className="px-5 py-3 text-right">{row.seats}</td>
                    <td className="px-5 py-3 text-right">{row.turnout}</td>
                    <td className="px-5 py-3 font-semibold">{row.largest}</td>
                    <td className="px-5 py-3 text-right font-bold">{row.won}</td>
                    <td className="px-5 py-3 text-right text-[#526176]">{row.votePct}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
