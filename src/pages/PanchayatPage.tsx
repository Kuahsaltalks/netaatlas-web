import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Scale,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { apiLocalDirectory, ApiLocalResult, LocalBrowseResponse } from '../services/api';
import {
  loadLocalHighlights,
  LocalHighlightsSnapshot,
  LocalStateHighlights,
} from '../services/dataLoader';
import { useApp } from '../context/AppContext';

type StateTab = 'rajasthan' | 'telangana';

const PAGE_LIMIT = 24;

const COPY = {
  en: {
    breadcrumbHome: 'Home',
    breadcrumbCurrent: 'Panchayat & Sarpanch Results',
    heroBadge: 'SEC Verified Grassroots Results Hub',
    heroTitle: 'Sarpanch, Gram Panchayat & Local Body Results',
    heroSub:
      'Browse official State Election Commission (SEC) Gram Panchayat Sarpanch winners across Rajasthan and Telangana — with reservation categories, winning margins, turnout, and official nomination PDFs.',
    bornadiBtn: 'Bornadi SEC Verified Preset →',
    villagesLink: 'Village & Pincode Lookup →',
    rjStatLabel: 'Rajasthan Sarpanch Winners',
    rjStatSub: '33 Districts · Votes, Margin & SEC PDFs',
    tsStatLabel: 'Telangana Sarpanch Winners',
    tsStatSub: '30 Districts · Reservation Categories',
    tabRjTitle: 'Rajasthan',
    tabRjSub: '11,432 SEC Rajasthan Official Records (Votes, Margin & Nomination PDFs)',
    tabTsTitle: 'Telangana',
    tabTsSub: '12,018 SEC Telangana Sarpanch Winners (Reservation Categories)',
    directoryTitle: 'Live Sarpanch Results Directory',
    districtLabel: 'District',
    allDistricts: 'All Districts',
    blockLabelRj: 'Panchayat Samiti / Block',
    blockLabelTs: 'Mandal',
    allBlocks: 'All Blocks / Mandals',
    selectDistrictFirst: 'Select a district first',
    searchFieldLabel: 'Gram Panchayat / Sarpanch Name',
    searchPlaceholder: 'Search Gram Panchayat or Sarpanch winner name...',
    resetFilters: 'Reset Filters',
    allCategories: 'All Categories',
    topDistrictsHeading: 'Top Districts by Gram Panchayats',
    districtsUnit: 'Districts',
    unopposedUnit: 'unopposed',
    categoriesHeading: 'Reservation Category Breakdown',
    unopposedBadge: 'Elected Unopposed',
    unopposedNote: 'Elected unopposed — no polling required',
    winnerLabel: 'Sarpanch Winner',
    runnerUpLabel: 'Runner-up',
    marginLabel: 'Margin',
    votesLabel: 'Votes',
    turnoutLabel: 'Turnout',
    electorsLabel: 'Electors',
    candidatesLabel: 'Candidates',
    officialPdf: 'Official SEC Pledge PDF →',
    prevPage: 'Prev',
    nextPage: 'Next',
    showingRange: (start: number, end: number, total: number) =>
      `Showing ${start.toLocaleString()}–${end.toLocaleString()} of ${total.toLocaleString()} records`,
    pageOf: (page: number, totalPages: number) => `Page ${page} of ${totalPages}`,
    noMatches: 'No Sarpanch records match your current filters.',
    clearSearchHint: 'Try clearing the search box or switching District / Category filters.',
    offlineTitle: 'Live paginated SQLite directory is currently offline',
    offlineDesc:
      'Showing verified Top Districts, Reservation Category breakdowns, and official sample Sarpanch winners from static SEC snapshots. Start the /api server to browse all 23,450+ rows.',
    verifiedSamplesTitle: 'Verified Sample Sarpanch Winners',
    guidesEyebrow: 'Citizen Civic Handbook',
    guidesTitle: 'How Gram Panchayat & Sarpanch Elections Work in India',
    guidesSub:
      'Clear, non-partisan answers on eligibility, reservation rotation, non-party symbols, and three-tier Panchayati Raj powers.',
    guide1Title: 'Eligibility & Nomination Rules',
    guide1Points: [
      'Candidate must be an Indian citizen aged 21 years or above on the date of nomination scrutiny.',
      'Must be registered as an elector in the Gram Panchayat electoral roll of that village/ward.',
      'Must file the State Election Commission (SEC) nomination form with security deposit and statutory disclosures (criminal antecedents, assets/liabilities, and educational declaration where applicable).',
      'Disqualification norms (such as two-child cut-offs in Rajasthan or municipal/PRI debt defaults) depend strictly on the respective State Panchayati Raj Act.',
    ],
    guide2Title: 'Gram Sabha, Reservation Rotation & Non-Party Symbols',
    guide2Points: [
      'Under Article 243D of the Constitution, Sarpanch and Ward seats are reserved for SC, ST, and OBC/BC in proportion to population, with one-third to 50% reserved for Women (Rajasthan & Telangana follow 50% women reservation).',
      'Reserved seats rotate across Gram Panchayats before each 5-year election cycle via a formal lottery/draw published by the District Election Officer.',
      'Gram Panchayat Sarpanch polls are conducted on a non-party basis — candidates receive free SEC symbols (e.g. tractor, glass, kite) rather than national political party symbols.',
      'The Gram Sabha (every registered voter in the village) holds statutory power to approve village budgets, MGNREGA works, and social audits.',
    ],
    guide3Title: 'Ward Panch vs Sarpanch vs Pradhan / Zila Pramukh',
    guide3Points: [
      'Ward Panch (Village Ward): Represents a single ward within the Gram Panchayat; participates in panchayat resolutions and quorum voting.',
      'Sarpanch (Gram Panchayat Head): Directly elected by all voters of the Gram Panchayat; chairs Panchayat meetings and oversees local works, sanitation, drinking water, and Panchayat funds.',
      'Pradhan / Mandal Parishad President (Block Tier): Indirectly elected by Panchayat Samiti / Mandal Parishad members to coordinate block-level development across multiple Gram Panchayats.',
      'Zila Pramukh / ZP Chairperson (District Tier): Heads the Zila Parishad at the district level, aligning district plans and state grants.',
    ],
    calendarTitle: 'Local Election Calendar & Official SEC Portals',
    calendarNotice:
      'Important Notice: Upcoming Municipal & Panchayat polls stay unconfirmed until formal SEC notification.',
    calendarDesc:
      'Under Article 243K, State Election Commissions (SECs) — not the Election Commission of India (ECI) — conduct Panchayat and Municipal elections. Always verify notification dates, ward reservations, and final rolls on your official State Election Commission portal:',
    sourcesMethodBtn: 'Sources & Methodology',
  },
  hi: {
    breadcrumbHome: 'होम',
    breadcrumbCurrent: 'पंचायत और सरपंच परिणाम',
    heroBadge: 'SEC सत्यापित जमीनी चुनाव परिणाम हब',
    heroTitle: 'सरपंच, ग्राम पंचायत और स्थानीय निकाय चुनाव परिणाम',
    heroSub:
      'राजस्थान और तेलंगाना के राज्य निर्वाचन आयोग (SEC) के आधिकारिक ग्राम पंचायत सरपंच विजेताओं के रिकॉर्ड देखें — आरक्षण श्रेणी, जीत का अंतर, मतदान प्रतिशत और आधिकारिक नामांकन PDF के साथ।',
    bornadiBtn: 'बोरनाडी SEC सत्यापित उदाहरण →',
    villagesLink: 'गाँव और पिनकोड खोजें →',
    rjStatLabel: 'राजस्थान सरपंच विजेता',
    rjStatSub: '33 जिले · वोट, अंतर व SEC PDF लिंक',
    tsStatLabel: 'तेलंगाना सरपंच विजेता',
    tsStatSub: '30 जिले · आरक्षण श्रेणियाँ',
    tabRjTitle: 'राजस्थान',
    tabRjSub: '11,432 SEC राजस्थान आधिकारिक रिकॉर्ड (वोट, अंतर और नामांकन PDF)',
    tabTsTitle: 'तेलंगाना',
    tabTsSub: '12,018 SEC तेलंगाना सरपंच विजेता (आरक्षण श्रेणियाँ)',
    directoryTitle: 'लाइव सरपंच परिणाम निर्देशिका',
    districtLabel: 'जिला',
    allDistricts: 'सभी जिले',
    blockLabelRj: 'पंचायत समिति / ब्लॉक',
    blockLabelTs: 'मंडल',
    allBlocks: 'सभी ब्लॉक / मंडल',
    selectDistrictFirst: 'पहले जिला चुनें',
    searchFieldLabel: 'ग्राम पंचायत / सरपंच का नाम',
    searchPlaceholder: 'ग्राम पंचायत या सरपंच विजेता का नाम लिखें...',
    resetFilters: 'फ़िल्टर रीसेट करें',
    allCategories: 'सभी श्रेणियाँ',
    topDistrictsHeading: 'ग्राम पंचायतों के अनुसार प्रमुख जिले',
    districtsUnit: 'जिले',
    unopposedUnit: 'निर्विरोध',
    categoriesHeading: 'आरक्षण श्रेणी विभाजन',
    unopposedBadge: 'निर्विरोध निर्वाचित',
    unopposedNote: 'निर्विरोध निर्वाचन — मतदान की आवश्यकता नहीं रही',
    winnerLabel: 'विजेता सरपंच',
    runnerUpLabel: 'उपविजेता',
    marginLabel: 'जीत का अंतर',
    votesLabel: 'वोट',
    turnoutLabel: 'मतदान',
    electorsLabel: 'मतदाता',
    candidatesLabel: 'प्रत्याशी',
    officialPdf: 'आधिकारिक SEC शपथ-पत्र PDF →',
    prevPage: 'पिछला',
    nextPage: 'अगला',
    showingRange: (start: number, end: number, total: number) =>
      `${total.toLocaleString()} में से ${start.toLocaleString()}–${end.toLocaleString()} रिकॉर्ड दिखाए जा रहे हैं`,
    pageOf: (page: number, totalPages: number) => `पृष्ठ ${page} / ${totalPages}`,
    noMatches: 'मौजूदा फ़िल्टर के लिए कोई सरपंच रिकॉर्ड नहीं मिला।',
    clearSearchHint: 'सर्च बॉक्स साफ़ करें या जिला / श्रेणी फ़िल्टर बदलकर देखें।',
    offlineTitle: 'लाइव पेजिनेटेड SQLite निर्देशिका अभी ऑफ़लाइन है',
    offlineDesc:
      'नीचे स्टैटिक SEC स्नैपशॉट से प्रमुख जिले, आरक्षण श्रेणी आँकड़े और सत्यापित सरपंच उदाहरण दिखाए जा रहे हैं। सभी 23,450+ रिकॉर्ड ब्राउज़ करने के लिए /api सर्वर चालू करें।',
    verifiedSamplesTitle: 'सत्यापित सरपंच परिणाम उदाहरण',
    guidesEyebrow: 'नागरिक चुनाव मार्गदर्शिका',
    guidesTitle: 'भारत में ग्राम पंचायत और सरपंच चुनाव कैसे होते हैं?',
    guidesSub:
      'योग्यता, आरक्षण रोटेशन, गैर-दलीय चुनाव चिन्ह और त्रि-स्तरीय पंचायती राज अधिकारों पर सरल जानकारी।',
    guide1Title: 'योग्यता और नामांकन नियम',
    guide1Points: [
      'नामांकन जांच की तिथि को प्रत्याशी की न्यूनतम आयु 21 वर्ष होनी आवश्यक है और वह भारत का नागरिक हो।',
      'प्रत्याशी का नाम संबंधित ग्राम पंचायत की मतदाता सूची (Voter List) में दर्ज होना अनिवार्य है।',
      'राज्य निर्वाचन आयोग (SEC) के निर्धारित नामांकन प्रपत्र, जमानत राशि तथा आपराधिक/संपत्ति घोषणा-पत्र जमा करने होते हैं।',
      'अयोग्यता नियम (जैसे कुछ राज्यों में दो-संतान नियम या पंचायत बकाया) संबंधित राज्य के पंचायती राज अधिनियम के अनुसार लागू होते हैं।',
    ],
    guide2Title: 'ग्राम सभा, आरक्षण चक्र और गैर-दलीय चुनाव चिन्ह',
    guide2Points: [
      'संविधान के अनुच्छेद 243D के तहत जनसंख्या के अनुपात में SC, ST और OBC/BC आरक्षण तय होता है, तथा महिलाओं के लिए एक-तिहाई से 50% (राजस्थान व तेलंगाना में 50%) सीटें आरक्षित होती हैं।',
      'हर 5 वर्षीय चुनाव से पहले जिला निर्वाचन अधिकारी द्वारा लॉटरी/रोटेशन के माध्यम से ग्राम पंचायतों की आरक्षण श्रेणी तय की जाती है।',
      'अधिकांश राज्यों में सरपंच व वार्ड पंच चुनाव दलीय चिन्हों के बजाय SEC द्वारा आवंटित मुक्त (गैर-दलीय) चुनाव चिन्हों पर लड़े जाते हैं।',
      'गाँव के सभी पंजीकृत मतदाताओं से बनी ग्राम सभा को विकास कार्यों, मनरेगा और सामाजिक अंकेक्षण (Social Audit) की मंजूरी का अधिकार होता है।',
    ],
    guide3Title: 'वार्ड पंच बनाम सरपंच बनाम प्रधान और जिला प्रमुख',
    guide3Points: [
      'वार्ड पंच (वार्ड स्तर): ग्राम पंचायत के एक वार्ड का प्रतिनिधित्व करता है और पंचायत बैठकों व प्रस्तावों में मतदान करता है।',
      'सरपंच (ग्राम पंचायत प्रमुख): पूरी ग्राम पंचायत के मतदाताओं द्वारा सीधे चुना जाता है; पंचायत बैठकों की अध्यक्षता तथा स्थानीय निर्माण, पेयजल व स्वच्छता कार्यों की देखरेख करता है।',
      'प्रधान / मंडल परिषद अध्यक्ष (ब्लॉक स्तर): पंचायत समिति / मंडल परिषद के निर्वाचित सदस्यों द्वारा चुना जाता है और ब्लॉक स्तर की योजनाओं का समन्वय करता है।',
      'जिला प्रमुख (जिला स्तर): जिला परिषद का नेतृत्व करता है और जिले की पंचायत योजनाओं व राज्य निधियों का समन्वय करता है।',
    ],
    calendarTitle: 'स्थानीय चुनाव कैलेंडर और आधिकारिक SEC पोर्टल',
    calendarNotice:
      'महत्वपूर्ण सूचना: आगामी नगर निकाय एवं पंचायत चुनाव की तिथियाँ संबंधित राज्य निर्वाचन आयोग (SEC) की औपचारिक अधिसूचना जारी होने तक अपुष्ट (Unconfirmed) रहती हैं।',
    calendarDesc:
      'संविधान के अनुच्छेद 243K के अंतर्गत पंचायत और नगर निकाय चुनाव भारत निर्वाचन आयोग (ECI) नहीं, बल्कि प्रत्येक राज्य का राज्य निर्वाचन आयोग (SEC) कराता है। आधिकारिक तिथियों और वार्ड आरक्षण के लिए नीचे दिए गए पोर्टल देखें:',
    sourcesMethodBtn: 'स्रोत एवं विधि',
  },
} as const;

