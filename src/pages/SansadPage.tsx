import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MessageCircle, Copy, Search, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import { loadSansad, SansadSnapshot } from '../services/dataLoader';
import { useApp } from '../context/AppContext';

export const SansadPage: React.FC = () => {
  const { openWhatsApp, showToast, lang } = useApp();
  const [searchParams] = useSearchParams();

  const [data, setData] = useState<SansadSnapshot | null>(null);
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState(searchParams.get('state') || 'ALL');
  const [partyFilter, setPartyFilter] = useState(searchParams.get('party') || 'ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [limit, setLimit] = useState(36);

  useEffect(() => {
    loadSansad().then(setData).catch(() => {});
  }, []);

  useEffect(() => {
    const p = searchParams.get('party');
    const st = searchParams.get('state');
    if (p) setPartyFilter(p);
    if (st) setStateFilter(st);
  }, [searchParams]);

  const mps = data?.mps || [];
  const parties = data?.parties || [];
  const vacantSeats = data?.vacantSeats || [];
  const statesList = Array.from(new Set(mps.map((m) => m.state))).sort();

  const filtered = mps.filter((m) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.seat.toLowerCase().includes(q) ||
      m.state.toLowerCase().includes(q) ||
      m.party.toLowerCase().includes(q);
    const matchesState = stateFilter === 'ALL' || m.state === stateFilter;
    const matchesParty = partyFilter === 'ALL' || m.party === partyFilter;
    return matchesQ && matchesState && matchesParty;
  });

  const visibleMps = filtered.slice(0, limit);

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText('https://netaatlas.in/en/india/sansad-list');
    showToast('Sansad directory link copied!');
  };

  return (
    <div className="space-y-8">
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/sansad-banner.jpg"
            alt="Parliament House Samvidhan Sadan"
            className="w-full h-full object-cover object-right opacity-80"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(19,35,58,0.97) 0%, rgba(19,35,58,0.88) 55%, rgba(19,35,58,0.35) 100%)',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-5">
          <div className="text-xs text-slate-300 flex items-center gap-2">
            <Link to="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <span>India</span>
            <span>/</span>
            <span className="text-amber-300 font-semibold">Sansad MP List</span>
          </div>

          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#F5A56D]">
              18th Lok Sabha • Live Official Snapshot
            </div>
            <h1 className="font-editorial text-3xl sm:text-5xl font-semibold">
              {lang === 'hi' ? 'भारत की लोकसभा — सभी 540 सांसद' : 'India MP List (Sansad)'}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              All {data?.totalSitting ?? 540} sitting Lok Sabha MPs synced from Parliament of India (sansad.in) and joined with 2024 ECI Form-20 vote shares &amp; margins; {data?.vacantCount ?? 3} seats currently vacant.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() =>
                openWhatsApp({
                  title: 'India 18th Lok Sabha MP List — NetaAtlas',
                  status: `${data?.totalSitting ?? 540} Sitting MPs • ${data?.vacantCount ?? 3} Vacant Seats`,
                  leaderLine: parties.slice(0, 6).map((p) => `${p.code} ${p.seats}`).join(' · '),
                  margin: '272 Majority Mark',
                  source: 'sansad.in & ECI 2024 Statistical Report',
                  url: 'netaatlas.in/en/india/sansad-list',
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#128C7E] hover:bg-[#0f766a] text-white text-xs font-bold transition shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              Share on WhatsApp
            </button>
            <button
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur transition"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy link
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Party-Wise Stacked Bar */}
        <section className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">
                Party-wise Seat Tally ({data?.totalSitting ?? 540} Sitting)
              </h2>
              <p className="text-xs text-[#526176]">
                Click any party below to filter all 540 MPs. Majority mark: 272.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7A57]">
              <CheckCircle2 className="w-3.5 h-3.5" /> {data?.generatedAt || 'Verified Snapshot'}
            </span>
          </div>

          <div className="relative h-7 rounded-xl overflow-hidden flex bg-[#F4EFE6] border border-[#E5DFD3]">
            {parties.map((p) => (
              <button
                key={p.code}
                onClick={() => setPartyFilter(partyFilter === p.code ? 'ALL' : p.code)}
                title={`${p.code}: ${p.seats} MPs`}
                style={{ width: `${(p.seats / (data?.totalSitting || 540)) * 100}%`, backgroundColor: p.color }}
                className="h-full hover:opacity-85 transition border-r border-white/25 last:border-r-0"
              />
            ))}
            <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-[#13233A] z-10" title="272 Majority Mark" />
          </div>

          <div className="flex flex-wrap gap-2 text-xs tabular">
            <button
              onClick={() => setPartyFilter('ALL')}
              className={`px-3 py-1.5 rounded-full border font-semibold transition ${
                partyFilter === 'ALL'
                  ? 'bg-[#13233A] text-white border-[#13233A]'
                  : 'bg-[#FAF8F4] text-[#526176] border-[#E5DFD3]'
              }`}
            >
              All ({data?.totalSitting ?? 540})
            </button>
            {parties.slice(0, 18).map((p) => (
              <button
                key={p.code}
                onClick={() => setPartyFilter(partyFilter === p.code ? 'ALL' : p.code)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-semibold transition ${
                  partyFilter === p.code
                    ? 'bg-[#13233A] text-white border-[#13233A]'
                    : 'bg-[#FAF8F4] text-[#13233A] border-[#E5DFD3] hover:border-[#13233A]'
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <span>{p.code}</span>
                <strong className="opacity-80">{p.seats}</strong>
              </button>
            ))}
          </div>
        </section>

        {/* Vacant Seats Transparency Block */}
        {vacantSeats.length > 0 && (
          <section className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#13233A]">
              Vacant Lok Sabha Seats ({vacantSeats.length})
            </h2>
            <div className="grid md:grid-cols-3 gap-4">
              {vacantSeats.map((v) => (
                <Link
                  key={v.seatSlug}
                  to={`/seat/${v.seatSlug}`}
                  className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] space-y-1.5 transition"
                >
                  <div className="text-xs font-bold text-[#13233A] flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-[#C8501F]" />
                    <span>PC #{v.constituencyNo} · {v.seat}</span>
                  </div>
                  <div className="text-xs text-[#526176]">{v.state}</div>
                  <div className="text-[11px] text-[#526176] pt-1 border-t border-[#E5DFD3]">
                    2024 Winner: <strong>{v.formerMember}</strong> ({v.formerParty})
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Filter & Search Bar */}
        <section className="space-y-4">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-xs">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#526176] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(36);
                }}
                placeholder="Search any of 540 MPs, constituency, or state..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs sm:text-sm focus:outline-none focus:border-[#C8501F]"
              />
            </div>

            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setLimit(36);
              }}
              className="px-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs font-semibold text-[#13233A]"
            >
              <option value="ALL">All States ({statesList.length})</option>
              {statesList.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={partyFilter}
              onChange={(e) => {
                setPartyFilter(e.target.value);
                setLimit(36);
              }}
              className="px-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs font-semibold text-[#13233A]"
            >
              <option value="ALL">All Parties</option>
              {parties.map((p) => (
                <option key={p.code} value={p.code}>{p.code} ({p.seats})</option>
              ))}
            </select>

            <div className="flex items-center p-0.5 rounded-lg bg-[#F4EFE6] border border-[#E5DFD3] text-xs font-semibold">
              <button
                onClick={() => setViewMode('cards')}
                className={`px-2.5 py-1 rounded-md transition ${viewMode === 'cards' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176]'}`}
              >
                Cards
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 rounded-md transition ${viewMode === 'table' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176]'}`}
              >
                Table
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#526176] px-1">
            <span>
              Showing <strong className="text-[#13233A]">{visibleMps.length}</strong> of{' '}
              <strong className="text-[#13233A]">{filtered.length}</strong> sitting MPs
            </span>
            {(stateFilter !== 'ALL' || partyFilter !== 'ALL' || query) && (
              <button
                onClick={() => {
                  setStateFilter('ALL');
                  setPartyFilter('ALL');
                  setQuery('');
                }}
                className="font-bold text-[#C8501F] hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {!data ? (
            <div className="p-8 text-center text-sm text-[#526176]">Loading 540 sitting MP records...</div>
          ) : viewMode === 'cards' ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleMps.map((m) => (
                <div
                  key={m.id}
                  className="bg-white border border-[#E5DFD3] rounded-2xl p-5 space-y-3.5 hover:shadow-md transition"
                  style={{ borderLeft: `4px solid ${m.color}` }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-[#526176] tabular">
                        {m.constituencyNo ? `PC #${m.constituencyNo} · ` : ''}
                        {m.state}
                      </div>
                      {m.seatSlug ? (
                        <Link
                          to={`/seat/${m.seatSlug}`}
                          className="font-bold text-sm text-[#13233A] hover:text-[#C8501F] hover:underline"
                        >
                          {m.seat}
                        </Link>
                      ) : (
                        <span className="font-bold text-sm text-[#13233A]">{m.seat}</span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F4EFE6] text-[11px] font-bold text-[#13233A] shrink-0">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                      {m.party}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-sm text-white shrink-0"
                      style={{ backgroundColor: m.color }}
                    >
                      {m.name
                        .split(' ')
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')}
                    </div>
                    <div className="min-w-0">
                      <Link
                        to={`/neta/${m.id}`}
                        className="font-editorial text-lg font-semibold text-[#13233A] hover:text-[#C8501F] block truncate"
                      >
                        {m.name}
                      </Link>
                      <div className="text-[11px] text-[#526176] truncate">
                        {m.noOfTerms} {m.noOfTerms === 1 ? 'Term' : 'Terms'} · {m.profession}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5DFD3] text-[11px] tabular">
                    <div>
                      <div className="text-[#526176]">Margin</div>
                      <div className="font-bold text-[#0E7A57] truncate">{m.margin}</div>
                    </div>
                    <div>
                      <div className="text-[#526176]">Vote Share</div>
                      <div className="font-bold text-[#13233A]">{m.voteShare}</div>
                    </div>
                    <div>
                      <div className="text-[#526176]">Turnout</div>
                      <div className="font-bold text-[#13233A]">{m.turnout}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs font-bold">
                    <Link to={`/neta/${m.id}`} className="text-[#13233A] hover:underline">
                      MP Profile →
                    </Link>
                    {m.seatSlug && (
                      <Link
                        to={`/seat/${m.seatSlug}`}
                        className="text-[#C8501F] hover:underline inline-flex items-center gap-1"
                      >
                        Seat Result <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm tabular">
                  <thead className="bg-[#F4EFE6] border-b border-[#E5DFD3] text-[11px] uppercase text-[#526176]">
                    <tr>
                      <th className="px-4 py-3 font-bold">PC #</th>
                      <th className="px-4 py-3 font-bold">Member of Parliament</th>
                      <th className="px-4 py-3 font-bold">Constituency &amp; State</th>
                      <th className="px-4 py-3 font-bold">Party</th>
                      <th className="px-4 py-3 font-bold text-right">Votes</th>
                      <th className="px-4 py-3 font-bold text-right">Margin</th>
                      <th className="px-4 py-3 font-bold text-right">Seat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DFD3]">
                    {visibleMps.map((m) => (
                      <tr key={m.id} className="hover:bg-[#FAF8F4] transition">
                        <td className="px-4 py-3 font-mono text-xs text-[#526176]">{m.constituencyNo}</td>
                        <td className="px-4 py-3 font-bold">
                          <Link to={`/neta/${m.id}`} className="hover:text-[#C8501F]">
                            {m.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-xs">{m.seat}</div>
                          <div className="text-[11px] text-[#526176]">{m.state}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#F4EFE6] text-xs font-bold">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                            {m.party}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs">{m.votes}</td>
                        <td className="px-4 py-3 text-right font-semibold text-[#0E7A57] text-xs">{m.margin}</td>
                        <td className="px-4 py-3 text-right">
                          {m.seatSlug && (
                            <Link to={`/seat/${m.seatSlug}`} className="text-xs font-bold text-[#C8501F] hover:underline">
                              View →
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {visibleMps.length < filtered.length && (
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setLimit((l) => l + 60)}
                className="px-5 py-2.5 rounded-xl bg-white border border-[#E5DFD3] hover:border-[#13233A] text-xs font-bold text-[#13233A] transition"
              >
                Load 60 more
              </button>
              <button
                onClick={() => setLimit(filtered.length)}
                className="px-5 py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                Show all {filtered.length}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
