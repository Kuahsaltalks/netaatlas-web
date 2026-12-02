import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Building2,
  Landmark,
  Users,
  Archive,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../i18n/translations';
import { LokSabhaHemicycle } from '../components/LokSabhaHemicycle';
import { RepresentativeFinder } from '../components/RepresentativeFinder';
import { IndiaInteractiveMap } from '../components/IndiaInteractiveMap';
import {
  loadMeta,
  loadSeatsIndex,
  loadStatesSummary,
  MetaSnapshot,
  SeatIndexEntry,
  StateSummaryMeta,
} from '../services/dataLoader';
import { apiUnifiedSearch, UnifiedSearchResponse } from '../services/api';

const FEATURED_CONTESTS = [
  {
    seatNo: 40,
    seatName: 'Kotputli (2023)',
    winner: 'Hansraj Patel',
    party: 'BJP',
    partyColor: '#EA6A1A',
    margin: '321 votes',
    portrait: '/images/leader-mla.jpg',
    slug: 'ae-2023-rajasthan-kotputli',
  },
  {
    seatNo: 69,
    seatName: 'Kathumar (SC)',
    winner: 'Ramesh Khinchi',
    party: 'BJP',
    partyColor: '#EA6A1A',
    margin: '409 votes',
    portrait: '/images/leader-mla.jpg',
    slug: 'ae-2023-rajasthan-kathumar',
  },
  {
    seatNo: 30,
    seatName: 'Udaipurwati (2023)',
    winner: 'Bhagawana Ram Saini',
    party: 'INC',
    partyColor: '#2563EB',
    margin: '416 votes',
    portrait: '/images/leader-mla.jpg',
    slug: 'ae-2023-rajasthan-udaipurwati',
  },
  {
    seatNo: 10,
    seatName: 'Bornadi GP (Pali SEC)',
    winner: 'Dhan Singh',
    party: 'Sarpanch',
    partyColor: '#0E7A57',
    margin: '285 votes',
    portrait: '/images/leader-sarpanch.jpg',
    slug: 'local-2026-rajasthan-bornari',
  },
];

