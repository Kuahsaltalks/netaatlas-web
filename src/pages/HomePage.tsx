import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Landmark,
  Building2,
  MapPin,
  Radio,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { translations } from '../i18n/translations';
import { RepresentativeFinder } from '../components/RepresentativeFinder';
import { IndiaInteractiveMap } from '../components/IndiaInteractiveMap';
import { LokSabhaHemicycle } from '../components/LokSabhaHemicycle';
import {
  CitizenJourneyFlowDiagram,
  CitizenQuickCheckHub,
  RecentAndWatchlistStrip,
} from '../components/HomeFunnelShowcase';
import { HomeCivicGuidesAndFaq } from '../components/HomeCivicGuidesAndFaq';
import {
  loadMeta,
  loadMlas,
  loadSansad,
  loadSeatsIndex,
  loadStatesSummary,
  MetaSnapshot,
  RealMLA,
  RealMP,
  SeatIndexEntry,
  StateSummaryMeta,
} from '../services/dataLoader';
import { apiHealth, apiUnifiedSearch, UnifiedSearchResponse } from '../services/api';

interface FeatureHighlightCard {
  slug: string;
  badge: string;
  badgeHi: string;
  title: string;
  titleHi: string;
  constituencyLine: string;
  constituencyLineHi: string;
  leader: string;
  party: string;
  margin: string;
  marginHi: string;
  image: string;
}

const FEATURED_HIGHLIGHTS: FeatureHighlightCard[] = [
  {
    slug: 'ae-2023-rajasthan-kotputli',
    badge: 'Assembly 2023',
    badgeHi: 'विधान सभा 2023',
    title: 'Kotputli (2023)',
    titleHi: 'कोटपूतली (2023)',
    constituencyLine: 'Seat #40 · Kotputli Assembly, Rajasthan',
    constituencyLineHi: 'सीट #40 · कोटपूतली विधान सभा, राजस्थान',
    leader: 'Hansraj Patel',
    party: 'BJP',
    margin: '+321 votes (Close Contest)',
    marginHi: '+321 मत (कड़ा मुकाबला)',
    image: '/images/leader-mla.jpg',
  },
  {
    slug: 'ae-2023-rajasthan-kathumar',
    badge: 'Assembly 2023',
    badgeHi: 'विधान सभा 2023',
    title: 'Kathumar (SC) (2023)',
    titleHi: 'कठूमर (अनुसूचित जाति) (2023)',
    constituencyLine: 'Seat #69 · Kathumar Assembly, Rajasthan',
    constituencyLineHi: 'सीट #69 · कठूमर विधान सभा, राजस्थान',
    leader: 'Ramesh Khinchi',
    party: 'BJP',
    margin: '+409 votes',
    marginHi: '+409 मत',
    image: '/images/vidhan-sabha.jpg',
  },
  {
    slug: 'ae-2023-rajasthan-udaipurwati',
    badge: 'Assembly 2023',
    badgeHi: 'विधान सभा 2023',
    title: 'Udaipurwati (2023)',
    titleHi: 'उदयपुरवाटी (2023)',
    constituencyLine: 'Seat #31 · Udaipurwati Assembly, Rajasthan',
    constituencyLineHi: 'सीट #31 · उदयपुरवाटी विधान सभा, राजस्थान',
    leader: 'Bhagawana Ram Saini',
    party: 'INC',
    margin: '+416 votes',
    marginHi: '+416 मत',
    image: '/images/trust-records.jpg',
  },
  {
    slug: 'local-2020-rajasthan-bornadi',
    badge: 'Panchayat 2020',
    badgeHi: 'पंचायत 2020',
    title: 'Bornadi (Bornari) GP',
    titleHi: 'बोरनाडी (बोरनाड़ी) ग्राम पंचायत',
    constituencyLine: 'Gram Panchayat · Marwar Junction, Pali',
    constituencyLineHi: 'ग्राम पंचायत · मारवाड़ जंक्शन, पाली',
    leader: 'Dhan Singh',
    party: 'Non-Party (PRI)',
    margin: '+285 votes',
    marginHi: '+285 मत',
    image: '/images/leader-sarpanch.jpg',
  },
];

