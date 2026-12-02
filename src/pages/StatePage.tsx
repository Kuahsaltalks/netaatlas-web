import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, CheckCircle2, ArrowRight } from 'lucide-react';
import {
  loadSansad,
  loadStateBundle,
  loadStatesSummary,
  RealMP,
  RealSeatRecord,
  StateSummaryMeta,
} from '../services/dataLoader';

export const StatePage: React.FC = () => {
  const { slug = 'rajasthan' } = useParams<{ slug: string }>();
  const [seats, setSeats] = useState<RealSeatRecord[]>([]);
  const [meta, setMeta] = useState<StateSummaryMeta | null>(null);
  const [stateMps, setStateMps] = useState<RealMP[]>([]);
  const [levelTab, setLevelTab] = useState<'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat'>('ALL');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    loadStatesSummary()
      .then((m) => setMeta(m[slug] || null))
      .catch(() => {});
    loadStateBundle(slug)
      .then((b) => {
        setSeats(b.seats);
        setLoading(false);
      })
      .catch(() => {
        setSeats([]);
        setLoading(false);
      });
    loadSansad()
      .then((d) => setStateMps(d.mps.filter((m) => m.stateSlug === slug)))
      .catch(() => {});
  }, [slug]);

  const stateName = meta?.state || seats[0]?.state || slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const filteredSeats = seats.filter((s) => {
    const q = query.trim().toLowerCase();
    const matchesLevel = levelTab === 'ALL' || s.level === levelTab;
    const matchesQ =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.leaderName.toLowerCase().includes(q) ||
      s.leaderParty.toLowerCase().includes(q);
    return matchesLevel && matchesQ;
  });

  return (
    <div className="space-y-8">
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={slug === 'rajasthan' ? '/images/panchayat-chaupal.jpg' : '/images/vidhan-sabha.jpg'}
            alt={stateName}
            className="w-full h-full object-cover object-right opacity-75"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(19,35,58,0.97) 0%, rgba(19,35,58,0.88) 55%, rgba(19,35,58,0.35) 100%)',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-4">
          <div className="text-xs text-slate-300 flex items-center gap-2">
            <Link to="/" className="hover:text-white">Home</Link>
            <span>/</span>
            <span className="text-amber-300 font-semibold">{stateName}</span>
          </div>
          <h1 className="font-editorial text-4xl sm:text-5xl font-semibold">
            {stateName} — Constituencies &amp; Representatives
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl">
            Browse all {seats.length} verified Lok Sabha, Assembly, and local seat records for {stateName}.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold">
            <Link
              to={`/villages?state=${slug}`}
              className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 transition"
            >
              Villages &amp; Pincodes in {stateName} →
            </Link>
            {(slug === 'rajasthan' || slug === 'telangana') && (
              <Link
                to={`/panchayat?state=${slug}`}
                className="px-3.5 py-1.5 rounded-full bg-[#0E7A57] hover:bg-[#0b6145] text-white transition"
              >
                {slug === 'rajasthan' ? '11,432' : '12,018'} Sarpanch Winners →
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Lok Sabha Seats</div>
            <div className="text-2xl font-extrabold text-[#13233A] mt-1">{meta?.lsSeats ?? stateMps.length}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">
              Assembly {meta?.latestAssemblyYear ? `(${meta.latestAssemblyYear})` : ''}
            </div>
            <div className="text-2xl font-extrabold text-[#13233A] mt-1">{meta?.vsSeats ?? '—'}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Sitting MPs</div>
            <div className="text-2xl font-extrabold text-[#13233A] mt-1">{stateMps.length}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">Verification</div>
            <div className="text-sm font-bold text-[#0E7A57] mt-2 inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> ECI Snapshot
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {(['ALL', 'Lok Sabha', 'Assembly', 'Panchayat'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setLevelTab(tab)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  levelTab === tab ? 'bg-[#13233A] text-white' : 'bg-[#FAF8F4] text-[#526176] hover:text-[#13233A]'
                }`}
              >
                {tab === 'ALL' ? `All (${seats.length})` : tab}
              </button>
            ))}
          </div>

          <div className="relative min-w-[240px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#526176] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search seats or winners in ${stateName}...`}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs sm:text-sm focus:outline-none focus:border-[#C8501F]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[#526176]">Loading {stateName} records...</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSeats.map((s) => (
              <Link
                key={s.slug}
                to={`/seat/${s.slug}`}
                className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 space-y-2.5 transition shadow-2xs"
                style={{ borderLeft: `4px solid ${s.leaderPartyColor}` }}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#526176]">
                    {s.level} {s.year} · #{s.constituencyNo}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F4EFE6] text-[#13233A]">{s.leaderParty}</span>
                </div>
                <div className="font-bold text-base text-[#13233A]">{s.title}</div>
                <div className="text-xs text-[#526176]">
                  Winner: <strong className="text-[#13233A]">{s.leaderName}</strong>
                </div>
                <div className="pt-2 border-t border-[#E5DFD3] flex items-center justify-between text-xs tabular">
                  <span className="font-semibold text-[#0E7A57]">{s.margin}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#C8501F]">
                    Full Tally <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
