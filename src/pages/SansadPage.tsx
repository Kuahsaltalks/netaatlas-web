import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MessageCircle,
  Copy,
  Search,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { loadSansad, SansadSnapshot } from '../services/dataLoader';
import { PartyBadge, PartySymbol } from '../components/PartyBadge';
import { useApp } from '../context/AppContext';
import { matchesText } from '../lib/match';
import { partyShort } from '../data/party';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';

const COPY = {
  en: {
    breadcrumbHome: 'Home',
    breadcrumbIndia: 'India',
    breadcrumbCurrent: 'Sansad MP List',
    eyebrow: '18th Lok Sabha • Live Official Snapshot',
    title: 'India MP List (Sansad)',
    subtitle: (sitting: number, vacant: number) =>
      `All ${sitting} sitting Lok Sabha MPs synced from Parliament of India (sansad.in) and joined with 2024 ECI Form-20 vote shares & margins; ${vacant} seats currently vacant.`,
    shareWa: 'Share on WhatsApp',
    copyLink: 'Copy link',
    linkCopied: 'Sansad directory link copied!',
    waTitle: 'India 18th Lok Sabha MP List — Chunav Plus',
    waStatus: (sitting: number, vacant: number) => `${sitting} Sitting MPs • ${vacant} Vacant Seats`,
    waMargin: '272 Majority Mark (of 543)',
    tallyHeading: (sitting: number, total: number) =>
      `Party-wise Seat Tally (${sitting} Sitting · ${total} Strength)`,
    tallySub: 'Click any party below to filter MPs. Majority mark: 272 of 543.',
    majorityBadge: '272 Majority',
    verifiedSnapshot: 'Verified Snapshot',
    allChip: (sitting: number) => `All (${sitting})`,
    vacantLabel: 'Vacant',
    vacantHeading: (count: number) => `Vacant Lok Sabha Seats (${count})`,
    winner2024: '2024 Winner:',
    searchPlaceholder: (sitting: number) =>
      `Search any of ${sitting} MPs, constituency, or state...`,
    allStates: (count: number) => `All States (${count})`,
    allParties: 'All Parties',
    cardsView: 'Cards',
    tableView: 'Table',
    showingPrefix: 'Showing',
    ofWord: 'of',
    sittingMpsSuffix: 'sitting MPs',
    clearFilters: 'Clear filters',
    loadingText: 'Loading sitting MP records...',
    errorText: 'Unable to load the Sansad MP snapshot. Please try again.',
    retryBtn: 'Retry',
    emptyText: 'No sitting MPs matched your search or filter selection.',
    termSingular: 'Term',
    termPlural: 'Terms',
    marginLabel: 'Margin',
    voteShareLabel: 'Vote Share',
    turnoutLabel: 'Turnout',
    votesLabel: 'Votes',
    mpProfile: 'MP Profile →',
    seatResult: 'Seat Result',
    colPc: 'Seat no.',
    seatNo: (n: number) => `Seat ${n}`,
    colMp: 'Member of Parliament',
    colSeatState: 'Constituency & State',
    colParty: 'Party',
    colVotes: 'Votes',
    colMargin: 'Margin',
    colSeat: 'Seat',
    viewSeat: 'View →',
    scrollHint: 'Swipe table horizontally to see all columns →',
    loadMore: 'Load 60 more',
    showAll: (count: number) => `Show all ${count}`,
    funnelGuideEn:
      'Tap any party chip to filter MPs, then open an MP’s profile for Form 26 court cases or click their constituency to see every candidate’s votes.',
    funnelGuideHi:
      'नीचे किसी दल या राज्य पर क्लिक करके सांसद फ़िल्टर करें — फिर फॉर्म-26 मामले देखने के लिए सांसद प्रोफ़ाइल या पूरे वोट देखने के लिए सीट खोलें।',
  },
  hi: {
    breadcrumbHome: 'होम',
    breadcrumbIndia: 'भारत',
    breadcrumbCurrent: 'संसद (सांसद सूची)',
    eyebrow: '18वीं लोकसभा • आधिकारिक स्नैपशॉट',
    title: 'भारत की लोकसभा — सभी वर्तमान सांसद',
    subtitle: (sitting: number, vacant: number) =>
      `भारत की संसद (sansad.in) और 2024 ECI फॉर्म-20 के मत प्रतिशत व जीत अंतर के साथ सभी ${sitting} वर्तमान लोकसभा सांसद; वर्तमान में ${vacant} सीटें रिक्त हैं।`,
    shareWa: 'व्हाट्सएप पर साझा करें',
    copyLink: 'लिंक कॉपी करें',
    linkCopied: 'संसद निर्देशिका लिंक कॉपी किया गया!',
    waTitle: 'भारत 18वीं लोकसभा सांसद सूची — Chunav Plus',
    waStatus: (sitting: number, vacant: number) => `${sitting} वर्तमान सांसद • ${vacant} रिक्त सीटें`,
    waMargin: '272 बहुमत का आंकड़ा (कुल 543)',
    tallyHeading: (sitting: number, total: number) =>
      `दल-वार सीट तालिका (${sitting} वर्तमान · ${total} कुल सदस्य)`,
    tallySub: 'सांसद फ़िल्टर करने के लिए नीचे किसी भी दल पर क्लिक करें। बहुमत: 543 में से 272।',
    majorityBadge: '272 बहुमत',
    verifiedSnapshot: 'सत्यापित स्नैपशॉट',
    allChip: (sitting: number) => `सभी (${sitting})`,
    vacantLabel: 'रिक्त',
    vacantHeading: (count: number) => `रिक्त लोकसभा सीटें (${count})`,
    winner2024: '2024 विजेता:',
    searchPlaceholder: (sitting: number) =>
      `सभी ${sitting} सांसद, निर्वाचन क्षेत्र या राज्य खोजें...`,
    allStates: (count: number) => `सभी राज्य (${count})`,
    allParties: 'सभी दल',
    cardsView: 'कार्ड',
    tableView: 'तालिका',
    showingPrefix: 'दिखाए जा रहे हैं',
    ofWord: 'में से',
    sittingMpsSuffix: 'वर्तमान सांसद',
    clearFilters: 'फ़िल्टर हटाएँ',
    loadingText: 'वर्तमान सांसद रिकॉर्ड लोड हो रहे हैं...',
    errorText: 'संसद सांसद डेटा लोड नहीं हो सका। कृपया पुनः प्रयास करें।',
    retryBtn: 'पुनः प्रयास करें',
    emptyText: 'आपकी खोज या फ़िल्टर से कोई सांसद नहीं मिला।',
    termSingular: 'कार्यकाल',
    termPlural: 'कार्यकाल',
    marginLabel: 'जीत अंतर',
    voteShareLabel: 'वोट शेयर',
    turnoutLabel: 'मतदान',
    votesLabel: 'मत',
    mpProfile: 'सांसद प्रोफ़ाइल →',
    seatResult: 'सीट परिणाम',
    colPc: 'सीट नं.',
    seatNo: (n: number) => `सीट ${n}`,
    colMp: 'सांसद',
    colSeatState: 'निर्वाचन क्षेत्र व राज्य',
    colParty: 'दल',
    colVotes: 'मत',
    colMargin: 'जीत अंतर',
    colSeat: 'सीट',
    viewSeat: 'देखें →',
    scrollHint: 'सभी कॉलम देखने के लिए तालिका दाएँ-बाएँ स्क्रॉल करें →',
    loadMore: '60 और दिखाएँ',
    showAll: (count: number) => `सभी ${count} दिखाएँ`,
    funnelGuideEn:
      'Tap any party chip to filter MPs, then open an MP’s profile for Form 26 court cases or click their constituency to see every candidate’s votes.',
    funnelGuideHi:
      'नीचे किसी दल या राज्य पर क्लिक करके सांसद फ़िल्टर करें — फिर फॉर्म-26 मामले देखने के लिए सांसद प्रोफ़ाइल या पूरे वोट देखने के लिए सीट खोलें।',
  },
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'MP';
}