export const HomePage: React.FC = () => {
  const { lang, dayMode } = useApp();
  const t = TRANSLATIONS[lang];
  const navigate = useNavigate();

  const [heroQuery, setHeroQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [apiHits, setApiHits] = useState<UnifiedSearchResponse | null>(null);
  const [meta, setMeta] = useState<MetaSnapshot | null>(null);
  const [seatsIdx, setSeatsIdx] = useState<SeatIndexEntry[]>([]);
  const [stateCards, setStateCards] = useState<StateSummaryMeta[]>([]);

  useEffect(() => {
    const trimmed = heroQuery.trim();
    if (trimmed.length < 2) {
      setApiHits(null);
      return;
    }
    const timer = setTimeout(() => {
      apiUnifiedSearch(trimmed, undefined, 5).then(setApiHits).catch(() => {});
    }, 140);
    return () => clearTimeout(timer);
  }, [heroQuery]);

  useEffect(() => {
    loadMeta().then(setMeta).catch(() => {});
    loadSeatsIndex().then(setSeatsIdx).catch(() => {});
    loadStatesSummary()
      .then((m) => {
        const order = [
          'rajasthan',
          'uttar-pradesh',
          'gujarat',
          'maharashtra',
          'west-bengal',
          'tamil-nadu',
          'bihar',
          'uttarakhand',
        ];
        const list = order.map((k) => m[k]).filter(Boolean);
        setStateCards(list);
      })
      .catch(() => {});
  }, []);

  const q = heroQuery.trim().toLowerCase();
  const quickHits = q
    ? seatsIdx
        .filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.state.toLowerCase().includes(q) ||
            s.leader.toLowerCase().includes(q)
        )
        .slice(0, 6)
    : [];

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiHits && apiHits.places.length > 0 && apiHits.places[0].ac_slug) {
      navigate(`/seat/${apiHits.places[0].ac_slug}`);
    } else if (quickHits.length > 0) {
      navigate(`/seat/${quickHits[0].slug}`);
    } else if (q.length > 0) {
      navigate(`/villages?q=${encodeURIComponent(heroQuery.trim())}`);
    } else {
      navigate('/villages');
    }
  };

  return (
    <div className="space-y-14">
      {/* 1. ILLUSTRATED EDITORIAL HERO */}
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/hero-civic.jpg"
            alt="Indian citizens in a sunlit civic square"
            className="w-full h-full object-cover object-right opacity-85"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(19,35,58,0.97) 0%, rgba(19,35,58,0.88) 48%, rgba(19,35,58,0.45) 100%)',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur border border-white/15 text-xs font-semibold text-amber-200">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>
                {meta
                  ? `${meta.totalIndexedSeats.toLocaleString()} Verified Seats • ${meta.checkedLabel}`
                  : t.heroBadge}
              </span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[56px] leading-[1.08] tracking-tight font-semibold">
              {t.heroTitlePre}{' '}
              <span className={lang === 'en' ? 'italic text-[#F5A56D]' : 'text-[#F5A56D]'}>
                {t.heroTitleAccent}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-200 max-w-xl leading-relaxed">
              {t.heroSubtitle}
            </p>

            <div className="relative max-w-xl">
              <form
                onSubmit={handleHeroSearch}
                className="flex items-center bg-white rounded-2xl p-1.5 shadow-xl border border-white/20"
              >
                <div className="pl-3.5 pr-2 text-[#526176] shrink-0">
                  <Search className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={heroQuery}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                  onChange={(e) => {
                    setHeroQuery(e.target.value);
                    setShowDropdown(true);
                  }}
                  placeholder={t.heroSearchPlaceholder}
                  className="w-full py-2.5 pr-2 text-sm sm:text-base text-[#13233A] placeholder:text-[#526176] bg-transparent focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-sm font-bold transition shrink-0"
                >
                  {t.heroSearchBtn}
                </button>
              </form>

              {showDropdown && heroQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white text-[#13233A] rounded-xl shadow-2xl border border-[#E5DFD3] z-30 divide-y divide-[#E5DFD3] overflow-hidden max-h-80 overflow-y-auto">
                  {apiHits?.places.slice(0, 3).map((pl) => (
                    <button
                      key={`hero-pl-${pl.id}`}
                      onMouseDown={() =>
                        navigate(
                          pl.ac_slug
                            ? `/seat/${pl.ac_slug}`
                            : `/villages?q=${encodeURIComponent(pl.name)}`
                        )
                      }
                      className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold truncate">
                          {pl.name} {pl.pincode ? `(${pl.pincode})` : ''}
                        </div>
                        <div className="text-xs text-[#526176] truncate">
                          {pl.gp_name ? `GP ${pl.gp_name} · ` : ''}
                          {pl.district_name}, {pl.state_name}
                          {pl.ac_name ? ` → MLA: ${pl.ac_name}` : ''}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1E3A8A] text-[10px] font-bold shrink-0 uppercase">
                        {pl.place_type}
                      </span>
                    </button>
                  ))}
                  {quickHits.map((s) => (
                    <button
                      key={s.slug}
                      onMouseDown={() => navigate(`/seat/${s.slug}`)}
                      className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold">
                          {s.title} ({s.year})
                        </div>
                        <div className="text-xs text-[#526176]">
                          {s.state} • {s.leader} ({s.party})
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#FDF0E9] text-[#C8501F] text-[10px] font-bold shrink-0">
                        {s.level}
                      </span>
                    </button>
                  ))}
                  {quickHits.length === 0 && !(apiHits && apiHits.places.length > 0) && (
                    <button
                      onMouseDown={() => navigate(`/villages?q=${encodeURIComponent(heroQuery.trim())}`)}
                      className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] text-xs font-semibold text-[#C8501F]"
                    >
                      Search all 6,77,777 LGD villages &amp; pincodes for &ldquo;{heroQuery.trim()}&rdquo; →
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-semibold">
              <Link
                to="/villages"
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 backdrop-blur transition"
              >
                6.77L Villages &amp; Pincodes
              </Link>
              <Link
                to="/panchayat"
                className="px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 backdrop-blur transition"
              >
                23,450+ Sarpanch Winners
              </Link>
              <Link
                to="/sansad"
                className="px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 backdrop-blur transition"
              >
                All 540 Sansad MPs
              </Link>
              <Link
                to="/seat/local-2026-rajasthan-bornari"
                className="px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 backdrop-blur transition"
              >
                Bornadi Sarpanch (Pali)
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <LokSabhaHemicycle />
          </div>
        </div>
      </section>

      {/* COUNTING DAY SPOTLIGHT */}
      {dayMode === 'counting' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6">
          <div className="bg-white border-2 border-[#C8501F]/30 rounded-2xl p-5 sm:p-6 shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#13233A]">
                  Counting Day Mode Preview
                </h2>
              </div>
              <span className="text-xs font-mono text-[#526176]">Official ECI / SEC Verification Flow</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Link
                to="/seat/ae-2023-rajasthan-kotputli"
                className="p-4 rounded-xl border border-[#E5DFD3] hover:border-[#0E7A57] bg-[#FAF8F4] space-y-2 transition"
              >
                <span className="inline-block px-2.5 py-0.5 rounded bg-[#0E7A57] text-white text-[10px] font-bold">
                  DECLARED WINNER ✓
                </span>
                <div className="font-bold text-base text-[#13233A]">Kotputli Assembly (2023)</div>
                <div className="text-xs text-[#526176]">
                  Winner: <strong className="text-[#13233A]">Hansraj Patel (BJP)</strong> • +321 votes
                </div>
              </Link>
              <Link
                to="/seat/local-2026-rajasthan-bornari"
                className="p-4 rounded-xl border border-[#E5DFD3] hover:border-[#0E7A57] bg-[#FAF8F4] space-y-2 transition"
              >
                <span className="inline-block px-2.5 py-0.5 rounded bg-[#0E7A57] text-white text-[10px] font-bold">
                  DECLARED WINNER ✓
                </span>
                <div className="font-bold text-base text-[#13233A]">Bornadi GP Sarpanch (SEC RJ)</div>
                <div className="text-xs text-[#526176]">
                  Winner: <strong className="text-[#13233A]">Dhan Singh</strong> • +285 votes
                </div>
              </Link>
              <Link
                to="/seat/ae-2023-rajasthan-sanganer"
                className="p-4 rounded-xl border border-[#E5DFD3] hover:border-[#0E7A57] bg-[#FAF8F4] space-y-2 transition"
              >
                <span className="inline-block px-2.5 py-0.5 rounded bg-[#0E7A57] text-white text-[10px] font-bold">
                  DECLARED WINNER ✓
                </span>
                <div className="font-bold text-base text-[#13233A]">Sanganer, Jaipur (2023)</div>
                <div className="text-xs text-[#526176]">
                  Winner: <strong className="text-[#13233A]">Bhajan Lal Sharma (BJP)</strong> • +48,081
                </div>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 2. FOUR CIVIC COVERAGE STAT TILES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/sansad"
            className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-2xs transition"
          >
            <div className="w-11 h-11 rounded-xl bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">
                {meta?.totalSittingMps ?? 540}
              </div>
              <div className="text-xs font-bold text-[#13233A] mt-1">Sitting MPs</div>
              <div className="text-[11px] text-[#526176]">
                18th Lok Sabha · {meta?.vacantSeats ?? 3} vacant
              </div>
            </div>
          </Link>

          <Link
            to="/netas"
            className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-2xs transition"
          >
            <div className="w-11 h-11 rounded-xl bg-[#EEF2FF] text-[#1E3A8A] flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">
                {meta?.totalMlas ? meta.totalMlas.toLocaleString() : '4,122'}
              </div>
              <div className="text-xs font-bold text-[#13233A] mt-1">Sitting MLAs</div>
              <div className="text-[11px] text-[#526176]">
                {meta?.assemblyStatesCovered ?? 31} State Assemblies
              </div>
            </div>
          </Link>

          <Link
            to="/villages"
            className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-2xs transition"
          >
            <div className="w-11 h-11 rounded-xl bg-[#E6F4EE] text-[#0E7A57] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">6.77L+</div>
              <div className="text-xs font-bold text-[#13233A] mt-1">LGD Villages</div>
              <div className="text-[11px] text-[#526176]">258k Gram Panchayats</div>
            </div>
          </Link>

          <Link
            to="/panchayat"
            className="bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-2xs transition"
          >
            <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">
                {meta?.localSarpanchRecords ? meta.localSarpanchRecords.toLocaleString() : '23,450'}
              </div>
              <div className="text-xs font-bold text-[#13233A] mt-1">Sarpanch Winners</div>
              <div className="text-[11px] text-[#526176]">RJ &amp; Telangana SEC</div>
            </div>
          </Link>
        </div>
      </section>

      {/* 3. ALL-INDIA AREA FINDER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <RepresentativeFinder />
      </section>

      {/* 4. THREE ILLUSTRATED CIVIC PILLARS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
            National to Grassroots
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A] mt-0.5">
            {t.whatsNextTitle}
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Link
            to="/sansad"
            className="group bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#13233A]">
              <img
                src="/images/sansad-banner.jpg"
                alt="Parliament of India Samvidhan Sadan"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
                  National Parliament
                </span>
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] mt-1">
                  Sansad — All 540 Sitting MPs
                </h3>
                <p className="text-xs sm:text-sm text-[#526176] mt-1.5 leading-relaxed">
                  Real 18th Lok Sabha sitting MPs synced with official Sansad records and 2024 ECI Form-20 tallies.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#13233A] group-hover:text-[#C8501F]">
                Open MP Directory <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>

          <Link
            to="/panchayat"
            className="group bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#F4EFE6]">
              <img
                src="/images/panchayat-chaupal.jpg"
                alt="Village Gram Panchayat chaupal"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0E7A57]">
                  Grassroots &amp; Local Polls
                </span>
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] mt-1">
                  23,450+ Sarpanch &amp; Village Records
                </h3>
                <p className="text-xs sm:text-sm text-[#526176] mt-1.5 leading-relaxed">
                  Browse 11,432 Rajasthan &amp; 12,018 Telangana Sarpanch winners plus 6.77L LGD villages by pincode.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#13233A] group-hover:text-[#0E7A57]">
                Open Panchayat Hub <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>

          <Link
            to="/elections"
            className="group bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#13233A]">
              <img
                src="/images/vidhan-sabha.jpg"
                alt="Indian State Legislative Assembly"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A]">
                  State &amp; Parliamentary Archive
                </span>
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] mt-1">
                  31 Vidhan Sabhas &amp; Lok Sabha Archive
                </h3>
                <p className="text-xs sm:text-sm text-[#526176] mt-1.5 leading-relaxed">
                  Explore {meta?.assemblyStatesCovered ?? 31} state assembly elections (2022–2026) and every Lok Sabha seat result since 1952.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#13233A] group-hover:text-[#1E3A8A]">
                Explore Election Archive <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* 5. INTERACTIVE SURVEY OF INDIA MAP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <IndiaInteractiveMap />
      </section>

      {/* 6. CLOSE CONTESTS & VERIFIED HIGHLIGHTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
              <Sparkles className="w-3.5 h-3.5" /> Verified Highlights
            </span>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A] mt-0.5">
              {t.funFactsTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#526176]">{t.funFactsSub}</p>
          </div>
          <Link to="/state/rajasthan" className="text-xs font-bold text-[#C8501F] hover:underline">
            View all 226 Rajasthan records →
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURED_CONTESTS.map((c) => (
            <Link
              key={c.slug}
              to={`/seat/${c.slug}`}
              className="bg-white border border-[#E5DFD3] rounded-2xl p-4 flex items-center gap-3.5 hover:shadow-md transition relative overflow-hidden"
              style={{ borderLeft: `4px solid ${c.partyColor}` }}
            >
              <img
                src={c.portrait}
                alt={c.winner}
                className="w-14 h-14 rounded-full object-cover shrink-0"
                style={{ border: `2.5px solid ${c.partyColor}` }}
              />
              <div className="min-w-0">
                <div className="text-[11px] text-[#526176] truncate">
                  Seat #{c.seatNo} · {c.seatName}
                </div>
                <div className="font-bold text-sm text-[#13233A] truncate">{c.winner}</div>
                <div className="flex items-center gap-2 mt-1 text-xs tabular">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F4EFE6] font-bold text-[10px]">
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c.partyColor }} />
                    {c.party}
                  </span>
                  <span className="text-[#526176] font-medium">Margin {c.margin}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. STATE HUBS DIRECTORY */}
      {stateCards.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
              Explore States &amp; Seat Records
            </h2>
            <p className="text-xs sm:text-sm text-[#526176]">
              Click any state to browse all Lok Sabha and Assembly seats with candidate-by-candidate ECI tallies.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stateCards.map((st) => (
              <Link
                key={st.stateSlug}
                to={`/state/${st.stateSlug}`}
                className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 space-y-2 transition shadow-2xs"
                style={{ borderTop: '3px solid #13233A' }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base text-[#13233A]">{st.state}</span>
                  <span className="text-[11px] font-mono font-bold text-[#0E7A57]">
                    {st.totalRecords} seats
                  </span>
                </div>
                <div className="text-xs text-[#526176]">
                  {st.lsSeats} Lok Sabha {st.vsSeats ? `· ${st.vsSeats} Assembly (${st.latestAssemblyYear})` : ''}
                </div>
                <div className="pt-2 border-t border-[#E5DFD3] flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-[#13233A]">ECI Verified</span>
                  <span className="text-[#C8501F]">Explore →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 8. EDITORIAL TRUST & METHODOLOGY BLOCK */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-[#13233A] text-white rounded-3xl overflow-hidden grid lg:grid-cols-12 items-center border border-slate-800 shadow-lg">
          <div className="lg:col-span-7 p-7 sm:p-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Static Snapshot Pipeline • Zero Guesswork</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold leading-snug">
              {t.methodologyHeadline}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">{t.methodologySub}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/methodology"
                className="px-4 py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition"
              >
                Read Sources &amp; Method →
              </Link>
              <Link
                to="/netas"
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold transition"
              >
                Search 4,660+ MPs &amp; MLAs
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 h-56 lg:h-full">
            <img
              src="/images/trust-records.jpg"
              alt="Verified election ledgers and official map records"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
