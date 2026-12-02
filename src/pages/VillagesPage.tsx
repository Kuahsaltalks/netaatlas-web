import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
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
import { loadStatesSummary, StateSummaryMeta } from '../services/dataLoader';
import { useApp } from '../context/AppContext';

const QUICK_CHIPS = ['306103', 'Bornari', 'Kotputli', 'Rae Bareli', 'Varanasi', 'Andheri'];

const COPY = {
  en: {
    breadcrumbHome: 'Home',
    breadcrumbCurrent: 'Villages, Panchayats & Pincodes',
    verifiedBadge: 'LGD 2026-11-30 Verified',
    liveIndexLabel: 'Live SQLite FTS5 Index',
    placesUnit: 'Places',
    sarpanchUnit: 'Sarpanch',
    leadersUnit: 'MPs/MLAs',
    offlineBadge: 'Static Snapshot Fallback',
    heroTitle: 'Find Your Village, Gram Panchayat, Ward or Pincode',
    heroSub:
      'Search India’s Local Government Directory (LGD) across every village, Gram Panchayat, and urban local body — mapped directly to your Assembly (MLA) and Lok Sabha (MP) seats.',
    statsBanner: '677,777+ Villages · 258,715 Gram Panchayats · 5,050 Municipalities',
    allStatesOption: 'All India (36 States & UTs)',
    searchPlaceholder: 'Type village, Gram Panchayat, city/town, or 6-digit Pincode (e.g. 306103, Bornari)...',
    searchBtn: 'Search',
    clearBtn: 'Clear',
    quickTry: 'Try searching:',
    offlineTitle: 'Live village database API is currently offline',
    offlineDesc:
      'The interactive /api SQLite FTS5 search server is not running in this environment right now. You can still browse all 36 State & UT hubs, use the Representative Finder, or check verified MP/MLA directories below.',
    openFinder: 'Open Representative Finder',
    openElections: 'Browse State Hubs',
    openSansad: 'All 540 Sansad MPs',
    jumpStateLabel: 'Jump directly to any State / UT Hub:',
    searchEyebrow: 'FTS5 Instant Lookup',
    searchResultsTitle: 'Search Results',
    searchingMsg: 'Searching 941,542+ Indian places, Sarpanch & MP/MLA records...',
    placesTab: 'Villages, GPs & ULBs',
    sarpanchTab: 'Sarpanch Winners',
    leadersTab: 'MPs & MLAs',
    noSearchHits: 'No matching village, panchayat, pincode, or leader found for this query.',
    noSearchHint: 'Check spelling, try a 6-digit pincode, or switch State filter back to All India.',
    browseEyebrow: 'LGD Administrative Cascade',
    browseTitle: 'Browse by State, District & Block',
    browseSub:
      'Explore administrative hierarchies across all 36 States & Union Territories without typing — select a State, District, and Block to list Villages, Gram Panchayats, and Urban Bodies.',
    stateLabel: 'State / Union Territory',
    districtLabel: 'District',
    blockLabel: 'Block / Tehsil',
    allBlocksOption: 'All Blocks in District',
    selectDistrictPrompt: 'Select a District...',
    selectDistrictHint: 'Pick any district above (or tap a quick district chip below) to view its Villages, Gram Panchayats, and Urban Bodies.',
    browseOfflineNote: 'District & Block hierarchy requires the live /api server. Open the State Hub directly above to view verified Lok Sabha & Assembly seats.',
    viewStateHub: 'View State Elections Hub',
    typeAll: 'All Types',
    typeVillage: 'Village',
    typeGp: 'Gram Panchayat',
    typeUlb: 'Urban Body',
    mlaSeatLabel: 'Assembly (MLA)',
    mpSeatLabel: 'Lok Sabha (MP)',
    stateHubFallback: 'State Hub',
    sarpanchSectionTitle: 'Matching Sarpanch Election Winners (SEC Verified)',
    leadersSectionTitle: 'Matching Sitting MPs & MLAs',
    unopposedBadge: 'Elected Unopposed',
    officialPdf: 'Official SEC Pledge PDF →',
    viewSeatTally: 'View Seat Tally →',
    viewMpProfile: 'MP Profile',
    panchayatHubLink: 'Open Sarpanch Hub →',
    votesLabel: 'Votes',
    marginSuffix: 'margin',
    turnoutLabel: 'Turnout',
    runnerUpLabel: 'Runner-up',
    declaredCaseSingular: 'declared case',
    declaredCasePlural: 'declared cases',
    hubSuffix: 'Hub →',
    showingPlaces: (n: number) => `Showing ${n} verified local records`,
    filterInDistrictPlaceholder: 'Filter places inside selection...',
  },
  hi: {
    breadcrumbHome: 'होम',
    breadcrumbCurrent: 'गाँव, ग्राम पंचायत, नगर निकाय और पिनकोड',
    verifiedBadge: 'LGD 2026-11-30 सत्यापित',
    liveIndexLabel: 'लाइव SQLite FTS5 इंडेक्स',
    placesUnit: 'स्थान',
    sarpanchUnit: 'सरपंच',
    leadersUnit: 'सांसद/विधायक',
    offlineBadge: 'स्टैटिक स्नैपशॉट मोड',
    heroTitle: 'अपना गाँव, ग्राम पंचायत, नगर निकाय या पिनकोड खोजें',
    heroSub:
      'भारत की आधिकारिक लोकल गवर्नमेंट डायरेक्टरी (LGD) से हर गाँव, ग्राम पंचायत और शहरी निकाय की जानकारी — सीधे आपकी विधानसभा (MLA) और लोकसभा (MP) सीट से जुड़ी हुई।',
    statsBanner: '677,777+ Villages · 258,715 Gram Panchayats · 5,050 Municipalities',
    allStatesOption: 'सम्पूर्ण भारत (36 राज्य व केंद्र शासित प्रदेश)',
    searchPlaceholder: 'गाँव, ग्राम पंचायत, शहर या 6-अंकीय पिनकोड लिखें (जैसे 306103, Bornari)...',
    searchBtn: 'खोजें',
    clearBtn: 'साफ़ करें',
    quickTry: 'उदाहरण खोजें:',
    offlineTitle: 'लाइव विलेज सर्च API अभी उपलब्ध नहीं है',
    offlineDesc:
      'इस समय /api SQLite FTS5 सर्वर चालू नहीं है। आप नीचे सभी 36 राज्यों और केंद्र शासित प्रदेशों के हब, जनप्रतिनिधि फाइंडर और सांसद/विधायक निर्देशिका देख सकते हैं।',
    openFinder: 'जनप्रतिनिधि फाइंडर खोलें',
    openElections: 'राज्य चुनाव हब देखें',
    openSansad: 'सभी 540 सांसद देखें',
    jumpStateLabel: 'सीधे किसी भी राज्य / केंद्र शासित प्रदेश के हब पर जाएँ:',
    searchEyebrow: 'FTS5 त्वरित खोज',
    searchResultsTitle: 'खोज परिणाम',
    searchingMsg: '9,41,542+ भारतीय स्थान, सरपंच व सांसद/विधायक रिकॉर्ड खोजे जा रहे हैं...',
    placesTab: 'गाँव, पंचायत व निकाय',
    sarpanchTab: 'सरपंच विजेता',
    leadersTab: 'सांसद व विधायक',
    noSearchHits: 'इस खोज के लिए कोई गाँव, पंचायत, पिनकोड या जनप्रतिनिधि नहीं मिला।',
    noSearchHint: 'वर्तनी जांचें, 6-अंकीय पिनकोड डालें, या राज्य फ़िल्टर को सम्पूर्ण भारत पर रखें।',
    browseEyebrow: 'LGD प्रशासनिक पदानुक्रम',
    browseTitle: 'राज्य, जिला और ब्लॉक के अनुसार ब्राउज़ करें',
    browseSub:
      'बिना टाइप किए भारत के सभी 36 राज्यों और केंद्र शासित प्रदेशों के जिले, ब्लॉक, ग्राम पंचायत, गाँव और नगर निकाय देखें।',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    districtLabel: 'जिला',
    blockLabel: 'ब्लॉक / तहसील',
    allBlocksOption: 'जिले के सभी ब्लॉक',
    selectDistrictPrompt: 'जिला चुनें...',
    selectDistrictHint: 'ऊपर कोई जिला चुनें (या नीचे किसी जिले पर क्लिक करें) ताकि उस क्षेत्र के गाँव, ग्राम पंचायत और नगर निकाय दिखें।',
    browseOfflineNote: 'जिला और ब्लॉक पदानुक्रम के लिए लाइव /api सर्वर आवश्यक है। सत्यापित लोकसभा व विधानसभा सीटें देखने के लिए ऊपर राज्य हब खोलें।',
    viewStateHub: 'राज्य चुनाव हब देखें',
    typeAll: 'सभी प्रकार',
    typeVillage: 'गाँव',
    typeGp: 'ग्राम पंचायत',
    typeUlb: 'नगर निकाय',
    mlaSeatLabel: 'विधानसभा (MLA)',
    mpSeatLabel: 'लोकसभा (MP)',
    stateHubFallback: 'राज्य हब',
    sarpanchSectionTitle: 'संबंधित सरपंच चुनाव विजेता (SEC सत्यापित)',
    leadersSectionTitle: 'संबंधित सांसद व विधायक',
    unopposedBadge: 'निर्विरोध निर्वाचित',
    officialPdf: 'आधिकारिक SEC शपथ-पत्र PDF →',
    viewSeatTally: 'सीट का पूरा परिणाम →',
    viewMpProfile: 'सांसद प्रोफ़ाइल',
    panchayatHubLink: 'सरपंच हब खोलें →',
    votesLabel: 'वोट',
    marginSuffix: 'अंतर',
    turnoutLabel: 'मतदान',
    runnerUpLabel: 'उपविजेता',
    declaredCaseSingular: 'घोषित मामला',
    declaredCasePlural: 'घोषित मामले',
    hubSuffix: 'हब →',
    showingPlaces: (n: number) => `${n} सत्यापित स्थानीय रिकॉर्ड दिखाए जा रहे हैं`,
    filterInDistrictPlaceholder: 'चुने हुए क्षेत्र में नाम या पिनकोड फ़िल्टर करें...',
  },
} as const;

