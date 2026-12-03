import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, CheckCircle2, ArrowRight, RefreshCw, AlertCircle } from 'lucide-react';
import {
  loadMlas,
  loadSansad,
  loadStateBundle,
  loadStatesSummary,
  RealMLA,
  RealMP,
  RealSeatRecord,
  StateSummaryMeta,
} from '../services/dataLoader';
import { useApp } from '../context/AppContext';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';

const QUICK_STATE_SWITCHER = [
  { slug: 'uttar-pradesh', en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश' },
  { slug: 'rajasthan', en: 'Rajasthan', hi: 'राजस्थान' },
  { slug: 'madhya-pradesh', en: 'Madhya Pradesh', hi: 'मध्य प्रदेश' },
  { slug: 'maharashtra', en: 'Maharashtra', hi: 'महाराष्ट्र' },
  { slug: 'bihar', en: 'Bihar', hi: 'बिहार' },
  { slug: 'tamil-nadu', en: 'Tamil Nadu', hi: 'तमिलनाडु' },
] as const;

const COPY = {
  en: {
    breadcrumbHome: 'Home',
    heroTitleSuffix: '— Constituencies & Representatives',
    heroSubtitle: (count: number, stateName: string) =>
      `Browse all ${count} verified Lok Sabha, Assembly, and local seat records for ${stateName}.`,
    villagesCta: (stateName: string) => `Villages & Pincodes in ${stateName} →`,
    sarpanchCta: (count: string) => `${count} Sarpanch Winners →`,
    kpiLsSeats: 'Lok Sabha Seats',
    kpiAssembly: 'Assembly',
    kpiSittingMps: 'Sitting MPs',
    kpiVerification: 'Verification',
    kpiSnapshotBadge: 'ECI Snapshot',
    tabAll: (count: number) => `All (${count})`,
    tabLokSabha: 'Lok Sabha',
    tabAssembly: 'Assembly',
    tabPanchayat: 'Panchayat',
    searchPlaceholder: (stateName: string) => `Search seats or winners in ${stateName}...`,
    loadingText: (stateName: string) => `Loading ${stateName} records...`,
    errorTitle: 'Unable to load state records',
    errorSub: 'A network or snapshot error occurred while loading this state hub.',
    retry: 'Retry',
    notFoundTitle: 'State or Union Territory Not Found',
    notFoundSub: (slug: string) =>
      `No verified Chunav Plus records matched state slug “${slug}”.`,
    backHome: 'Return to Home',
    exploreElections: 'Explore All States & Elections',
    emptyFilter: 'No seats matched your current tab or search query.',
    clearFilter: 'Reset filters',
    vacantBadge: 'Vacant',
    winnerLabel: 'Winner:',
    mpProfile: 'MP Affidavit',
    mlaProfile: 'MLA Profile',
    fullTally: 'Full Seat Tally',
    funnelGuideEn:
      'Click any constituency below to view full vote counts, runner-up margin & winner affidavit',
    funnelGuideHi:
      'नीचे किसी भी सीट पर क्लिक करें — सभी उम्मीदवारों के वोट, जीत का अंतर और नेता का हलफनामा देखें',
    stateSwitcherTitle: 'Quick State Switcher — Hop Across Major States',
    stateSwitcherSub: 'Compare verified Lok Sabha and Assembly seats across major Indian states.',
  },
  hi: {
    breadcrumbHome: 'होम',
    heroTitleSuffix: '— निर्वाचन क्षेत्र और जनप्रतिनिधि',
    heroSubtitle: (count: number, stateName: string) =>
      `${stateName} के सभी ${count} सत्यापित लोकसभा, विधानसभा और स्थानीय सीट रिकॉर्ड देखें।`,
    villagesCta: (stateName: string) => `${stateName} के गाँव और पिनकोड →`,
    sarpanchCta: (count: string) => `${count} सरपंच विजेता →`,
    kpiLsSeats: 'लोकसभा सीटें',
    kpiAssembly: 'विधानसभा',
    kpiSittingMps: 'वर्तमान सांसद',
    kpiVerification: 'सत्यापन',
    kpiSnapshotBadge: 'ECI स्नैपशॉट',
    tabAll: (count: number) => `सभी (${count})`,
    tabLokSabha: 'लोकसभा',
    tabAssembly: 'विधानसभा',
    tabPanchayat: 'पंचायत',
    searchPlaceholder: (stateName: string) => `${stateName} में सीट या विजेता खोजें...`,
    loadingText: (stateName: string) => `${stateName} के रिकॉर्ड लोड हो रहे हैं...`,
    errorTitle: 'राज्य रिकॉर्ड लोड नहीं हो सके',
    errorSub: 'इस राज्य का डेटा प्राप्त करते समय नेटवर्क या स्नैपशॉट त्रुटि हुई।',
    retry: 'पुनः प्रयास करें',
    notFoundTitle: 'राज्य या केंद्र शासित प्रदेश नहीं मिला',
    notFoundSub: (slug: string) =>
      `“${slug}” से मेल खाने वाला कोई सत्यापित Chunav Plus राज्य रिकॉर्ड नहीं मिला।`,
    backHome: 'होम पर वापस जाएँ',
    exploreElections: 'सभी राज्य और चुनाव देखें',
    emptyFilter: 'वर्तमान टैब या खोज से कोई सीट नहीं मिली।',
    clearFilter: 'फ़िल्टर हटाएँ',
    vacantBadge: 'रिक्त',
    winnerLabel: 'विजेता:',
    mpProfile: 'सांसद हलफनामा',
    mlaProfile: 'विधायक प्रोफ़ाइल',
    fullTally: 'पूरे वोट व नतीजे',
    funnelGuideEn:
      'Click any constituency below to view full vote counts, runner-up margin & winner affidavit',
    funnelGuideHi:
      'नीचे किसी भी सीट पर क्लिक करें — सभी उम्मीदवारों के वोट, जीत का अंतर और नेता का हलफनामा देखें',
    stateSwitcherTitle: 'अन्य प्रमुख राज्यों की सीटें तुरंत देखें',
    stateSwitcherSub: 'भारत के प्रमुख राज्यों की लोकसभा व विधानसभा सीटों की तुलना करें।',
  },
} as const;

export const StatePage: React.FC = () => {
  const { slug = 'rajasthan' } = useParams<{ slug: string }>();
  const { lang } = useApp();
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];

  const [seats, setSeats] = useState<RealSeatRecord[]>([]);
  const [meta, setMeta] = useState<StateSummaryMeta | null>(null);
  const [stateMps, setStateMps] = useState<RealMP[]>([]);
  const [stateMlas, setStateMlas] = useState<RealMLA[]>([]);
  const [vacantSlugs, setVacantSlugs] = useState<Set<string>>(new Set());
  const [levelTab, setLevelTab] = useState<'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat'>('ALL');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchStateData = useCallback(
    (isAlive: () => boolean) => {
      setLoading(true);
      setError(false);
      Promise.all([
        loadStatesSummary(),
        loadStateBundle(slug).catch(() => null),
        loadSansad().catch(() => null),
        loadMlas().catch(() => null),
      ])
        .then(([summaryMap, bundle, sansadRes, mlasRes]) => {
          if (!isAlive()) return;
          setMeta(summaryMap[slug] || null);
          setSeats(bundle?.seats || []);
          setStateMps(sansadRes ? sansadRes.mps.filter((m) => m.stateSlug === slug) : []);
          setStateMlas(mlasRes ? mlasRes.mlas.filter((a) => a.stateSlug === slug) : []);
          setVacantSlugs(
            new Set(
              sansadRes
                ? sansadRes.vacantSeats.filter((v) => v.stateSlug === slug).map((v) => v.seatSlug)
                : []
            )
          );
          setLoading(false);
        })
        .catch(() => {
          if (!isAlive()) return;
          setError(true);
          setLoading(false);
        });
    },
    [slug]
  );

  useEffect(() => {
    let alive = true;
    setLevelTab('ALL');
    setQuery('');
    fetchStateData(() => alive);
    return () => {
      alive = false;
    };
  }, [fetchStateData]);

  const mpBySeatSlug = useMemo(() => {
    const map = new Map<string, RealMP>();
    for (const m of stateMps) {
      if (m.seatSlug) map.set(m.seatSlug, m);
    }
    return map;
  }, [stateMps]);

  const mlaBySeatSlug = useMemo(() => {
    const map = new Map<string, RealMLA>();
    for (const a of stateMlas) {
      if (a.seatSlug) map.set(a.seatSlug, a);
    }
    return map;
  }, [stateMlas]);

  const hasLokSabha = seats.some((s) => s.level === 'Lok Sabha');
  const hasAssembly = seats.some((s) => s.level === 'Assembly');
  const hasPanchayat = seats.some((s) => s.level === 'Panchayat');

  const availableTabs: Array<'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat'> = ['ALL'];
  if (hasLokSabha) availableTabs.push('Lok Sabha');
  if (hasAssembly) availableTabs.push('Assembly');
  if (hasPanchayat) availableTabs.push('Panchayat');

  const tabLabel = (tab: 'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat') => {
    if (tab === 'ALL') return t.tabAll(seats.length);
    if (tab === 'Lok Sabha') return t.tabLokSabha;
    if (tab === 'Assembly') return t.tabAssembly;
    return t.tabPanchayat;
  };

  const stateName =
    meta?.state ||
    seats[0]?.state ||
    slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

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

  if (!loading && error) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-[#13233A]">{t.errorTitle}</h1>
        <p className="text-sm text-[#526176]">{t.errorSub}</p>
        <button
          onClick={() => fetchStateData(() => true)}
          className="inline-flex items-center gap-1.5 px-5 min-h-[42px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t.retry}
        </button>
      </div>
    );
  }

  if (!loading && !meta && seats.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-[#13233A]">{t.notFoundTitle}</h1>
        <p className="text-sm text-[#526176]">{t.notFoundSub(slug)}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center px-5 min-h-[42px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold"
          >
            {t.backHome}
          </Link>
          <Link
            to="/elections"
            className="inline-flex items-center px-5 min-h-[42px] py-2.5 rounded-xl bg-white border border-[#E5DFD3] text-[#13233A] text-xs font-bold hover:border-[#13233A]"
          >
            {t.exploreElections}
          </Link>
        </div>
      </div>
    );
  }

  const stateNextStepCards: FunnelDestinationCard[] = [
    {
      badgeEn: 'VILLAGE & PINCODE',
      badgeHi: 'गाँव और पिनकोड',
      titleEn: `Search Villages & Pincodes in ${stateName}`,
      titleHi: `${stateName} के गाँव, पंचायत और पिनकोड खोजें`,
      descEn: `Find your village, Gram Panchayat, or 6-digit pincode in ${stateName} and jump straight to its MLA & MP seat.`,
      descHi: `${stateName} में अपना गाँव, ग्राम पंचायत या 6-अंकीय पिनकोड डालकर सीधे अपने विधायक व सांसद की सीट देखें।`,
      ctaEn: `Open ${stateName} Village Finder`,
      ctaHi: `${stateName} गाँव खोज खोलें`,
      to: `/villages?state=${slug}`,
      accent: 'green',
    },
    {
      badgeEn: 'GRASSROOTS SEC POLLS',
      badgeHi: 'पंचायत व सरपंच चुनाव',
      titleEn: 'Explore Sarpanch & Gram Panchayat Results',
      titleHi: 'सरपंच और ग्राम पंचायत चुनाव परिणाम देखें',
      descEn:
        'Browse 23,450+ SEC-verified Sarpanch winners across Rajasthan & Telangana with reservation categories and margins.',
      descHi:
        'राजस्थान व तेलंगाना के 23,450+ सत्यापित सरपंच विजेता, आरक्षण श्रेणी और जीत के अंतर देखें।',
      ctaEn: 'Browse Sarpanch Winners',
      ctaHi: 'सरपंच विजेता देखें',
      to: `/panchayat?state=${slug}`,
      accent: 'orange',
    },
    {
      badgeEn: 'LEADERS & AFFIDAVITS',
      badgeHi: 'सांसद व विधायक हलफनामे',
      titleEn: `All MPs & MLAs in ${stateName}`,
      titleHi: `${stateName} के सभी सांसद व विधायक देखें`,
      descEn: `Inspect sitting Lok Sabha MPs (with Form 26 court case disclosures) and Vidhan Sabha MLAs representing ${stateName}.`,
      descHi: `${stateName} के सभी वर्तमान लोकसभा सांसद (फॉर्म-26 मामलों सहित) और विधानसभा विधायकों की प्रोफ़ाइल देखें।`,
      ctaEn: `View ${stateName} Leaders`,
      ctaHi: `${stateName} के नेता देखें`,
      to: `/netas?state=${encodeURIComponent(stateName)}`,
      accent: 'navy',
    },
  ];

  return (
    <div className="space-y-8 pb-12 min-w-0">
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
            <Link to="/" className="hover:text-white">
              {t.breadcrumbHome}
            </Link>
            <span>/</span>
            <span className="text-amber-300 font-semibold">{stateName}</span>
          </div>
          <h1 className="font-editorial text-[2rem] sm:text-[2.6rem] font-bold leading-[1.14] tracking-[-0.028em]">
            {stateName} {t.heroTitleSuffix}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl">
            {t.heroSubtitle(seats.length, stateName)}
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold">
            <Link
              to={`/villages?state=${slug}`}
              className="inline-flex items-center px-3.5 min-h-[40px] py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 transition"
            >
              {t.villagesCta(stateName)}
            </Link>
            {(slug === 'rajasthan' || slug === 'telangana') && (
              <Link
                to={`/panchayat?state=${slug}`}
                className="inline-flex items-center px-3.5 min-h-[40px] py-1.5 rounded-full bg-[#0E7A57] hover:bg-[#0b6145] text-white transition"
              >
                {t.sarpanchCta(slug === 'rajasthan' ? '11,432' : '12,018')}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 min-w-0">
        <CivicFunnelHeader
          currentDepth={2}
          trail={[
            { labelEn: 'Home', labelHi: 'होम', to: '/' },
            { labelEn: stateName, labelHi: stateName },
          ]}
          guideEn={t.funnelGuideEn}
          guideHi={t.funnelGuideHi}
        />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 tabular">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">{t.kpiLsSeats}</div>
            <div className="text-2xl font-extrabold text-[#13233A] mt-1">{meta?.lsSeats ?? stateMps.length}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">
              {t.kpiAssembly} {meta?.latestAssemblyYear ? `(${meta.latestAssemblyYear})` : ''}
            </div>
            <div className="text-2xl font-extrabold text-[#13233A] mt-1">{meta?.vsSeats || '—'}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">{t.kpiSittingMps}</div>
            <div className="text-2xl font-extrabold text-[#13233A] mt-1">{stateMps.length}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4">
            <div className="text-[11px] font-bold uppercase text-[#526176]">{t.kpiVerification}</div>
            <div className="text-sm font-bold text-[#0E7A57] mt-2 inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" /> {t.kpiSnapshotBadge}
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {availableTabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setLevelTab(tab)}
                className={`px-3 min-h-[40px] py-1.5 rounded-lg transition ${
                  levelTab === tab ? 'bg-[#13233A] text-white' : 'bg-[#FAF8F4] text-[#526176] hover:text-[#13233A]'
                }`}
              >
                {tabLabel(tab)}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#526176] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder(stateName)}
              className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs sm:text-sm focus:outline-none focus:border-[#C8501F]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[#526176]">{t.loadingText(stateName)}</div>
        ) : filteredSeats.length === 0 ? (
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[#526176]">{t.emptyFilter}</p>
            <button
              onClick={() => {
                setLevelTab('ALL');
                setQuery('');
              }}
              className="inline-flex items-center px-4 min-h-[40px] py-2 rounded-xl bg-[#13233A] text-white text-xs font-bold"
            >
              {t.clearFilter}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
            {filteredSeats.map((s) => {
              const mpMatch = s.level === 'Lok Sabha' ? mpBySeatSlug.get(s.slug) : undefined;
              const mlaMatch = s.level === 'Assembly' ? mlaBySeatSlug.get(s.slug) : undefined;
              const leaderId = mpMatch?.id || mlaMatch?.id || null;
              const leaderLabel = mpMatch ? t.mpProfile : mlaMatch ? t.mlaProfile : null;
              const isVacant = s.level === 'Lok Sabha' && (s.status === 'vacant' || vacantSlugs.has(s.slug));

              return (
                <div
                  key={s.slug}
                  className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition shadow-2xs"
                  style={{ borderLeft: `4px solid ${s.leaderPartyColor}` }}
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold min-w-0">
                      <span className="text-[#526176] truncate">
                        {s.level} {s.year} · #{s.constituencyNo}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isVacant && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                            <AlertCircle className="w-3 h-3" />
                            {t.vacantBadge}
                          </span>
                        )}
                        <span
                          title={s.leaderParty}
                          className="px-2 py-0.5 rounded bg-[#F4EFE6] text-[#13233A] max-w-[110px] truncate"
                        >
                          {s.leaderParty}
                        </span>
                      </div>
                    </div>

                    <Link
                      to={`/seat/${s.slug}`}
                      className="font-bold text-base text-[#13233A] hover:text-[#C8501F] hover:underline block truncate"
                    >
                      {s.title}
                    </Link>

                    <div className="text-xs text-[#526176] truncate">
                      {t.winnerLabel}{' '}
                      {leaderId ? (
                        <Link
                          to={`/neta/${leaderId}`}
                          className="font-bold text-[#13233A] hover:text-[#C8501F] hover:underline"
                        >
                          {s.leaderName}
                        </Link>
                      ) : (
                        <strong className="text-[#13233A]">{s.leaderName}</strong>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="text-xs font-semibold text-[#0E7A57] tabular">{s.margin}</div>
                    <div className="pt-2.5 border-t border-[#E5DFD3] flex flex-wrap items-center gap-2 text-xs">
                      <Link
                        to={`/seat/${s.slug}`}
                        className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1 px-3 min-h-[40px] py-1.5 rounded-xl bg-[#FDF0E9] hover:bg-[#C8501F] text-[#A63E14] hover:text-white border border-[#C8501F]/25 font-bold transition text-center"
                      >
                        <span>{t.fullTally}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                      {leaderId && leaderLabel && (
                        <Link
                          to={`/neta/${leaderId}`}
                          className="flex-1 min-w-[130px] inline-flex items-center justify-center gap-1 px-3 min-h-[40px] py-1.5 rounded-xl bg-[#FAF8F4] hover:bg-[#13233A] text-[#13233A] hover:text-white border border-[#E5DFD3] font-bold transition text-center"
                        >
                          <span>{leaderLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Quick 6-State Switcher Strip */}
        <section className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-sm sm:text-base text-[#13233A]">{t.stateSwitcherTitle}</h2>
              <p className="text-xs text-[#526176]">{t.stateSwitcherSub}</p>
            </div>
            <Link
              to="/elections"
              className="text-xs font-bold text-[#C8501F] hover:underline inline-flex items-center gap-1 min-h-[40px]"
            >
              {t.exploreElections} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK_STATE_SWITCHER.map((st) => {
              const active = slug === st.slug;
              return (
                <Link
                  key={st.slug}
                  to={`/state/${st.slug}`}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center px-3.5 min-h-[40px] py-1.5 rounded-xl border text-xs font-bold transition ${
                    active
                      ? 'bg-[#13233A] text-white border-[#13233A]'
                      : 'bg-[#FAF8F4] text-[#13233A] border-[#E5DFD3] hover:border-[#C8501F] hover:text-[#C8501F]'
                  }`}
                >
                  {lang === 'hi' ? st.hi : st.en}
                </Link>
              );
            })}
          </div>
        </section>

        <CivicNextStepsSection cards={stateNextStepCards} />
      </div>
    </div>
  );
};
