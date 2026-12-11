import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  ChevronRight,
  Compass,
  ExternalLink,
  Filter,
  Hash,
  Home,
  Info,
  Landmark,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  apiBrowsePlaces,
  apiHealth,
  apiUnifiedSearch,
  ApiHealth,
  ApiLeaderHit,
  ApiLocalResult,
  ApiPlace,
  UnifiedSearchResponse,
} from '../services/api';
import {
  loadLocalHighlights,
  loadMlas,
  loadSansad,
  loadSeatsIndex,
  loadStateBundle,
  loadStatesSummary,
  LocalSampleRecord,
  RealSeatRecord,
  safeHttpUrl,
  SeatIndexEntry,
  StateSummaryMeta,
} from '../services/dataLoader';
import { useApp } from '../context/AppContext';
import { usePageTitle } from '../components/InnerParts';
import { pageTitle } from '../lib/titles';
import { partyShort } from '../data/party';
import { districtName } from '../data/localNamesHi';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';
import { seatPath } from '../lib/words27';

const QUICK_CHIPS = [
  { label: 'Bornadi / Bornari', labelHi: 'बोरनाडी', query: 'Bornadi', matchValues: ['bornadi', 'bornari', 'bornadi / bornari'] },
  { label: 'Kotputli', labelHi: 'कोटपूतली', query: 'Kotputli', matchValues: ['kotputli'] },
  { label: 'Rae Bareli', labelHi: 'रायबरेली', query: 'Rae Bareli', matchValues: ['rae bareli', 'raebareli'] },
  { label: 'Varanasi', labelHi: 'वाराणसी', query: 'Varanasi', matchValues: ['varanasi'] },
  { label: 'Andheri', labelHi: 'अंधेरी', query: 'Andheri', matchValues: ['andheri'] },
] as const;

