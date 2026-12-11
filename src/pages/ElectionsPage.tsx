import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, SlidersHorizontal } from 'lucide-react';
import {
  AssemblyStateSummary,
  loadAssemblyLatest,
  loadSansad,
  SansadParty,
} from '../services/dataLoader';
import { useApp } from '../context/AppContext';
import { usePageTitle } from '../components/InnerParts';
import { pageTitle } from '../lib/titles';
import { partyShort } from '../data/party';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';
import { Vote2027Strip } from '../components/Vote2027Strip';

const LOK_SABHA_HISTORY = [
  { year: '2024', seats: 543, turnout: '66.0%', largest: 'BJP', won: 240, votePct: '36.6%' },
  { year: '2019', seats: 542, turnout: '67.4%', largest: 'BJP', won: 303, votePct: '37.8%' },
  { year: '2014', seats: 543, turnout: '66.4%', largest: 'BJP', won: 282, votePct: '31.3%' },
  { year: '2009', seats: 543, turnout: '58.2%', largest: 'INC', won: 206, votePct: '28.6%' },
  { year: '2004', seats: 543, turnout: '58.0%', largest: 'INC', won: 145, votePct: '26.5%' },
  { year: '1999', seats: 543, turnout: '60.0%', largest: 'BJP', won: 182, votePct: '23.8%' },
  { year: '1991', seats: 543, turnout: '55.9%', largest: 'INC', won: 244, votePct: '36.4%' },
  { year: '1984', seats: 543, turnout: '64.0%', largest: 'INC', won: 415, votePct: '48.1%' },
  { year: '1977', seats: 543, turnout: '60.5%', largest: 'Janata (BLD)', won: 295, votePct: '41.3%' },
  { year: '1952', seats: 489, turnout: '61.2%', largest: 'INC', won: 364, votePct: '45.0%' },
];