const SEC_PORTALS = [
  {
    name: 'SEC Rajasthan',
    url: 'https://sec.rajasthan.gov.in',
    desc: 'State Election Commission, Rajasthan',
  },
  {
    name: 'SEC Telangana',
    url: 'https://tsec.gov.in',
    desc: 'Telangana State Election Commission',
  },
  {
    name: 'eGramSwaraj (MoPR)',
    url: 'https://egramswaraj.gov.in',
    desc: 'Ministry of Panchayati Raj Work & Audit Portal',
  },
  {
    name: 'LGD India',
    url: 'https://lgdirectory.gov.in',
    desc: 'Local Government Directory Codes',
  },
];

function cleanRunnerUp(name: string | null | undefined, unopposed: number): string {
  if (unopposed === 1) return '';
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  const low = trimmed.toLowerCase();
  if (low === 'nan' || low === 'none' || low === 'null' || low === 'n/a') return '';
  return trimmed;
}

function getCategoryStyle(category: string): string {
  const cat = (category || '').toUpperCase();
  if (cat.includes('WOMAN') || cat.includes('(W)')) {
    return 'bg-[#FDF0E9] text-[#C8501F] border-[#C8501F]/25';
  }
  if (cat.startsWith('ST')) {
    return 'bg-[#E6F4EE] text-[#0E7A57] border-[#0E7A57]/25';
  }
  if (cat.startsWith('SC')) {
    return 'bg-[#EEF2FF] text-[#1E3352] border-[#1E3352]/20';
  }
  if (cat.startsWith('OBC') || cat.startsWith('BC')) {
    return 'bg-[#FEF3C7] text-[#B45309] border-[#B45309]/25';
  }
  return 'bg-[#F4EFE6] text-[#13233A] border-[#E5DFD3]';
}

