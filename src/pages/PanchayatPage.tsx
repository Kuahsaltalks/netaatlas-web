import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Info,
  Loader2,
  MapPin,
  Scale,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { apiHealth, apiLocalDirectory, ApiLocalResult, LocalBrowseResponse } from '../services/api';
import {
  loadLocalHighlights,
  LocalHighlightsSnapshot,
  LocalSampleRecord,
  LocalStateHighlights,
  safeHttpUrl,
} from '../services/dataLoader';
import { useApp } from '../context/AppContext';
import { partyShort } from '../data/party';
import { categoryName, districtName } from '../data/localNamesHi';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';

type StateTab = 'rajasthan' | 'telangana';

type ExtendedLocalSample = LocalSampleRecord & {
  unopposed?: number | boolean;
  year?: string;
};

const PAGE_LIMIT = 24;

const COPY = {
  en: {
    breadcrumbHome: 'Home',
    breadcrumbCurrent: 'Panchayat & Sarpanch Results',
    heroImgAlt: 'Village Gram Panchayat chaupal meeting',
    heroBadge: 'SEC Verified Grassroots Results Hub',
    heroTitle: 'Sarpanch, Gram Panchayat & Local Body Results',
    heroSub:
      'Browse official State Election Commission (SEC) Gram Panchayat Sarpanch winners across Rajasthan and Telangana — with reservation categories, winning margins, turnout, and official nomination PDFs.',
    bornadiBtn: 'Bornadi SEC Verified Preset →',
    villagesLink: 'Village & Pincode Lookup →',
    secRjLabel: 'SEC Rajasthan',
    secTsLabel: 'SEC Telangana',
    rjStatLabel: 'Rajasthan Sarpanch Winners',
    rjStatSub: (districts: number) =>
      `${districts.toLocaleString('en-IN')} Districts · Votes, Margin & SEC PDFs`,
    tsStatLabel: 'Telangana Sarpanch Winners',
    tsStatSub: (districts: number) =>
      `${districts.toLocaleString('en-IN')} Districts · Reservation Categories`,
    tabRjTitle: 'Rajasthan',
    tabRjSub: (total: number) =>
      `${total.toLocaleString('en-IN')} SEC Rajasthan Official Records (Votes, Margin & Nomination PDFs)`,
    tabTsTitle: 'Telangana',
    tabTsSub: (total: number) =>
      `${total.toLocaleString('en-IN')} SEC Telangana Sarpanch Winners (Reservation Categories)`,
    directoryTitle: 'Live Sarpanch Results Directory',
    staticDirectoryTitle: 'Verified Sample Directory',
    loadingDirectory: 'Loading verified Sarpanch directory...',
    districtLabel: 'District',
    allDistricts: 'All Districts',
    blockLabelRj: 'Panchayat Samiti / Block',
    blockLabelTs: 'Mandal',
    allBlocks: 'All Blocks / Mandals',
    selectDistrictFirst: 'Select a district first',
    searchFieldLabel: 'Gram Panchayat / Sarpanch Name',
    searchPlaceholder: 'Search Gram Panchayat, Sarpanch winner, block, or district...',
    clearBtn: 'Clear',
    typeTwoCharsHint: 'Type at least 2 characters to search all records.',
    resetFilters: 'Reset Filters',
    allCategories: 'All Categories',
    topDistrictsHeading: 'Top Districts by Gram Panchayats',
    districtsUnit: 'Districts',
    unopposedUnit: 'unopposed',
    categoriesHeading: 'Reservation Category Breakdown',
    generalCategory: 'General',
    unopposedBadge: 'Elected Unopposed',
    unopposedNote: 'Elected unopposed — no polling required',
    tiedBadge: 'Tied votes',
    noTalliesNote: '2019 SEC roll — vote tallies not published',
    winnerLabel: 'Sarpanch Winner',
    runnerUpLabel: 'Runner-up',
    marginLabel: 'Margin',
    votesLabel: 'Votes',
    turnoutLabel: 'Turnout',
    electorsLabel: 'Electors',
    candidatesLabel: 'Candidates',
    officialPdf: 'Official result (PDF) →',
    prevPage: 'Prev',
    nextPage: 'Next',
    showingRange: (start: number, end: number, total: number) =>
      `Showing ${start.toLocaleString('en-IN')}–${end.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} records`,
    showingHighlightsRange: (start: number, end: number, total: number) =>
      `Showing ${start.toLocaleString('en-IN')}–${end.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} verified highlights`,
    showingHighlightsZero: 'Showing 0 verified highlights',
    pageOf: (page: number, totalPages: number) =>
      `Page ${page.toLocaleString('en-IN')} of ${totalPages.toLocaleString('en-IN')}`,
    noMatches: 'No Sarpanch records match your current filters.',
    noStaticMatches: 'No verified highlight samples match this filter combination in the static snapshot.',
    clearSearchHint: 'Try clearing the search box or switching District / Category filters.',
    staticNoticeTitle: 'Static Snapshot Mode — Verified Sample Sarpanch Records',
    staticNoticeDesc: (total: number) =>
      `Showing verified Top Districts, all district names, Reservation Category breakdowns, and filterable SEC sample Sarpanch winners. Full paginated search across all ${total.toLocaleString('en-IN')}+ Gram Panchayat rows runs with the local SQLite API.`,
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
    secPortals: [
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
    ],
    seeDistrictFunnel: (dist: string) => `See ${dist} Villages, MLA & MP`,
    funnelGuideEn:
      'Explore SEC-verified Sarpanch winners by district & category, then tap any card button to inspect that district’s villages, MLA & MP.',
    funnelGuideHi:
      'जिला व आरक्षण श्रेणी के अनुसार सरपंच विजेता देखें, और फिर कार्ड पर क्लिक करके उस जिले के गाँव, विधायक व सांसद जानें।',
  },
  hi: {
    breadcrumbHome: 'होम',
    breadcrumbCurrent: 'पंचायत और सरपंच परिणाम',
    heroImgAlt: 'ग्राम पंचायत चौपाल बैठक का दृश्य',
    heroBadge: 'SEC सत्यापित जमीनी चुनाव परिणाम हब',
    heroTitle: 'सरपंच, ग्राम पंचायत और स्थानीय निकाय चुनाव परिणाम',
    heroSub:
      'राजस्थान और तेलंगाना के राज्य निर्वाचन आयोग (SEC) के आधिकारिक ग्राम पंचायत सरपंच विजेताओं के रिकॉर्ड देखें — आरक्षण श्रेणी, जीत का अंतर, मतदान प्रतिशत और आधिकारिक नामांकन PDF के साथ।',
    bornadiBtn: 'बोरनाडी SEC सत्यापित उदाहरण →',
    villagesLink: 'गाँव और पिनकोड खोजें →',
    secRjLabel: 'SEC राजस्थान',
    secTsLabel: 'SEC तेलंगाना',
    rjStatLabel: 'राजस्थान सरपंच विजेता',
    rjStatSub: (districts: number) =>
      `${districts.toLocaleString('en-IN')} जिले · वोट, अंतर व SEC PDF लिंक`,
    tsStatLabel: 'तेलंगाना सरपंच विजेता',
    tsStatSub: (districts: number) =>
      `${districts.toLocaleString('en-IN')} जिले · आरक्षण श्रेणियाँ`,
    tabRjTitle: 'राजस्थान',
    tabRjSub: (total: number) =>
      `${total.toLocaleString('en-IN')} SEC राजस्थान आधिकारिक रिकॉर्ड (वोट, अंतर और नामांकन PDF)`,
    tabTsTitle: 'तेलंगाना',
    tabTsSub: (total: number) =>
      `${total.toLocaleString('en-IN')} SEC तेलंगाना सरपंच विजेता (आरक्षण श्रेणियाँ)`,
    directoryTitle: 'लाइव सरपंच परिणाम निर्देशिका',
    staticDirectoryTitle: 'सत्यापित सरपंच उदाहरण निर्देशिका',
    loadingDirectory: 'सत्यापित सरपंच निर्देशिका लोड हो रही है...',
    districtLabel: 'जिला',
    allDistricts: 'सभी जिले',
    blockLabelRj: 'पंचायत समिति / ब्लॉक',
    blockLabelTs: 'मंडल',
    allBlocks: 'सभी ब्लॉक / मंडल',
    selectDistrictFirst: 'पहले जिला चुनें',
    searchFieldLabel: 'ग्राम पंचायत / सरपंच का नाम',
    searchPlaceholder: 'ग्राम पंचायत, सरपंच विजेता, ब्लॉक या जिले का नाम लिखें...',
    clearBtn: 'साफ़ करें',
    typeTwoCharsHint: 'सभी रिकॉर्ड खोजने के लिए कम से कम 2 अक्षर लिखें।',
    resetFilters: 'फ़िल्टर रीसेट करें',
    allCategories: 'सभी श्रेणियाँ',
    topDistrictsHeading: 'ग्राम पंचायतों के अनुसार प्रमुख जिले',
    districtsUnit: 'जिले',
    unopposedUnit: 'निर्विरोध',
    categoriesHeading: 'आरक्षण श्रेणी विभाजन',
    generalCategory: 'सामान्य',
    unopposedBadge: 'निर्विरोध निर्वाचित',
    unopposedNote: 'निर्विरोध निर्वाचन — मतदान की आवश्यकता नहीं रही',
    tiedBadge: 'बराबरी पर',
    noTalliesNote: '2019 SEC सूची — मत संख्या प्रकाशित नहीं',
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
      `${total.toLocaleString('en-IN')} में से ${start.toLocaleString('en-IN')}–${end.toLocaleString('en-IN')} रिकॉर्ड दिखाए जा रहे हैं`,
    showingHighlightsRange: (start: number, end: number, total: number) =>
      `${total.toLocaleString('en-IN')} सत्यापित उदाहरणों में से ${start.toLocaleString('en-IN')}–${end.toLocaleString('en-IN')} दिखाए जा रहे हैं`,
    showingHighlightsZero: '0 सत्यापित उदाहरण दिखाए जा रहे हैं',
    pageOf: (page: number, totalPages: number) =>
      `पृष्ठ ${page.toLocaleString('en-IN')} / ${totalPages.toLocaleString('en-IN')}`,
    noMatches: 'मौजूदा फ़िल्टर के लिए कोई सरपंच रिकॉर्ड नहीं मिला।',
    noStaticMatches: 'स्टैटिक स्नैपशॉट के इस फ़िल्टर संयोजन से कोई सत्यापित उदाहरण मेल नहीं खाता।',
    clearSearchHint: 'सर्च बॉक्स साफ़ करें या जिला / श्रेणी फ़िल्टर बदलकर देखें।',
    staticNoticeTitle: 'स्टैटिक स्नैपशॉट मोड — सत्यापित सरपंच उदाहरण',
    staticNoticeDesc: (total: number) =>
      `नीचे प्रमुख जिले, सभी जिलों की सूची, आरक्षण श्रेणी विभाजन और फ़िल्टर करने योग्य सत्यापित सरपंच उदाहरण दिखाए जा रहे हैं। सभी ${total.toLocaleString('en-IN')}+ ग्राम पंचायत रिकॉर्ड की पूर्ण पेजिनेटेड खोज स्थानीय SQLite API से जुड़ने पर उपलब्ध होती है।`,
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
    secPortals: [
      {
        name: 'SEC राजस्थान',
        url: 'https://sec.rajasthan.gov.in',
        desc: 'राज्य निर्वाचन आयोग, राजस्थान',
      },
      {
        name: 'SEC तेलंगाना',
        url: 'https://tsec.gov.in',
        desc: 'तेलंगाना राज्य निर्वाचन आयोग',
      },
      {
        name: 'ई-ग्रामस्वराज (MoPR)',
        url: 'https://egramswaraj.gov.in',
        desc: 'पंचायती राज मंत्रालय कार्य व ऑडिट पोर्टल',
      },
      {
        name: 'LGD भारत',
        url: 'https://lgdirectory.gov.in',
        desc: 'लोकल गवर्नमेंट डायरेक्टरी कोड',
      },
    ],
    seeDistrictFunnel: (dist: string) => `${dist} के गाँव, विधायक व सांसद देखें`,
    funnelGuideEn:
      'Explore SEC-verified Sarpanch winners by district & category, then tap any card button to inspect that district’s villages, MLA & MP.',
    funnelGuideHi:
      'जिला व आरक्षण श्रेणी के अनुसार सरपंच विजेता देखें, और फिर कार्ड पर क्लिक करके उस जिले के गाँव, विधायक व सांसद जानें।',
  },
} as const;