type PlaceTypeFilter = 'ALL' | 'village' | 'gp' | 'ulb';

function cleanRunnerUp(name: string | null | undefined, unopposed: number): string {
  if (unopposed === 1) return '';
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  const low = trimmed.toLowerCase();
  if (low === 'nan' || low === 'none' || low === 'null' || low === 'n/a') return '';
  return trimmed;
}

export const VillagesPage: React.FC = () => {
  const { lang } = useApp();
  const c = COPY[lang];

  const [health, setHealth] = useState<ApiHealth | null>(null);
  const [healthChecked, setHealthChecked] = useState(false);
  const [apiOffline, setApiOffline] = useState(false);

  const [states, setStates] = useState<StateSummaryMeta[]>([]);

  // Instant Unified Search State
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [searchResult, setSearchResult] = useState<UnifiedSearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchPlaceType, setSearchPlaceType] = useState<PlaceTypeFilter>('ALL');
  const searchReqRef = useRef(0);
  const lastSearchKeyRef = useRef('');

  // State + District + Block Cascade Browser State
  const [browseState, setBrowseState] = useState('rajasthan');
  const [browseDistrict, setBrowseDistrict] = useState('');
  const [browseBlock, setBrowseBlock] = useState('');
  const [browseDistricts, setBrowseDistricts] = useState<string[]>([]);
  const [browseBlocks, setBrowseBlocks] = useState<string[]>([]);
  const [browsePlaces, setBrowsePlaces] = useState<ApiPlace[]>([]);
  const [browsing, setBrowsing] = useState(false);
  const [browsePlaceType, setBrowsePlaceType] = useState<PlaceTypeFilter>('ALL');
  const [browseLocalFilter, setBrowseLocalFilter] = useState('');
  const browseReqRef = useRef(0);

  // Initial load: health + all 36 states/UTs
  useEffect(() => {
    let alive = true;
    apiHealth()
      .then((h) => {
        if (!alive) return;
        setHealth(h);
        setHealthChecked(true);
        if (!h || !h.ok) setApiOffline(true);
      })
      .catch(() => {
        if (!alive) return;
        setHealthChecked(true);
        setApiOffline(true);
      });

    loadStatesSummary()
      .then((summaryMap) => {
        if (!alive) return;
        const list = Object.values(summaryMap).sort((a, b) => a.state.localeCompare(b.state));
        setStates(list);
      })
      .catch(() => {});

    return () => {
      alive = false;
    };
  }, []);

  // Execute unified search
  const runSearch = async (rawQ: string, stFilter: string) => {
    const trimmed = rawQ.trim();
    if (trimmed.length < 2) {
      lastSearchKeyRef.current = '';
      setSearchResult(null);
      setSearching(false);
      return;
    }
    const key = `${trimmed}::${stFilter}`;
    lastSearchKeyRef.current = key;
    const reqId = ++searchReqRef.current;
    setSearching(true);
    try {
      const res = await apiUnifiedSearch(trimmed, stFilter || undefined, 24);
      if (searchReqRef.current !== reqId) return;
      setSearchResult(res);
      setApiOffline(false);
    } catch {
      if (searchReqRef.current !== reqId) return;
      setSearchResult(null);
      setApiOffline(true);
    } finally {
      if (searchReqRef.current === reqId) setSearching(false);
    }
  };

  // Debounced search on query / stateFilter change
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      lastSearchKeyRef.current = '';
      setSearchResult(null);
      setSearching(false);
      return;
    }
    const key = `${trimmed}::${stateFilter}`;
    if (lastSearchKeyRef.current === key) return;
    const timer = setTimeout(() => {
      void runSearch(trimmed, stateFilter);
    }, 220);
    return () => clearTimeout(timer);
  }, [query, stateFilter]);

  // Cascade browser effect
  useEffect(() => {
    if (!browseState) return;
    const reqId = ++browseReqRef.current;
    setBrowsing(true);
    apiBrowsePlaces(browseState, browseDistrict || undefined, browseBlock || undefined)
      .then((res) => {
        if (browseReqRef.current !== reqId) return;
        setBrowseDistricts(res.districts || []);
        setBrowseBlocks(res.blocks || []);
        setBrowsePlaces(res.places || []);
        setApiOffline(false);
      })
      .catch(() => {
        if (browseReqRef.current !== reqId) return;
        setBrowseDistricts([]);
        setBrowseBlocks([]);
        setBrowsePlaces([]);
        setApiOffline(true);
      })
      .finally(() => {
        if (browseReqRef.current === reqId) setBrowsing(false);
      });
  }, [browseState, browseDistrict, browseBlock]);

  const handleChipClick = (chip: string) => {
    setStateFilter('');
    setSearchPlaceType('ALL');
    setQuery(chip);
    void runSearch(chip, '');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query, stateFilter);
  };

  const clearSearch = () => {
    lastSearchKeyRef.current = '';
    setQuery('');
    setSearchResult(null);
    setSearchPlaceType('ALL');
  };

  const handleBrowseStateChange = (nextState: string) => {
    setBrowseState(nextState);
    setBrowseDistrict('');
    setBrowseBlock('');
    setBrowsePlaceType('ALL');
    setBrowseLocalFilter('');
  };

  const handleBrowseDistrictChange = (nextDistrict: string) => {
    setBrowseDistrict(nextDistrict);
    setBrowseBlock('');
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
      cls: 'bg-[#FDF0E9] text-[#C8501F] border-[#C8501F]/25',
      icon: <Home className="w-3 h-3" />,
    };
  };

  const renderPlaceCard = (place: ApiPlace) => {
    const badge = getPlaceTypeBadge(place.place_type);
    const hierarchyParts: string[] = [];
    if (place.gp_name && place.place_type !== 'gp') {
      hierarchyParts.push(`GP ${place.gp_name}`);
    }
    if (place.block_name) {
      hierarchyParts.push(place.block_name);
    }
    if (place.district_name) {
      hierarchyParts.push(place.district_name);
    }
    if (place.state_name) {
      hierarchyParts.push(place.state_name);
    }

    const acTarget = place.ac_slug ? `/seat/${place.ac_slug}` : `/state/${place.state_slug}`;
    const pcTarget = place.pc_slug ? `/seat/${place.pc_slug}` : `/state/${place.state_slug}`;

    const acLabel = place.ac_name
      ? `${place.ac_name}${place.ac_no && place.ac_no > 0 ? ` (#${place.ac_no})` : ''}`
      : `${place.state_name} · ${c.stateHubFallback}`;

    const pcLabel = place.pc_name
      ? `${place.pc_name}${place.pc_no && place.pc_no > 0 ? ` (#${place.pc_no})` : ''}`
      : `${place.state_name} · ${c.stateHubFallback}`;

    return (
      <article
        key={`${place.place_type}-${place.id}-${place.lgd_code}`}
        className="bg-white border border-[#E5DFD3] hover:border-[#13233A]/40 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs transition"
      >
        <div className="space-y-2.5">
          {/* Top metadata row: Place type + LGD Code + Pincode */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badge.cls}`}
            >
              {badge.icon}
              {badge.label}
            </span>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F4EFE6] text-[#526176]">
                <Hash className="w-3 h-3" />
                LGD {place.lgd_code}
              </span>
              {place.pincode && (
                <button
                  type="button"
                  onClick={() => handleChipClick(place.pincode)}
                  title={`PIN ${place.pincode}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] text-[#13233A] font-bold transition"
                >
                  PIN {place.pincode}
                </button>
              )}
            </div>
          </div>

          {/* Place Title & Hierarchy */}
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#13233A] leading-snug">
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
            className="group rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] hover:border-[#C8501F] hover:bg-[#FDF0E9]/60 px-3 py-2 transition flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#C8501F] truncate">
                {c.mlaSeatLabel}
                {!place.ac_slug && place.ac_name ? ` · ${c.stateHubFallback}` : ''}
              </div>
              <div className="text-xs font-bold text-[#13233A] truncate">{acLabel}</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#526176] group-hover:text-[#C8501F] shrink-0" />
          </Link>

          <Link
            to={pcTarget}
            className="group rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] hover:border-[#0E7A57] hover:bg-[#E6F4EE]/60 px-3 py-2 transition flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0E7A57] truncate">
                {c.mpSeatLabel}
                {!place.pc_slug && place.pc_name ? ` · ${c.stateHubFallback}` : ''}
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
    const hasVotes = row.unopposed !== 1 && row.winner_votes !== null && row.winner_votes > 0;
    const hasMargin = row.unopposed !== 1 && row.margin !== null && row.margin > 0;
    const hasTurnout = row.unopposed !== 1 && row.turnout_pct !== null && row.turnout_pct > 0;

    return (
      <article
        key={row.id}
        className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 shadow-2xs"
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-[11px] font-bold">
              {row.category || 'General'}
            </span>
            <div className="flex items-center gap-1.5">
              {row.unopposed === 1 && (
                <span className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-[10px] font-bold">
                  {c.unopposedBadge}
                </span>
              )}
              <span className="text-[11px] font-mono text-[#526176]">{row.year}</span>
            </div>
          </div>

          <div>
            <h3 className="font-editorial text-xl font-semibold text-[#13233A]">{row.panchayat}</h3>
            <p className="text-xs text-[#526176]">
              {row.block} · {row.district} · {row.state_name}
            </p>
          </div>

          <div className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#13233A]">{row.winner_name}</span>
              <span className="px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-[10px] font-bold text-[#526176]">
                {row.party || 'IND'}
              </span>
            </div>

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
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[11px] text-[#526176]">{row.source_name}</span>
          {row.source_url ? (
            <a
              href={row.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#C8501F] hover:underline"
            >
              {c.officialPdf}
              <ExternalLink className="w-3 h-3" />
            </a>
          ) : (
            <Link
              to={`/state/${row.state_slug}`}
              className="font-bold text-[#13233A] hover:text-[#C8501F]"
            >
              {row.state_name} {c.hubSuffix}
            </Link>
          )}
        </div>
      </article>
    );
  };

  const renderLeaderCard = (leader: ApiLeaderHit) => {
    const seatTarget = leader.seat_slug ? `/seat/${leader.seat_slug}` : `/state/${leader.state_slug}`;
    return (
      <article
        key={leader.id}
        className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 shadow-2xs"
        style={{ borderLeft: `4px solid ${leader.party_color || '#13233A'}` }}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-[#526176]">
              {leader.house} {leader.year}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F4EFE6] text-[#13233A]">
              {leader.party}
            </span>
          </div>

          <div>
            <h3 className="font-bold text-base text-[#13233A]">{leader.name}</h3>
            <p className="text-xs text-[#526176]">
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
            {leader.declared_cases !== null && leader.declared_cases > 0 && (
              <span className="text-[#B45309] font-semibold">
                {leader.declared_cases}{' '}
                {leader.declared_cases === 1 ? c.declaredCaseSingular : c.declaredCasePlural}
              </span>
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#E5DFD3] flex items-center justify-between gap-2 text-xs">
          <Link to={seatTarget} className="font-bold text-[#C8501F] hover:underline">
            {c.viewSeatTally}
          </Link>
          {leader.house === 'Lok Sabha' && (
            <Link
              to={`/neta/${leader.id}`}
              className="font-semibold text-[#526176] hover:text-[#13233A]"
            >
              {c.viewMpProfile}
            </Link>
          )}
        </div>
      </article>
    );
  };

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

  const activeBrowseStateMeta = states.find((s) => s.stateSlug === browseState);

  return (
    <div className="space-y-10 pb-12">
      {/* 1. HERO & INSTANT SEARCH */}
      <section className="relative bg-[#13233A] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/images/hero-civic.jpg"
            alt="Indian civic square and local administration"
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
              <Link to="/" className="hover:text-white transition">
                {c.breadcrumbHome}
              </Link>
              <span>/</span>
              <span className="text-amber-300 font-semibold">{c.breadcrumbCurrent}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[11px] font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {c.verifiedBadge}
              </span>
              {healthChecked && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold tabular ${
                    health?.ok
                      ? 'bg-white/10 border-white/20 text-amber-200'
                      : 'bg-amber-500/20 border-amber-400/30 text-amber-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      health?.ok ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  {health?.ok
                    ? `${c.liveIndexLabel}: ${health.placesCount.toLocaleString()} ${c.placesUnit}`
                    : c.offlineBadge}
                </span>
              )}
            </div>
          </div>

          <div className="max-w-3xl space-y-3">
            <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-[1.12] tracking-tight">
              {c.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              {c.heroSub}
            </p>
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 backdrop-blur border border-white/15 text-xs sm:text-sm font-semibold text-white tabular">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{c.statsBanner}</span>
              {health?.ok && (
                <span className="text-amber-200 text-xs">
                  · {health.localResultsCount.toLocaleString()} {c.sarpanchUnit} ·{' '}
                  {health.leadersCount.toLocaleString()} {c.leadersUnit}
                </span>
              )}
            </div>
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
              className="md:w-56 px-3 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] text-xs sm:text-sm font-semibold text-[#13233A] focus:outline-none focus:border-[#C8501F]"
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
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={c.searchPlaceholder}
                className="w-full py-2 text-sm text-[#13233A] placeholder:text-[#526176] bg-transparent focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="p-1 rounded-lg text-[#526176] hover:bg-[#F4EFE6]"
                  aria-label={c.clearBtn}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-sm font-bold transition shrink-0 inline-flex items-center justify-center gap-2"
            >
              {searching && <Loader2 className="w-4 h-4 animate-spin" />}
              {c.searchBtn}
            </button>
          </form>

          {/* Preset Chips */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-300">{c.quickTry}</span>
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleChipClick(chip)}
                className={`px-3 py-1 rounded-full border font-semibold transition ${
                  query.trim().toLowerCase() === chip.toLowerCase()
                    ? 'bg-[#C8501F] border-[#C8501F] text-white'
                    : 'bg-white/12 hover:bg-white/22 border-white/20 text-white'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        {/* 2. GRACEFUL OFFLINE FALLBACK */}
        {apiOffline && (
          <section className="bg-[#FEF3C7]/65 border border-[#B45309]/30 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-1 flex-1">
                <h2 className="font-bold text-base text-[#13233A]">{c.offlineTitle}</h2>
                <p className="text-xs sm:text-sm text-[#526176] leading-relaxed">{c.offlineDesc}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition"
              >
                <Compass className="w-3.5 h-3.5" />
                {c.openFinder}
              </Link>
              <Link
                to="/elections"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#13233A] hover:bg-[#1E3352] text-white text-xs font-bold transition"
              >
                <MapPin className="w-3.5 h-3.5" />
                {c.openElections}
              </Link>
              <Link
                to="/sansad"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E5DFD3] hover:border-[#13233A] text-[#13233A] text-xs font-bold transition"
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
                      className="px-2.5 py-1 rounded-lg bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-semibold text-[#13233A] transition"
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
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
                  {c.searchEyebrow}
                </div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
                  {c.searchResultsTitle}: &ldquo;{query.trim()}&rdquo;
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs tabular">
                {searchResult && (
                  <>
                    <span className="px-3 py-1 rounded-full bg-white border border-[#E5DFD3] font-bold text-[#13233A]">
                      {searchResult.places.length} {c.placesTab}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57] font-bold">
                      {searchResult.localResults.length} {c.sarpanchTab}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FDF0E9] text-[#C8501F] font-bold">
                      {searchResult.leaders.length} {c.leadersTab}
                    </span>
                  </>
                )}
                <button
                  type="button"
                  onClick={clearSearch}
                  className="px-3 py-1 rounded-full bg-[#13233A] text-white font-bold hover:bg-[#1E3352] transition"
                >
                  {c.clearBtn}
                </button>
              </div>
            </div>

            {searching && !searchResult && (
              <div className="bg-white border border-[#E5DFD3] rounded-2xl p-10 text-center text-sm text-[#526176] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#C8501F]" />
                <span>{c.searchingMsg}</span>
              </div>
            )}

            {!searching &&
              searchResult &&
              searchResult.places.length === 0 &&
              searchResult.localResults.length === 0 &&
              searchResult.leaders.length === 0 && (
                <div className="bg-white border border-[#E5DFD3] rounded-2xl p-8 text-center space-y-2">
                  <div className="font-bold text-base text-[#13233A]">{c.noSearchHits}</div>
                  <p className="text-xs sm:text-sm text-[#526176]">{c.noSearchHint}</p>
                </div>
              )}

            {/* Places hits */}
            {searchPlaces.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-editorial text-xl font-semibold text-[#13233A]">
                    {c.placesTab} ({filteredSearchPlaces.length})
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
                        onClick={() => setSearchPlaceType(key)}
                        className={`px-3 py-1 rounded-lg transition ${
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

                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredSearchPlaces.map(renderPlaceCard)}
                </div>
              </div>
            )}

            {/* Matching Sarpanch Winners */}
            {searchResult && searchResult.localResults.length > 0 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                    <Award className="w-5 h-5 text-[#0E7A57]" />
                    {c.sarpanchSectionTitle} ({searchResult.localResults.length})
                  </h3>
                  <Link
                    to="/panchayat"
                    className="text-xs font-bold text-[#0E7A57] hover:underline"
                  >
                    {c.panchayatHubLink}
                  </Link>
                </div>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {searchResult.localResults.map(renderLocalResultCard)}
                </div>
              </div>
            )}

            {/* Matching MP / MLA Leaders */}
            {searchResult && searchResult.leaders.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-editorial text-xl font-semibold text-[#13233A] flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-[#C8501F]" />
                  {c.leadersSectionTitle} ({searchResult.leaders.length})
                </h3>
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {searchResult.leaders.map(renderLeaderCard)}
                </div>
              </div>
            )}
          </section>
        )}

        {/* 4. STATE + DISTRICT + BLOCK CASCADE BROWSER */}
        <section className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 shadow-xs space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0E7A57]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{c.browseEyebrow}</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A]">
                {c.browseTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#526176] leading-relaxed">{c.browseSub}</p>
            </div>

            {activeBrowseStateMeta && (
              <Link
                to={`/state/${activeBrowseStateMeta.stateSlug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-bold text-[#13233A] transition"
              >
                {c.viewStateHub}: {activeBrowseStateMeta.state}
                <ArrowRight className="w-3.5 h-3.5 text-[#C8501F]" />
              </Link>
            )}
          </div>

          {/* 3-Column Cascade Controls */}
          <div className="grid sm:grid-cols-3 gap-4 bg-[#FAF8F4] border border-[#E5DFD3] rounded-2xl p-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#13233A]">{c.stateLabel}</span>
              <select
                value={browseState}
                onChange={(e) => handleBrowseStateChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] focus:outline-none focus:border-[#C8501F]"
              >
                {states.length === 0 && <option value="rajasthan">Rajasthan</option>}
                {states.map((st) => (
                  <option key={st.stateSlug} value={st.stateSlug}>
                    {st.state}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#13233A]">
                {c.districtLabel} {browseDistricts.length > 0 && `(${browseDistricts.length})`}
              </span>
              <select
                value={browseDistrict}
                disabled={browseDistricts.length === 0}
                onChange={(e) => handleBrowseDistrictChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] disabled:opacity-60 focus:outline-none focus:border-[#C8501F]"
              >
                <option value="">{c.selectDistrictPrompt}</option>
                {browseDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#13233A]">
                {c.blockLabel} {browseBlocks.length > 0 && `(${browseBlocks.length})`}
              </span>
              <select
                value={browseBlock}
                disabled={!browseDistrict || browseBlocks.length === 0}
                onChange={(e) => setBrowseBlock(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-white text-sm font-medium text-[#13233A] disabled:opacity-60 focus:outline-none focus:border-[#C8501F]"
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
              {apiOffline && browseDistricts.length === 0 && !browsing ? (
                <p className="text-xs sm:text-sm text-[#526176]">{c.browseOfflineNote}</p>
              ) : (
                <p className="text-xs sm:text-sm text-[#526176]">{c.selectDistrictHint}</p>
              )}
              {browseDistricts.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {browseDistricts.slice(0, 18).map((dist) => (
                    <button
                      key={dist}
                      type="button"
                      onClick={() => handleBrowseDistrictChange(dist)}
                      className="px-3 py-1.5 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#C8501F] hover:text-[#C8501F] text-xs font-semibold text-[#13233A] transition"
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
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#13233A] tabular">
                    {c.showingPlaces(filteredBrowsePlaces.length)}
                  </span>
                  {browsing && <Loader2 className="w-4 h-4 animate-spin text-[#C8501F]" />}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Filter className="w-3.5 h-3.5 text-[#526176] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={browseLocalFilter}
                      onChange={(e) => setBrowseLocalFilter(e.target.value)}
                      placeholder={c.filterInDistrictPlaceholder}
                      className="pl-8 pr-3 py-1.5 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] text-xs text-[#13233A] focus:outline-none focus:border-[#C8501F]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-xs font-bold">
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
                        onClick={() => setBrowsePlaceType(key)}
                        className={`px-2.5 py-1 rounded-lg transition ${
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

              {filteredBrowsePlaces.length > 0 ? (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredBrowsePlaces.map(renderPlaceCard)}
                </div>
              ) : (
                !browsing && (
                  <div className="rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] p-6 text-center text-xs sm:text-sm text-[#526176]">
                    {c.noSearchHits}
                  </div>
                )
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