const COPY = {
  en: {
    breadcrumb: 'Home / Elections Archive',
    heroTitle: 'Every Indian Election, Searchable & Comparable',
    heroSub: (assemblyCount: string) =>
      `Real ECI Form-20 records across all 543 Lok Sabha seats and ${assemblyCount} state & UT assembly elections (2022–2026).`,
    kpiLsLabel: 'Lok Sabha 2024 Seats',
    kpiLsSub: '272 needed for majority',
    kpiVotersLabel: 'Registered Voters',
    kpiVotersValue: '97.8 Cr',
    kpiVotersSub: '97,79,65,560 electors (ECI Form-20 sum)',
    kpiAsmLabel: 'Assembly States & UTs',
    kpiAsmSub: '2022–2026 ECI & State data',
    kpiTurnoutLabel: 'National Turnout',
    kpiTurnoutSub: 'Verified 2024 ECI tally',
    donutTitle: 'Current Lok Sabha Share',
    viewAllMps: (sitting: number) => `View ${sitting} MPs →`,
    othersLabel: 'Others',
    simEyebrow: 'Hypothetical Seat-Transfer Model',
    simTitle: '“What if?” — Uniform Seat-Transfer Simulator',
    simDesc:
      'Explore a hypothetical zero-sum seat transfer between leading parliamentary parties (capped at source party seats; illustrative only, not constituency vote modelling).',
    simReset: 'Reset',
    fromParty: 'From Party',
    toParty: 'To Party',
    transferScale: 'Seat Shift Scale:',
    seatsUnit: 'seats',
    simActiveNote: (shifted: number, from: string, to: string, capped: boolean, maxSeats: number) =>
      `Zero-sum transfer: ${shifted} seat${shifted === 1 ? '' : 's'} moved from ${from} to ${to}${
        capped ? ` (capped at ${from}'s ${maxSeats} sitting seats)` : ''
      }.`,
    simIdleNote: 'Adjust the slider to simulate a zero-sum seat transfer without changing total House strength.',
    asmHeading: 'State Assembly Election Results (2022–2026)',
    loadingAsm: 'Loading 31 State & UT assembly summaries...',
    errorData: 'Unable to load latest election summaries. Please retry.',
    retry: 'Retry',
    historyTitle: 'Lok Sabha General Elections (1952–2024)',
    historySource: 'Source: ECI Statistical Archives',
    colYear: 'Year',
    colSeats: 'Seats',
    colTurnout: 'Turnout',
    colLargest: 'Largest Party',
    colWon: 'Seats Won',
    colVotePct: 'Vote %',
    historyFootnote:
      'Selected milestone general elections. Note: 1952 had 489 elective seats across 401 constituencies (Congress won 364/489). 1991 INC total (244) combines 232 won in 1991 + 12 in Punjab (1992).',
    funnelGuideEn:
      'Explore national Lok Sabha seat totals, then click any State Assembly card or map state to drill down into individual constituencies.',
    funnelGuideHi:
      'लोकसभा की दलगत स्थिति देखें, और फिर किसी भी राज्य के विधानसभा कार्ड या नक्शे पर क्लिक करके सीट-वार नतीजे व नेता हलफनामा देखें।',
  },
  hi: {
    breadcrumb: 'होम / चुनाव अभिलेखागार',
    heroTitle: 'भारत के हर चुनाव के आँकड़े, खोजने व तुलना करने योग्य',
    heroSub: (assemblyCount: string) =>
      `सभी 543 लोकसभा सीटों और ${assemblyCount} राज्य व केंद्र शासित विधानसभा चुनावों (2022–2026) के वास्तविक ECI फॉर्म-20 रिकॉर्ड।`,
    kpiLsLabel: 'लोकसभा 2024 सीटें',
    kpiLsSub: 'बहुमत के लिए 272 आवश्यक',
    kpiVotersLabel: 'पंजीकृत मतदाता',
    kpiVotersValue: '97.8 करोड़',
    kpiVotersSub: '97,79,65,560 मतदाता (ECI फॉर्म-20 योग)',
    kpiAsmLabel: 'विधानसभा राज्य व UT',
    kpiAsmSub: '2022–2026 आधिकारिक ECI डेटा',
    kpiTurnoutLabel: 'राष्ट्रीय मतदान प्रतिशत',
    kpiTurnoutSub: 'सत्यापित 2024 ECI गणना',
    donutTitle: 'वर्तमान लोकसभा सीट हिस्सेदारी',
    viewAllMps: (sitting: number) => `सभी ${sitting} सांसद देखें →`,
    othersLabel: 'अन्य',
    simEyebrow: 'काल्पनिक सीट-स्थानांतरण मॉडल',
    simTitle: '“क्या हो यदि?” — समान सीट स्थानांतरण सिम्युलेटर',
    simDesc:
      'प्रमुख संसदीय दलों के बीच शून्य-योग (zero-sum) काल्पनिक सीट स्थानांतरण देखें (स्रोत दल की कुल सीटों तक सीमित; केवल उदाहरण हेतु)।',
    simReset: 'रीसेट करें',
    fromParty: 'किस दल से',
    toParty: 'किस दल को',
    transferScale: 'सीट बदलाव स्तर:',
    seatsUnit: 'सीटें',
    simActiveNote: (shifted: number, from: string, to: string, capped: boolean, maxSeats: number) =>
      `शून्य-योग स्थानांतरण: ${from} से ${to} को ${shifted} सीटें स्थानांतरित${
        capped ? ` (${from} की कुल ${maxSeats} सीटों पर सीमित)` : ''
      }।`,
    simIdleNote: 'सदन की कुल सीटें बदले बिना सीट स्थानांतरण देखने के लिए स्लाइडर चलाएँ।',
    asmHeading: 'राज्य विधानसभा चुनाव परिणाम (2022–2026)',
    loadingAsm: '31 राज्यों और केंद्र शासित प्रदेशों के विधानसभा परिणाम लोड हो रहे हैं...',
    errorData: 'चुनावी सारांश डेटा लोड नहीं हो सका। कृपया पुनः प्रयास करें।',
    retry: 'पुनः प्रयास करें',
    historyTitle: 'लोकसभा आम चुनाव इतिहास (1952–2024)',
    historySource: 'स्रोत: ECI सांख्यिकीय अभिलेखागार',
    colYear: 'वर्ष',
    colSeats: 'कुल सीटें',
    colTurnout: 'मतदान %',
    colLargest: 'सबसे बड़ा दल',
    colWon: 'जीती सीटें',
    colVotePct: 'वोट %',
    historyFootnote:
      'प्रमुख ऐतिहासिक आम चुनाव। टिप्पणी: 1952 में 401 क्षेत्रों से 489 निर्वाचित सीटें थीं (कांग्रेस को 364/489)। 1991 में कांग्रेस की 244 सीटों में 1991 की 232 + पंजाब (1992) की 12 सीटें शामिल हैं।',
    funnelGuideEn:
      'Explore national Lok Sabha seat totals, then click any State Assembly card or map state to drill down into individual constituencies.',
    funnelGuideHi:
      'लोकसभा की दलगत स्थिति देखें, और फिर किसी भी राज्य के विधानसभा कार्ड या नक्शे पर क्लिक करके सीट-वार नतीजे व नेता हलफनामा देखें।',
  },
} as const;

export const ElectionsPage: React.FC = () => {
  const { lang } = useApp();
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];

  const [parties, setParties] = useState<SansadParty[]>([]);
  const [totalSitting, setTotalSitting] = useState(540);
  const [assemblyLatest, setAssemblyLatest] = useState<AssemblyStateSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [fromParty, setFromParty] = useState('BJP');
  const [toParty, setToParty] = useState('INC');
  const [swingPct, setSwingPct] = useState(0);

  const fetchData = useCallback((isAlive: () => boolean) => {
    setLoading(true);
    setError(false);
    Promise.all([loadSansad(), loadAssemblyLatest()])
      .then(([sansadRes, asmRes]) => {
        if (!isAlive()) return;
        setParties(sansadRes.parties);
        setTotalSitting(sansadRes.totalSitting || 540);
        setAssemblyLatest(asmRes);
        setLoading(false);
      })
      .catch(() => {
        if (!isAlive()) return;
        setError(true);
        setLoading(false);
      });
  }, []);

  usePageTitle(assemblyLatest.length ? pageTitle('elections', lang, { assemblies: assemblyLatest.length }) : null);

  useEffect(() => {
    let alive = true;
    fetchData(() => alive);
    return () => {
      alive = false;
    };
  }, [fetchData]);

  const topParties = parties.slice(0, 7);
  const totalSeats = parties.reduce((s, p) => s + p.seats, 0) || totalSitting || 540;
  const topSeatsSum = topParties.reduce((s, p) => s + p.seats, 0);
  const othersSeats = Math.max(0, totalSeats - topSeatsSum);

  let cumulative = 0;
  const donutSegments = topParties.map((p) => {
    const start = cumulative;
    const pct = p.seats / totalSeats;
    cumulative += pct;
    return { ...p, start, pct };
  });
  const othersPct = Math.max(0, 1 - cumulative);

  const simParties = parties.slice(0, 6);
  const fromSeats = simParties.find((p) => p.code === fromParty)?.seats ?? 0;
  const rawDelta = Math.round(swingPct * 3.8);
  const shifted = fromParty === toParty ? 0 : Math.min(rawDelta, fromSeats);
  const isCapped = fromParty !== toParty && rawDelta > fromSeats && swingPct > 0;

  const simulatedSeats = simParties.map((p) => {
    let seats = p.seats;
    if (fromParty !== toParty) {
      if (p.code === fromParty) seats = p.seats - shifted;
      else if (p.code === toParty) seats = p.seats + shifted;
    }
    return { ...p, simSeats: seats };
  });

  const handleFromChange = (nextFrom: string) => {
    setFromParty(nextFrom);
    if (nextFrom === toParty) {
      const alt = simParties.find((p) => p.code !== nextFrom)?.code;
      if (alt) setToParty(alt);
    }
  };

  const handleToChange = (nextTo: string) => {
    setToParty(nextTo);
    if (nextTo === fromParty) {
      const alt = simParties.find((p) => p.code !== nextTo)?.code;
      if (alt) setFromParty(alt);
    }
  };

  const assemblyCountLabel = loading ? '31' : String(assemblyLatest.length || 31);

  const electionsNextStepCards: FunnelDestinationCard[] = [
    {
      badgeEn: 'FORM 26 AFFIDAVITS',
      badgeHi: 'फॉर्म 26 हलफनामे',
      titleEn: 'MPs with Declared Court Cases',
      titleHi: 'घोषित मामलों वाले सांसद देखें',
      descEn:
        'Check sworn Form 26 criminal case records declared by sitting 18th Lok Sabha MPs before ECI.',
      descHi:
        '18वीं लोकसभा के उन सांसदों का रिकॉर्ड देखें जिन्होंने फॉर्म-26 शपथपत्र में मामले घोषित किए हैं।',
      ctaEn: 'Inspect Affidavit Cases',
      ctaHi: 'घोषित मामले देखें',
      to: '/netas?cases=true',
      accent: 'orange',
    },
    {
      badgeEn: '18TH LOK SABHA',
      badgeHi: '18वीं लोकसभा',
      titleEn: 'All Sitting Sansad MPs',
      titleHi: 'संसद — सभी वर्तमान सांसद',
      descEn:
        'Browse every sitting MP, the party balance, vacant seats, and winning margins.',
      descHi:
        'सभी वर्तमान सांसद, दल-वार सीट तालिका, रिक्त सीटें और जीत के अंतर देखें।',
      ctaEn: 'Open Sansad List',
      ctaHi: 'संसद सूची खोलें',
      to: '/sansad',
      accent: 'navy',
    },
    {
      badgeEn: 'VILLAGE & PINCODE',
      badgeHi: 'गाँव व पिनकोड खोज',
      titleEn: 'Find Your Village, MLA & MP',
      titleHi: 'अपने गाँव से विधायक व सांसद जानें',
      descEn:
        'Find your village or Gram Panchayat and see its Assembly and Lok Sabha seats.',
      descHi:
        'अपने गाँव, ग्राम पंचायत या 6-अंकीय पिनकोड से सीधे अपनी विधानसभा व लोकसभा सीट खोजें।',
      ctaEn: 'Open Village Finder',
      ctaHi: 'गाँव खोज खोलें',
      to: '/villages',
      accent: 'green',
    },
    {
      badgeEn: 'GRASSROOTS SEC POLLS',
      badgeHi: 'सरपंच व पंचायत चुनाव',
      titleEn: 'Sarpanch results',
      titleHi: 'सरपंच चुनाव के नतीजे',
      descEn:
        'Explore SEC-verified Gram Panchayat Sarpanch winners, reservation rotation, and official PDFs.',
      descHi:
        'राजस्थान व तेलंगाना के SEC सत्यापित सरपंच विजेता, आरक्षण श्रेणी और आधिकारिक PDF देखें।',
      ctaEn: 'Open Panchayat Hub',
      ctaHi: 'पंचायत हब खोलें',
      to: '/panchayat',
      accent: 'orange',
    },
  ];

  return (
    <div className="space-y-10 pb-12 min-w-0">
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/webp/vidhan-sabha-1376.webp"
            srcSet="/images/webp/vidhan-sabha-768.webp 768w, /images/webp/vidhan-sabha-1376.webp 1376w"
            sizes="(max-width: 640px) 60vw, 100vw"
            fetchPriority="high"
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
          <div className="text-xs text-slate-300">{t.breadcrumb}</div>
          <h1 className="font-editorial text-[1.85rem] sm:text-[2.6rem] font-bold leading-[1.14] tracking-[-0.028em] max-w-2xl">{t.heroTitle}</h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-xl leading-relaxed">
            {t.heroSub(assemblyCountLabel)}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10 min-w-0">
        <CivicFunnelHeader
          currentDepth={2}
          trail={[
            { labelEn: 'Home', labelHi: 'होम', to: '/' },
            { labelEn: 'India Elections Archive', labelHi: 'भारत चुनाव अभिलेखागार' },
          ]}
          guideEn={t.funnelGuideEn}
          guideHi={t.funnelGuideHi}
        />

        <Vote2027Strip />

        {error && (
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-[#526176]">{t.errorData}</span>
            <button
              onClick={() => fetchData(() => true)}
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] py-2 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t.retry}
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-xs font-bold uppercase text-[#526176]">{t.kpiLsLabel}</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#13233A] mt-1">543</div>
            <div className="text-xs text-[#526176] mt-0.5">{t.kpiLsSub}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-xs font-bold uppercase text-[#526176]">{t.kpiVotersLabel}</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#13233A] mt-1">{t.kpiVotersValue}</div>
            <div className="text-xs text-[#526176] mt-0.5">{t.kpiVotersSub}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-xs font-bold uppercase text-[#526176]">{t.kpiAsmLabel}</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#13233A] mt-1">
              {loading ? '—' : assemblyLatest.length}
            </div>
            <div className="text-xs text-[#526176] mt-0.5">{t.kpiAsmSub}</div>
          </div>
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5">
            <div className="text-xs font-bold uppercase text-[#526176]">{t.kpiTurnoutLabel}</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0E7A57] mt-1">66.0%</div>
            <div className="text-xs text-[#526176] mt-0.5">{t.kpiTurnoutSub}</div>
          </div>
        </div>

        {/* Donut + Hypothetical Seat-Transfer Simulator */}
        <div className="grid lg:grid-cols-12 gap-6 min-w-0">
          <div className="lg:col-span-5 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">{t.donutTitle}</h2>
              <Link to="/sansad" className="inline-flex items-center min-h-[44px] text-xs font-bold text-[#C8501F] hover:underline shrink-0">
                {t.viewAllMps(totalSitting)}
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
                {othersSeats > 0 && (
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
                )}
              </svg>
            </div>
            <div className="flex flex-wrap gap-3 text-xs tabular pt-2 border-t border-[#E5DFD3]">
              {topParties.map((p) => (
                <span key={p.code} className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: p.color }} />
                  <strong>{partyShort(p.code, lang)}</strong> {p.seats}
                </span>
              ))}
              {othersSeats > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#64748B] shrink-0" />
                  <strong>{t.othersLabel}</strong> {othersSeats}
                </span>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-5 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C8501F]">
                  <SlidersHorizontal className="w-3.5 h-3.5" /> {t.simEyebrow}
                </div>
                <h2 className="font-editorial text-2xl font-semibold text-[#13233A] mt-0.5">{t.simTitle}</h2>
                <p className="text-xs text-[#526176] mt-0.5">{t.simDesc}</p>
              </div>
              <button
                onClick={() => setSwingPct(0)}
                className="min-h-[44px] px-2 text-xs font-semibold text-[#526176] hover:text-[#13233A] underline shrink-0"
              >
                {t.simReset}
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 bg-[#FAF8F4] border border-[#E5DFD3] rounded-xl p-4">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#526176]">{t.fromParty}</span>
                <select
                  value={fromParty}
                  onChange={(e) => handleFromChange(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E5DFD3] bg-white text-xs font-bold"
                >
                  {simParties.map((p) => (
                    <option key={p.code} value={p.code} disabled={p.code === toParty}>
                      {partyShort(p.code, lang)} ({p.seats})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#526176]">{t.toParty}</span>
                <select
                  value={toParty}
                  onChange={(e) => handleToChange(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#E5DFD3] bg-white text-xs font-bold"
                >
                  {simParties.map((p) => (
                    <option key={p.code} value={p.code} disabled={p.code === fromParty}>
                      {partyShort(p.code, lang)} ({p.seats})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#526176]">
                  {t.transferScale} <strong className="text-[#C8501F]">{swingPct}%</strong>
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

            <div className="text-xs text-[#526176] bg-[#FAF8F4] border border-[#E5DFD3] rounded-lg px-3 py-2">
              {shifted > 0
                ? t.simActiveNote(shifted, fromParty, toParty, isCapped, fromSeats)
                : t.simIdleNote}
            </div>

            <div className="space-y-2.5 tabular">
              {simulatedSeats.map((p) => (
                <div key={p.code} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{partyShort(p.code, lang)}</span>
                    <span>
                      <strong>{p.simSeats}</strong> {t.seatsUnit}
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

        {/* Real State Assembly Results 2022–2026 */}
        <section className="space-y-4 min-w-0">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">{t.asmHeading}</h2>
          {loading ? (
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 text-sm text-[#526176]">
              {t.loadingAsm}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 min-w-0">
              {assemblyLatest.map((item) => (
                <Link
                  key={item.slug}
                  to={`/state/${item.slug}`}
                  className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A] rounded-2xl p-4 space-y-2 transition shadow-2xs"
                  style={{ borderTop: `3px solid ${item.color}` }}
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-[#526176]">
                    {item.state} · {item.year}
                  </div>
                  <div className="font-bold text-sm text-[#13233A]">{item.headline}</div>
                  <div className="text-xs text-[#526176] tabular">{item.summary}</div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Historical Lok Sabha Timeline Table */}
        <section className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden shadow-xs min-w-0">
          <div className="px-5 py-4 border-b border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#13233A]">{t.historyTitle}</h2>
            <span className="text-xs text-[#526176]">{t.historySource}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm tabular">
              <thead className="bg-[#F4EFE6] border-b border-[#E5DFD3] text-xs uppercase text-[#526176]">
                <tr>
                  <th className="px-5 py-3 font-bold">{t.colYear}</th>
                  <th className="px-5 py-3 font-bold text-right">{t.colSeats}</th>
                  <th className="px-5 py-3 font-bold text-right">{t.colTurnout}</th>
                  <th className="px-5 py-3 font-bold">{t.colLargest}</th>
                  <th className="px-5 py-3 font-bold text-right">{t.colWon}</th>
                  <th className="px-5 py-3 font-bold text-right">{t.colVotePct}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD3]">
                {LOK_SABHA_HISTORY.map((row) => (
                  <tr key={row.year} className="hover:bg-[#FAF8F4]">
                    <td className="px-5 py-3 font-bold text-[#13233A]">{row.year}</td>
                    <td className="px-5 py-3 text-right">{row.seats}</td>
                    <td className="px-5 py-3 text-right">{row.turnout}</td>
                    <td className="px-5 py-3 font-semibold">{row.largest === 'Janata (BLD)' && lang === 'hi' ? 'जनता पार्टी' : partyShort(row.largest, lang)}</td>
                    <td className="px-5 py-3 text-right font-bold">{row.won}</td>
                    <td className="px-5 py-3 text-right text-[#526176]">{row.votePct}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-[#FAF8F4] border-t border-[#E5DFD3] text-xs text-[#526176]">
            {t.historyFootnote}
          </div>
        </section>

        <CivicNextStepsSection cards={electionsNextStepCards} />
      </div>
    </div>
  );
};