function cleanText(val: string | null | undefined): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  const low = trimmed.toLowerCase();
  if (low === 'nan' || low === 'none' || low === 'null' || low === 'n/a' || low === 'undefined' || low === '—' || low === '-') {
    return '';
  }
  return trimmed;
}

function cleanRunnerUp(name: string | null | undefined, unopposed: number): string {
  if (unopposed === 1) return '';
  return cleanText(name);
}

function formatTurnoutValue(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') {
    if (!Number.isFinite(val) || val <= 0) return '';
    return `${val.toFixed(2).replace(/\.00$/, '')}%`;
  }
  const trimmed = cleanText(String(val).replace(/%+$/, ''));
  if (!trimmed) return '';
  const num = Number(trimmed.replace(/,/g, ''));
  if (Number.isFinite(num) && num <= 0) return '';
  return `${trimmed}%`;
}

function localizeGeneratedAt(raw: string | undefined, lang: 'en' | 'hi', fallback: string): string {
  if (!raw) return fallback;
  if (lang === 'hi') {
    return raw.replace(/^Verified\s+/i, 'सत्यापित ');
  }
  return raw;
}

function localizeStateName(name: string, lang: 'en' | 'hi'): string {
  if (lang !== 'hi') return name;
  const low = name.trim().toLowerCase();
  if (low === 'rajasthan') return 'राजस्थान';
  if (low === 'telangana') return 'तेलंगाना';
  return name;
}