const COPY = {
  en: {
    breadcrumbHome: 'Home',
    breadcrumbCurrent: 'Villages, Panchayats & Pincodes',
    heroImgAlt: 'Indian civic square and local administration',
    verifiedBadge: 'LGD 2026-11-30 Verified',
    liveIndexLabel: 'Full Village Directory Online',
    placesUnit: 'Places',
    sarpanchUnit: 'Sarpanch',
    leadersUnit: 'MPs/MLAs',
    staticModeBadge: 'Verified Quick Directory',
    heroTitle: 'Find Your Village, Gram Panchayat, Ward or Pincode',
    heroSub:
      'Search across villages, Gram Panchayats, urban wards, constituencies, and elected representatives — all connected from your local Panchayat up to Parliament.',
    statsBanner: '677,777+ Villages · 258,715 Gram Panchayats · 5,050 Municipalities',
    allStatesOption: 'All India (36 States & UTs)',
    searchPlaceholder: 'Type a village, Gram Panchayat, seat or leader (e.g. Bornadi)',
    searchInputLabel: 'Search village, Gram Panchayat, pincode, constituency, or representative',
    searchBtn: 'Search',
    clearBtn: 'Clear',
    quickTry: 'Try searching:',
    staticBannerTitle: 'Instant Constituency, MP, MLA & Sarpanch Search Active',
    staticBannerDesc:
      'Search every Lok Sabha and assembly seat, every MP and MLA, all 36 states and UTs, and featured sarpanch records below.',
    openFinder: 'Open Representative Finder',
    openElections: 'Browse State Hubs',
    openSansad: 'All Lok Sabha MPs',
    jumpStateLabel: 'Jump directly to any State / UT Hub:',
    searchEyebrow: 'Instant Citizen Search',
    staticSearchEyebrow: 'Instant Seat & Leader Matches',
    searchResultsTitle: 'Search Results',
    searchingMsg: 'Searching Indian places, constituencies, Sarpanch & MP/MLA records...',
    staticSearchFriendlyNote:
      'Showing verified matches across seats, MPs & MLAs, State Hubs, and Sarpanch records.',
    placesTab: 'Villages, GPs & ULBs',
    seatsTab: 'Matched Constituencies & Seats',
    sarpanchTab: 'Sarpanch Winners',
    sarpanchSamplesTab: 'Sarpanch Sample Records',
    leadersTab: 'MPs & MLAs',
    stateHubsTab: 'State & UT Hubs',
    noSearchHits: 'No matching village, panchayat, constituency, pincode, or leader found for this query.',
    noSearchHint: 'Check spelling, try a 6-digit pincode, or switch State filter back to All India.',
    noFilteredTypeHits: 'No places match this place-type filter.',
    resetFilterBtn: 'Reset filter',
    browseEyebrow: 'LGD Administrative Cascade',
    staticBrowseEyebrow: 'State Constituency Explorer',
    browseTitle: 'Browse by State, District & Block',
    staticBrowseTitle: 'Browse Constituencies by State & Level',
    browseSub:
      'Explore administrative hierarchies across all 36 States & Union Territories without typing — select a State, District, and Block to list Villages, Gram Panchayats, and Urban Bodies.',
    staticBrowseSub:
      'Explore verified Lok Sabha, Assembly, and sample Panchayat seats across all 36 States & UTs.',
    stateLabel: 'State / Union Territory',
    districtLabel: 'District',
    blockLabel: 'Block / Tehsil',
    levelLabel: 'Election Level / House',
    levelAll: 'All Levels',
    levelLokSabha: 'Lok Sabha',
    levelAssembly: 'Assembly',
    levelPanchayat: 'Panchayat',
    allBlocksOption: 'All Blocks in District',
    selectDistrictPrompt: 'Select a District...',
    selectDistrictHint:
      'Pick any district above (or tap a quick district chip below) to view its Villages, Gram Panchayats, and Urban Bodies.',
    viewStateHub: 'View State Elections Hub',
    typeAll: 'All Types',
    typeVillage: 'Village',
    typeGp: 'Gram Panchayat',
    typeUlb: 'Urban Body',
    gpPrefix: 'GP',
    lgdPrefix: 'LGD',
    pinPrefix: 'PIN',
    generalCategory: 'General',
    houseLokSabha: 'Lok Sabha',
    houseVidhanSabha: 'Vidhan Sabha',
    mlaSeatLabel: 'Assembly (MLA)',
    mpSeatLabel: 'Lok Sabha (MP)',
    stateHubFallback: 'State Hub',
    rajasthanFallback: 'Rajasthan',
    sarpanchSectionTitle: 'Matching Sarpanch Election Winners (SEC Verified)',
    leadersSectionTitle: 'Matching Sitting MPs & MLAs',
    seatsSectionTitle: 'Matching Constituencies & Seats',
    stateHubsSectionTitle: 'Matching State & UT Hubs',
    unopposedBadge: 'Elected Unopposed',
    tiedBadge: 'Tied votes',
    noTalliesNote: '2019 SEC roll — vote tallies not published',
    officialPdf: 'Official SEC Pledge PDF →',
    viewSeatTally: 'View Seat Tally →',
    viewMpProfile: 'MP Profile',
    viewMlaProfile: 'MLA Profile',
    panchayatHubLink: 'Open Sarpanch Hub →',
    votesLabel: 'Votes',
    marginSuffix: 'margin',
    turnoutLabel: 'Turnout',
    runnerUpLabel: 'Runner-up',
    declaredCaseSingular: 'declared case',
    declaredCasePlural: 'declared cases',
    hubSuffix: 'Hub →',
    lsSeatsLabel: 'Lok Sabha',
    vsSeatsLabel: 'Assembly',
    utHubLabel: 'Union Territory Hub',
    showingPlaces: (n: number) => `Showing ${n.toLocaleString('en-IN')} verified local records`,
    showingSeats: (shown: number, total: number) =>
      `Showing ${shown.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} verified constituencies`,
    truncatedNotice: (shown: number, total: number) =>
      `Showing the first ${shown.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} places in this selection — refine by Block or filter below to narrow down.`,
    filterInDistrictPlaceholder: 'Filter places inside selection...',
    filterInDistrictLabel: 'Filter places inside selection',
    filterSeatsPlaceholder: 'Filter seat, number, or winner...',
    filterSeatsLabel: 'Filter constituencies or winners',
    showAllSeats: (n: number) => `Show all ${n.toLocaleString('en-IN')} seats`,
    showFewerSeats: 'Show fewer seats',
    noStaticSeatsMatch: 'No constituencies match the selected level or filter.',
    synonym306103: 'PIN 306103 maps to Bornadi / Marwar Junction / Pali (Rajasthan).',
    synonymAndheri: 'Showing Andheri Assembly seats & Mumbai North West Lok Sabha constituency.',
    synonymBornadi: 'Showing combined matches for Bornadi / Bornari (Pali, Rajasthan).',
    funnelGuideEn:
      'Search your village, Gram Panchayat, or 6-digit pincode to jump directly to your MLA (Assembly) & MP (Lok Sabha) seat tallies.',
    funnelGuideHi:
      'अपना गाँव, ग्राम पंचायत या 6-अंकीय पिनकोड खोजें और सीधे अपने विधायक (विधानसभा) व सांसद (लोकसभा) की सीट के पूरे परिणाम देखें।',
  },
  hi: {
    breadcrumbHome: 'होम',
    breadcrumbCurrent: 'गाँव, ग्राम पंचायत, नगर निकाय और पिनकोड',
    heroImgAlt: 'भारतीय नागरिक चौक और स्थानीय प्रशासन',
    verifiedBadge: 'LGD 2026-11-30 सत्यापित',
    liveIndexLabel: 'पूर्ण ग्राम निर्देशिका सक्रिय',
    placesUnit: 'स्थान',
    sarpanchUnit: 'सरपंच',
    leadersUnit: 'सांसद/विधायक',
    staticModeBadge: 'त्वरित सत्यापित खोज',
    heroTitle: 'अपना गाँव, ग्राम पंचायत, नगर निकाय या पिनकोड खोजें',
    heroSub:
      'हर गाँव, ग्राम पंचायत और शहरी निकाय की जानकारी खोजें — सीधे आपकी विधानसभा (MLA) और लोकसभा (MP) सीट से जुड़ी हुई।',
    statsBanner: '6,77,777+ गाँव · 2,58,715 ग्राम पंचायतें · 5,050 नगर निकाय',
    allStatesOption: 'सम्पूर्ण भारत (36 राज्य व केंद्र शासित प्रदेश)',
    searchPlaceholder: 'गाँव, ग्राम पंचायत, सीट या नेता का नाम लिखें (जैसे Bornadi)',
    searchInputLabel: 'गाँव, ग्राम पंचायत, पिनकोड, सीट या जनप्रतिनिधि खोजें',
    searchBtn: 'खोजें',
    clearBtn: 'साफ़ करें',
    quickTry: 'उदाहरण खोजें:',
    staticBannerTitle: 'त्वरित सीट, जनप्रतिनिधि व सरपंच खोज सक्रिय है',
    staticBannerDesc:
      'नीचे हर लोकसभा व विधानसभा सीट, हर सांसद और विधायक, सभी 36 राज्यों और सरपंच रिकॉर्ड में तुरंत खोजें।',
    openFinder: 'जनप्रतिनिधि फाइंडर खोलें',
    openElections: 'राज्य चुनाव हब देखें',
    openSansad: 'सभी सांसद देखें',
    jumpStateLabel: 'सीधे किसी भी राज्य / केंद्र शासित प्रदेश के हब पर जाएँ:',
    searchEyebrow: 'त्वरित नागरिक खोज',
    staticSearchEyebrow: 'त्वरित सीट व नेता परिणाम',
    searchResultsTitle: 'खोज परिणाम',
    searchingMsg: 'भारतीय स्थान, निर्वाचन क्षेत्र, सरपंच व सांसद/विधायक रिकॉर्ड खोजे जा रहे हैं...',
    staticSearchFriendlyNote:
      'नीचे सीटों, सांसद व विधायकों, राज्यों और सरपंच रिकॉर्ड के सत्यापित परिणाम दिखाए जा रहे हैं।',
    placesTab: 'गाँव, पंचायत व निकाय',
    seatsTab: 'संबंधित सीटें',
    sarpanchTab: 'सरपंच विजेता',
    sarpanchSamplesTab: 'सरपंच उदाहरण रिकॉर्ड',
    leadersTab: 'सांसद व विधायक',
    stateHubsTab: 'राज्य हब',
    noSearchHits: 'इस खोज के लिए कोई गाँव, पंचायत, सीट, पिनकोड या जनप्रतिनिधि नहीं मिला।',
    noSearchHint: 'वर्तनी जांचें, 6-अंकीय पिनकोड डालें, या राज्य फ़िल्टर को सम्पूर्ण भारत पर रखें।',
    noFilteredTypeHits: 'इस स्थान प्रकार फ़िल्टर से कोई स्थान मेल नहीं खाता।',
    resetFilterBtn: 'फ़िल्टर रीसेट करें',
    browseEyebrow: 'LGD प्रशासनिक पदानुक्रम',
    staticBrowseEyebrow: 'राज्य निर्वाचन क्षेत्र निर्देशिका',
    browseTitle: 'राज्य, जिला और ब्लॉक के अनुसार ब्राउज़ करें',
    staticBrowseTitle: 'राज्य और स्तर के अनुसार सीटें ब्राउज़ करें',
    browseSub:
      'बिना टाइप किए भारत के सभी 36 राज्यों और केंद्र शासित प्रदेशों के जिले, ब्लॉक, ग्राम पंचायत, गाँव और नगर निकाय देखें।',
    staticBrowseSub:
      'सभी 36 राज्यों और केंद्र शासित प्रदेशों की सत्यापित लोकसभा, विधानसभा व पंचायत सीटें देखें।',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    districtLabel: 'जिला',
    blockLabel: 'ब्लॉक / तहसील',
    levelLabel: 'चुनाव स्तर / सदन',
    levelAll: 'सभी स्तर',
    levelLokSabha: 'लोकसभा',
    levelAssembly: 'विधानसभा',
    levelPanchayat: 'पंचायत',
    allBlocksOption: 'जिले के सभी ब्लॉक',
    selectDistrictPrompt: 'जिला चुनें...',
    selectDistrictHint:
      'ऊपर कोई जिला चुनें (या नीचे किसी जिले पर क्लिक करें) ताकि उस क्षेत्र के गाँव, ग्राम पंचायत और नगर निकाय दिखें।',
    viewStateHub: 'राज्य चुनाव हब देखें',
    typeAll: 'सभी प्रकार',
    typeVillage: 'गाँव',
    typeGp: 'ग्राम पंचायत',
    typeUlb: 'नगर निकाय',
    gpPrefix: 'ग्रा.पं.',
    lgdPrefix: 'LGD',
    pinPrefix: 'पिन',
    generalCategory: 'सामान्य',
    houseLokSabha: 'लोकसभा',
    houseVidhanSabha: 'विधानसभा',
    mlaSeatLabel: 'विधानसभा (MLA)',
    mpSeatLabel: 'लोकसभा (MP)',
    stateHubFallback: 'राज्य हब',
    rajasthanFallback: 'राजस्थान',
    sarpanchSectionTitle: 'संबंधित सरपंच चुनाव विजेता (SEC सत्यापित)',
    leadersSectionTitle: 'संबंधित सांसद व विधायक',
    seatsSectionTitle: 'संबंधित निर्वाचन क्षेत्र व सीटें',
    stateHubsSectionTitle: 'संबंधित राज्य व केंद्र शासित प्रदेश हब',
    unopposedBadge: 'निर्विरोध निर्वाचित',
    tiedBadge: 'बराबरी पर',
    noTalliesNote: '2019 SEC सूची — मत संख्या प्रकाशित नहीं',
    officialPdf: 'आधिकारिक SEC शपथ-पत्र PDF →',
    viewSeatTally: 'सीट का पूरा परिणाम →',
    viewMpProfile: 'सांसद प्रोफ़ाइल',
    viewMlaProfile: 'विधायक प्रोफ़ाइल',
    panchayatHubLink: 'सरपंच हब खोलें →',
    votesLabel: 'वोट',
    marginSuffix: 'अंतर',
    turnoutLabel: 'मतदान',
    runnerUpLabel: 'उपविजेता',
    declaredCaseSingular: 'घोषित मामला',
    declaredCasePlural: 'घोषित मामले',
    hubSuffix: 'हब →',
    lsSeatsLabel: 'लोकसभा',
    vsSeatsLabel: 'विधानसभा',
    utHubLabel: 'केंद्र शासित प्रदेश हब',
    showingPlaces: (n: number) => `${n.toLocaleString('en-IN')} सत्यापित स्थानीय रिकॉर्ड दिखाए जा रहे हैं`,
    showingSeats: (shown: number, total: number) =>
      `${total.toLocaleString('en-IN')} में से ${shown.toLocaleString('en-IN')} सत्यापित सीटें दिखाई जा रही हैं`,
    truncatedNotice: (shown: number, total: number) =>
      `इस चयन के कुल ${total.toLocaleString('en-IN')} स्थानों में से पहले ${shown.toLocaleString('en-IN')} दिखाए जा रहे हैं — सूची संकीर्ण करने के लिए ब्लॉक या नीचे फ़िल्टर चुनें।`,
    filterInDistrictPlaceholder: 'चुने हुए क्षेत्र में नाम या पिनकोड फ़िल्टर करें...',
    filterInDistrictLabel: 'चुने हुए क्षेत्र में स्थान फ़िल्टर करें',
    filterSeatsPlaceholder: 'सीट, संख्या या विजेता फ़िल्टर करें...',
    filterSeatsLabel: 'सीट या विजेता फ़िल्टर करें',
    showAllSeats: (n: number) => `सभी ${n.toLocaleString('en-IN')} सीटें दिखाएँ`,
    showFewerSeats: 'कम सीटें दिखाएँ',
    noStaticSeatsMatch: 'चुने गए स्तर या फ़िल्टर से कोई सीट मेल नहीं खाती।',
    synonym306103: 'पिनकोड 306103 बोरनाडी / मारवाड़ जंक्शन / पाली (राजस्थान) से संबंधित है।',
    synonymAndheri: 'अंधेरी विधानसभा सीटें और मुंबई उत्तर-पश्चिम लोकसभा सीट दिखाई जा रही हैं।',
    synonymBornadi: 'बोरनाडी / बोरनारी (पाली, राजस्थान) के संयुक्त परिणाम दिखाए जा रहे हैं।',
    funnelGuideEn:
      'Search your village, Gram Panchayat, or 6-digit pincode to jump directly to your MLA (Assembly) & MP (Lok Sabha) seat tallies.',
    funnelGuideHi:
      'अपना गाँव, ग्राम पंचायत या 6-अंकीय पिनकोड खोजें और सीधे अपने विधायक (विधानसभा) व सांसद (लोकसभा) की सीट के पूरे परिणाम देखें।',
  },
} as const;

type PlaceTypeFilter = 'ALL' | 'village' | 'gp' | 'ulb';
type StaticLevelFilter = 'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat';

interface StaticUnifiedResult {
  query: string;
  seats: SeatIndexEntry[];
  stateHubs: StateSummaryMeta[];
  localResults: ApiLocalResult[];
  leaders: ApiLeaderHit[];
  synonymNote?: string;
}