export const SansadPage: React.FC = () => {
  const { setWaPayload, showToast, lang } = useApp();
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];
  const [searchParams, setSearchParams] = useSearchParams();

  const [data, setData] = useState<SansadSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState(() => (searchParams.get('state') || '').trim() || 'ALL');
  const [partyFilter, setPartyFilter] = useState(() => (searchParams.get('party') || '').trim() || 'ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [limit, setLimit] = useState(36);

  const fetchSansad = useCallback((isAlive: () => boolean) => {
    setLoading(true);
    setError(false);
    loadSansad()
      .then((res) => {
        if (!isAlive()) return;
        setData(res);
        setLoading(false);
      })
      .catch(() => {
        if (!isAlive()) return;
        setError(true);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let alive = true;
    fetchSansad(() => alive);
    return () => {
      alive = false;
    };
  }, [fetchSansad]);

  useEffect(() => {
    const p = (searchParams.get('party') || '').trim();
    const st = (searchParams.get('state') || '').trim();
    setPartyFilter(p || 'ALL');
    setStateFilter(st || 'ALL');
    setLimit(36);
  }, [searchParams]);

  const mps = data?.mps || [];
  const parties = data?.parties || [];
  const vacantSeats = data?.vacantSeats || [];
  const sittingCount = data?.totalSitting ?? 540;
  const vacantCount = data?.vacantCount ?? 3;
  const totalStrength = sittingCount + vacantCount || 543;
  const majorityPct = (272 / totalStrength) * 100;
  const statesList = Array.from(new Set(mps.map((m) => m.state))).sort();

  const resolvedStateFilter = useMemo(() => {
    if (stateFilter === 'ALL') return 'ALL';
    const low = stateFilter.trim().toLowerCase();
    const match = mps.find(
      (m) => m.state.toLowerCase() === low || m.stateSlug === low
    );
    return match ? match.state : stateFilter;
  }, [stateFilter, mps]);

  const resolvedPartyFilter = useMemo(() => {
    if (partyFilter === 'ALL') return 'ALL';
    const low = partyFilter.trim().toLowerCase();
    const match = parties.find((p) => p.code.toLowerCase() === low);
    return match ? match.code : partyFilter;
  }, [partyFilter, parties]);

  const filtered = mps.filter((m) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q || matchesText(q, [m.name, m.seat, m.state, m.party, partyShort(m.party, lang === 'hi' ? 'hi' : 'en')], m.searchEn);
    const matchesState =
      resolvedStateFilter === 'ALL' ||
      m.state.toLowerCase() === resolvedStateFilter.toLowerCase() ||
      m.stateSlug === resolvedStateFilter.toLowerCase();
    const matchesParty =
      resolvedPartyFilter === 'ALL' ||
      m.party.toLowerCase() === resolvedPartyFilter.toLowerCase();
    return matchesQ && matchesState && matchesParty;
  });

  const visibleMps = filtered.slice(0, limit);

  const clearAllFilters = () => {
    setStateFilter('ALL');
    setPartyFilter('ALL');
    setQuery('');
    setLimit(36);
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true });
    }
  };

  const sansadNextStepCards: FunnelDestinationCard[] = [
    {
      badgeEn: 'FORM 26 AFFIDAVITS',
      badgeHi: 'फॉर्म 26 हलफनामे',
      titleEn: 'MPs with Declared Court Cases',
      titleHi: 'घोषित मामलों वाले लोकसभा सांसद देखें',
      descEn:
        'Filter sitting Lok Sabha MPs who declared pending or convicted cases in their sworn ECI Form 26 affidavits.',
      descHi:
        'उन वर्तमान सांसदों की सूची देखें जिन्होंने अपने फॉर्म-26 शपथपत्र में लंबित या निर्णीत मामले घोषित किए हैं।',
      ctaEn: 'Inspect Affidavit Disclosures',
      ctaHi: 'घोषित मामले देखें',
      to: '/netas?cases=true',
      accent: 'orange',
    },
    {
      badgeEn: '31 STATE ASSEMBLIES',
      badgeHi: '31 राज्य विधानसभाएँ',
      titleEn: 'Explore State Assembly & Map Archive',
      titleHi: 'राज्य विधानसभा चुनाव और भारत मानचित्र देखें',
      descEn:
        'Switch from Parliament to any State Vidhan Sabha, explore the interactive India map, or test the seat-transfer simulator.',
      descHi:
        'संसद से राज्यों की विधानसभाओं, भारत के इंटरैक्टिव मानचित्र और ऐतिहासिक आम चुनाव आंकड़ों पर जाएँ।',
      ctaEn: 'Open Elections Archive',
      ctaHi: 'चुनाव अभिलेखागार खोलें',
      to: '/elections',
      accent: 'navy',
    },
    {
      badgeEn: 'VILLAGE & PINCODE',
      badgeHi: 'गाँव व पिनकोड खोज',
      titleEn: 'Find Your Village, MLA & MP Seat',
      titleHi: 'अपने गाँव से विधायक व सांसद की सीट खोजें',
      descEn:
        'Enter your village, Gram Panchayat, or 6-digit pincode to jump directly to your local MLA and Lok Sabha MP seat.',
      descHi:
        'अपने गाँव, ग्राम पंचायत या पिनकोड से सीधे अपने विधायक व सांसद की सीट का पूरा रिकॉर्ड खोलें।',
      ctaEn: 'Open Village Lookup',
      ctaHi: 'गाँव खोज खोलें',
      to: '/villages',
      accent: 'green',
    },
  ];

  const livePath =
    typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/sansad';
  const liveUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${livePath}`
      : 'https://chunavplus.com/sansad';

  const handleCopyUrl = () => {
    navigator.clipboard?.writeText(liveUrl);
    showToast(t.linkCopied);
  };

  return (
    <div className="space-y-8 pb-12 min-w-0">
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
            <Link to="/" className="inline-flex items-center min-h-[44px] hover:text-white">
              {t.breadcrumbHome}
            </Link>
            <span>/</span>
            <span>{t.breadcrumbIndia}</span>
            <span>/</span>
            <span className="text-amber-300 font-semibold">{t.breadcrumbCurrent}</span>
          </div>

          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[#F5A56D]">{t.eyebrow}</div>
            <h1 className="font-editorial text-[1.85rem] sm:text-[2.6rem] font-bold leading-[1.14] tracking-[-0.028em]">{t.title}</h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              {t.subtitle(sittingCount, vacantCount)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={() =>
                setWaPayload({
                  title: t.waTitle,
                  url: liveUrl,
                  summary: `${t.waStatus(sittingCount, vacantCount)}\n${parties
                    .slice(0, 6)
                    .map((p) => `${partyShort(p.code, lang)} ${p.seats}`)
                    .join(' · ')}\n${t.waMargin}\nSource: sansad.in & ECI 2024 Statistical Report`,
                })
              }
              className="inline-flex items-center gap-2 px-4 min-h-[44px] py-2 rounded-xl bg-[#128C7E] hover:bg-[#0f766a] text-white text-xs font-bold transition shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              {t.shareWa}
            </button>
            <button
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-2 px-4 min-h-[44px] py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur transition"
            >
              <Copy className="w-3.5 h-3.5" />
              {t.copyLink}
            </button>
            <Link
              to="/netas?house=MP&cases=true"
              className="inline-flex items-center gap-2 px-4 min-h-[44px] py-2 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition shadow-sm"
            >
              {lang === 'hi' ? 'केस व फॉर्म-26 से फ़िल्टर करें →' : 'Filter by Criminal Cases & Affidavits →'}
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 min-w-0">
        <CivicFunnelHeader
          currentDepth={2}
          trail={[
            { labelEn: 'Home', labelHi: 'होम', to: '/' },
            { labelEn: '18th Lok Sabha (Sansad)', labelHi: '18वीं लोकसभा (संसद)' },
          ]}
          guideEn={t.funnelGuideEn}
          guideHi={t.funnelGuideHi}
        />

        {/* Party-Wise Stacked Bar */}
        <section className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">
                {t.tallyHeading(sittingCount, totalStrength)}
              </h2>
              <p className="text-xs text-[#526176]">{t.tallySub}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7A57]">
              <CheckCircle2 className="w-3.5 h-3.5" /> {data?.generatedAt || t.verifiedSnapshot}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="relative h-5 text-xs font-bold text-[#13233A] tabular">
              <span
                className="absolute -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded bg-[#F4EFE6] border border-[#E5DFD3]"
                style={{ left: `${majorityPct}%` }}
              >
                {t.majorityBadge}
              </span>
            </div>
            {/* The bar only shows the split; the party chips below are the tap targets (44 px). */}
            <div className="relative h-7 rounded-xl overflow-hidden flex bg-[#F4EFE6] border border-[#E5DFD3]" aria-hidden="true">
              {parties.map((p) => (
                <span
                  key={p.code}
                  title={`${p.code}: ${p.seats}`}
                  style={{ width: `${(p.seats / totalStrength) * 100}%`, backgroundColor: p.color }}
                  className="h-full border-r border-white/25 last:border-r-0"
                />
              ))}
              {vacantCount > 0 && (
                <div
                  title={`${t.vacantLabel}: ${vacantCount}`}
                  style={{ width: `${(vacantCount / totalStrength) * 100}%` }}
                  className="h-full bg-[#CBD5E1]"
                />
              )}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-[#13233A] z-10 pointer-events-none"
                style={{ left: `${majorityPct}%` }}
                title={t.majorityBadge}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs tabular">
            <button
              onClick={() => {
                setPartyFilter('ALL');
                setLimit(36);
              }}
              className={`px-3 min-h-[44px] py-1.5 rounded-full border font-semibold transition inline-flex items-center ${
                partyFilter === 'ALL'
                  ? 'bg-[#13233A] text-white border-[#13233A]'
                  : 'bg-[#FAF8F4] text-[#526176] border-[#E5DFD3]'
              }`}
            >
              {t.allChip(sittingCount)}
            </button>
            {parties.slice(0, 18).map((p) => (
              <button
                key={p.code}
                onClick={() => {
                  setPartyFilter(resolvedPartyFilter === p.code ? 'ALL' : p.code);
                  setLimit(36);
                }}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] py-1.5 rounded-full border font-semibold transition ${
                  resolvedPartyFilter === p.code
                    ? 'bg-[#13233A] text-white border-[#13233A]'
                    : 'bg-[#FAF8F4] text-[#13233A] border-[#E5DFD3] hover:border-[#13233A]'
                }`}
              >
                <PartySymbol code={p.code} size={22} />
                <span>{partyShort(p.code, lang)}</span>
                <strong className="opacity-80">{p.seats}</strong>
              </button>
            ))}
            {vacantCount > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 min-h-[44px] py-1.5 rounded-full border border-[#E5DFD3] bg-[#F8FAFC] text-[#526176] font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-[#CBD5E1] shrink-0" />
                <span>{t.vacantLabel}</span>
                <strong>{vacantCount}</strong>
              </span>
            )}
          </div>
        </section>

        {/* Vacant Seats Transparency Block */}
        {vacantSeats.length > 0 && (
          <section className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 min-w-0">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#13233A]">
              {t.vacantHeading(vacantSeats.length)}
            </h2>
            <div className="grid md:grid-cols-3 gap-4 min-w-0">
              {vacantSeats.map((v) => (
                <Link
                  key={v.seatSlug}
                  to={`/seat/${v.seatSlug}`}
                  className="min-w-0 p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] space-y-1.5 transition"
                >
                  <div className="text-xs font-bold text-[#13233A] flex items-center gap-1.5 min-w-0">
                    <AlertCircle className="w-4 h-4 text-[#C8501F] shrink-0" />
                    <span className="truncate">
                      {t.seatNo(v.constituencyNo)} · {v.seat}
                    </span>
                  </div>
                  <div className="text-xs text-[#526176] truncate">{v.state}</div>
                  <div className="text-xs text-[#526176] pt-1 border-t border-[#E5DFD3]">
                    {t.winner2024} <strong>{v.formerMember}</strong> ({partyShort(v.formerParty, lang)})
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Filter & Search Bar */}
        <section className="space-y-4 min-w-0">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4 flex flex-wrap items-center gap-3 shadow-xs">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-[#526176] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLimit(36);
                }}
                placeholder={t.searchPlaceholder(sittingCount)}
                className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs sm:text-sm focus:outline-none focus:border-[#C8501F]"
              />
            </div>

            <select
              value={resolvedStateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setLimit(36);
              }}
              aria-label={t.allStates(statesList.length)}
              className="max-w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs font-semibold text-[#13233A]"
            >
              <option value="ALL">{t.allStates(statesList.length)}</option>
              {statesList.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={resolvedPartyFilter}
              onChange={(e) => {
                setPartyFilter(e.target.value);
                setLimit(36);
              }}
              aria-label={t.allParties}
              className="max-w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-xs font-semibold text-[#13233A]"
            >
              <option value="ALL">{t.allParties}</option>
              {parties.map((p) => (
                <option key={p.code} value={p.code}>
                  {partyShort(p.code, lang === 'hi' ? 'hi' : 'en')} ({p.seats})
                </option>
              ))}
            </select>

            <div className="flex items-center p-0.5 rounded-lg bg-[#F4EFE6] border border-[#E5DFD3] text-xs font-semibold">
              <button
                onClick={() => setViewMode('cards')}
                className={`px-3 min-h-[44px] py-1.5 rounded-md transition ${
                  viewMode === 'cards' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176]'
                }`}
              >
                {t.cardsView}
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 min-h-[44px] py-1.5 rounded-md transition ${
                  viewMode === 'table' ? 'bg-white text-[#13233A] shadow-2xs' : 'text-[#526176]'
                }`}
              >
                {t.tableView}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526176] px-1">
            <span>
              {t.showingPrefix} <strong className="text-[#13233A]">{visibleMps.length}</strong> {t.ofWord}{' '}
              <strong className="text-[#13233A]">{filtered.length}</strong> {t.sittingMpsSuffix}
            </span>
            {(resolvedStateFilter !== 'ALL' || resolvedPartyFilter !== 'ALL' || query) && (
              <button
                onClick={clearAllFilters}
                className="min-h-[44px] px-2 font-bold text-[#C8501F] hover:underline"
              >
                {t.clearFilters}
              </button>
            )}
          </div>

          {loading ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center text-sm text-[#526176]">
              {t.loadingText}
            </div>
          ) : error ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm text-[#526176]">{t.errorText}</p>
              <button
                onClick={() => fetchSansad(() => true)}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] py-2 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.retryBtn}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm text-[#526176]">{t.emptyText}</p>
              <button
                onClick={clearAllFilters}
                className="inline-flex items-center px-4 min-h-[44px] py-2 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                {t.clearFilters}
              </button>
            </div>
          ) : viewMode === 'cards' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
              {visibleMps.map((m) => (
                <div
                  key={m.id}
                  className="min-w-0 bg-white border border-[#E5DFD3] rounded-2xl p-5 space-y-3.5 hover:shadow-md transition"
                  style={{ borderLeft: `4px solid ${m.color}` }}
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#526176] tabular truncate">
                        {m.constituencyNo ? `${t.seatNo(m.constituencyNo)} · ` : ''}
                        {m.state}
                      </div>
                      {m.seatSlug ? (
                        <Link
                          to={`/seat/${m.seatSlug}`}
                          className="font-bold text-sm text-[#13233A] hover:text-[#C8501F] hover:underline flex items-center min-h-[44px] truncate"
                        >
                          {m.seat}
                        </Link>
                      ) : (
                        <span className="font-bold text-sm text-[#13233A] block truncate">{m.seat}</span>
                      )}
                    </div>
                    <span
                      title={m.party}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F4EFE6] text-xs font-bold text-[#13233A] shrink-0 max-w-[135px] truncate"
                    >
                      <PartySymbol code={m.party} size={22} />
                      <span className="truncate">{partyShort(m.party, lang)}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center font-extrabold text-sm text-white shrink-0"
                      style={{ backgroundColor: m.color }}
                    >
                      {getInitials(m.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/neta/${m.id}`}
                        className="font-editorial text-lg font-semibold text-[#13233A] hover:text-[#C8501F] flex items-center min-h-[44px] truncate"
                      >
                        {m.name}
                      </Link>
                      <div className="text-xs text-[#526176] truncate">
                        {m.noOfTerms} {m.noOfTerms === 1 ? t.termSingular : t.termPlural} · {m.profession}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5DFD3] text-xs tabular">
                    <div className="min-w-0">
                      <div className="text-[#526176]">{t.marginLabel}</div>
                      <div className="font-bold text-[#0E7A57] truncate">{m.margin || '—'}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[#526176]">{t.voteShareLabel}</div>
                      <div className="font-bold text-[#13233A] truncate">{m.voteShare || '—'}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[#526176]">{t.turnoutLabel}</div>
                      <div className="font-bold text-[#13233A] truncate">{m.turnout || '—'}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs font-bold gap-2">
                    <Link
                      to={`/neta/${m.id}`}
                      className="text-[#13233A] hover:underline inline-flex items-center min-h-[44px]"
                    >
                      {t.mpProfile}
                    </Link>
                    {m.seatSlug && (
                      <Link
                        to={`/seat/${m.seatSlug}`}
                        className="text-[#C8501F] hover:underline inline-flex items-center gap-1 min-h-[44px]"
                      >
                        {t.seatResult} <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-xs min-w-0">
              {/* Mobile clean stacked view — zero horizontal clipping on 390px */}
              <div className="sm:hidden divide-y divide-[#E5DFD3]">
                {visibleMps.map((m) => (
                  <div key={m.id} className="p-4 space-y-2.5 min-w-0">
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-mono text-[#526176] truncate">
                          {t.seatNo(m.constituencyNo)} · {m.seat}, {m.state}
                        </div>
                        <Link
                          to={`/neta/${m.id}`}
                          className="font-bold text-sm text-[#13233A] hover:text-[#C8501F] flex items-center min-h-[44px] truncate"
                        >
                          {m.name}
                        </Link>
                      </div>
                      <span
                        title={m.party}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F4EFE6] text-xs font-bold shrink-0 max-w-[130px] truncate"
                      >
                        <PartySymbol code={m.party} size={22} />
                        <span className="truncate">{partyShort(m.party, lang)}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs tabular pt-1 border-t border-[#E5DFD3]/70">
                      <div>
                        <span className="text-[#526176]">{t.votesLabel}: </span>
                        <span className="font-mono font-semibold text-[#13233A]">{m.votes ?? '—'}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[#526176]">{t.marginLabel}: </span>
                        <span className="font-semibold text-[#0E7A57]">{m.margin || '—'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <Link
                        to={`/neta/${m.id}`}
                        className="inline-flex items-center min-h-[44px] px-3 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3] text-[#13233A]"
                      >
                        {t.mpProfile}
                      </Link>
                      {m.seatSlug && (
                        <Link
                          to={`/seat/${m.seatSlug}`}
                          className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-lg bg-[#FDF0E9] text-[#C8501F]"
                        >
                          {t.seatResult} <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop & Tablet Table */}
              <div className="hidden sm:block min-w-0">
                <div className="md:hidden px-4 py-2 bg-[#FAF8F4] border-b border-[#E5DFD3] text-xs font-semibold text-[#526176]">
                  {t.scrollHint}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm tabular">
                    <thead className="bg-[#F4EFE6] border-b border-[#E5DFD3] text-xs uppercase text-[#526176]">
                      <tr>
                        <th className="px-4 py-3 font-bold">{t.colPc}</th>
                        <th className="px-4 py-3 font-bold">{t.colMp}</th>
                        <th className="px-4 py-3 font-bold">{t.colSeatState}</th>
                        <th className="px-4 py-3 font-bold">{t.colParty}</th>
                        <th className="px-4 py-3 font-bold text-right">{t.colVotes}</th>
                        <th className="px-4 py-3 font-bold text-right">{t.colMargin}</th>
                        <th className="px-4 py-3 font-bold text-right">{t.colSeat}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DFD3]">
                      {visibleMps.map((m) => (
                        <tr key={m.id} className="hover:bg-[#FAF8F4] transition">
                          <td className="px-4 py-3 font-mono text-xs text-[#526176]">{m.constituencyNo}</td>
                          <td className="px-4 py-3 font-bold">
                            <Link to={`/neta/${m.id}`} className="hover:text-[#C8501F] inline-flex items-center min-h-[44px]">
                              {m.name}
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-xs">{m.seat}</div>
                            <div className="text-xs text-[#526176]">{m.state}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#F4EFE6] text-xs font-bold">
                              <PartySymbol code={m.party} size={22} />
                              {partyShort(m.party, lang)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs">{m.votes ?? '—'}</td>
                          <td className="px-4 py-3 text-right font-semibold text-[#0E7A57] text-xs">
                            {m.margin || '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {m.seatSlug && (
                              <Link
                                to={`/seat/${m.seatSlug}`}
                                className="inline-flex items-center justify-end min-h-[44px] px-2 text-xs font-bold text-[#C8501F] hover:underline"
                              >
                                {t.viewSeat}
                              </Link>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {!loading && !error && visibleMps.length < filtered.length && (
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                onClick={() => setLimit((l) => l + 60)}
                className="px-5 min-h-[44px] py-2.5 rounded-xl bg-white border border-[#E5DFD3] hover:border-[#13233A] text-xs font-bold text-[#13233A] transition"
              >
                {t.loadMore}
              </button>
              <button
                onClick={() => setLimit(filtered.length)}
                className="px-5 min-h-[44px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
              >
                {t.showAll(filtered.length)}
              </button>
            </div>
          )}
        </section>

        <CivicNextStepsSection cards={sansadNextStepCards} />
      </div>
    </div>
  );
};