function getCategoryStyle(category: string): string {
  const cat = (category || '').toUpperCase();
  if (cat.includes('WOMAN') || cat.includes('(W)')) {
    return 'bg-[#FDF0E9] text-[#A63E14] border-[#C8501F]/25';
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
  const [searchParams, setSearchParams] = useSearchParams();

  const paramStateRaw = (searchParams.get('state') || '').trim().toLowerCase();
  const paramState: StateTab = paramStateRaw === 'telangana' ? 'telangana' : 'rajasthan';
  const paramQ = (searchParams.get('q') || '').trim();
  const paramDistrict = (searchParams.get('district') || '').trim();

  const [highlights, setHighlights] = useState<LocalHighlightsSnapshot | null>(null);
  const [activeState, setActiveState] = useState<StateTab>(() => paramState);

  // Directory filters & pagination
  const [district, setDistrict] = useState(() => paramDistrict);
  const [block, setBlock] = useState('');
  const [category, setCategory] = useState('');
  const [searchText, setSearchText] = useState(() => paramQ);
  const [debouncedQ, setDebouncedQ] = useState(() => paramQ);
  const [page, setPage] = useState(1);

  const [directory, setDirectory] = useState<LocalBrowseResponse | null>(null);
  const [loadingDir, setLoadingDir] = useState(true);
  const [isLiveApi, setIsLiveApi] = useState<boolean | null>(null);
  const reqRef = useRef(0);
  const prevParamsRef = useRef({ state: paramStateRaw, q: paramQ, district: paramDistrict });

  const apiOffline = isLiveApi === false;

  useEffect(() => {
    loadLocalHighlights().then(setHighlights).catch(() => {});
  }, []);

  // React to URL query param changes (?state=, ?q=, ?district=)
  useEffect(() => {
    const prev = prevParamsRef.current;
    if (prev.state === paramStateRaw && prev.q === paramQ && prev.district === paramDistrict) {
      return;
    }
    prevParamsRef.current = { state: paramStateRaw, q: paramQ, district: paramDistrict };

    if (paramStateRaw !== prev.state) {
      setActiveState(paramState);
      setDistrict(paramDistrict);
      setBlock('');
      setCategory('');
      setSearchText(paramQ);
      setDebouncedQ(paramQ);
      setPage(1);
      setDirectory(null);
      if (isLiveApi !== false) setLoadingDir(true);
      return;
    }

    if (paramQ !== prev.q) {
      setSearchText(paramQ);
      setDebouncedQ(paramQ);
      setPage(1);
    }
    if (paramDistrict !== prev.district) {
      setDistrict(paramDistrict);
      setBlock('');
      setPage(1);
    }
  }, [paramStateRaw, paramState, paramQ, paramDistrict, isLiveApi]);

  // Debounce search text cleanly without nested state-updater side effects
  useEffect(() => {
    const t = setTimeout(() => {
      const next = searchText.trim();
      if (next !== debouncedQ) {
        setDebouncedQ(next);
        setPage(1);
      }
    }, 240);
    return () => clearTimeout(t);
  }, [searchText, debouncedQ]);

  // Fetch paginated SQLite directory (or detect static snapshot mode)
  useEffect(() => {
    if (isLiveApi === false) {
      setLoadingDir(false);
      return;
    }

    let cancelled = false;
    const reqId = ++reqRef.current;
    setLoadingDir(true);

    (async () => {
      try {
        const health = await apiHealth();
        if (cancelled || reqRef.current !== reqId) return;
        if (!health || !health.ok) {
          setDirectory(null);
          setIsLiveApi(false);
          setLoadingDir(false);
          return;
        }
        setIsLiveApi(true);
        const res = await apiLocalDirectory(activeState, {
          district: district || undefined,
          block: block || undefined,
          category: category || undefined,
          q: debouncedQ.length >= 2 ? debouncedQ : undefined,
          page,
          limit: PAGE_LIMIT,
        });
        if (cancelled || reqRef.current !== reqId) return;
        setDirectory(res);
      } catch {
        if (cancelled || reqRef.current !== reqId) return;
        setDirectory(null);
        setIsLiveApi(false);
      } finally {
        if (!cancelled && reqRef.current === reqId) setLoadingDir(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLiveApi, activeState, district, block, category, debouncedQ, page]);

  const handleStateTab = (tab: StateTab) => {
    if (tab === activeState) return;
    setActiveState(tab);
    setDistrict('');
    setBlock('');
    setCategory('');
    setSearchText('');
    setDebouncedQ('');
    setPage(1);
    setDirectory(null);
    if (isLiveApi !== false) setLoadingDir(true);
    if (searchParams.toString()) {
      prevParamsRef.current = { state: tab, q: '', district: '' };
      setSearchParams({ state: tab }, { replace: true });
    }
  };

  const resetAllFilters = () => {
    setDistrict('');
    setBlock('');
    setCategory('');
    setSearchText('');
    setDebouncedQ('');
    setPage(1);
    if (searchParams.get('q') || searchParams.get('district')) {
      const next: Record<string, string> = {};
      if (searchParams.get('state')) next.state = activeState;
      prevParamsRef.current = {
        state: next.state || '',
        q: '',
        district: '',
      };
      setSearchParams(next, { replace: true });
    }
  };

  const clearSearchInput = () => {
    setSearchText('');
    setDebouncedQ('');
    setPage(1);
  };

  const stateHighlights: LocalStateHighlights | null = highlights ? highlights[activeState] : null;

  const rjTotalRecords = highlights?.rajasthan.totalSarpanchRecords ?? 11432;
  const tsTotalRecords = highlights?.telangana.totalSarpanchRecords ?? 12018;
  const rjDistrictsCount = highlights?.rajasthan.districtsCount ?? 33;
  const tsDistrictsCount = highlights?.telangana.districtsCount ?? 30;

  // District options: full SQLite list when live; union of allDistricts + topDistricts + samples in static mode
  const districtOptions =
    !apiOffline && directory?.districts && directory.districts.length > 0
      ? directory.districts
      : stateHighlights
        ? Array.from(
            new Set([
              ...(stateHighlights.allDistricts || []),
              ...stateHighlights.topDistricts.map((d) => d.district),
              ...stateHighlights.samples.map((s) => s.district),
            ])
          )
            .filter(Boolean)
            .sort((a, b) => a.localeCompare(b))
        : [];

  // Block / Mandal options: SQLite list when live; derived from samples for selected district in static mode
  const blockOptions =
    !apiOffline && directory?.blocks && directory.blocks.length > 0
      ? directory.blocks
      : apiOffline && district && stateHighlights
        ? Array.from(
            new Set(
              stateHighlights.samples
                .filter((s) => s.district.trim().toLowerCase() === district.trim().toLowerCase())
                .map((s) => s.block)
                .filter(Boolean)
            )
          ).sort((a, b) => a.localeCompare(b))
        : [];

  // Client-side filtering & pagination for static snapshot mode
  const filteredStaticSamples: ExtendedLocalSample[] =
    apiOffline && stateHighlights
      ? (stateHighlights.samples as ExtendedLocalSample[]).filter((s) => {
          if (district && s.district.trim().toLowerCase() !== district.trim().toLowerCase()) {
            return false;
          }
          if (block && s.block.trim().toLowerCase() !== block.trim().toLowerCase()) {
            return false;
          }
          if (category && s.category.trim().toLowerCase() !== category.trim().toLowerCase()) {
            return false;
          }
          const q = searchText.trim().toLowerCase();
          if (q) {
            const terms = q === 'bornari' ? ['bornari', 'bornadi'] : [q];
            const hay = [s.panchayat, s.winner, s.block, s.district, s.runnerUp || '']
              .join(' ')
              .toLowerCase();
            if (!terms.some((t) => hay.includes(t))) return false;
          }
          return true;
        })
      : [];

  const staticTotalRows = filteredStaticSamples.length;
  const staticTotalPages = Math.max(1, Math.ceil(staticTotalRows / PAGE_LIMIT));
  const safeStaticPage = Math.min(page, staticTotalPages);
  const staticStartIdx = staticTotalRows === 0 ? 0 : (safeStaticPage - 1) * PAGE_LIMIT + 1;
  const staticEndIdx = Math.min(staticTotalRows, safeStaticPage * PAGE_LIMIT);
  const pagedStaticSamples = filteredStaticSamples.slice(
    (safeStaticPage - 1) * PAGE_LIMIT,
    safeStaticPage * PAGE_LIMIT
  );

  // Live directory pagination numbers
  const totalRows = directory?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_LIMIT));
  const startIdx = totalRows === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endIdx = Math.min(totalRows, page * PAGE_LIMIT);

  const maxCategoryCount =
    stateHighlights?.categories.reduce((acc, item) => Math.max(acc, item.count), 1) ?? 1;

  const renderResultCard = (row: ApiLocalResult) => {
    const runner = cleanRunnerUp(row.runner_up_name, row.unopposed);
    const hasWinnerVotes =
      row.unopposed !== 1 &&
      typeof row.winner_votes === 'number' &&
      Number.isFinite(row.winner_votes) &&
      row.winner_votes > 0;
    const hasMargin =
      row.unopposed !== 1 &&
      typeof row.margin === 'number' &&
      Number.isFinite(row.margin) &&
      row.margin > 0;
    const isTied =
      row.unopposed !== 1 &&
      typeof row.margin === 'number' &&
      Number.isFinite(row.margin) &&
      row.margin === 0;
    const turnoutStr = row.unopposed !== 1 ? formatTurnoutValue(row.turnout_pct) : '';
    const hasCandidates =
      row.unopposed !== 1 &&
      typeof row.total_candidates === 'number' &&
      Number.isFinite(row.total_candidates) &&
      row.total_candidates > 0;
    const hasAnyNonUnopposedStat =
      hasWinnerVotes || hasMargin || isTied || Boolean(turnoutStr) || hasCandidates || Boolean(runner);
    const verifiedPdfUrl = safeHttpUrl(row.source_url);

    return (
      <article
        key={row.id}
        className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A]/35 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs transition"
      >
        <div className="space-y-3 min-w-0">
          {/* Category + Year + Unopposed */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${getCategoryStyle(
                row.category
              )}`}
            >
              {categoryName(cleanText(row.category), lang) || c.generalCategory}
            </span>
            <div className="flex items-center gap-1.5">
              {row.unopposed === 1 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  {c.unopposedBadge}
                </span>
              )}
              <span className="text-xs font-mono text-[#526176]">{row.year}</span>
            </div>
          </div>

          {/* GP Title + Location */}
          <div className="min-w-0">
            <h3 className="font-editorial text-xl font-semibold text-[#13233A] leading-snug break-words">
              {row.panchayat}
            </h3>
            <p className="text-xs text-[#526176] mt-0.5 break-words">
              {row.block} · <strong className="text-[#13233A]">{districtName(row.district, lang)}</strong>
            </p>
          </div>

          {/* Winner Highlight Box */}
          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold uppercase tracking-wider text-[#526176]">
                  {c.winnerLabel}
                </div>
                <div className="text-sm font-extrabold text-[#13233A] break-words">
                  {row.winner_name}
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-xs font-bold text-[#526176] shrink-0">
                {row.party || 'IND'}
              </span>
            </div>

            {row.unopposed === 1 ? (
              <div className="text-xs text-[#0E7A57] font-semibold flex flex-wrap items-center gap-x-3 gap-y-1 tabular">
                <span>{c.unopposedNote}</span>
                {typeof row.electors === 'number' && Number.isFinite(row.electors) && row.electors > 0 && (
                  <span className="text-[#526176] font-normal">
                    {c.electorsLabel}: {row.electors.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
            ) : hasAnyNonUnopposedStat ? (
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
                {isTied && <span className="font-bold text-[#B45309]">{c.tiedBadge}</span>}
                {turnoutStr && (
                  <span>
                    {c.turnoutLabel}: <strong className="text-[#13233A]">{turnoutStr}</strong>
                  </span>
                )}
                {hasCandidates && (
                  <span>
                    {row.total_candidates!.toLocaleString('en-IN')} {c.candidatesLabel}
                  </span>
                )}
              </div>
            ) : (
              <div className="text-xs text-[#526176]">{c.noTalliesNote}</div>
            )}

            {runner && (
              <div className="pt-1.5 border-t border-[#E5DFD3]/70 text-xs text-[#526176] tabular break-words">
                {c.runnerUpLabel}: <strong className="text-[#13233A]">{runner}</strong>
                {typeof row.runner_up_votes === 'number' &&
                  Number.isFinite(row.runner_up_votes) &&
                  row.runner_up_votes > 0 && (
                    <span> ({row.runner_up_votes.toLocaleString('en-IN')})</span>
                  )}
              </div>
            )}
          </div>
        </div>

        {/* Source + SEC PDF + District Villages/MLA/MP Deep Funnel */}
        <div className="space-y-2.5 pt-1">
          {row.district && (
            <Link
              to={`/villages?state=${row.state_slug || activeState}&q=${encodeURIComponent(row.district)}`}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#FDF0E9] border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-bold text-[#13233A] hover:text-[#A63E14] flex items-center justify-between gap-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
            >
              <span className="truncate">{c.seeDistrictFunnel(districtName(row.district, lang))}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          )}
          <div className="pt-2.5 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-xs text-[#526176] truncate max-w-[60%]">{row.source_name}</span>
            {verifiedPdfUrl ? (
              <a
                href={verifiedPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 min-h-[44px] font-bold text-[#A63E14] hover:underline shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
              >
                {c.officialPdf}
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <Link
                to={`/state/${row.state_slug}`}
                className="font-bold text-[#13233A] hover:text-[#C8501F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
              >
                {localizeStateName(row.state_name, lang)} →
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  };

  const renderStaticSampleCard = (s: ExtendedLocalSample, idx: number) => {
    const isUnopposed = s.unopposed === 1 || s.unopposed === true;
    const runner = cleanRunnerUp(s.runnerUp, isUnopposed ? 1 : 0);
    const votesStr = cleanText(s.votes);
    const hasMargin =
      !isUnopposed && typeof s.margin === 'number' && Number.isFinite(s.margin) && s.margin > 0;
    const isTied =
      !isUnopposed && typeof s.margin === 'number' && Number.isFinite(s.margin) && s.margin === 0;
    const turnoutStr = !isUnopposed ? formatTurnoutValue(s.turnout) : '';
    const hasAnyStat = Boolean(votesStr) || hasMargin || isTied || Boolean(turnoutStr) || Boolean(runner);
    const verifiedPdfUrl = safeHttpUrl(s.sourceUrl);
    const stateSlug = (s.state || '').trim().toLowerCase() === 'telangana' ? 'telangana' : 'rajasthan';

    return (
      <article
        key={`${s.district}-${s.panchayat}-${idx}`}
        className="min-w-0 bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-2xs"
      >
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${getCategoryStyle(
                s.category
              )}`}
            >
              {categoryName(cleanText(s.category), lang) || c.generalCategory}
            </span>
            <div className="flex items-center gap-1.5">
              {isUnopposed && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold">
                  <CheckCircle2 className="w-3 h-3" />
                  {c.unopposedBadge}
                </span>
              )}
              <span className="text-xs font-mono text-[#526176]">
                {localizeStateName(s.state, lang)}
                {s.year ? ` · ${s.year}` : ''}
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <h4 className="font-editorial text-xl font-semibold text-[#13233A] break-words">
              {s.panchayat}
            </h4>
            <p className="text-xs text-[#526176] break-words">
              {s.block} · <strong className="text-[#13233A]">{districtName(s.district, lang)}</strong>
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-[#13233A] break-words">{s.winner}</span>
              {s.party && (
                <span className="px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-xs font-bold text-[#526176] shrink-0">
                  {partyShort(s.party, lang)}
                </span>
              )}
            </div>

            {isUnopposed ? (
              <div className="text-xs text-[#0E7A57] font-semibold">{c.unopposedNote}</div>
            ) : hasAnyStat ? (
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#526176] tabular">
                {votesStr && (
                  <span>
                    {c.votesLabel}: <strong className="text-[#13233A]">{votesStr}</strong>
                  </span>
                )}
                {hasMargin && (
                  <span className="font-bold text-[#0E7A57]">
                    +{s.margin!.toLocaleString('en-IN')} {c.marginLabel}
                  </span>
                )}
                {isTied && <span className="font-bold text-[#B45309]">{c.tiedBadge}</span>}
                {turnoutStr && (
                  <span>
                    {c.turnoutLabel}: <strong className="text-[#13233A]">{turnoutStr}</strong>
                  </span>
                )}
              </div>
            ) : (
              <div className="text-xs text-[#526176]">{c.noTalliesNote}</div>
            )}

            {runner && (
              <div className="text-xs text-[#526176] break-words">
                {c.runnerUpLabel}: <strong className="text-[#13233A]">{runner}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          {s.district && (
            <Link
              to={`/villages?state=${stateSlug}&q=${encodeURIComponent(s.district)}`}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#FDF0E9] border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-bold text-[#13233A] hover:text-[#A63E14] flex items-center justify-between gap-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
            >
              <span className="truncate">{c.seeDistrictFunnel(districtName(s.district, lang))}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          )}
          <div className="pt-2 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-xs text-[#526176]">
              {stateSlug === 'rajasthan' ? c.secRjLabel : c.secTsLabel}
            </span>
            {verifiedPdfUrl ? (
              <a
                href={verifiedPdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 min-h-[44px] text-xs font-bold text-[#A63E14] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
              >
                {c.officialPdf}
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <Link
                to={`/state/${stateSlug}`}
                className="font-bold text-[#13233A] hover:text-[#C8501F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
              >
                {localizeStateName(s.state, lang)} →
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  };

  const activeStateNameEn = activeState === 'telangana' ? 'Telangana' : 'Rajasthan';
  const activeStateNameHi = activeState === 'telangana' ? 'तेलंगाना' : 'राजस्थान';

  const panchayatNextStepCards: FunnelDestinationCard[] = [
    {
      badgeEn: 'VILLAGES, GPs & PINCODES',
      badgeHi: 'गाँव, ग्राम पंचायत व पिनकोड',
      titleEn: `Search ${activeStateNameEn} Villages, MLA & MP`,
      titleHi: `${activeStateNameHi} के गाँव, विधायक व सांसद खोजें`,
      descEn: district
        ? `Jump straight to ${district} villages, Gram Panchayats, and linked Assembly & Lok Sabha constituencies.`
        : `Look up villages, Gram Panchayats, and 6-digit pincodes in ${activeStateNameEn} mapped to MLA & MP seats.`,
      descHi: district
        ? `सीधे ${district} जिले के गाँव, ग्राम पंचायत और उनसे जुड़ी विधानसभा व लोकसभा सीटें देखें।`
        : `${activeStateNameHi} के गाँव, ग्राम पंचायत व 6-अंकीय पिनकोड से अपने विधायक व सांसद जानें।`,
      ctaEn: district ? `Explore ${district} Villages` : `Open ${activeStateNameEn} Village Lookup`,
      ctaHi: district ? `${district} के गाँव देखें` : `${activeStateNameHi} गाँव खोज खोलें`,
      to: `/villages?state=${activeState}${district ? `&q=${encodeURIComponent(district)}` : ''}`,
      accent: 'green',
    },
    {
      badgeEn: 'STATE CONSTITUENCY HUB',
      badgeHi: 'राज्य सीट निर्देशिका',
      titleEn: `All ${activeStateNameEn} Assembly & MP Seats`,
      titleHi: `${activeStateNameHi} की सभी लोकसभा व विधानसभा सीटें`,
      descEn: `Compare every Lok Sabha MP and Vidhan Sabha MLA margin across ${activeStateNameEn}.`,
      descHi: `${activeStateNameHi} की सभी लोकसभा और विधानसभा सीटों के विजेता व जीत के अंतर देखें।`,
      ctaEn: `Open ${activeStateNameEn} Hub`,
      ctaHi: `${activeStateNameHi} हब खोलें`,
      to: `/state/${activeState}`,
      accent: 'navy',
    },
    {
      badgeEn: 'MP & MLA DIRECTORY',
      badgeHi: 'सांसद व विधायक निर्देशिका',
      titleEn: `${activeStateNameEn} Sitting MPs & MLAs`,
      titleHi: `${activeStateNameHi} के सभी सांसद व विधायक`,
      descEn: `Inspect Form 26 criminal disclosures, past terms, and official election tallies for ${activeStateNameEn} leaders.`,
      descHi: `${activeStateNameHi} के सांसदों व विधायकों का फॉर्म-26 हलफनामा, शिक्षा व चुनावी रिकॉर्ड देखें।`,
      ctaEn: `View ${activeStateNameEn} Leaders`,
      ctaHi: `${activeStateNameHi} के नेता देखें`,
      to: `/netas?state=${activeState}`,
      accent: 'orange',
    },
  ];

  return (
    <div className="space-y-12 pb-12">
      {/* 1. HERO BANNER */}
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/panchayat-chaupal.jpg"
            alt={c.heroImgAlt}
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
              <Link
                to="/"
                className="inline-flex items-center min-h-[44px] hover:text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded"
              >
                {c.breadcrumbHome}
              </Link>
              <span>/</span>
              <span className="text-amber-300 font-semibold">{c.breadcrumbCurrent}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {localizeGeneratedAt(highlights?.generatedAt, lang, c.heroBadge)}
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-4">
              <h1 className="font-editorial text-[1.85rem] sm:text-[2.6rem] font-bold leading-[1.14] tracking-[-0.028em]">
                {c.heroTitle}
              </h1>
              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                {c.heroSub}
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/seat/local-2020-rajasthan-bornadi"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs sm:text-sm font-bold shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <Award className="w-4 h-4" />
                  {c.bornadiBtn}
                </Link>
                <Link
                  to="/villages"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-bold backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <MapPin className="w-4 h-4" />
                  {c.villagesLink}
                </Link>
              </div>
            </div>

            {/* Highlight Metric Cards (WCAG AA contrast on both active and inactive cards) */}
            <div className="lg:col-span-5 grid sm:grid-cols-2 gap-3 tabular">
              <button
                type="button"
                aria-pressed={activeState === 'rajasthan'}
                onClick={() => handleStateTab('rajasthan')}
                className={`text-left rounded-2xl p-4 border backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  activeState === 'rajasthan'
                    ? 'bg-white text-[#13233A] border-white shadow-lg'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                }`}
              >
                <div
                  className={`text-xs font-bold uppercase tracking-wider ${
                    activeState === 'rajasthan' ? 'text-[#C8501F]' : 'text-[#F5A56D]'
                  }`}
                >
                  {c.secRjLabel}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold mt-1">
                  {rjTotalRecords.toLocaleString('en-IN')}
                </div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    activeState === 'rajasthan' ? 'text-[#13233A]' : 'text-white'
                  }`}
                >
                  {c.rjStatLabel}
                </div>
                <div
                  className={`text-xs mt-1 ${
                    activeState === 'rajasthan' ? 'text-[#526176]' : 'text-slate-300'
                  }`}
                >
                  {c.rjStatSub(rjDistrictsCount)}
                </div>
              </button>

              <button
                type="button"
                aria-pressed={activeState === 'telangana'}
                onClick={() => handleStateTab('telangana')}
                className={`text-left rounded-2xl p-4 border backdrop-blur transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  activeState === 'telangana'
                    ? 'bg-white text-[#13233A] border-white shadow-lg'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                }`}
              >
                <div
                  className={`text-xs font-bold uppercase tracking-wider ${
                    activeState === 'telangana' ? 'text-[#0E7A57]' : 'text-emerald-300'
                  }`}
                >
                  {c.secTsLabel}
                </div>
                <div className="text-2xl sm:text-3xl font-extrabold mt-1">
                  {tsTotalRecords.toLocaleString('en-IN')}
                </div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    activeState === 'telangana' ? 'text-[#13233A]' : 'text-white'
                  }`}
                >
                  {c.tsStatLabel}
                </div>
                <div
                  className={`text-xs mt-1 ${
                    activeState === 'telangana' ? 'text-[#526176]' : 'text-slate-300'
                  }`}
                >
                  {c.tsStatSub(tsDistrictsCount)}
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        <CivicFunnelHeader
          currentDepth={2}
          trail={[
            { labelEn: 'Home', labelHi: 'होम', to: '/' },
            { labelEn: 'Panchayat & Sarpanch Results', labelHi: 'पंचायत और सरपंच परिणाम' },
          ]}
          guideEn={c.funnelGuideEn}
          guideHi={c.funnelGuideHi}
        />

        {/* 2. STATE TABS */}
        <section className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            <button
              type="button"
              aria-pressed={activeState === 'rajasthan'}
              onClick={() => handleStateTab('rajasthan')}
              className={`text-left rounded-2xl p-5 border-2 transition flex items-start justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                activeState === 'rajasthan'
                  ? 'bg-white border-[#C8501F] shadow-sm'
                  : 'bg-[#FAF8F4] border-[#E5DFD3] hover:border-[#13233A]/40'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-editorial text-2xl font-semibold text-[#13233A]">
                    {c.tabRjTitle}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FDF0E9] text-[#A63E14] text-xs font-bold tabular">
                    {rjTotalRecords.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">
                  {c.tabRjSub(rjTotalRecords)}
                </p>
              </div>
              <span
                className={`w-3 h-3 rounded-full mt-1.5 shrink-0 ${
                  activeState === 'rajasthan' ? 'bg-[#C8501F]' : 'bg-[#E5DFD3]'
                }`}
              />
            </button>

            <button
              type="button"
              aria-pressed={activeState === 'telangana'}
              onClick={() => handleStateTab('telangana')}
              className={`text-left rounded-2xl p-5 border-2 transition flex items-start justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                activeState === 'telangana'
                  ? 'bg-white border-[#0E7A57] shadow-sm'
                  : 'bg-[#FAF8F4] border-[#E5DFD3] hover:border-[#13233A]/40'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-editorial text-2xl font-semibold text-[#13233A]">
                    {c.tabTsTitle}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold tabular">
                    {tsTotalRecords.toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="text-xs text-[#526176] leading-relaxed">
                  {c.tabTsSub(tsTotalRecords)}
                </p>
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-sm text-[#13233A]">{c.topDistrictsHeading}</h2>
                  <span className="text-xs font-mono text-[#526176] tabular">
                    {stateHighlights.districtsCount.toLocaleString('en-IN')} {c.districtsUnit}
                    {typeof stateHighlights.unopposedCount === 'number' &&
                    stateHighlights.unopposedCount > 0
                      ? ` · ${stateHighlights.unopposedCount.toLocaleString('en-IN')} ${c.unopposedUnit}`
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
                        aria-pressed={selected}
                        onClick={() => {
                          setDistrict(selected ? '' : d.district);
                          setBlock('');
                          setPage(1);
                        }}
                        className={`px-3 py-1.5 min-h-[44px] rounded-xl border text-xs font-semibold transition inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                          selected
                            ? 'bg-[#13233A] text-white border-[#13233A]'
                            : 'bg-[#FAF8F4] text-[#13233A] border-[#E5DFD3] hover:border-[#C8501F]'
                        }`}
                      >
                        <span>{districtName(d.district, lang)}</span>
                        <span
                          className={`text-xs font-bold ${
                            selected ? 'text-amber-300' : 'text-[#526176]'
                          }`}
                        >
                          {d.count.toLocaleString('en-IN')}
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
                      className="text-xs font-bold text-[#A63E14] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded px-1"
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
                        aria-pressed={selected}
                        onClick={() => {
                          setCategory(selected ? '' : cat.category);
                          setPage(1);
                        }}
                        className={`text-left rounded-xl p-2 min-h-[44px] border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                          selected
                            ? 'border-[#C8501F] bg-[#FDF0E9]/60'
                            : 'border-[#E5DFD3] bg-[#FAF8F4] hover:border-[#13233A]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-xs font-bold text-[#13233A]">
                          <span className="truncate">{categoryName(cat.category, lang)}</span>
                          <span>{cat.count.toLocaleString('en-IN')}</span>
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

        {/* 3. FILTERABLE SARPANCH DIRECTORY (LIVE SQLITE OR STATIC VERIFIED SAMPLES) */}
        <section id="directory" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#A63E14]">
                {activeState === 'rajasthan' ? c.secRjLabel : c.secTsLabel}
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
                {apiOffline ? c.staticDirectoryTitle : c.directoryTitle}
              </h2>
            </div>

            {(district || block || category || searchText) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-3 py-1.5 min-h-[44px] rounded-lg text-xs font-bold text-[#A63E14] hover:bg-[#FDF0E9] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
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
                aria-label={c.districtLabel}
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setBlock('');
                  setPage(1);
                }}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
              >
                <option value="">{c.allDistricts}</option>
                {districtOptions.map((d) => (
                  <option key={d} value={d}>
                    {districtName(d, lang)}
                  </option>
                ))}
              </select>
            </label>

            <label className="md:col-span-3 block space-y-1">
              <span className="text-xs font-bold text-[#13233A]">
                {activeState === 'rajasthan' ? c.blockLabelRj : c.blockLabelTs}
              </span>
              <select
                aria-label={activeState === 'rajasthan' ? c.blockLabelRj : c.blockLabelTs}
                value={block}
                disabled={!district || blockOptions.length === 0}
                onChange={(e) => {
                  setBlock(e.target.value);
                  setPage(1);
                }}
                className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
              >
                <option value="">
                  {district ? c.allBlocks : c.selectDistrictFirst}
                </option>
                {blockOptions.map((b) => (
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
                  aria-label={c.searchFieldLabel}
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={c.searchPlaceholder}
                  className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm text-[#13233A] placeholder:text-[#526176] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={clearSearchInput}
                    aria-label={c.clearBtn}
                    className="absolute right-2 p-1.5 rounded-lg text-[#526176] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {!apiOffline && searchText.trim().length === 1 && (
                <div className="text-xs text-[#526176]">{c.typeTwoCharsHint}</div>
              )}
            </label>
          </div>

          <div aria-live="polite" className="space-y-5">
            {/* Initial Health Check Loading State */}
            {isLiveApi === null && (
              <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center text-sm text-[#526176] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#C8501F]" />
                <span>{c.loadingDirectory}</span>
              </div>
            )}

            {/* Static Snapshot View with Full Client-Side Filtering & Pagination */}
            {apiOffline && stateHighlights && (
              <div className="space-y-5">
                <div className="bg-[#FEF3C7]/65 border border-[#B45309]/30 rounded-2xl p-5 flex items-start gap-3">
                  <Info className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                  <div className="space-y-1 min-w-0">
                    <div className="font-bold text-sm text-[#13233A]">{c.staticNoticeTitle}</div>
                    <p className="text-xs sm:text-sm text-[#526176]">
                      {c.staticNoticeDesc(rjTotalRecords + tsTotalRecords)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4EFE6]/70 border border-[#E5DFD3] rounded-xl px-4 py-2.5 text-xs tabular">
                  <div className="font-semibold text-[#13233A]">
                    {staticTotalRows === 0
                      ? c.showingHighlightsZero
                      : c.showingHighlightsRange(staticStartIdx, staticEndIdx, staticTotalRows)}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeStaticPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] rounded-lg bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      {c.prevPage}
                    </button>
                    <span className="font-mono font-bold text-[#526176] px-1">
                      {safeStaticPage} / {staticTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeStaticPage >= staticTotalPages}
                      onClick={() => setPage((p) => Math.min(staticTotalPages, p + 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] rounded-lg bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      {c.nextPage}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-editorial text-xl font-semibold text-[#13233A]">
                    {c.verifiedSamplesTitle} — {activeState === 'rajasthan' ? c.tabRjTitle : c.tabTsTitle}
                  </h3>
                  {pagedStaticSamples.length > 0 ? (
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {pagedStaticSamples.map((s, idx) => renderStaticSampleCard(s, idx))}
                    </div>
                  ) : (
                    <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-3">
                      <div className="font-bold text-base text-[#13233A]">{c.noStaticMatches}</div>
                      <p className="text-xs sm:text-sm text-[#526176]">{c.clearSearchHint}</p>
                      {(district || block || category || searchText) && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-[#13233A] hover:bg-[#1E3352] text-white text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                        >
                          {c.resetFilters}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {staticTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-2 tabular text-xs">
                    <button
                      type="button"
                      disabled={safeStaticPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-4 py-2 min-h-[44px] rounded-xl bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#C8501F] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      {c.prevPage}
                    </button>
                    <span className="font-mono font-bold text-[#526176]">
                      {c.pageOf(safeStaticPage, staticTotalPages)}
                    </span>
                    <button
                      type="button"
                      disabled={safeStaticPage >= staticTotalPages}
                      onClick={() => setPage((p) => Math.min(staticTotalPages, p + 1))}
                      className="inline-flex items-center gap-1 px-4 py-2 min-h-[44px] rounded-xl bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#C8501F] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      {c.nextPage}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Live Directory Pagination & Grid */}
            {isLiveApi === true && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F4EFE6]/70 border border-[#E5DFD3] rounded-xl px-4 py-2.5 text-xs tabular">
                  <div className="font-semibold text-[#13233A] flex items-center gap-2">
                    {loadingDir && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C8501F]" />}
                    <span>
                      {loadingDir && !directory
                        ? c.loadingDirectory
                        : c.showingRange(startIdx, endIdx, totalRows)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1 || loadingDir}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] rounded-lg bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] rounded-lg bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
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
                    <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-3">
                      <div className="font-bold text-base text-[#13233A]">{c.noMatches}</div>
                      <p className="text-xs sm:text-sm text-[#526176]">{c.clearSearchHint}</p>
                      {(district || block || category || searchText) && (
                        <button
                          type="button"
                          onClick={resetAllFilters}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-[#13233A] hover:bg-[#1E3352] text-white text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                        >
                          {c.resetFilters}
                        </button>
                      )}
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
                      className="inline-flex items-center gap-1 px-4 py-2 min-h-[44px] rounded-xl bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#C8501F] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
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
                      className="inline-flex items-center gap-1 px-4 py-2 min-h-[44px] rounded-xl bg-white border border-[#E5DFD3] font-bold text-[#13233A] disabled:opacity-45 hover:border-[#C8501F] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      {c.nextPage}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 4. SARPANCH & LOCAL POLL CIVIC GUIDES */}
        <section id="guides" className="space-y-6 pt-4 border-t border-[#E5DFD3]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#A63E14]">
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
            <article className="min-w-0 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-[#FDF0E9] text-[#A63E14] flex items-center justify-center">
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
            <article className="min-w-0 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 shadow-2xs">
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
            <article className="min-w-0 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 shadow-2xs">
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
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                {c.sourcesMethodBtn}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {c.secPortals.map((portal) => (
                <a
                  key={portal.url}
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/15 p-4 flex flex-col justify-between gap-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-white break-words">{portal.name}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  </div>
                  <span className="text-xs text-slate-300">{portal.desc}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <CivicNextStepsSection cards={panchayatNextStepCards} />
      </div>
    </div>
  );
};