function cleanLabel(val: string | null | undefined): string {
  const trimmed = (val || '').trim();
  if (!trimmed) return '';
  const low = trimmed.toLowerCase();
  if (low === 'nan' || low === 'none' || low === 'null' || low === 'n/a' || low === 'undefined') {
    return '';
  }
  return trimmed;
}

function cleanRunnerUp(name: string | null | undefined, unopposed: number): string {
  if (unopposed === 1) return '';
  return cleanLabel(name);
}

type ExtendedLocalSample = LocalSampleRecord & {
  unopposed?: number | boolean;
  year?: string;
};

function sampleToLocalResult(s: ExtendedLocalSample, idx: number): ApiLocalResult {
  const stateLower = (s.state || '').trim().toLowerCase();
  const stateSlug = stateLower === 'telangana' ? 'telangana' : 'rajasthan';
  const parsedVotes = s.votes ? Number(String(s.votes).replace(/,/g, '').trim()) : Number.NaN;
  const parsedTurnout = s.turnout
    ? Number(String(s.turnout).replace(/%/g, '').trim())
    : Number.NaN;
  const unopposedFlag = s.unopposed === 1 || s.unopposed === true ? 1 : 0;

  return {
    id: 900000 + idx,
    state_name: s.state,
    state_slug: stateSlug,
    year: s.year || (stateSlug === 'rajasthan' ? '2020' : '2019'),
    body_type: 'Gram Panchayat',
    district: s.district,
    block: s.block,
    panchayat: s.panchayat,
    category: s.category,
    winner_name: s.winner,
    party: s.party || 'IND',
    runner_up_name: s.runnerUp || '',
    winner_votes: Number.isFinite(parsedVotes) && parsedVotes > 0 ? parsedVotes : null,
    runner_up_votes: null,
    margin: typeof s.margin === 'number' && Number.isFinite(s.margin) ? s.margin : null,
    total_valid_votes: null,
    electors: null,
    turnout_pct: Number.isFinite(parsedTurnout) && parsedTurnout > 0 ? parsedTurnout : null,
    total_candidates: null,
    unopposed: unopposedFlag,
    source_url: s.sourceUrl || '',
    source_name: stateSlug === 'rajasthan' ? 'SEC Rajasthan' : 'SEC Telangana',
  };
}

function expandStaticQuery(rawQ: string): {
  terms: string[];
  synonymKey?: '306103' | 'bornadi' | 'andheri';
} {
  const norm = rawQ.trim().toLowerCase().replace(/\s+/g, ' ');
  if (norm === '306103') {
    return {
      terms: ['306103', 'bornadi', 'bornari', 'marwar junction', 'pali'],
      synonymKey: '306103',
    };
  }
  if (norm === 'bornari' || norm === 'bornadi' || norm === 'bornadi / bornari') {
    return {
      terms: ['bornadi', 'bornari'],
      synonymKey: 'bornadi',
    };
  }
  if (norm === 'andheri') {
    return {
      terms: ['andheri', 'mumbai north west'],
      synonymKey: 'andheri',
    };
  }
  if (norm === 'raebareli' || norm === 'rae bareli') {
    return {
      terms: ['rae bareli', 'raebareli'],
    };
  }
  return { terms: [norm] };
}

function scoreFields(fields: Array<string | null | undefined>, terms: string[]): number {
  let best = 0;
  for (const raw of fields) {
    const val = (raw || '').toLowerCase();
    if (!val) continue;
    for (let i = 0; i < terms.length; i++) {
      const term = terms[i];
      if (!term) continue;
      if (val === term) {
        best = Math.max(best, i === 0 ? 100 : 80);
      } else if (val.startsWith(term)) {
        best = Math.max(best, i === 0 ? 70 : 55);
      } else if (val.includes(term)) {
        best = Math.max(best, i === 0 ? 45 : 30);
      }
    }
  }
  return best;
}