export const HomePage: React.FC = () => {
  const { lang, dayMode } = useApp();
  const t = translations[lang];
  const navigate = useNavigate();

  const [heroQuery, setHeroQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [meta, setMeta] = useState<MetaSnapshot | null>(null);
  const [seatsIdx, setSeatsIdx] = useState<SeatIndexEntry[]>([]);
  const [mpsList, setMpsList] = useState<RealMP[]>([]);
  const [mlasList, setMlasList] = useState<RealMLA[]>([]);
  const [statesSummary, setStatesSummary] = useState<StateSummaryMeta[]>([]);
  const [apiHits, setApiHits] = useState<UnifiedSearchResponse | null>(null);
  const [isLiveApi, setIsLiveApi] = useState(false);

  const searchBoxRef = useRef<HTMLDivElement>(null);
  const heroReqRef = useRef(0);

  useEffect(() => {
    let alive = true;
    loadMeta().then((d) => alive && setMeta(d)).catch(() => {});
    loadStatesSummary()
      .then((m) => {
        if (!alive) return;
        const arr = Object.values(m).sort((a, b) => b.totalRecords - a.totalRecords);
        setStatesSummary(arr);
      })
      .catch(() => {});
    apiHealth()
      .then((h) => {
        if (alive) setIsLiveApi(Boolean(h?.ok));
      })
      .catch(() => {
        if (alive) setIsLiveApi(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const ensureSearchCatalogLoaded = () => {
    if (seatsIdx.length === 0) {
      loadSeatsIndex().then(setSeatsIdx).catch(() => {});
    }
    if (mpsList.length === 0) {
      loadSansad().then((d) => setMpsList(d.mps)).catch(() => {});
    }
    if (mlasList.length === 0) {
      loadMlas().then((d) => setMlasList(d.mlas)).catch(() => {});
    }
  };

  useEffect(() => {
    const q = heroQuery.trim();
    if (q.length < 2) {
      setApiHits(null);
      return;
    }
    ensureSearchCatalogLoaded();

    if (!isLiveApi) {
      setApiHits(null);
      return;
    }

    const reqId = ++heroReqRef.current;
    const timer = setTimeout(() => {
      apiUnifiedSearch(q, undefined, 5)
        .then((res) => {
          if (heroReqRef.current === reqId) setApiHits(res);
        })
        .catch(() => {
          if (heroReqRef.current === reqId) setApiHits(null);
        });
    }, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroQuery, isLiveApi]);

  // Close dropdown on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { stateHits, quickSeats, quickMps, quickMlas } = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    if (q.length < 2) {
      return {
        stateHits: [] as StateSummaryMeta[],
        quickSeats: [] as SeatIndexEntry[],
        quickMps: [] as RealMP[],
        quickMlas: [] as RealMLA[],
      };
    }
    return {
      stateHits: statesSummary.filter((st) => st.state.toLowerCase().includes(q)).slice(0, 3),
      quickSeats: seatsIdx
        .filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.leader.toLowerCase().includes(q) ||
            s.state.toLowerCase().includes(q) ||
            (s.party || '').toLowerCase().includes(q),
        )
        .slice(0, 5),
      quickMps: mpsList
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.seat.toLowerCase().includes(q) ||
            m.party.toLowerCase().includes(q),
        )
        .slice(0, 3),
      quickMlas: mlasList
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.seat.toLowerCase().includes(q) ||
            m.party.toLowerCase().includes(q),
        )
        .slice(0, 3),
    };
  }, [heroQuery, statesSummary, seatsIdx, mpsList, mlasList]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    if (!q) {
      navigate('/villages');
      return;
    }
    if (apiHits && (apiHits.places.length > 0 || apiHits.localResults.length > 0)) {
      navigate(`/villages?q=${encodeURIComponent(q)}`);
      setDropdownOpen(false);
      return;
    }
    if (quickSeats.length === 1 && stateHits.length === 0 && quickMps.length === 0 && quickMlas.length === 0) {
      navigate(`/seat/${quickSeats[0].slug}`);
      setDropdownOpen(false);
      return;
    }
    navigate(`/villages?q=${encodeURIComponent(q)}`);
    setDropdownOpen(false);
  };

  const totalSeatsCount = meta?.totalIndexedSeats ?? 4826;
  const totalLeadersCount = (meta?.totalSittingMps ?? 540) + (meta?.totalMlas ?? 4122);
  const rajasthanRecordCount =
    statesSummary.find((s) => s.stateSlug === 'rajasthan')?.totalRecords ?? 236;

  const hasDropdownHits =
    (apiHits?.places.length ?? 0) > 0 ||
    (apiHits?.localResults.length ?? 0) > 0 ||
    (apiHits?.leaders.length ?? 0) > 0 ||
    stateHits.length > 0 ||
    quickSeats.length > 0 ||
    quickMps.length > 0 ||
    quickMlas.length > 0;

  return (
    <div className="space-y-16 sm:space-y-20">
      {/* 1. HERO SECTION */}
      <section className="relative border-b border-[#E5DFD3] bg-[#FAF8F4]">
        <div className="absolute inset-0 z-0 overflow-hidden opacity-15 pointer-events-none">
          <img
            src="/images/hero-civic.jpg"
            alt=""
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#FAF8F4]/70 via-[#FAF8F4]/85 to-[#FAF8F4]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-20 grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy & Search */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#E6F4EE] border border-[#0E7A57]/20 text-[#0E7A57] text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'hi'
                  ? `${totalSeatsCount.toLocaleString('en-IN')} सत्यापित सीटें · ${meta?.checkedLabel || 'ECI/SEC डेटा'}`
                  : meta
                    ? `${meta.totalIndexedSeats.toLocaleString('en-IN')} Verified Seats • ${meta.checkedLabel}`
                    : t.heroBadge}
              </span>
            </div>

            <h1 className="font-editorial text-[2rem] sm:text-[2.45rem] lg:text-[2.7rem] font-bold text-[#13233A] leading-[1.14] tracking-[-0.03em] max-w-2xl">
              {t.heroTitle}
            </h1>

            <p className="text-base sm:text-lg text-[#526176] leading-relaxed max-w-2xl">
              {t.heroSubtitle}
            </p>

            {/* Primary Search Bar + Live Dropdown */}
            <div
              ref={searchBoxRef}
              className="relative max-w-2xl"
              onBlur={(e) => {
                if (!searchBoxRef.current?.contains(e.relatedTarget as Node | null)) {
                  setDropdownOpen(false);
                }
              }}
            >
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col sm:flex-row gap-2.5 bg-white p-2 rounded-2xl border border-[#E5DFD3] shadow-sm focus-within:border-[#C8501F]"
              >
                <div className="flex items-center gap-2.5 flex-1 px-2.5">
                  <Search className="w-5 h-5 text-[#C8501F] shrink-0" aria-hidden="true" />
                  <input
                    type="search"
                    value={heroQuery}
                    onFocus={() => {
                      ensureSearchCatalogLoaded();
                      setDropdownOpen(true);
                    }}
                    onChange={(e) => {
                      setHeroQuery(e.target.value);
                      setDropdownOpen(true);
                    }}
                    aria-label={t.heroSearchPlaceholder}
                    placeholder={t.heroSearchPlaceholder}
                    className="w-full py-2 text-sm text-[#13233A] placeholder-[#526176]/70 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-3 min-h-[44px] rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-sm font-bold transition shadow-xs shrink-0 flex items-center justify-center gap-1.5"
                >
                  <span>{t.heroSearchCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>

              {dropdownOpen && heroQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-[#E5DFD3] rounded-2xl shadow-xl z-30 overflow-hidden divide-y divide-[#E5DFD3]/60 max-h-80 overflow-y-auto">
                  {apiHits?.places.slice(0, 4).map((p) => (
                    <Link
                      key={`hp-${p.id}`}
                      to={p.ac_slug ? `/seat/${p.ac_slug}` : p.pc_slug ? `/seat/${p.pc_slug}` : `/villages?q=${encodeURIComponent(p.name)}`}
                      onClick={() => setDropdownOpen(false)}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#FAF8F4] flex items-center justify-between gap-2 text-xs transition"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#13233A] truncate">
                          {p.name} <span className="text-[10px] font-semibold text-[#0E7A57]">({p.place_type.toUpperCase()})</span>
                        </div>
                        <div className="text-[11px] text-[#526176] truncate">
                          {[p.block_name, p.district_name, p.state_name].filter(Boolean).join(' · ')}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#C8501F] shrink-0">{p.ac_name || p.pc_name || p.pincode}</span>
                    </Link>
                  ))}

                  {apiHits?.localResults.slice(0, 2).map((lr) => (
                    <Link
                      key={`hlr-${lr.id}`}
                      to={`/panchayat?state=${encodeURIComponent(lr.state_slug)}&q=${encodeURIComponent(lr.panchayat)}`}
                      onClick={() => setDropdownOpen(false)}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#FAF8F4] flex items-center justify-between gap-2 text-xs transition"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#13233A] truncate">
                          {lr.panchayat} GP — {lr.winner_name}
                        </div>
                        <div className="text-[11px] text-[#526176] truncate">
                          {lr.block} · {lr.district} ({lr.year})
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#0E7A57] shrink-0">
                        {lang === 'hi' ? 'सरपंच' : 'Sarpanch'}
                      </span>
                    </Link>
                  ))}

                  {stateHits.map((st) => (
                    <Link
                      key={`hst-${st.stateSlug}`}
                      to={`/state/${st.stateSlug}`}
                      onClick={() => setDropdownOpen(false)}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#FAF8F4] flex items-center justify-between gap-2 text-xs transition"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#13233A] truncate">{st.state}</div>
                        <div className="text-[11px] text-[#526176] truncate">
                          {st.lsSeats} {lang === 'hi' ? 'लोक सभा' : 'LS'} · {st.vsSeats}{' '}
                          {lang === 'hi' ? 'विधान सभा' : 'VS'}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#0E7A57] shrink-0">
                        {lang === 'hi' ? 'राज्य केंद्र' : 'State Hub'}
                      </span>
                    </Link>
                  ))}

                  {quickSeats.map((s) => (
                    <Link
                      key={`hs-${s.slug}`}
                      to={`/seat/${s.slug}`}
                      onClick={() => setDropdownOpen(false)}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#FAF8F4] flex items-center justify-between gap-2 text-xs transition"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#13233A] truncate">{s.title}</div>
                        <div className="text-[11px] text-[#526176] truncate">
                          {s.level} {s.year} · {s.state} · {s.leader}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#C8501F] shrink-0">{s.party}</span>
                    </Link>
                  ))}

                  {quickMps.map((m) => (
                    <Link
                      key={`hmp-${m.id}`}
                      to={`/neta/${m.id}`}
                      onClick={() => setDropdownOpen(false)}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#FAF8F4] flex items-center justify-between gap-2 text-xs transition"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#13233A] truncate">{m.name}</div>
                        <div className="text-[11px] text-[#526176] truncate">
                          {m.seat} · {m.state}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#13233A] shrink-0">
                        {lang === 'hi' ? 'सांसद' : 'MP'} · {m.party}
                      </span>
                    </Link>
                  ))}

                  {quickMlas.map((a) => (
                    <Link
                      key={`hmla-${a.id}`}
                      to={`/neta/${a.id}`}
                      onClick={() => setDropdownOpen(false)}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#FAF8F4] flex items-center justify-between gap-2 text-xs transition"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#13233A] truncate">{a.name}</div>
                        <div className="text-[11px] text-[#526176] truncate">
                          {a.seat} · {a.state}
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-[#13233A] shrink-0">
                        {lang === 'hi' ? 'विधायक' : 'MLA'} · {a.party}
                      </span>
                    </Link>
                  ))}

                  {!hasDropdownHits && (
                    <div className="px-4 py-3 text-xs text-[#526176]">
                      {lang === 'hi'
                        ? `कोई त्वरित मिलान नहीं। पूर्ण खोज के लिए Enter दबाएँ।`
                        : `No instant suggestion matched. Press Enter to search all records.`}
                    </div>
                  )}

                  <Link
                    to={`/villages?q=${encodeURIComponent(heroQuery.trim())}`}
                    onClick={() => setDropdownOpen(false)}
                    className="w-full px-4 py-2.5 bg-[#FDF0E9] hover:bg-[#FCE2D2] text-[#C8501F] text-xs font-bold flex items-center justify-between"
                  >
                    <span>
                      {lang === 'hi'
                        ? `“${heroQuery.trim()}” के सभी परिणाम देखें`
                        : `View all village, panchayat & seat matches for “${heroQuery.trim()}”`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                </div>
              )}
            </div>

            {/* Verified Instant Lookup Chips */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#526176] font-semibold">{t.heroQuickExplore}</span>
              <Link
                to="/villages"
                className="px-3 py-1.5 min-h-[36px] inline-flex items-center rounded-full bg-[#FDF0E9] border border-[#C8501F]/30 hover:border-[#C8501F] text-[#C8501F] font-bold transition shadow-2xs"
              >
                {lang === 'hi' ? '6.77 लाख+ गाँव और पिनकोड' : '677K Villages & Pincodes'}
              </Link>
              <Link
                to="/panchayat"
                className="px-3 py-1.5 min-h-[36px] inline-flex items-center rounded-full bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-[#13233A] font-medium transition shadow-2xs"
              >
                {lang === 'hi' ? '23,450+ सरपंच विजेता' : '23,450+ Sarpanch Winners'}
              </Link>
              <Link
                to="/seat/ls-2024-uttar-pradesh-varanasi"
                className="px-3 py-1.5 min-h-[36px] inline-flex items-center rounded-full bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-[#13233A] font-medium transition shadow-2xs"
              >
                {lang === 'hi' ? 'वाराणसी लोक सभा' : 'Varanasi LS'}
              </Link>
              <Link
                to="/seat/local-2020-rajasthan-bornadi"
                className="px-3 py-1.5 min-h-[36px] inline-flex items-center rounded-full bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-[#13233A] font-medium transition shadow-2xs"
              >
                {lang === 'hi' ? 'बोरनाडी ग्राम पंचायत' : 'Bornadi GP (Pali)'}
              </Link>
            </div>
          </div>

          {/* Right: Live 540 MP Lok Sabha Hemicycle */}
          <div className="lg:col-span-5">
            <LokSabhaHemicycle />
          </div>
        </div>
      </section>

      {/* OPTIONAL COUNTING DAY HERO MODULE */}
      {dayMode === 'counting' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-8">
          <div className="bg-[#13233A] text-white rounded-3xl p-6 sm:p-8 shadow-lg border border-slate-800 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F8C49B]">
                  <Radio className="w-4 h-4 animate-pulse" aria-hidden="true" />
                  {t.countingBannerTitle}
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1">
                  {lang === 'hi'
                    ? 'प्रमाणित निर्वाचन क्षेत्र मतगणना स्नैपशॉट'
                    : 'Certified Constituency Tally Spotlight'}
                </h2>
              </div>
              <Link
                to="/elections"
                className="px-4 py-2 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-xs font-bold transition"
              >
                {lang === 'hi' ? 'सभी 4,826 सीटें खोलें →' : 'Open All 4,826 Seats →'}
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {FEATURED_HIGHLIGHTS.map((seat) => (
                <Link
                  key={seat.slug}
                  to={`/seat/${seat.slug}`}
                  className="bg-white/10 hover:bg-white/15 border border-white/15 rounded-2xl p-4 space-y-2 transition"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#F8C49B]">{lang === 'hi' ? seat.badgeHi : seat.badge}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                      {lang === 'hi' ? 'घोषित' : 'DECLARED'}
                    </span>
                  </div>
                  <div className="font-bold text-base">{lang === 'hi' ? seat.titleHi : seat.title}</div>
                  <div className="text-xs text-slate-300">
                    {seat.leader} ({seat.party})
                  </div>
                  <div className="text-xs font-semibold text-emerald-300 tabular">
                    {lang === 'hi' ? seat.marginHi : seat.margin}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* VERIFIED SCALE BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Link
            to="/sansad"
            className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 shadow-2xs transition min-w-0"
          >
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">
                {meta?.totalSittingMps ?? 540}
              </div>
              <div className="text-xs font-semibold text-[#526176] mt-1">
                {lang === 'hi' ? 'वर्तमान सांसद' : 'Sitting MPs'}
              </div>
              <div className="text-[11px] text-[#0E7A57] font-medium truncate">
                {lang === 'hi' ? 'संसद व ECI सत्यापित' : 'Sansad & ECI Verified'}
              </div>
            </div>
          </Link>

          <Link
            to="/netas?house=MLA"
            className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 shadow-2xs transition min-w-0"
          >
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">
                {(meta?.totalMlas ?? 4122).toLocaleString('en-IN')}
              </div>
              <div className="text-xs font-semibold text-[#526176] mt-1">
                {lang === 'hi' ? 'वर्तमान विधायक' : 'Sitting MLAs'}
              </div>
              <div className="text-[11px] text-[#0E7A57] font-medium truncate">
                {lang === 'hi'
                  ? `${meta?.assemblyStatesCovered ?? 31} विधान सभाएँ`
                  : `${meta?.assemblyStatesCovered ?? 31} State Assemblies`}
              </div>
            </div>
          </Link>

          <Link
            to="/villages"
            className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 shadow-2xs transition min-w-0"
          >
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#E6F4EE] text-[#0E7A57] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">
                {(677777).toLocaleString('en-IN')}
              </div>
              <div className="text-xs font-semibold text-[#526176] mt-1">
                {lang === 'hi' ? 'LGD गाँव' : 'LGD Villages'}
              </div>
              <div className="text-[11px] text-[#0E7A57] font-medium truncate">
                {lang === 'hi'
                  ? `2.58 लाख पंचायतें`
                  : `+ ${(258715).toLocaleString('en-IN')} GPs`}
              </div>
            </div>
          </Link>

          <Link
            to="/panchayat"
            className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 shadow-2xs transition min-w-0"
          >
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#E6F4EE] text-[#0E7A57] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-extrabold text-[#13233A] tabular leading-none">
                {(meta?.localSarpanchRecords ?? 23450).toLocaleString('en-IN')}
              </div>
              <div className="text-xs font-semibold text-[#526176] mt-1">
                {lang === 'hi' ? 'सरपंच विजेता' : 'Sarpanch Winners'}
              </div>
              <div className="text-[11px] text-[#0E7A57] font-medium truncate">
                {lang === 'hi' ? 'राजस्थान व तेलंगाना SEC' : 'RJ & Telangana SEC'}
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* 2. RECENTLY VIEWED & SAVED WATCHLIST STRIP */}
      <RecentAndWatchlistStrip />

      {/* 3. INTERACTIVE REPRESENTATIVE FINDER */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <RepresentativeFinder />
      </section>

      {/* 4. INTERACTIVE INDIA POLITICAL MAP (Positioned directly above Three Civic Tiers) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <IndiaInteractiveMap />
      </section>

      {/* 5. THREE CIVIC TIERS CARDS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-editorial text-3xl text-[#13233A]">{t.whatsNextTitle}</h2>
          <Link to="/elections" className="text-xs font-bold text-[#C8501F] hover:underline">
            {lang === 'hi' ? 'पूर्ण चुनाव केंद्र देखें →' : 'View Full Election Hub →'}
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Link
            to="/sansad"
            className="group bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#F2EEE7]">
              <img
                src="/images/sansad-banner.jpg"
                alt={lang === 'hi' ? 'भारतीय संसद भवन' : 'Parliament of India Sansad Bhavan'}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
                  {lang === 'hi' ? 'राष्ट्रीय संसद' : 'National Parliament'}
                </div>
                <h3 className="font-bold text-lg text-[#13233A] mt-1">
                  {lang === 'hi'
                    ? `संसद — सभी ${meta?.totalSittingMps ?? 540} वर्तमान सांसद`
                    : `Sansad — All ${meta?.totalSittingMps ?? 540} Sitting MPs`}
                </h3>
                <p className="text-xs text-[#526176] mt-1 leading-relaxed">
                  {lang === 'hi'
                    ? '2024 लोक सभा और उप-चुनाव परिणाम, दलवार संख्या, और फॉर्म 26 हलफनामे व घोषित मामले।'
                    : 'Real 2024 Lok Sabha & bye-election tallies, party composition, and linked Form 26 criminal case records.'}
                </p>
              </div>
              <div className="text-xs font-bold text-[#C8501F] flex items-center gap-1">
                {lang === 'hi' ? 'संसद निर्देशिका खोलें' : 'Open Sansad Directory'}{' '}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </div>
          </Link>

          <Link
            to="/panchayat"
            className="group bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#F2EEE7]">
              <img
                src="/images/panchayat-chaupal.jpg"
                alt={lang === 'hi' ? 'ग्राम पंचायत चौपाल' : 'Rural Indian Gram Panchayat chaupal'}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0E7A57]">
                  {lang === 'hi' ? 'पंचायती राज व गाँव' : 'Panchayati Raj & Villages'}
                </div>
                <h3 className="font-bold text-lg text-[#13233A] mt-1">
                  {lang === 'hi'
                    ? '23,450+ सरपंच और ग्राम रिकॉर्ड'
                    : '23,450+ Sarpanch & Village Records'}
                </h3>
                <p className="text-xs text-[#526176] mt-1 leading-relaxed">
                  {lang === 'hi'
                    ? '6.77 लाख+ LGD गाँवों व 2.58 लाख पंचायतों को पिनकोड, विधान सभा व राजस्थान और तेलंगाना सरपंच परिणामों से जोड़ें।'
                    : 'Search 677K+ LGD villages & 258K Panchayats mapped by pincode, Vidhan Sabha, and Rajasthan & Telangana SEC winners.'}
                </p>
              </div>
              <div className="text-xs font-bold text-[#0E7A57] flex items-center gap-1">
                {lang === 'hi' ? 'सरपंच व ग्राम निर्देशिका देखें' : 'Browse Sarpanch & Village Atlas'}{' '}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </div>
          </Link>

          <Link
            to="/elections"
            className="group bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col"
          >
            <div className="h-44 overflow-hidden bg-[#F2EEE7]">
              <img
                src="/images/vidhan-sabha.jpg"
                alt={lang === 'hi' ? 'भारत के राज्य विधान सभा भवन' : 'Indian State Vidhan Sabha Assembly'}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#13233A]">
                  {lang === 'hi' ? '36 राज्य व केंद्र शासित प्रदेश' : 'All 36 States & UTs'}
                </div>
                <h3 className="font-bold text-lg text-[#13233A] mt-1">
                  {lang === 'hi'
                    ? `${meta?.assemblyStatesCovered ?? 31} विधान सभा व लोक सभा अभिलेख`
                    : `${meta?.assemblyStatesCovered ?? 31} Vidhan Sabhas & Lok Sabha Archive`}
                </h3>
                <p className="text-xs text-[#526176] mt-1 leading-relaxed">
                  {lang === 'hi'
                    ? 'प्रत्येक राज्य की लोक सभा सीटों, ताज़ा विधान सभा विजेताओं (2022–2026) व मत अंतर का विवरण देखें।'
                    : 'Every state’s parliamentary tally, latest Assembly election results (2022–2026), and seat-level margins.'}
                </p>
              </div>
              <div className="text-xs font-bold text-[#13233A] flex items-center gap-1">
                {lang === 'hi' ? 'चुनाव परिणाम देखें' : 'Explore Election Results'}{' '}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* 6. VISUAL 5-STEP CITIZEN JOURNEY DIAGRAM & CALENDAR REMINDER HUB */}
      <CitizenJourneyFlowDiagram />

      {/* 7. QUICK CITIZEN VERIFICATION DIRECTORY & INSTANT Q&A */}
      <CitizenQuickCheckHub />

      {/* 5. REAL VERIFIED HIGHLIGHTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-editorial text-3xl text-[#13233A]">{t.funFactsTitle}</h2>
            <p className="text-xs sm:text-sm text-[#526176] mt-1">{t.funFactsSub}</p>
          </div>
          <Link to="/state/rajasthan" className="text-xs font-bold text-[#C8501F] hover:underline">
            {lang === 'hi'
              ? `राजस्थान के सभी ${rajasthanRecordCount} रिकॉर्ड देखें →`
              : `View all ${rajasthanRecordCount} Rajasthan records →`}
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURED_HIGHLIGHTS.map((card) => (
            <Link
              key={card.slug}
              to={`/seat/${card.slug}`}
              className="group bg-white border border-[#E5DFD3] hover:border-[#C8501F]/60 rounded-2xl overflow-hidden shadow-2xs hover:shadow-md transition flex flex-col"
            >
              <div className="h-36 bg-[#F2EEE7] overflow-hidden relative">
                <img
                  src={card.image}
                  alt={card.leader}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-500"
                />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#13233A]/85 text-white text-[10px] font-bold">
                  {lang === 'hi' ? card.badgeHi : card.badge}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-2.5">
                <div>
                  <h3 className="font-bold text-sm text-[#13233A] group-hover:text-[#C8501F] transition">
                    {lang === 'hi' ? card.titleHi : card.title}
                  </h3>
                  <div className="text-[11px] text-[#526176] mt-0.5">
                    {lang === 'hi' ? card.constituencyLineHi : card.constituencyLine}
                  </div>
                </div>
                <div className="pt-2 border-t border-[#E5DFD3] flex items-center justify-between text-xs">
                  <span className="font-bold text-[#13233A]">{card.leader}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#FDF0E9] text-[#C8501F] font-bold text-[10px]">
                    {card.party}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-[#0E7A57]">
                  {lang === 'hi' ? card.marginHi : card.margin}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. EXPLORE ALL 36 STATES & UTs */}
      {statesSummary.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-2xl sm:text-3xl text-[#13233A]">
                {lang === 'hi' ? 'राज्यों व सीट रिकॉर्ड को देखें' : 'Explore States & Seat Records'}
              </h2>
              <p className="text-xs text-[#526176] mt-1">
                {lang === 'hi'
                  ? 'सभी 36 राज्यों और केंद्र शासित प्रदेशों की सत्यापित लोक सभा, विधान सभा व पंचायत सीटें।'
                  : 'Verified Lok Sabha, Assembly, and Panchayat records across all 36 States & Union Territories.'}
              </p>
            </div>
            <Link to="/elections" className="text-xs font-bold text-[#C8501F] hover:underline">
              {lang === 'hi' ? 'सभी 36 राज्य व UT खोलें →' : 'All 36 States & UTs →'}
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statesSummary.slice(0, 8).map((st) => (
              <Link
                key={st.stateSlug}
                to={`/state/${st.stateSlug}`}
                className="bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 space-y-2 transition shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-base text-[#13233A] truncate">{st.state}</span>
                  <span className="text-[11px] font-mono font-bold text-[#0E7A57] shrink-0">
                    {st.totalRecords} {lang === 'hi' ? 'सीटें' : 'seats'}
                  </span>
                </div>
                <div className="text-xs text-[#526176]">
                  {st.lsSeats} {lang === 'hi' ? 'लोक सभा' : 'Lok Sabha'}
                  {st.vsSeats
                    ? ` · ${st.vsSeats} ${lang === 'hi' ? 'विधान सभा' : 'Assembly'} (${st.latestAssemblyYear})`
                    : ''}
                </div>
                <div className="pt-2 border-t border-[#E5DFD3] flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-[#13233A]">
                    {lang === 'hi' ? 'ECI सत्यापित' : 'ECI Verified'}
                  </span>
                  <span className="text-[#C8501F]">{lang === 'hi' ? 'खोलें →' : 'Explore →'}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 10. CIVIC LEARNING GUIDES & VOTER FAQ ACCORDION */}
      <HomeCivicGuidesAndFaq />

      {/* 11. EDITORIAL TRUST & METHODOLOGY BLOCK */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-[#13233A] text-white rounded-3xl overflow-hidden grid lg:grid-cols-12 items-center border border-slate-800 shadow-lg">
          <div className="lg:col-span-7 p-7 sm:p-10 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {lang === 'hi'
                  ? 'सत्यापित जन अभिलेख पाइपलाइन • शून्य अनुमान'
                  : 'Verified Public Snapshot Pipeline • Zero Guesswork'}
              </span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold leading-snug">
              {t.methodologyHeadline}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">{t.methodologySub}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/methodology"
                className="px-4 py-2.5 min-h-[42px] inline-flex items-center rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition"
              >
                {lang === 'hi' ? 'स्रोत और कार्यप्रणाली पढ़ें →' : 'Read Sources & Method →'}
              </Link>
              <Link
                to="/netas"
                className="px-4 py-2.5 min-h-[42px] inline-flex items-center rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold transition"
              >
                {lang === 'hi'
                  ? `${totalLeadersCount.toLocaleString('en-IN')} सांसद व विधायक खोजें`
                  : `Search ${totalLeadersCount.toLocaleString('en-IN')} MPs & MLAs`}
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 h-56 lg:h-full">
            <img
              src="/images/trust-records.jpg"
              alt={
                lang === 'hi'
                  ? 'सत्यापित चुनावी अभिलेख और मानचित्र'
                  : 'Verified election ledgers and official map records'
              }
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
