import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Users, Landmark, Award, Scale, MapPinned, RefreshCw, ArrowRight } from 'lucide-react';
import { loadMlas, loadSansad, RealMLA, RealMP } from '../services/dataLoader';
import { useApp } from '../context/AppContext';
import { usePageTitle } from '../components/InnerParts';
import { pageTitle } from '../lib/titles';
import { matchesText } from '../lib/match';
import { fitOrNearly } from '../services/search';
import { PartyBadge, PartySymbol } from '../components/PartyBadge';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';

interface UnifiedLeaderCard {
  id: string;
  searchEn?: string;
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
  declaredCases?: number | null;
  hasSeriousDeclared?: boolean;
}

const COPY = {
  en: {
    eyebrow: "India's Elected Representatives Directory",
    titlePrefix: 'Search',
    titleSuffix: 'MPs & MLAs',
    subtitle: (mpCount: number, mlaCount: string) =>
      `All ${mpCount} sitting Lok Sabha MPs (with ADR / Form 26 disclosures) and ${mlaCount} sitting Vidhan Sabha MLAs across 31 Indian State & UT Assemblies.`,
    searchPlaceholder: 'Search any MP, MLA, constituency, state, or party...',
    filterBtn: 'Filter Leaders',
    allTab: (count: string) => `All (${count})`,
    mpTab: (count: number) => `Lok Sabha MPs (${count})`,
    mlaTab: (count: string) => `Vidhan Sabha MLAs (${count})`,
    allStates: 'All States & UTs',
    casesBtn: 'MPs with Declared Cases (Form 26)',
    casesDisabledHint: 'Form 26 case disclosures are linked to Lok Sabha MPs only',
    cardSansadTitle: 'Sansad MP Directory',
    cardSansadSub: (count: number) => `${count} sitting 18th Lok Sabha MPs`,
    cardVillagesTitle: 'Village & Pincode Lookup',
    cardVillagesSub: 'Map your village to its MLA & MP',
    cardPanchayatTitle: 'Sarpanch & Ward Polls',
    cardPanchayatSub: 'Rajasthan and Telangana, by village',
    cardAssembliesTitle: '31 State Assemblies',
    cardAssembliesSub: '2022–2026 Vidhan Sabha results',
    directoryTitle: (count: string) => `Directory (${count} representatives matched)`,
    loadingDir: 'Loading elected representatives directory...',
    errorDir: 'Unable to load MP and MLA records. Please try again.',
    retry: 'Retry',
    emptyDir: 'No MPs or MLAs matched your current search or filter settings.',
    resetFilters: 'Reset filters',
    mpBadge: 'Lok Sabha MP',
    mlaBadge: (year: string) => `MLA ${year}`,
    caseSingular: 'case',
    casePlural: 'cases',
    loadMore: (remaining: string) => `Load more (${remaining} remaining)`,
    viewCardHint: 'View Profile, Terms & Affidavit',
    funnelGuideEn:
      'Filter by state, house, or court cases, then click any representative card to inspect full election results & Form 26 affidavits.',
    funnelGuideHi:
      'राज्य, सदन या घोषित मामलों के अनुसार फ़िल्टर करें, फिर किसी भी नेता पर क्लिक करके पूरा परिणाम व फॉर्म-26 हलफनामा देखें।',
  },
  hi: {
    eyebrow: 'भारत के निर्वाचित जनप्रतिनिधियों की निर्देशिका',
    titlePrefix: 'खोजें',
    titleSuffix: 'सांसद और विधायक',
    subtitle: (mpCount: number, mlaCount: string) =>
      `सभी ${mpCount} वर्तमान लोकसभा सांसद (ADR / फॉर्म-26 विवरण सहित) और भारत के 31 राज्यों व केंद्र शासित विधानसभाओं के ${mlaCount} वर्तमान विधायक।`,
    searchPlaceholder: 'कोई भी सांसद, विधायक, क्षेत्र, राज्य या दल खोजें...',
    filterBtn: 'नेता फ़िल्टर करें',
    allTab: (count: string) => `सभी (${count})`,
    mpTab: (count: number) => `लोकसभा सांसद (${count})`,
    mlaTab: (count: string) => `विधानसभा विधायक (${count})`,
    allStates: 'सभी राज्य और केंद्र शासित प्रदेश',
    casesBtn: 'घोषित मामलों वाले सांसद (फॉर्म 26)',
    casesDisabledHint: 'फॉर्म 26 आपराधिक मामले विवरण केवल लोकसभा सांसदों के लिए उपलब्ध हैं',
    cardSansadTitle: 'संसद सांसद निर्देशिका',
    cardSansadSub: (count: number) => `18वीं लोकसभा के ${count} वर्तमान सांसद`,
    cardVillagesTitle: 'गाँव व पिनकोड खोज',
    cardVillagesSub: 'अपने गाँव के विधायक और सांसद जानें',
    cardPanchayatTitle: 'सरपंच और वार्ड चुनाव',
    cardPanchayatSub: 'राजस्थान और तेलंगाना, गाँव के हिसाब से',
    cardAssembliesTitle: '31 राज्य विधानसभाएँ',
    cardAssembliesSub: '2022–2026 विधानसभा परिणाम',
    directoryTitle: (count: string) => `निर्देशिका (${count} जनप्रतिनिधि मिले)`,
    loadingDir: 'निर्वाचित जनप्रतिनिधियों की निर्देशिका लोड हो रही है...',
    errorDir: 'सांसद और विधायक रिकॉर्ड लोड नहीं हो सके। कृपया पुनः प्रयास करें।',
    retry: 'पुनः प्रयास करें',
    emptyDir: 'आपकी खोज या फ़िल्टर से कोई सांसद या विधायक नहीं मिला।',
    resetFilters: 'फ़िल्टर रीसेट करें',
    mpBadge: 'लोकसभा सांसद',
    mlaBadge: (year: string) => `विधायक ${year}`,
    caseSingular: 'मामला',
    casePlural: 'मामले',
    loadMore: (remaining: string) => `और दिखाएँ (${remaining} शेष)`,
    viewCardHint: 'प्रोफ़ाइल, कार्यकाल व हलफनामा देखें',
    funnelGuideEn:
      'Filter by state, house, or court cases, then click any representative card to inspect full election results & Form 26 affidavits.',
    funnelGuideHi:
      'राज्य, सदन या घोषित मामलों के अनुसार फ़िल्टर करें, फिर किसी भी नेता पर क्लिक करके पूरा परिणाम व फॉर्म-26 हलफनामा देखें।',
  },
} as const;