export const VillagesPage: React.FC = () => {
  const { lang } = useApp();
  usePageTitle(pageTitle('villages', lang));
  const c = COPY[lang];
  const [searchParams] = useSearchParams();

  const paramQ = (searchParams.get('q') || '').trim();
  const paramState = (searchParams.get('state') || '').trim().toLowerCase();

  const [health, setHealth] = useState<ApiHealth | null>(null);
  const [isLiveApi, setIsLiveApi] = useState<boolean | null>(null);

  const [states, setStates] = useState<StateSummaryMeta[]>([]);

  // Instant Unified Search State
  const [query, setQuery] = useState(() => paramQ);
  const [stateFilter, setStateFilter] = useState(() => paramState);
  const [searchResult, setSearchResult] = useState<UnifiedSearchResponse | null>(null);
  const [staticSearchResult, setStaticSearchResult] = useState<StaticUnifiedResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchPlaceType, setSearchPlaceType] = useState<PlaceTypeFilter>('ALL');
  const searchReqRef = useRef(0);
  const lastSearchKeyRef = useRef('');
  const searchResultsRef = useRef<HTMLElement | null>(null);
  const prevParamsRef = useRef<{ q: string; state: string }>({ q: paramQ, state: paramState });

  // Live Cascade Browser State
  const [browseState, setBrowseState] = useState(() => paramState || 'rajasthan');
  const [browseDistrict, setBrowseDistrict] = useState('');
  const [browseBlock, setBrowseBlock] = useState('');
  const [browseDistricts, setBrowseDistricts] = useState<string[]>([]);
  const [browseBlocks, setBrowseBlocks] = useState<string[]>([]);
  const [browsePlaces, setBrowsePlaces] = useState<ApiPlace[]>([]);
  const [browseTotalInSelection, setBrowseTotalInSelection] = useState<number>(0);
  const [browsing, setBrowsing] = useState(false);
  const [browsePlaceType, setBrowsePlaceType] = useState<PlaceTypeFilter>('ALL');
  const [browseLocalFilter, setBrowseLocalFilter] = useState('');
  const browseReqRef = useRef(0);

  // Static Cascade Browser State
  const [staticBrowseLevel, setStaticBrowseLevel] = useState<StaticLevelFilter>('ALL');
  const [staticBrowseSeats, setStaticBrowseSeats] = useState<RealSeatRecord[]>([]);
  const [staticShowAllSeats, setStaticShowAllSeats] = useState(false);

  const healthChecked = isLiveApi !== null;
  const apiOffline = isLiveApi === false;

  const translateHouse = (house: string) => {
    if (house === 'Lok Sabha') return c.houseLokSabha;
    if (house === 'Vidhan Sabha') return c.houseVidhanSabha;
    return house;
  };

  const translateLevel = (level: SeatIndexEntry['level'] | RealSeatRecord['level']) => {
    if (level === 'Lok Sabha') return c.levelLokSabha;
    if (level === 'Assembly') return c.levelAssembly;
    if (level === 'Panchayat') return c.levelPanchayat;
    return level;
  };

  // Run client-side static unified search across shipped JSON snapshots
  const runStaticUnifiedSearch = async (
    trimmed: string,
    stFilter: string,
    reqId: number
  ) => {
    const { terms, synonymKey } = expandStaticQuery(trimmed);
    const [seatsIdx, statesMap, sansad, mlasSnap, localHighlights] = await Promise.all([
      loadSeatsIndex().catch(() => [] as SeatIndexEntry[]),
      loadStatesSummary().catch(() => ({} as Record<string, StateSummaryMeta>)),
      loadSansad().catch(() => null),
      loadMlas().catch(() => null),
      loadLocalHighlights().catch(() => null),
    ]);

    if (searchReqRef.current !== reqId) return;

    const allStates = Object.values(statesMap);
    const stateHubs = allStates
      .filter((st) => (!stFilter || st.stateSlug === stFilter) && scoreFields([st.state, st.stateSlug], terms) > 0)
      .slice(0, 6);

    const matchedSeats = seatsIdx
      .map((seat) => ({
        seat,
        score:
          stFilter && seat.stateSlug !== stFilter
            ? 0
            : scoreFields([seat.title, seat.leader, seat.state, seat.slug, seat.party, seat.searchEn || ''], terms),
      }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 18)
      .map((item) => item.seat);

    const sampleRows: ApiLocalResult[] = [];
    if (localHighlights) {
      const allSamples: ExtendedLocalSample[] = [
        ...(localHighlights.rajasthan?.samples || []),
        ...(localHighlights.telangana?.samples || []),
      ];
      allSamples.forEach((s, idx) => {
        const localRow = sampleToLocalResult(s, idx);
        if (stFilter && localRow.state_slug !== stFilter) return;
        const sc = scoreFields(
          [s.panchayat, s.winner, s.block, s.district, s.state, s.runnerUp],
          terms
        );
        if (sc > 0) sampleRows.push(localRow);
      });
    }

    const leaderHitsScored: Array<{ leader: ApiLeaderHit; score: number }> = [];
    if (sansad?.mps) {
      for (const mp of sansad.mps) {
        if (stFilter && mp.stateSlug !== stFilter) continue;
        const sc = scoreFields([mp.name, mp.seat, mp.state, mp.party, mp.searchEn || ''], terms);
        if (sc > 0) {
          leaderHitsScored.push({
            score: sc + 15,
            leader: {
              id: mp.id,
              house: 'Lok Sabha',
              name: mp.name,
              seat_title: mp.seat,
              constituency_no: mp.constituencyNo,
              state_name: mp.state,
              state_slug: mp.stateSlug,
              party: mp.party,
              party_color: mp.color,
              votes: mp.votes,
              margin: mp.margin,
              turnout: mp.turnout,
              declared_cases: typeof mp.declaredCases === 'number' ? mp.declaredCases : null,
              has_serious_cases: mp.hasSeriousDeclared ? 1 : 0,
              seat_slug: mp.seatSlug,
              year: '2024',
            },
          });
        }
      }
    }

    if (mlasSnap?.mlas) {
      for (const mla of mlasSnap.mlas) {
        if (stFilter && mla.stateSlug !== stFilter) continue;
        const sc = scoreFields([mla.name, mla.seat, mla.state, mla.party, mla.searchEn || ''], terms);
        if (sc > 0) {
          leaderHitsScored.push({
            score: sc,
            leader: {
              id: mla.id,
              house: 'Vidhan Sabha',
              name: mla.name,
              seat_title: mla.seat,
              constituency_no: mla.constituencyNo,
              state_name: mla.state,
              state_slug: mla.stateSlug,
              party: mla.party,
              party_color: mla.color,
              votes: mla.votes,
              margin: mla.margin,
              turnout: mla.turnout,
              declared_cases: null,
              has_serious_cases: 0,
              seat_slug: mla.seatSlug,
              year: mla.year,
            },
          });
        }
      }
    }

    const leaders = leaderHitsScored
      .sort((a, b) => b.score - a.score)
      .slice(0, 18)
      .map((x) => x.leader);

    const synonymNote =
      synonymKey === '306103'
        ? c.synonym306103
        : synonymKey === 'andheri'
          ? c.synonymAndheri
          : synonymKey === 'bornadi'
            ? c.synonymBornadi
            : undefined;

    setSearchResult(null);
    setStaticSearchResult({
      query: trimmed,
      seats: matchedSeats,
      stateHubs,
      localResults: sampleRows.slice(0, 12),
      leaders,
      synonymNote,
    });
  };

  // Execute unified search
  const runSearch = async (rawQ: string, stFilter: string) => {
    const trimmed = rawQ.trim();
    if (trimmed.length < 2) {
      lastSearchKeyRef.current = '';
      setSearchResult(null);
      setStaticSearchResult(null);
      setSearching(false);
      return;
    }
    const key = `${trimmed}::${stFilter}`;
    lastSearchKeyRef.current = key;
    const reqId = ++searchReqRef.current;
    setSearching(true);

    try {
      const h = await apiHealth();
      if (searchReqRef.current !== reqId) return;
      const live = Boolean(h && h.ok);
      setHealth(h);
      setIsLiveApi(live);

      if (!live) {
        await runStaticUnifiedSearch(trimmed, stFilter, reqId);
        return;
      }

      const low = trimmed.toLowerCase();
      let res: UnifiedSearchResponse;
      if (low === 'bornadi' || low === 'bornari') {
        const [resA, resB] = await Promise.all([
          apiUnifiedSearch('Bornadi', stFilter || undefined, 24),
          apiUnifiedSearch('Bornari', stFilter || undefined, 24),
        ]);
        const placeMap = new Map<string, ApiPlace>();
        for (const p of [...resA.places, ...resB.places]) {
          placeMap.set(`${p.place_type}-${p.id}-${p.lgd_code}`, p);
        }
        const localMap = new Map<number, ApiLocalResult>();
        for (const lr of [...resA.localResults, ...resB.localResults]) {
          localMap.set(lr.id, lr);
        }
        const leaderMap = new Map<string, ApiLeaderHit>();
        for (const ld of [...resA.leaders, ...resB.leaders]) {
          leaderMap.set(ld.id, ld);
        }
        res = {
          query: trimmed,
          places: Array.from(placeMap.values()).slice(0, 24),
          localResults: Array.from(localMap.values()).slice(0, 12),
          leaders: Array.from(leaderMap.values()).slice(0, 12),
        };
      } else {
        res = await apiUnifiedSearch(trimmed, stFilter || undefined, 24);
      }

      if (searchReqRef.current !== reqId) return;
      setSearchResult(res);
      setStaticSearchResult(null);
    } catch {
      if (searchReqRef.current !== reqId) return;
      setIsLiveApi(false);
      await runStaticUnifiedSearch(trimmed, stFilter, reqId);
    } finally {
      if (searchReqRef.current === reqId) setSearching(false);
    }
  };

  // Initial load: health + all 36 states/UTs + optional initial ?q= auto-search
  useEffect(() => {
    let alive = true;
    apiHealth()
      .then((h) => {
        if (!alive) return;
        setHealth(h);
        setIsLiveApi(Boolean(h && h.ok));
      })
      .catch(() => {
        if (!alive) return;
        setHealth(null);
        setIsLiveApi(false);
      });

    loadStatesSummary()
      .then((summaryMap) => {
        if (!alive) return;
        const list = Object.values(summaryMap).sort((a, b) => a.state.localeCompare(b.state));
        setStates(list);
      })
      .catch(() => {});

    if (paramQ.length >= 2) {
      void runSearch(paramQ, paramState);
    }

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // React to subsequent URL query param changes (?q= & ?state=)
  useEffect(() => {
    const prev = prevParamsRef.current;
    if (prev.q === paramQ && prev.state === paramState) return;
    prevParamsRef.current = { q: paramQ, state: paramState };

    let nextState = stateFilter;
    if (paramState !== prev.state) {
      nextState = paramState;
      setStateFilter(paramState);
      if (paramState) {
        setBrowseState(paramState);
        setBrowseDistrict('');
        setBrowseBlock('');
        setBrowsePlaceType('ALL');
        setStaticBrowseLevel('ALL');
        setBrowseLocalFilter('');
        setStaticShowAllSeats(false);
      }
    }

    if (paramQ !== prev.q) {
      setSearchPlaceType('ALL');
      setQuery(paramQ);
      if (paramQ.length >= 2) {
        void runSearch(paramQ, nextState);
      } else {
        lastSearchKeyRef.current = '';
        setSearchResult(null);
        setStaticSearchResult(null);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramQ, paramState]);

  // Debounced search on query / stateFilter change
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      lastSearchKeyRef.current = '';
      setSearchResult(null);
      setStaticSearchResult(null);
      setSearching(false);
      return;
    }
    const key = `${trimmed}::${stateFilter}`;
    if (lastSearchKeyRef.current === key) return;
    const timer = setTimeout(() => {
      void runSearch(trimmed, stateFilter);
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, stateFilter]);

  // Cascade browser effect: Live SQLite mode vs Static state-bundle mode
  useEffect(() => {
    if (!browseState || isLiveApi === null) return;
    const reqId = ++browseReqRef.current;
    setBrowsing(true);

    if (isLiveApi) {
      apiBrowsePlaces(browseState, browseDistrict || undefined, browseBlock || undefined)
        .then((res) => {
          if (browseReqRef.current !== reqId) return;
          setBrowseDistricts(res.districts || []);
          setBrowseBlocks(res.blocks || []);
          setBrowsePlaces(res.places || []);
          setBrowseTotalInSelection(
            typeof res.totalInSelection === 'number'
              ? res.totalInSelection
              : (res.places || []).length
          );
        })
        .catch(() => {
          if (browseReqRef.current !== reqId) return;
          setIsLiveApi(false);
          setBrowseDistricts([]);
          setBrowseBlocks([]);
          setBrowsePlaces([]);
          setBrowseTotalInSelection(0);
        })
        .finally(() => {
          if (browseReqRef.current === reqId) setBrowsing(false);
        });
    } else {
      loadStateBundle(browseState)
        .then((bundle) => {
          if (browseReqRef.current !== reqId) return;
          setStaticBrowseSeats(bundle.seats || []);
        })
        .catch(() => {
          if (browseReqRef.current !== reqId) return;
          setStaticBrowseSeats([]);
        })
        .finally(() => {
          if (browseReqRef.current === reqId) setBrowsing(false);
        });
    }
  }, [isLiveApi, browseState, browseDistrict, browseBlock]);

  const handleChipClick = (chipQuery: string, scrollToResults = false) => {
    setStateFilter('');
    setSearchPlaceType('ALL');
    setQuery(chipQuery);
    void runSearch(chipQuery, '');
    if (scrollToResults) {
      requestAnimationFrame(() => {
        const el = searchResultsRef.current || document.getElementById('villages-search-results');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query, stateFilter);
  };

  const clearSearch = () => {
    lastSearchKeyRef.current = '';
    setQuery('');
    setSearchResult(null);
    setStaticSearchResult(null);
    setSearchPlaceType('ALL');
  };

  const handleBrowseStateChange = (nextState: string) => {
    setBrowseState(nextState);
    setBrowseDistrict('');
    setBrowseBlock('');
    setBrowsePlaceType('ALL');
    setStaticBrowseLevel('ALL');
    setBrowseLocalFilter('');
    setStaticShowAllSeats(false);
  };

  const handleBrowseDistrictChange = (nextDistrict: string) => {
    setBrowseDistrict(nextDistrict);
    setBrowseBlock('');
    setBrowsePlaceType('ALL');
    setBrowseLocalFilter('');
  };

  const handleBrowseBlockChange = (nextBlock: string) => {
    setBrowseBlock(nextBlock);
    setBrowsePlaceType('ALL');
    setBrowseLocalFilter('');
  };

  const getPlaceTypeBadge = (placeType: ApiPlace['place_type']) => {
    if (placeType === 'gp') {
      return {
        label: c.typeGp,
        cls: 'bg-[#E6F4EE] text-[#0E7A57] border-[#0E7A57]/25',
        icon: <Users className="w-3 h-3" />,
      };
    }
    if (placeType === 'ulb') {
      return {
        label: c.typeUlb,
        cls: 'bg-[#EEF2FF] text-[#1E3352] border-[#1E3352]/20',
        icon: <Building2 className="w-3 h-3" />,
      };
    }
    return {
      label: c.typeVillage,
      cls: 'bg-[#FDF0E9] text-[#A63E14] border-[#C8501F]/25',
      icon: <Home className="w-3 h-3" />,
    };
  };

  const renderPlaceCard = (place: ApiPlace) => {
    const badge = getPlaceTypeBadge(place.place_type);
    const gpName = cleanLabel(place.gp_name);
    const blockName = cleanLabel(place.block_name);
    const districtName = cleanLabel(place.district_name);
    const stateName = cleanLabel(place.state_name);
    const acName = cleanLabel(place.ac_name);
    const pcName = cleanLabel(place.pc_name);

    const hierarchyParts: string[] = [];
    if (gpName && place.place_type !== 'gp') {
      hierarchyParts.push(`${c.gpPrefix} ${gpName}`);
    }
    if (blockName) hierarchyParts.push(blockName);
    if (districtName) hierarchyParts.push(districtName);
    if (stateName) hierarchyParts.push(stateName);

    const acTarget = place.ac_slug ? seatPath(place.ac_slug) : `/state/${place.state_slug}`;
    const pcTarget = place.pc_slug ? seatPath(place.pc_slug) : `/state/${place.state_slug}`;

    const acLabel = acName
      ? `${acName}${place.ac_no && place.ac_no > 0 ? ` (#${place.ac_no})` : ''}`
      : `${stateName || place.state_slug} · ${c.stateHubFallback}`;

    const pcLabel = pcName
      ? `${pcName}${place.pc_no && place.pc_no > 0 ? ` (#${place.pc_no})` : ''}`
      : `${stateName || place.state_slug} · ${c.stateHubFallback}`;

    return (
      <article
        key={`${place.place_type}-${place.id}-${place.lgd_code}`}
        className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A]/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs transition"
      >
        <div className="space-y-2.5 min-w-0">
          {/* Top metadata row: Place type + LGD Code + Pincode */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-bold ${badge.cls}`}
            >
              {badge.icon}
              {badge.label}
            </span>

            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono tabular">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F4EFE6] text-[#526176]">
                <Hash className="w-3 h-3" />
                {c.lgdPrefix} {place.lgd_code}
              </span>
              {place.pincode && (
                <button
                  type="button"
                  onClick={() => handleChipClick(place.pincode, true)}
                  title={`${c.pinPrefix} ${place.pincode}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[44px] rounded bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] text-[#13233A] font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                >
                  {c.pinPrefix} {place.pincode}
                </button>
              )}
            </div>
          </div>

          {/* Place Title & Hierarchy */}
          <div className="min-w-0">
            <h3 className="font-editorial text-xl font-semibold text-[#13233A] leading-snug break-words">
              {place.name}
            </h3>
            {hierarchyParts.length > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center gap-1 text-xs text-[#526176] leading-relaxed">
                {hierarchyParts.map((part, idx) => (
                  <React.Fragment key={`${part}-${idx}`}>
                    {idx > 0 && <ChevronRight className="w-3 h-3 text-[#C8501F]/70 shrink-0" />}
                    <span className={idx === hierarchyParts.length - 1 ? 'font-semibold text-[#13233A]' : ''}>
                      {part}
                    </span>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Clickable AC (MLA) & PC (MP) Seat Links */}
        <div className="pt-3 border-t border-[#E5DFD3] grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Link
            to={acTarget}
            className="group min-w-0 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] hover:border-[#C8501F] hover:bg-[#FDF0E9]/60 px-3 py-2 transition flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-[#A63E14] truncate">
                {c.mlaSeatLabel}
                {!place.ac_slug && acName ? ` · ${c.stateHubFallback}` : ''}
              </div>
              <div className="text-xs font-bold text-[#13233A] truncate">{acLabel}</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#526176] group-hover:text-[#C8501F] shrink-0" />
          </Link>

          <Link
            to={pcTarget}
            className="group min-w-0 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] hover:border-[#0E7A57] hover:bg-[#E6F4EE]/60 px-3 py-2 transition flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0E7A57] truncate">
                {c.mpSeatLabel}
                {!place.pc_slug && pcName ? ` · ${c.stateHubFallback}` : ''}
              </div>
              <div className="text-xs font-bold text-[#13233A] truncate">{pcLabel}</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#526176] group-hover:text-[#0E7A57] shrink-0" />
          </Link>
        </div>
      </article>
    );
  };

  const renderLocalResultCard = (row: ApiLocalResult) => {
    const runner = cleanRunnerUp(row.runner_up_name, row.unopposed);
    const hasVotes =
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
    const hasTurnout =
      row.unopposed !== 1 &&
      typeof row.turnout_pct === 'number' &&
      Number.isFinite(row.turnout_pct) &&
      row.turnout_pct > 0;
    const hasAnyStat = hasVotes || hasMargin || isTied || hasTurnout || Boolean(runner);
    const verifiedPdfUrl = safeHttpUrl(row.source_url);

    return (
      <article
        key={row.id}
        className="min-w-0 bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-2xs"
      >
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold">
              {cleanLabel(row.category) || c.generalCategory}
            </span>
            <div className="flex items-center gap-1.5">
              {row.unopposed === 1 && (
                <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold">
                  {c.unopposedBadge}
                </span>
              )}
              <span className="text-xs font-mono text-[#526176]">{row.year}</span>
            </div>
          </div>

          <div className="min-w-0">
            <h3 className="font-editorial text-xl font-semibold text-[#13233A] break-words">
              {row.panchayat}
            </h3>
            <p className="text-xs text-[#526176] break-words">
              {row.block} · {row.district} · {row.state_name}
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#13233A] break-words">{row.winner_name}</span>
              <span className="px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-xs font-bold text-[#526176] shrink-0">
                {row.party || 'IND'}
              </span>
            </div>

            {hasAnyStat ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526176] tabular">
                {hasVotes && (
                  <span>
                    {c.votesLabel}:{' '}
                    <strong className="text-[#13233A]">
                      {row.winner_votes!.toLocaleString('en-IN')}
                    </strong>
                  </span>
                )}
                {hasMargin && (
                  <span className="font-semibold text-[#0E7A57]">
                    +{row.margin!.toLocaleString('en-IN')} {c.marginSuffix}
                  </span>
                )}
                {isTied && (
                  <span className="font-semibold text-[#B45309]">{c.tiedBadge}</span>
                )}
                {hasTurnout && (
                  <span>
                    {c.turnoutLabel} {row.turnout_pct!.toFixed(1)}%
                  </span>
                )}
                {runner && (
                  <span>
                    {c.runnerUpLabel}: <strong className="text-[#13233A]">{runner}</strong>
                  </span>
                )}
              </div>
            ) : (
              row.unopposed !== 1 && (
                <div className="text-xs text-[#526176]">{c.noTalliesNote}</div>
              )
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-xs text-[#526176]">{row.source_name}</span>
          {verifiedPdfUrl ? (
            <a
              href={verifiedPdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#A63E14] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
            >
              {c.officialPdf}
              <ExternalLink className="w-3 h-3" />
            </a>
          ) : (
            <Link
              to={`/state/${row.state_slug}`}
              className="font-bold text-[#13233A] hover:text-[#C8501F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
            >
              {row.state_name} {c.hubSuffix}
            </Link>
          )}
        </div>
      </article>
    );
  };

  const renderLeaderCard = (leader: ApiLeaderHit) => {
    const seatTarget = leader.seat_slug ? seatPath(leader.seat_slug) : `/state/${leader.state_slug}`;
    return (
      <article
        key={leader.id}
        className="min-w-0 bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-2xs"
        style={{ borderLeft: `4px solid ${leader.party_color || '#13233A'}` }}
      >
        <div className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="text-[#526176]">
              {translateHouse(leader.house)} {leader.year}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F4EFE6] text-[#13233A]">
              {partyShort(leader.party, lang)}
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-base text-[#13233A] break-words">{leader.name}</h3>
            <p className="text-xs text-[#526176] break-words">
              {leader.constituency_no ? `#${leader.constituency_no} ` : ''}
              {leader.seat_title}, {leader.state_name}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular text-[#526176]">
            {leader.margin && <span className="font-semibold text-[#0E7A57]">{leader.margin}</span>}
            {leader.votes && (
              <span>
                {c.votesLabel}: {leader.votes}
              </span>
            )}
            {leader.turnout && (
              <span>
                {c.turnoutLabel} {leader.turnout}
              </span>
            )}
            {typeof leader.declared_cases === 'number' && leader.declared_cases > 0 && (
              <span className="text-[#B45309] font-semibold">
                {leader.declared_cases}{' '}
                {leader.declared_cases === 1 ? c.declaredCaseSingular : c.declaredCasePlural}
              </span>
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E5DFD3] flex items-center justify-between gap-2 text-xs">
          <Link
            to={seatTarget}
            className="font-bold text-[#A63E14] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
          >
            {c.viewSeatTally}
          </Link>
          <Link
            to={`/neta/${leader.id}`}
            className="font-semibold text-[#526176] hover:text-[#13233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
          >
            {leader.house === 'Lok Sabha' ? c.viewMpProfile : c.viewMlaProfile}
          </Link>
        </div>
      </article>
    );
  };

  const renderStaticSeatCard = (seat: {
    slug: string;
    title: string;
    state: string;
    level: 'Lok Sabha' | 'Assembly' | 'Panchayat';
    year: string;
    no: number;
    leader: string;
    party: string;
    color: string;
    margin: string;
    turnout?: string;
  }) => (
    <article
      key={seat.slug}
      className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#13233A]/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-2xs transition"
      style={{ borderLeft: `4px solid ${seat.color || '#13233A'}` }}
    >
      <div className="space-y-2 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="px-2.5 py-0.5 rounded-full bg-[#FDF0E9] text-[#A63E14]">
            {translateLevel(seat.level)} · {seat.year}
          </span>
          <span className="text-[#526176] font-mono tabular">#{seat.no}</span>
        </div>

        <div className="min-w-0">
          <h3 className="font-editorial text-xl font-semibold text-[#13233A] leading-snug break-words">
            {seat.title}
          </h3>
          <p className="text-xs text-[#526176]">{seat.state}</p>
        </div>

        <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-3 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#13233A] break-words">{seat.leader}</span>
            <span className="px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-xs font-bold text-[#526176] shrink-0">
              {partyShort(seat.party, lang)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular text-[#526176]">
            {seat.margin && <span className="font-semibold text-[#0E7A57]">{seat.margin}</span>}
            {seat.turnout && (
              <span>
                {c.turnoutLabel} {seat.turnout}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-[#E5DFD3] flex justify-between items-center text-xs">
        <Link
          to={seatPath(seat.slug)}
          className="font-bold text-[#A63E14] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
        >
          {c.viewSeatTally}
        </Link>
      </div>
    </article>
  );

  const searchPlaces = searchResult?.places ?? [];
  const filteredSearchPlaces =
    searchPlaceType === 'ALL'
      ? searchPlaces
      : searchPlaces.filter((p) => p.place_type === searchPlaceType);

  const filteredBrowsePlaces = browsePlaces.filter((p) => {
    const matchesType = browsePlaceType === 'ALL' || p.place_type === browsePlaceType;
    const qLocal = browseLocalFilter.trim().toLowerCase();
    const matchesText =
      !qLocal ||
      p.name.toLowerCase().includes(qLocal) ||
      p.gp_name.toLowerCase().includes(qLocal) ||
      p.pincode.toLowerCase().includes(qLocal) ||
      p.ac_name.toLowerCase().includes(qLocal) ||
      p.pc_name.toLowerCase().includes(qLocal);
    return matchesType && matchesText;
  });

  const filteredStaticBrowseSeats = staticBrowseSeats.filter((seat) => {
    const matchesLevel = staticBrowseLevel === 'ALL' || seat.level === staticBrowseLevel;
    const qLocal = browseLocalFilter.trim().toLowerCase();
    const matchesText =
      !qLocal ||
      seat.title.toLowerCase().includes(qLocal) ||
      seat.leaderName.toLowerCase().includes(qLocal) ||
      seat.leaderParty.toLowerCase().includes(qLocal) ||
      String(seat.constituencyNo).includes(qLocal);
    return matchesLevel && matchesText;
  });

  const visibleStaticBrowseSeats = staticShowAllSeats
    ? filteredStaticBrowseSeats
    : filteredStaticBrowseSeats.slice(0, 24);

  const activeBrowseStateMeta = states.find((s) => s.stateSlug === browseState);
  const targetStateSlug = stateFilter || browseState || 'rajasthan';
  const targetStateMeta = states.find((s) => s.stateSlug === targetStateSlug);
  const targetStateLabel = targetStateMeta?.state || c.rajasthanFallback;

  const villageNextStepCards: FunnelDestinationCard[] = [
    {
      badgeEn: 'STATE CONSTITUENCY HUB',
      badgeHi: 'राज्य सीट निर्देशिका',
      titleEn: `Explore ${targetStateLabel} Seats & Margins`,
      titleHi: `${targetStateLabel} की सभी लोकसभा व विधानसभा सीटें देखें`,
      descEn: `Drill into every verified Lok Sabha and Assembly seat tally in ${targetStateLabel} with candidate votes.`,
      descHi: `${targetStateLabel} की हर लोकसभा व विधानसभा सीट के विजेता, अंतर व उम्मीदवारों के वोट देखें।`,
      ctaEn: `Open ${targetStateLabel} Hub`,
      ctaHi: `${targetStateLabel} हब खोलें`,
      to: `/state/${targetStateSlug}`,
      accent: 'navy',
    },
    {
      badgeEn: 'GRASSROOTS SARPANCH POLLS',
      badgeHi: 'सरपंच और पंचायत चुनाव',
      titleEn: 'Sarpanch election results',
      titleHi: 'सरपंच चुनाव के नतीजे',
      descEn:
        'Browse SEC-verified Gram Panchayat Sarpanch winners across Rajasthan & Telangana with official PDFs.',
      descHi:
        'राजस्थान और तेलंगाना के SEC सत्यापित ग्राम पंचायत सरपंच विजेताओं व आधिकारिक PDF देखें।',
      ctaEn: 'Explore Panchayat Results',
      ctaHi: 'सरपंच परिणाम देखें',
      to: `/panchayat${targetStateSlug === 'telangana' || targetStateSlug === 'rajasthan' ? `/${targetStateSlug}` : ''}`,
      accent: 'green',
    },
    {
      badgeEn: 'LEADERS & FORM 26',
      badgeHi: 'सांसद व विधायक हलफनामे',
      titleEn: 'Search All 4,662 MPs & MLAs',
      titleHi: 'सभी 4,662 सांसद व विधायक खोजें',
      descEn:
        'Filter sitting MPs and MLAs by state or court disclosures and inspect their official Form 26 affidavits.',
      descHi:
        'अपने राज्य के वर्तमान सांसदों व विधायकों का फॉर्म-26 हलफनामा, शिक्षा व चुनावी अंतर देखें।',
      ctaEn: 'Browse MPs & MLAs',
      ctaHi: 'सांसद व विधायक देखें',
      to: `/netas${targetStateMeta ? `?state=${targetStateMeta.stateSlug}` : ''}`,
      accent: 'orange',
    },
  ];

  const staticHitsTotal = staticSearchResult
    ? staticSearchResult.seats.length +
      staticSearchResult.localResults.length +
      staticSearchResult.leaders.length +
      staticSearchResult.stateHubs.length
    : 0;

  return (
    <div className="space-y-10 pb-12">
      {/* 1. HERO & INSTANT SEARCH */}
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/webp/hero-civic-1376.webp"
            srcSet="/images/webp/hero-civic-768.webp 768w, /images/webp/hero-civic-1376.webp 1376w"
            sizes="(max-width: 640px) 60vw, 100vw"
            fetchPriority="high"
            alt={c.heroImgAlt}
            className="w-full h-full object-cover object-right opacity-70"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(19,35,58,0.97) 0%, rgba(19,35,58,0.90) 56%, rgba(19,35,58,0.52) 100%)',
            }}
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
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

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {c.verifiedBadge}
              </span>
              {healthChecked && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold tabular ${
                    isLiveApi
                      ? 'bg-white/10 border-white/20 text-amber-200'
                      : 'bg-amber-500/20 border-amber-400/30 text-amber-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isLiveApi ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  {isLiveApi && health
                    ? `${c.liveIndexLabel}: ${health.placesCount.toLocaleString('en-IN')} ${c.placesUnit}`
                    : c.staticModeBadge}
                </span>
              )}
            </div>
          </div>

          <div className="max-w-3xl space-y-3">
            <h1 className="font-editorial text-[1.85rem] sm:text-[2.6rem] font-bold leading-[1.14] tracking-[-0.028em]">
              {c.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {c.heroSub}
            </p>
            {/* Village counts come from the live database only (handoff C11: no hand-typed 677K). */}
            {isLiveApi && health && (
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 backdrop-blur border border-white/15 text-xs sm:text-sm font-semibold text-white tabular">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{health.placesCount.toLocaleString('en-IN')} {lang === 'hi' ? 'स्थान' : 'places'}</span>
              {isLiveApi && health && (
                <span className="text-amber-200 text-xs">
                  · {health.localResultsCount.toLocaleString('en-IN')} {c.sarpanchUnit} ·{' '}
                  {health.leadersCount.toLocaleString('en-IN')} {c.leadersUnit}
                </span>
              )}
            </div>
            )}
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleFormSubmit}
            className="max-w-4xl bg-white rounded-2xl p-2 shadow-xl border border-white/20 flex flex-col md:flex-row gap-2"
          >
            <select
              aria-label={c.stateLabel}
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="md:w-56 px-3 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] text-xs sm:text-sm font-semibold text-[#13233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
            >
              <option value="">{c.allStatesOption}</option>
              {states.map((st) => (
                <option key={st.stateSlug} value={st.stateSlug}>
                  {st.state}
                </option>
              ))}
            </select>

            <div className="flex-1 flex items-center gap-2 px-2">
              <Search className="w-4 h-4 text-[#526176] shrink-0" />
              <input
                type="text"
                aria-label={c.searchInputLabel}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={c.searchPlaceholder}
                className="w-full py-2 text-sm text-[#13233A] placeholder:text-[#526176] bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded-lg"
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="p-2 rounded-lg text-[#526176] hover:bg-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                  aria-label={c.clearBtn}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 min-h-[44px] rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-sm font-bold transition shrink-0 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13233A]"
            >
              {searching && <Loader2 className="w-4 h-4 animate-spin" />}
              {c.searchBtn}
            </button>
          </form>

          {/* Preset Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-300">{c.quickTry}</span>
            {QUICK_CHIPS.map((chip) => {
              const isSelected = (chip.matchValues as readonly string[]).includes(
                query.trim().toLowerCase()
              );
              return (
                <button
                  key={chip.label}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleChipClick(chip.query)}
                  className={`px-3.5 py-1.5 min-h-[44px] inline-flex items-center rounded-full border font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    isSelected
                      ? 'bg-[#C8501F] border-[#C8501F] text-white'
                      : 'bg-white/12 hover:bg-white/22 border-white/20 text-white'
                  }`}
                >
                  {lang === 'hi' ? chip.labelHi : chip.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <CivicFunnelHeader
          currentDepth={2}
          trail={[
            { labelEn: 'Home', labelHi: 'होम', to: '/' },
            { labelEn: 'Villages, Panchayats & Pincodes', labelHi: 'गाँव, ग्राम पंचायत व पिनकोड' },
          ]}
          guideEn={c.funnelGuideEn}
          guideHi={c.funnelGuideHi}
        />

        {/* 2. STATIC SNAPSHOT MODE BANNER */}
        {apiOffline && (
          <section className="bg-[#FEF3C7]/65 border border-[#B45309]/30 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start gap-3">
              <Info className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1 min-w-0">
                <h2 className="font-bold text-base text-[#13233A]">{c.staticBannerTitle}</h2>
                <p className="text-xs sm:text-sm text-[#526176] leading-relaxed">
                  {c.staticBannerDesc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13233A]"
              >
                <Compass className="w-3.5 h-3.5" />
                {c.openFinder}
              </Link>
              <Link
                to="/elections"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#13233A] hover:bg-[#1E3352] text-white text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
              >
                <MapPin className="w-3.5 h-3.5" />
                {c.openElections}
              </Link>
              <Link
                to="/sansad"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-white border border-[#E5DFD3] hover:border-[#13233A] text-[#13233A] text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
              >
                <Landmark className="w-3.5 h-3.5" />
                {c.openSansad}
              </Link>
            </div>

            {states.length > 0 && (
              <div className="pt-3 border-t border-[#B45309]/20 space-y-2">
                <div className="text-xs font-bold text-[#13233A]">{c.jumpStateLabel}</div>
                <div className="flex flex-wrap gap-1.5">
                  {states.map((st) => (
                    <Link
                      key={st.stateSlug}
                      to={`/state/${st.stateSlug}`}
                      className="px-3 py-1.5 min-h-[44px] inline-flex items-center rounded-lg bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-semibold text-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      {st.state}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 3. UNIFIED SEARCH RESULTS */}
        {query.trim().length >= 2 && (
          <section
            id="villages-search-results"
            ref={searchResultsRef}
            aria-live="polite"
            className="space-y-6 scroll-mt-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#A63E14]">
                  {apiOffline ? c.staticSearchEyebrow : c.searchEyebrow}
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
                  {c.searchResultsTitle}: &ldquo;{query.trim()}&rdquo;
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs tabular">
                {searchResult && !apiOffline && (
                  <>
                    <span className="px-3 py-1 rounded-full bg-white border border-[#E5DFD3] font-bold text-[#13233A]">
                      {searchResult.places.length.toLocaleString('en-IN')} {c.placesTab}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57] font-bold">
                      {searchResult.localResults.length.toLocaleString('en-IN')} {c.sarpanchTab}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FDF0E9] text-[#A63E14] font-bold">
                      {searchResult.leaders.length.toLocaleString('en-IN')} {c.leadersTab}
                    </span>
                  </>
                )}
                {staticSearchResult && apiOffline && (
                  <>
                    <span className="px-3 py-1 rounded-full bg-white border border-[#E5DFD3] font-bold text-[#13233A]">
                      {staticSearchResult.seats.length.toLocaleString('en-IN')} {c.seatsTab}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57] font-bold">
                      {staticSearchResult.localResults.length.toLocaleString('en-IN')} {c.sarpanchSamplesTab}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FDF0E9] text-[#A63E14] font-bold">
                      {staticSearchResult.leaders.length.toLocaleString('en-IN')} {c.leadersTab}
                    </span>
                    {staticSearchResult.stateHubs.length > 0 && (
                      <span className="px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1E3352] font-bold">
                        {staticSearchResult.stateHubs.length.toLocaleString('en-IN')} {c.stateHubsTab}
                      </span>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={clearSearch}
                  className="px-3.5 py-1.5 min-h-[44px] rounded-full bg-[#13233A] text-white font-bold hover:bg-[#1E3352] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                >
                  {c.clearBtn}
                </button>
              </div>
            </div>

            {apiOffline && staticSearchResult && (
              <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] px-4 py-3 text-xs text-[#526176] flex flex-wrap items-start gap-2">
                <Info className="w-4 h-4 text-[#C8501F] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  {staticSearchResult.synonymNote && (
                    <div className="font-semibold text-[#13233A]">{staticSearchResult.synonymNote}</div>
                  )}
                  <div>{c.staticSearchFriendlyNote}</div>
                </div>
              </div>
            )}

            {searching && !searchResult && !staticSearchResult && (
              <div className="bg-white border border-[#E5DFD3] rounded-2xl p-10 text-center text-sm text-[#526176] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#C8501F]" />
                <span>{c.searchingMsg}</span>
              </div>
            )}

            {/* Empty State: Live Mode */}
            {!searching &&
              !apiOffline &&
              searchResult &&
              searchResult.places.length === 0 &&
              searchResult.localResults.length === 0 &&
              searchResult.leaders.length === 0 && (
                <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-2">
                  <div className="font-bold text-base text-[#13233A]">{c.noSearchHits}</div>
                  <p className="text-xs sm:text-sm text-[#526176]">{c.noSearchHint}</p>
                </div>
              )}

            {/* Empty State: Static Mode */}
            {!searching && apiOffline && staticSearchResult && staticHitsTotal === 0 && (
              <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-2">
                <div className="font-bold text-base text-[#13233A]">{c.noSearchHits}</div>
                <p className="text-xs sm:text-sm text-[#526176]">{c.noSearchHint}</p>
              </div>
            )}

            {/* LIVE MODE RESULTS */}
            {!apiOffline && searchPlaces.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-editorial text-xl font-semibold text-[#13233A]">
                    {c.placesTab} ({filteredSearchPlaces.length.toLocaleString('en-IN')})
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                    {(
                      [
                        ['ALL', c.typeAll],
                        ['village', c.typeVillage],
                        ['gp', c.typeGp],
                        ['ulb', c.typeUlb],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={searchPlaceType === key}
                        onClick={() => setSearchPlaceType(key)}
                        className={`px-3 py-1.5 min-h-[44px] inline-flex items-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                          searchPlaceType === key
                            ? 'bg-[#13233A] text-white'
                            : 'bg-white border border-[#E5DFD3] text-[#526176] hover:text-[#13233A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredSearchPlaces.length > 0 ? (
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredSearchPlaces.map(renderPlaceCard)}
                  </div>
                ) : (
                  <div className="bg-white border border-[#E5DFD3] rounded-2xl p-6 text-center space-y-3">
                    <div className="text-sm font-semibold text-[#13233A]">{c.noFilteredTypeHits}</div>
                    <button
                      type="button"
                      onClick={() => setSearchPlaceType('ALL')}
                      className="px-4 py-2 min-h-[44px] rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      {c.resetFilterBtn}
                    </button>
                  </div>
                )}
              </div>
            )}

            {!apiOffline && searchResult && searchResult.localResults.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#0E7A57]" />
                    {c.sarpanchSectionTitle} ({searchResult.localResults.length.toLocaleString('en-IN')})
                  </h3>
                  <Link
                    to="/panchayat"
                    className="text-xs font-bold text-[#0E7A57] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
                  >
                    {c.panchayatHubLink}
                  </Link>
                </div>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {searchResult.localResults.map(renderLocalResultCard)}
                </div>
              </div>
            )}

            {!apiOffline && searchResult && searchResult.leaders.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-[#C8501F]" />
                  {c.leadersSectionTitle} ({searchResult.leaders.length.toLocaleString('en-IN')})
                </h3>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {searchResult.leaders.map(renderLeaderCard)}
                </div>
              </div>
            )}

            {/* STATIC SNAPSHOT MODE RESULTS */}
            {apiOffline && staticSearchResult && staticSearchResult.seats.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#C8501F]" />
                  {c.seatsSectionTitle} ({staticSearchResult.seats.length.toLocaleString('en-IN')})
                </h3>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {staticSearchResult.seats.map((seat) => renderStaticSeatCard(seat))}
                </div>
              </div>
            )}

            {apiOffline && staticSearchResult && staticSearchResult.localResults.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#0E7A57]" />
                    {c.sarpanchSectionTitle} ({staticSearchResult.localResults.length.toLocaleString('en-IN')})
                  </h3>
                  <Link
                    to="/panchayat"
                    className="text-xs font-bold text-[#0E7A57] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] rounded"
                  >
                    {c.panchayatHubLink}
                  </Link>
                </div>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {staticSearchResult.localResults.map(renderLocalResultCard)}
                </div>
              </div>
            )}

            {apiOffline && staticSearchResult && staticSearchResult.leaders.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-[#C8501F]" />
                  {c.leadersSectionTitle} ({staticSearchResult.leaders.length.toLocaleString('en-IN')})
                </h3>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {staticSearchResult.leaders.map(renderLeaderCard)}
                </div>
              </div>
            )}

            {apiOffline && staticSearchResult && staticSearchResult.stateHubs.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#13233A]" />
                  {c.stateHubsSectionTitle} ({staticSearchResult.stateHubs.length.toLocaleString('en-IN')})
                </h3>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {staticSearchResult.stateHubs.map((st) => (
                    <Link
                      key={st.stateSlug}
                      to={`/state/${st.stateSlug}`}
                      className="min-w-0 bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="font-editorial text-xl font-semibold text-[#13233A] truncate">
                          {st.state}
                        </div>
                        <div className="text-xs text-[#526176] tabular">
                          {st.lsSeats.toLocaleString('en-IN')} {c.lsSeatsLabel} ·{' '}
                          {st.vsSeats > 0
                            ? `${st.vsSeats.toLocaleString('en-IN')} ${c.vsSeatsLabel}${
                                st.latestAssemblyYear ? ` (${st.latestAssemblyYear})` : ''
                              }`
                            : c.utHubLabel}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#C8501F] shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 4. CASCADE BROWSER (LIVE LGD HIERARCHY OR STATIC STATE + LEVEL CONSTITUENCIES) */}
        <section className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 shadow-xs space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0E7A57]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{apiOffline ? c.staticBrowseEyebrow : c.browseEyebrow}</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
                {apiOffline ? c.staticBrowseTitle : c.browseTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#526176] leading-relaxed">
                {apiOffline ? c.staticBrowseSub : c.browseSub}
              </p>
            </div>

            {activeBrowseStateMeta && (
              <Link
                to={`/state/${activeBrowseStateMeta.stateSlug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-bold text-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
              >
                {c.viewStateHub}: {activeBrowseStateMeta.state}
                <ArrowRight className="w-3.5 h-3.5 text-[#C8501F]" />
              </Link>
            )}
          </div>

          {apiOffline ? (
            <>
              {/* Static Mode: State + Level + Filter Controls */}
              <div className="grid sm:grid-cols-3 gap-4 bg-[#FAF8F4] border border-[#E5DFD3] rounded-2xl p-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#13233A]">{c.stateLabel}</span>
                  <select
                    value={browseState}
                    onChange={(e) => handleBrowseStateChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                  >
                    {states.length === 0 && (
                      <option value="rajasthan">{c.rajasthanFallback}</option>
                    )}
                    {states.map((st) => (
                      <option key={st.stateSlug} value={st.stateSlug}>
                        {st.state}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#13233A]">{c.levelLabel}</span>
                  <select
                    value={staticBrowseLevel}
                    onChange={(e) => {
                      setStaticBrowseLevel(e.target.value as StaticLevelFilter);
                      setStaticShowAllSeats(false);
                    }}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                  >
                    <option value="ALL">{c.levelAll}</option>
                    <option value="Lok Sabha">{c.levelLokSabha}</option>
                    <option value="Assembly">{c.levelAssembly}</option>
                    <option value="Panchayat">{c.levelPanchayat}</option>
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#13233A]">{c.filterSeatsLabel}</span>
                  <div className="relative">
                    <Filter className="w-3.5 h-3.5 text-[#526176] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      aria-label={c.filterSeatsLabel}
                      value={browseLocalFilter}
                      onChange={(e) => {
                        setBrowseLocalFilter(e.target.value);
                        setStaticShowAllSeats(false);
                      }}
                      placeholder={c.filterSeatsPlaceholder}
                      className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm text-[#13233A] placeholder:text-[#526176] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                    />
                  </div>
                </label>
              </div>

              <div aria-live="polite" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#13233A] tabular">
                      {c.showingSeats(visibleStaticBrowseSeats.length, filteredStaticBrowseSeats.length)}
                    </span>
                    {browsing && <Loader2 className="w-4 h-4 animate-spin text-[#C8501F]" />}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                    {(
                      [
                        ['ALL', c.levelAll],
                        ['Lok Sabha', c.levelLokSabha],
                        ['Assembly', c.levelAssembly],
                        ['Panchayat', c.levelPanchayat],
                      ] as const
                    ).map(([lvl, label]) => (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={staticBrowseLevel === lvl}
                        onClick={() => {
                          setStaticBrowseLevel(lvl);
                          setStaticShowAllSeats(false);
                        }}
                        className={`px-3 py-1.5 min-h-[44px] inline-flex items-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                          staticBrowseLevel === lvl
                            ? 'bg-[#13233A] text-white'
                            : 'bg-[#FAF8F4] border border-[#E5DFD3] text-[#526176] hover:text-[#13233A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {visibleStaticBrowseSeats.length > 0 ? (
                  <>
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {visibleStaticBrowseSeats.map((seat) =>
                        renderStaticSeatCard({
                          slug: seat.slug,
                          title: seat.title,
                          state: seat.state,
                          level: seat.level,
                          year: seat.year,
                          no: seat.constituencyNo,
                          leader: seat.leaderName,
                          party: seat.leaderParty,
                          color: seat.leaderPartyColor,
                          margin: seat.margin,
                          turnout: seat.turnout,
                        })
                      )}
                    </div>
                    {filteredStaticBrowseSeats.length > 24 && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          onClick={() => setStaticShowAllSeats((prev) => !prev)}
                          className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-bold text-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                        >
                          {staticShowAllSeats
                            ? c.showFewerSeats
                            : c.showAllSeats(filteredStaticBrowseSeats.length)}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  !browsing && (
                    <div className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] p-6 text-center space-y-3">
                      <div className="text-xs sm:text-sm font-semibold text-[#526176]">
                        {c.noStaticSeatsMatch}
                      </div>
                      {(staticBrowseLevel !== 'ALL' || browseLocalFilter) && (
                        <button
                          type="button"
                          onClick={() => {
                            setStaticBrowseLevel('ALL');
                            setBrowseLocalFilter('');
                            setStaticShowAllSeats(false);
                          }}
                          className="px-4 py-2 min-h-[44px] rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                        >
                          {c.resetFilterBtn}
                        </button>
                      )}
                    </div>
                  )
                )}
              </div>
            </>
          ) : (
            <>
              {/* Live Mode: 3-Column LGD Cascade Controls */}
              <div className="grid sm:grid-cols-3 gap-4 bg-[#FAF8F4] border border-[#E5DFD3] rounded-2xl p-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#13233A]">{c.stateLabel}</span>
                  <select
                    value={browseState}
                    onChange={(e) => handleBrowseStateChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                  >
                    {states.length === 0 && (
                      <option value="rajasthan">{c.rajasthanFallback}</option>
                    )}
                    {states.map((st) => (
                      <option key={st.stateSlug} value={st.stateSlug}>
                        {st.state}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#13233A]">
                    {c.districtLabel}{' '}
                    {browseDistricts.length > 0 && `(${browseDistricts.length.toLocaleString('en-IN')})`}
                  </span>
                  <select
                    value={browseDistrict}
                    disabled={browseDistricts.length === 0}
                    onChange={(e) => handleBrowseDistrictChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                  >
                    <option value="">{c.selectDistrictPrompt}</option>
                    {browseDistricts.map((d) => (
                      <option key={d} value={d}>
                        {districtName(d, lang)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold text-[#13233A]">
                    {c.blockLabel}{' '}
                    {browseBlocks.length > 0 && `(${browseBlocks.length.toLocaleString('en-IN')})`}
                  </span>
                  <select
                    value={browseBlock}
                    disabled={!browseDistrict || browseBlocks.length === 0}
                    onChange={(e) => handleBrowseBlockChange(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                  >
                    <option value="">{c.allBlocksOption}</option>
                    {browseBlocks.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Prompt + Quick District Chips when no district selected yet */}
              {!browseDistrict && (
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm text-[#526176]">{c.selectDistrictHint}</p>
                  {browseDistricts.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {browseDistricts.slice(0, 18).map((dist) => (
                        <button
                          key={dist}
                          type="button"
                          onClick={() => handleBrowseDistrictChange(dist)}
                          className="px-3.5 py-1.5 min-h-[44px] inline-flex items-center rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] hover:text-[#C8501F] text-xs font-semibold text-[#13233A] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                        >
                          {dist}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Cascade Browse Places Grid */}
              {browseDistrict && (
                <div aria-live="polite" className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#13233A] tabular">
                        {c.showingPlaces(filteredBrowsePlaces.length)}
                      </span>
                      {browsing && <Loader2 className="w-4 h-4 animate-spin text-[#C8501F]" />}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <div className="relative w-full sm:w-56">
                        <Filter className="w-3.5 h-3.5 text-[#526176] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          aria-label={c.filterInDistrictLabel}
                          value={browseLocalFilter}
                          onChange={(e) => setBrowseLocalFilter(e.target.value)}
                          placeholder={c.filterInDistrictPlaceholder}
                          className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] text-xs text-[#13233A] placeholder:text-[#526176] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] focus:border-[#C8501F]"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                        {(
                          [
                            ['ALL', c.typeAll],
                            ['village', c.typeVillage],
                            ['gp', c.typeGp],
                            ['ulb', c.typeUlb],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={browsePlaceType === key}
                            onClick={() => setBrowsePlaceType(key)}
                            className={`px-3 py-1.5 min-h-[44px] inline-flex items-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F] ${
                              browsePlaceType === key
                                ? 'bg-[#13233A] text-white'
                                : 'bg-[#FAF8F4] border border-[#E5DFD3] text-[#526176] hover:text-[#13233A]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {browseTotalInSelection > browsePlaces.length && (
                    <div className="rounded-xl bg-[#FEF3C7]/60 border border-[#B45309]/25 px-3.5 py-2.5 text-xs text-[#13233A] flex items-start gap-2">
                      <Info className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      <span>{c.truncatedNotice(browsePlaces.length, browseTotalInSelection)}</span>
                    </div>
                  )}

                  {filteredBrowsePlaces.length > 0 ? (
                    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredBrowsePlaces.map(renderPlaceCard)}
                    </div>
                  ) : (
                    !browsing && (
                      <div className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] p-6 text-center space-y-3">
                        <div className="text-xs sm:text-sm text-[#526176]">{c.noSearchHits}</div>
                        {(browsePlaceType !== 'ALL' || browseLocalFilter) && (
                          <button
                            type="button"
                            onClick={() => {
                              setBrowsePlaceType('ALL');
                              setBrowseLocalFilter('');
                            }}
                            className="px-4 py-2 min-h-[44px] rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8501F]"
                          >
                            {c.resetFilterBtn}
                          </button>
                        )}
                      </div>
                    )
                  )}
                </div>
              )}
            </>
          )}
        </section>

        <CivicNextStepsSection cards={villageNextStepCards} />
      </div>
    </div>
  );
};