export const PanchayatPage: React.FC = () => {
  const { lang } = useApp();
  const c = COPY[lang];

  const [highlights, setHighlights] = useState<LocalHighlightsSnapshot | null>(null);
  const [activeState, setActiveState] = useState<StateTab>('rajasthan');

  // Directory filters & pagination
  const [district, setDistrict] = useState('');
  const [block, setBlock] = useState('');
  const [category, setCategory] = useState('');
  const [searchText, setSearchText] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);

  const [directory, setDirectory] = useState<LocalBrowseResponse | null>(null);
  const [loadingDir, setLoadingDir] = useState(true);
  const [apiOffline, setApiOffline] = useState(false);
  const reqRef = useRef(0);

  useEffect(() => {
    loadLocalHighlights().then(setHighlights).catch(() => {});
  }, []);

  // Debounce search text
  useEffect(() => {
    const t = setTimeout(() => {
      const next = searchText.trim();
      setDebouncedQ((prev) => {
        if (prev !== next) setPage(1);
        return next;
      });
    }, 240);
    return () => clearTimeout(t);
  }, [searchText]);

  // Fetch paginated SQLite directory
  useEffect(() => {
    const reqId = ++reqRef.current;
    setLoadingDir(true);
    apiLocalDirectory(activeState, {
      district: district || undefined,
      block: block || undefined,
      category: category || undefined,
      q: debouncedQ.length >= 2 ? debouncedQ : undefined,
      page,
      limit: PAGE_LIMIT,
    })
      .then((res) => {
        if (reqRef.current !== reqId) return;
        setDirectory(res);
        setApiOffline(false);
      })
      .catch(() => {
        if (reqRef.current !== reqId) return;
        setDirectory(null);
        setApiOffline(true);
      })
      .finally(() => {
        if (reqRef.current === reqId) setLoadingDir(false);
      });
  }, [activeState, district, block, category, debouncedQ, page]);

  const handleStateTab = (tab: StateTab) => {
    if (tab === activeState) return;
    setActiveState(tab);
    setDistrict('');
    setBlock('');
    setCategory('');
    setSearchText('');
    setDebouncedQ('');
    setPage(1);
  };

  const resetAllFilters = () => {
    setDistrict('');
    setBlock('');
    setCategory('');
    setSearchText('');
    setDebouncedQ('');
    setPage(1);
  };

  const stateHighlights: LocalStateHighlights | null = highlights ? highlights[activeState] : null;
  const totalRows = directory?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_LIMIT));
  const startIdx = totalRows === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endIdx = Math.min(totalRows, page * PAGE_LIMIT);

  const districtOptions =
    directory?.districts && directory.districts.length > 0
      ? directory.districts
      : stateHighlights?.topDistricts.map((d) => d.district) ?? [];

  const maxCategoryCount =
    stateHighlights?.categories.reduce((acc, item) => Math.max(acc, item.count), 1) ?? 1;

  const renderResultCard = (row: ApiLocalResult) => {
    const runner = cleanRunnerUp(row.runner_up_name, row.unopposed);
    const hasWinnerVotes = row.unopposed !== 1 && row.winner_votes !== null && row.winner_votes > 0;
    const hasMargin = row.unopposed !== 1 && row.margin !== null && row.margin > 0;
    const hasTurnout = row.unopposed !== 1 && row.turnout_pct !== null && row.turnout_pct > 0;

    return (
      <article
        key={row.id}
        className="bg-white border border-[#E5DFD3] hover:border-[#13233A]/35 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs transition"
      >
        <div className="space-y-3">
          {/* Category + Year + Unopposed */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getCategoryStyle(
                row.category
              )}`}
            >
              {row.category || 'General'}
            </span>
            <div className="flex items-center gap-1.5">
              {row.unopposed === 1 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  {c.unopposedBadge}
                </span>
              )}
              <span className="text-[11px] font-mono text-[#526176]">{row.year}</span>
            </div>
          </div>

          {/* GP Title + Location */}
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#13233A] leading-snug">
              {row.panchayat}
            </h3>
            <p className="text-xs text-[#526176] mt-0.5">
              {row.block} · <strong className="text-[#13233A]">{row.district}</strong>
            </p>
          </div>

          {/* Winner Highlight Box */}
          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#526176]">
                  {c.winnerLabel}
                </div>
                <div className="text-sm font-extrabold text-[#13233A]">{row.winner_name}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-[10px] font-bold text-[#526176] shrink-0">
                {row.party || 'IND'}
              </span>
            </div>

            {row.unopposed === 1 ? (
              <div className="text-xs text-[#0E7A57] font-semibold flex flex-wrap items-center gap-x-3 gap-y-1 tabular">
                <span>{c.unopposedNote}</span>
                {row.electors !== null && row.electors > 0 && (
                  <span className="text-[#526176] font-normal">
                    {c.electorsLabel}: {row.electors.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526176] tabular">
                {hasWinnerVotes && (
                  <span>
                    {c.votesLabel}:{' '}
                    <strong className="text-[#13233A]">
                      {row.winner_votes!.toLocaleString('en-IN')}
                    </strong>
                  </span>
                )}
                {hasMargin && (
                  <span className="font-bold text-[#0E7A57]">
                    +{row.margin!.toLocaleString('en-IN')} {c.marginLabel}
                  </span>
                )}
                {hasTurnout && (
                  <span>
                    {c.turnoutLabel}:{' '}
                    <strong className="text-[#13233A]">
                      {row.turnout_pct!.toFixed(2).replace(/\.00$/, '')}%
                    </strong>
                  </span>
                )}
                {row.total_candidates !== null && row.total_candidates > 0 && (
                  <span>
                    {row.total_candidates} {c.candidatesLabel}
                  </span>
                )}
              </div>
            )}

            {runner && (
              <div className="pt-1.5 border-t border-[#E5DFD3]/70 text-xs text-[#526176] tabular">
                {c.runnerUpLabel}: <strong className="text-[#13233A]">{runner}</strong>
                {row.runner_up_votes !== null && row.runner_up_votes > 0 && (
                  <span> ({row.runner_up_votes.toLocaleString('en-IN')})</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Source + SEC PDF */}
        <div className="pt-2.5 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[11px] text-[#526176] truncate max-w-[60%]">{row.source_name}</span>
          {row.source_url ? (
            <a
              href={row.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#C8501F] hover:underline shrink-0"
            >
              {c.officialPdf}
              <ExternalLink className="w-3 h-3" />
            </a>
          ) : (
            <Link
              to={`/state/${row.state_slug}`}
              className="font-bold text-[#13233A] hover:text-[#C8501F]"
            >
              {row.state_name} →
            </Link>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-12 pb-12">
      {/* 1. HERO BANNER */}
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/panchayat-chaupal.jpg"
            alt="Village Gram Panchayat chaupal meeting"
            className="w-full h-full object-cover object-right opacity-80"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(19,35,58,0.97) 0%, rgba(19,35,58,0.89) 55%, rgba(19,35,58,0.42) 100%)',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-300 flex items-center gap-2">
              <Link to="/" className="hover:text-white transition">
                {c.breadcrumbHome}
              </Link>
              <span>/</span>
              <span className="text-amber-300 font-semibold">{c.breadcrumbCurrent}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {highlights?.generatedAt || c.heroBadge}
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-4">
              <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-[1.1] tracking-tight">
                {c.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                {c.heroSub}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/seat/local-2026-rajasthan-bornari"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs sm:text-sm font-bold shadow-sm transition"
                >
                  <Award className="w-4 h-4" />
                  {c.bornadiBtn}
                </Link>
                <Link
                  to="/villages"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold backdrop-blur transition"
                >
                  <MapPin className="w-4 h-4" />
                  {c.villagesLink}
                </Link>
              </div>
            </div>

            {/* Live Highlight Metric Cards */}
            <div className="lg:col-span-5 grid sm:grid-cols-2 gap-3 tabular">
              <button
                type="button"
                onClick={() => handleStateTab('rajasthan')}
                className={`text-left rounded-2xl p-4 border backdrop-blur transition ${
                  activeState === 'rajasthan'
                    ? 'bg-white text-[#13233A] border-white shadow-lg'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
                  SEC Rajasthan
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold mt-1">
                  {(highlights?.rajasthan.totalSarpanchRecords ?? 11432).toLocaleString()}
                </div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    activeState === 'rajasthan' ? 'text-[#13233A]' : 'text-white'
                  }`}
                >
                  {c.rjStatLabel}
                </div>
                <div
                  className={`text-[11px] mt-1 ${
                    activeState === 'rajasthan' ? 'text-[#526176]' : 'text-slate-300'
                  }`}
                >
                  {c.rjStatSub}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleStateTab('telangana')}
                className={`text-left rounded-2xl p-4 border backdrop-blur transition ${
                  activeState === 'telangana'
                    ? 'bg-white text-[#13233A] border-white shadow-lg'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0E7A57]">
                  SEC Telangana
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold mt-1">
                  {(highlights?.telangana.totalSarpanchRecords ?? 12018).toLocaleString()}
                </div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    activeState === 'telangana' ? 'text-[#13233A]' : 'text-white'
                  }`}
                >
                  {c.tsStatLabel}
                </div>
                <div
                  className={`text-[11px] mt-1 ${
                    activeState === 'telangana' ? 'text-[#526176]' : 'text-slate-300'
                  }`}
                >
                  {c.tsStatSub}
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        {/* 2. STATE TABS */}
        <section className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handleStateTab('rajasthan')}
              className={`text-left rounded-2xl p-5 border-2 transition flex items-start justify-between gap-4 ${
                activeState === 'rajasthan'
                  ? 'bg-white border-[#C8501F] shadow-sm'
                  : 'bg-[#FAF8F4] border-[#E5DFD3] hover:border-[#13233A]/40'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-2xl font-semibold text-[#13233A]">
                    {c.tabRjTitle}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FDF0E9] text-[#C8501F] text-xs font-bold tabular">
                    {(highlights?.rajasthan.totalSarpanchRecords ?? 11432).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">{c.tabRjSub}</p>
              </div>
              <span
                className={`w-3 h-3 rounded-full mt-1.5 shrink-0 ${
                  activeState === 'rajasthan' ? 'bg-[#C8501F]' : 'bg-[#E5DFD3]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => handleStateTab('telangana')}
              className={`text-left rounded-2xl p-5 border-2 transition flex items-start justify-between gap-4 ${
                activeState === 'telangana'
                  ? 'bg-white border-[#0E7A57] shadow-sm'
                  : 'bg-[#FAF8F4] border-[#E5DFD3] hover:border-[#13233A]/40'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-editorial text-2xl font-semibold text-[#13233A]">
                    {c.tabTsTitle}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold tabular">
                    {(highlights?.telangana.totalSarpanchRecords ?? 12018).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">{c.tabTsSub}</p>
              </div>
              <span
                className={`w-3 h-3 rounded-full mt-1.5 shrink-0 ${
                  activeState === 'telangana' ? 'bg-[#0E7A57]' : 'bg-[#E5DFD3]'
                }`}
              />
            </button>
          </div>

          {/* Top Districts & Reservation Category Breakdown from highlights JSON */}
          {stateHighlights && (
            <div className="grid lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white border border-[#E5DFD3] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-sm text-[#13233A]">{c.topDistrictsHeading}</h2>
                  <span className="text-[11px] font-mono text-[#526176] tabular">
                    {stateHighlights.districtsCount} {c.districtsUnit}
                    {stateHighlights.unopposedCount
                      ? ` · ${stateHighlights.unopposedCount} ${c.unopposedUnit}`
                      : ''}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 tabular">
                  {stateHighlights.topDistricts.map((d) => {
                    const selected = district === d.district;
                    return (
                      <button
                        key={d.district}
                        type="button"
                        onClick={() => {
                          setDistrict(selected ? '' : d.district);
                          setBlock('');
                          setPage(1);
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 ${
                          selected
                            ? 'bg-[#13233A] text-white border-[#13233A]'
                            : 'bg-[#FAF8F4] text-[#13233A] border-[#E5DFD3] hover:border-[#C8501F]'
                        }`}
                      >
                        <span>{d.district}</span>
                        <span
                          className={`text-[10px] font-bold ${
                            selected ? 'text-amber-300' : 'text-[#526176]'
                          }`}
                        >
                          {d.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-[#E5DFD3] rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-sm text-[#13233A]">{c.categoriesHeading}</h2>
                  {category && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('');
                        setPage(1);
                      }}
                      className="text-[11px] font-bold text-[#C8501F] hover:underline"
                    >
                      {c.allCategories}
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 tabular">
                  {stateHighlights.categories.map((cat) => {
                    const selected = category === cat.category;
                    const widthPct = Math.max(8, Math.round((cat.count / maxCategoryCount) * 100));
                    return (
                      <button
                        key={cat.category}
                        type="button"
                        onClick={() => {
                          setCategory(selected ? '' : cat.category);
                          setPage(1);
                        }}
                        className={`text-left rounded-xl p-2 border transition ${
                          selected
                            ? 'border-[#C8501F] bg-[#FDF0E9]/60'
                            : 'border-[#E5DFD3] bg-[#FAF8F4] hover:border-[#13233A]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#13233A]">
                          <span className="truncate">{cat.category}</span>
                          <span>{cat.count.toLocaleString()}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#E5DFD3] mt-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0E7A57]"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. LIVE PAGINATED FILTERABLE DIRECTORY */}
        <section id="directory" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
                {activeState === 'rajasthan' ? 'SEC Rajasthan' : 'SEC Telangana'}
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
                {c.directoryTitle}
              </h2>
            </div>

            {(district || block || category || searchText) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-bold text-[#C8501F] hover:underline"
              >
                {c.resetFilters}
              </button>
            )}
          </div>

          {/* Filter Bar */}
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 grid md:grid-cols-12 gap-3.5 shadow-2xs">
            <label className="md:col-span-3 block space-y-1">
              <span className="text-xs font-bold text-[#13233A]">{c.districtLabel}</span>
              <select
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setBlock('');
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] focus:outline-none focus:border-[#C8501F]"
              >
                <option value="">{c.allDistricts}</option>
                {districtOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-3 block space-y-1">
              <span className="text-xs font-bold text-[#13233A]">
                {activeState === 'rajasthan' ? c.blockLabelRj : c.blockLabelTs}
              </span>
              <select
                value={block}
                disabled={!district || !(directory?.blocks && directory.blocks.length > 0)}
                onChange={(e) => {
                  setBlock(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] disabled:opacity-60 focus:outline-none focus:border-[#C8501F]"
              >
                <option value="">
                  {district ? c.allBlocks : c.selectDistrictFirst}
                </option>
                {(directory?.blocks ?? []).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-6 block space-y-1">
              <span className="text-xs font-bold text-[#13233A]">{c.searchFieldLabel}</span>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-[#526176] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={c.searchPlaceholder}
                  className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm text-[#13233A] placeholder:text-[#526176] focus:outline-none focus:border-[#C8501F]"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => setSearchText('')}
                    aria-label="Clear"
                    className="absolute right-2.5 p-1 rounded-lg text-[#526176] hover:bg-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </label>
          </div>

          {/* Offline Fallback View with Static Samples */}
          {apiOffline && stateHighlights && (
            <div className="space-y-6">
              <div className="bg-[#FEF3C7]/65 border border-[#B45309]/30 rounded-2xl p-5 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-sm text-[#13233A]">{c.offlineTitle}</div>
                  <p className="text-xs sm:text-sm text-[#526176]">{c.offlineDesc}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-editorial text-xl font-semibold text-[#13233A]">
                  {c.verifiedSamplesTitle} — {activeState === 'rajasthan' ? c.tabRjTitle : c.tabTsTitle}
                </h3>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {stateHighlights.samples.map((s, idx) => (
                    <article
                      key={`${s.panchayat}-${idx}`}
                      className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-2xs"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getCategoryStyle(
                              s.category
                            )}`}
                          >
                            {s.category}
                          </span>
                          <span className="text-[11px] font-mono text-[#526176]">{s.state}</span>
                        </div>
                        <div>
                          <h4 className="font-editorial text-xl font-semibold text-[#13233A]">
                            {s.panchayat}
                          </h4>
                          <p className="text-xs text-[#526176]">
                            {s.block} · <strong className="text-[#13233A]">{s.district}</strong>
                          </p>
                        </div>
                        <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-[#13233A]">{s.winner}</span>
                            {s.party && (
                              <span className="px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-[10px] font-bold text-[#526176]">
                                {s.party}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#526176] tabular">
                            {s.votes && (
                              <span>
                                {c.votesLabel}: <strong className="text-[#13233A]">{s.votes}</strong>
                              </span>
                            )}
                            {s.margin !== undefined && (
                              <span className="font-bold text-[#0E7A57]">
                                +{s.margin.toLocaleString('en-IN')} {c.marginLabel}
                              </span>
                            )}
                            {s.turnout && (
                              <span>
                                {c.turnoutLabel}: {s.turnout}%
                              </span>
                            )}
                          </div>
                          {s.runnerUp && (
                            <div className="text-xs text-[#526176]">
                              {c.runnerUpLabel}: <strong className="text-[#13233A]">{s.runnerUp}</strong>
                            </div>
                          )}
                        </div>
                      </div>
                      {s.sourceUrl && (
                        <div className="pt-2 border-t border-[#E5DFD3] flex justify-end">
                          <a
                            href={s.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#C8501F] hover:underline"
                          >
                            {c.officialPdf}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Live Directory Pagination & Grid */}
          {!apiOffline && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4EFE6]/70 border border-[#E5DFD3] rounded-xl px-4 py-2.5 text-xs tabular">
                <div className="font-semibold text-[#13233A] flex items-center gap-2">
                  {loadingDir && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8501F]" />}
                  <span>{c.showingRange(startIdx, endIdx, totalRows)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loadingDir}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#13233A] transition"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    {c.prevPage}
                  </button>
                  <span className="font-mono font-bold text-[#526176] px-1">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages || loadingDir}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#13233A] transition"
                  >
                    {c.nextPage}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {directory && directory.rows.length > 0 ? (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {directory.rows.map(renderResultCard)}
                </div>
              ) : (
                !loadingDir && (
                  <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-2">
                    <div className="font-bold text-base text-[#13233A]">{c.noMatches}</div>
                    <p className="text-xs sm:text-sm text-[#526176]">{c.clearSearchHint}</p>
                  </div>
                )
              )}

              {/* Bottom Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2 tabular text-xs">
                  <button
                    type="button"
                    disabled={page <= 1 || loadingDir}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#C8501F] transition"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {c.prevPage}
                  </button>
                  <span className="font-mono font-bold text-[#526176]">
                    {c.pageOf(page, totalPages)}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages || loadingDir}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#C8501F] transition"
                  >
                    {c.nextPage}
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4. SARPANCH & LOCAL POLL CIVIC GUIDES */}
        <section id="guides" className="space-y-6 pt-4 border-t border-[#E5DFD3]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{c.guidesEyebrow}</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-[#13233A]">
              {c.guidesTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#526176] max-w-2xl leading-relaxed">
              {c.guidesSub}
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-5">
            {/* Guide 1: Eligibility & Nomination */}
            <article className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-xl font-semibold text-[#13233A]">
                {c.guide1Title}
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-[#526176] leading-relaxed">
                {c.guide1Points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0E7A57] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* Guide 2: Gram Sabha, Reservation Rotation & Symbols */}
            <article className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#E6F4EE] text-[#0E7A57] flex items-center justify-center">
                <Scale className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-xl font-semibold text-[#13233A]">
                {c.guide2Title}
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-[#526176] leading-relaxed">
                {c.guide2Points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0E7A57] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>

            {/* Guide 3: Ward Panch vs Sarpanch vs Pradhan / Zila Pramukh */}
            <article className="bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#1E3352] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-editorial text-xl font-semibold text-[#13233A]">
                {c.guide3Title}
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-[#526176] leading-relaxed">
                {c.guide3Points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <ArrowRight className="w-4 h-4 text-[#C8501F] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          {/* Election Calendar & Official SEC Portals Notice */}
          <div className="bg-[#13233A] text-white rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-200 text-xs font-bold">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{c.calendarTitle}</span>
                </div>
                <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-white">
                  {c.calendarNotice}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {c.calendarDesc}
                </p>
              </div>
              <Link
                to="/methodology"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition shrink-0"
              >
                {c.sourcesMethodBtn}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {SEC_PORTALS.map((portal) => (
                <a
                  key={portal.url}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl bg-white/8 hover:bg-white/14 border border-white/15 p-4 flex flex-col justify-between gap-2 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white">{portal.name}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  </div>
                  <span className="text-[11px] text-slate-300">{portal.desc}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