function parseHouseParam(raw: string | null): 'ALL' | 'MP' | 'MLA' {
  const val = (raw || '').trim().toLowerCase();
  if (val === 'mp' || val === 'lok sabha' || val === 'loksabha') return 'MP';
  if (val === 'mla' || val === 'vidhan sabha' || val === 'vidhansabha') return 'MLA';
  return 'ALL';
}

function parseCasesParam(raw: string | null): boolean {
  const val = (raw || '').trim().toLowerCase();
  return val === 'true' || val === '1' || val === 'yes';
}

export const NetasPage: React.FC = () => {
  const navigate = useNavigate();
  const { lang } = useApp();
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];
  const resultsRef = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCases = parseCasesParam(searchParams.get('cases'));
  const initialHouseRaw = parseHouseParam(searchParams.get('house'));
  const initialHouse: 'ALL' | 'MP' | 'MLA' =
    initialCases && initialHouseRaw !== 'MLA' ? 'MP' : initialHouseRaw;

  const [query, setQuery] = useState(() => (searchParams.get('q') || '').trim());
  const [houseFilter, setHouseFilter] = useState<'ALL' | 'MP' | 'MLA'>(initialHouse);
  const [stateFilter, setStateFilter] = useState(() => (searchParams.get('state') || '').trim() || 'ALL');
  const [casesOnly, setCasesOnly] = useState(initialCases && initialHouseRaw !== 'MLA');
  const [mps, setMps] = useState<RealMP[]>([]);
  const [mlas, setMlas] = useState<RealMLA[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [limit, setLimit] = useState(48);

  useEffect(() => {
    const nextQ = (searchParams.get('q') || '').trim();
    const nextState = (searchParams.get('state') || '').trim() || 'ALL';
    const nextCases = parseCasesParam(searchParams.get('cases'));
    const nextHouseRaw = parseHouseParam(searchParams.get('house'));
    const nextHouse: 'ALL' | 'MP' | 'MLA' =
      nextCases && nextHouseRaw !== 'MLA' ? 'MP' : nextHouseRaw;

    setQuery(nextQ);
    setStateFilter(nextState);
    setHouseFilter(nextHouse);
    setCasesOnly(nextCases && nextHouseRaw !== 'MLA');
    setLimit(48);
  }, [searchParams]);

  const fetchLeaders = useCallback((isAlive: () => boolean) => {
    setLoading(true);
    setError(false);
    Promise.all([loadSansad(), loadMlas()])
      .then(([sansadRes, mlasRes]) => {
        if (!isAlive()) return;
        setMps(sansadRes.mps);
        setMlas(mlasRes.mlas);
        setLoading(false);
      })
      .catch(() => {
        if (!isAlive()) return;
        setError(true);
        setLoading(false);
      });
  }, []);

  usePageTitle(mps.length && mlas.length ? pageTitle('netas', lang, { mps: mps.length, mlas: mlas.length }) : null);

  useEffect(() => {
    let alive = true;
    fetchLeaders(() => alive);
    return () => {
      alive = false;
    };
  }, [fetchLeaders]);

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
      searchEn: m.searchEn,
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
      searchEn: a.searchEn,
    }));
    return [...mpCards, ...mlaCards];
  }, [mps, mlas]);

  const states = useMemo(
    () => Array.from(new Set(allLeaders.map((l) => l.state))).sort(),
    [allLeaders]
  );

  const resolvedStateFilter = useMemo(() => {
    if (stateFilter === 'ALL') return 'ALL';
    const low = stateFilter.trim().toLowerCase();
    const match = allLeaders.find(
      (l) => l.state.toLowerCase() === low || l.stateSlug === low
    );
    return match ? match.state : stateFilter;
  }, [stateFilter, allLeaders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = allLeaders.filter((l) => {
      if (houseFilter !== 'ALL' && l.house !== houseFilter) return false;
      if (resolvedStateFilter !== 'ALL') {
        const stLow = resolvedStateFilter.toLowerCase();
        if (l.state.toLowerCase() !== stLow && l.stateSlug !== stLow) return false;
      }
      if (casesOnly && !(l.declaredCases && l.declaredCases > 0)) return false;
      return true;
    });
    return q ? fitOrNearly(rows, q, (l) => matchesText(q, [l.name, l.seat, l.state, l.party], l.searchEn), (l) => [l.name, l.seat]) : rows;
  }, [allLeaders, houseFilter, resolvedStateFilter, casesOnly, query]);

  const visible = filtered.slice(0, limit);

  const resetAllFilters = () => {
    setQuery('');
    setHouseFilter('ALL');
    setStateFilter('ALL');
    setCasesOnly(false);
    setLimit(48);
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true });
    }
  };

  const nextStepCards: FunnelDestinationCard[] = [
    {
      badgeEn: 'ALL 36 STATES & UTs',
      badgeHi: 'सभी 36 राज्य व केंद्र शासित प्रदेश',
      titleEn: 'State & Assembly Election Archive',
      titleHi: 'राज्य और विधानसभा चुनाव अभिलेखागार',
      descEn: 'Compare 2022–2026 Assembly party tallies and Lok Sabha history across India.',
      descHi: '2022–2026 के सभी राज्य विधानसभा चुनाव नतीजे व लोकसभा इतिहास देखें।',
      ctaEn: 'Explore Elections Hub',
      ctaHi: 'चुनाव हब खोलें',
      to: '/elections',
      accent: 'navy',
    },
    {
      badgeEn: '18TH LOK SABHA',
      badgeHi: '18वीं लोकसभा',
      titleEn: 'Sansad — Party Tally & Sitting MPs',
      titleHi: 'संसद — दलगत स्थिति व सभी सांसद',
      descEn: 'View the 272-majority Parliament tracker, vacant seats, and MP Form 26 records.',
      descHi: '272 बहुमत बार, रिक्त सीटें और सांसदों के फॉर्म-26 रिकॉर्ड देखें।',
      ctaEn: 'Open Sansad Directory',
      ctaHi: 'संसद निर्देशिका खोलें',
      to: '/sansad',
      accent: 'orange',
    },
    {
      badgeEn: 'VILLAGE & PINCODE',
      badgeHi: 'गाँव व पिनकोड खोज',
      titleEn: 'Map Your Village to Your MLA & MP',
      titleHi: 'अपने गाँव से विधायक व सांसद जानें',
      descEn: 'Find your village or Gram Panchayat and see its seats.',
      descHi: 'अपने गाँव, ग्राम पंचायत या 6-अंकीय पिनकोड से सीधे अपनी सीट खोजें।',
      ctaEn: 'Search Villages & Pincodes',
      ctaHi: 'गाँव व पिनकोड खोजें',
      to: '/villages',
      accent: 'green',
    },
    {
      badgeEn: 'GRASSROOTS PRI',
      badgeHi: 'पंचायत व सरपंच चुनाव',
      titleEn: 'Sarpanch results by gram panchayat',
      titleHi: 'सरपंच चुनाव के नतीजे',
      descEn: 'Inspect SEC-verified Sarpanch results, reservation categories, and winning margins.',
      descHi: 'राजस्थान व तेलंगाना के SEC सत्यापित सरपंच विजेताओं और आरक्षण श्रेणी के आंकड़े देखें।',
      ctaEn: 'Open Panchayat Hub',
      ctaHi: 'पंचायत हब खोलें',
      to: '/panchayat',
      accent: 'orange',
    },
  ];

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLimit(48);
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-10 pb-12 min-w-0 overflow-x-clip">
      <section className="bg-[#EEF4FB] border-b border-[#D5E1EE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6 min-w-0">
          <div className="max-w-3xl space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[#C8501F]">{t.eyebrow}</div>
            <h1 className="font-editorial text-[2rem] sm:text-[2.6rem] font-bold leading-[1.14] tracking-[-0.028em] text-[#13233A]">
              {t.titlePrefix}{' '}
              <span className="text-[#C8501F]">
                {loading ? '4,662' : allLeaders.length.toLocaleString()}
              </span>{' '}
              {t.titleSuffix}
            </h1>
            <p className="text-sm sm:text-base text-[#526176]">
              {t.subtitle(mps.length || 540, (mlas.length || 4123).toLocaleString())}
            </p>
          </div>

          <form
            onSubmit={handleFilterSubmit}
            className="max-w-3xl bg-white border border-[#D5E1EE] rounded-2xl p-2 shadow-sm flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1 flex items-center min-w-0">
              <Search className="w-4 h-4 text-[#526176] ml-3.5 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(48);
                }}
                placeholder={t.searchPlaceholder}
                className="w-full min-w-0 min-h-[44px] px-3 py-2 text-sm text-[#13233A] placeholder:text-[#526176] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 min-h-[44px] py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-sm font-bold transition shrink-0"
            >
              {t.filterBtn}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
            <div className="flex flex-wrap items-center p-0.5 rounded-xl bg-white border border-[#D5E1EE] max-w-full">
              {(['ALL', 'MP', 'MLA'] as const).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => {
                    if (h === 'MLA') {
                      navigate('/vidhayak'); // MLAs have their own page now (MLA-A10)
                      return;
                    }
                    setHouseFilter(h);
                    if (h !== 'MP') setCasesOnly(false);
                    setLimit(48);
                  }}
                  className={`px-3 min-h-[44px] py-1.5 rounded-lg font-bold transition ${
                    houseFilter === h ? 'bg-[#13233A] text-white' : 'text-[#526176] hover:text-[#13233A]'
                  }`}
                >
                  {h === 'ALL'
                    ? t.allTab((allLeaders.length || 4663).toLocaleString())
                    : h === 'MP'
                    ? t.mpTab(mps.length || 540)
                    : t.mlaTab((mlas.length || 4123).toLocaleString())}
                </button>
              ))}
            </div>

            <select
              value={resolvedStateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setLimit(48);
              }}
              aria-label={t.allStates}
              className="max-w-full min-w-0 min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#D5E1EE] font-semibold text-[#13233A]"
            >
              <option value="ALL">{t.allStates}</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={houseFilter === 'MLA'}
              title={houseFilter === 'MLA' ? t.casesDisabledHint : undefined}
              onClick={() => {
                const next = !casesOnly;
                setCasesOnly(next);
                if (next) setHouseFilter('MP');
                setLimit(48);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 min-h-[44px] py-2 rounded-xl border font-semibold transition ${
                houseFilter === 'MLA'
                  ? 'bg-slate-100 border-[#D5E1EE] text-slate-400 cursor-not-allowed'
                  : casesOnly
                  ? 'bg-amber-50 border-amber-400 text-amber-900'
                  : 'bg-white border-[#D5E1EE] text-[#13233A] hover:border-[#13233A]'
              }`}
            >
              <Scale className="w-3.5 h-3.5 text-[#C8501F] shrink-0" />
              <span>{t.casesBtn}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10 min-w-0">
        <CivicFunnelHeader
          currentDepth={2}
          trail={[
            { labelEn: 'Home', labelHi: 'होम', to: '/' },
            { labelEn: 'MPs & MLAs Directory', labelHi: 'सांसद व विधायक निर्देशिका' },
          ]}
          guideEn={t.funnelGuideEn}
          guideHi={t.funnelGuideHi}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
          <Link
            to="/sansad"
            className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition"
          >
            <Landmark className="w-5 h-5 text-[#C8501F]" />
            <div className="font-bold text-base text-[#13233A]">{t.cardSansadTitle}</div>
            <div className="text-xs text-[#526176]">{t.cardSansadSub(mps.length || 540)}</div>
          </Link>
          <Link
            to="/villages"
            className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition"
          >
            <MapPinned className="w-5 h-5 text-[#1E3A8A]" />
            <div className="font-bold text-base text-[#13233A]">{t.cardVillagesTitle}</div>
            <div className="text-xs text-[#526176]">{t.cardVillagesSub}</div>
          </Link>
          <Link
            to="/panchayat"
            className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition"
          >
            <Users className="w-5 h-5 text-[#0E7A57]" />
            <div className="font-bold text-base text-[#13233A]">{t.cardPanchayatTitle}</div>
            <div className="text-xs text-[#526176]">{t.cardPanchayatSub}</div>
          </Link>
          <Link
            to="/elections"
            className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-5 space-y-2 transition"
          >
            <Award className="w-5 h-5 text-[#B45309]" />
            <div className="font-bold text-base text-[#13233A]">{t.cardAssembliesTitle}</div>
            <div className="text-xs text-[#526176]">{t.cardAssembliesSub}</div>
          </Link>
        </div>

        <div ref={resultsRef} className="space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">
              {loading ? t.loadingDir : t.directoryTitle(filtered.length.toLocaleString())}
            </h2>
            {(query || houseFilter !== 'ALL' || stateFilter !== 'ALL' || casesOnly) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="min-h-[44px] px-2 text-xs font-bold text-[#C8501F] hover:underline"
              >
                {t.resetFilters}
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 rounded-2xl bg-white border border-[#E5DFD3] p-4 animate-pulse space-y-2.5"
                >
                  <div className="h-4 w-24 rounded bg-[#F4EFE6]" />
                  <div className="h-4 w-44 rounded bg-[#F4EFE6]" />
                  <div className="h-3 w-36 rounded bg-[#F4EFE6]" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm text-[#526176]">{t.errorDir}</p>
              <button
                type="button"
                onClick={() => fetchLeaders(() => true)}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] py-2 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.retry}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm text-[#526176]">{t.emptyDir}</p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center px-4 min-h-[44px] py-2 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                {t.resetFilters}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
              {visible.map((l) => (
                <Link
                  key={l.id}
                  to={`/neta/${l.id}`}
                  className="group min-w-0 w-full overflow-hidden bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition shadow-2xs hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2.5 min-w-0">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${
                            l.house === 'MP'
                              ? 'bg-[#FDF0E9] text-[#C8501F]'
                              : 'bg-[#EEF2FF] text-[#1E3A8A]'
                          }`}
                        >
                          {l.house === 'MP' ? t.mpBadge : t.mlaBadge(l.year)}
                        </span>
                        {typeof l.declaredCases === 'number' && l.declaredCases > 0 && (
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${
                              l.hasSeriousDeclared
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {l.declaredCases} {l.declaredCases > 1 ? t.casePlural : t.caseSingular}
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-sm text-[#13233A] group-hover:text-[#C8501F] transition truncate">
                        {l.name}
                      </div>
                      <div className="text-xs text-[#526176] truncate">
                        {lang === 'hi' ? 'सीट' : 'Seat'} {l.constituencyNo} · {l.seat}, {l.state}
                      </div>
                    </div>
                    <PartyBadge code={l.party} size={30} showFull={false} className="shrink-0 max-w-[150px]" />
                  </div>
                  <div className="pt-2 border-t border-[#E5DFD3]/70 flex items-center justify-between gap-2 text-xs font-bold text-[#C8501F] min-w-0">
                    <span className="truncate">{l.house === 'MLA' ? (lang === 'hi' ? 'प्रोफ़ाइल देखें' : 'View profile') : t.viewCardHint}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition" aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {!loading && !error && visible.length < filtered.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setLimit((l) => l + 60)}
                className="px-5 min-h-[44px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                {t.loadMore((filtered.length - visible.length).toLocaleString())}
              </button>
            </div>
          )}
        </div>

        <CivicNextStepsSection cards={nextStepCards} />
      </div>
    </div>
  );
};
