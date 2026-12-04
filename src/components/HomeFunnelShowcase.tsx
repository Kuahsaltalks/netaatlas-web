import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BellRing,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Compass,
  FileCheck2,
  HelpCircle,
  History,
  Landmark,
  MapPin,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiListAlerts, apiToggleAlert } from '../services/api';
import {
  CIVIC_MILESTONES,
  clearRecentRoutes,
  downloadCalendarReminderIcs,
  getRecentRoutes,
  RecentVisitItem,
} from '../utils/recentActivity';

const QUICK_POPULAR_JUMPS = [
  {
    path: '/seat/lok-sabha-2024-uttar-pradesh-varanasi',
    labelEn: 'Varanasi (PM Seat)',
    labelHi: 'वाराणसी (PM सीट)',
    badgeEn: 'Lok Sabha',
    badgeHi: 'लोक सभा',
  },
  {
    path: '/seat/local-2020-rajasthan-bornadi',
    labelEn: 'Bornadi Gram Panchayat',
    labelHi: 'बोरनाडी ग्राम पंचायत',
    badgeEn: 'Sarpanch SEC',
    badgeHi: 'सरपंच SEC',
  },
  {
    path: '/state/uttar-pradesh',
    labelEn: 'Uttar Pradesh (403 VS)',
    labelHi: 'उत्तर प्रदेश (403 सीटें)',
    badgeEn: 'State Atlas',
    badgeHi: 'राज्य एटलस',
  },
];

/**
 * Continuity bar inspired by high-retention directories ("Opened recently on this device" + Watchlist count).
 */
export const RecentAndWatchlistStrip: React.FC = () => {
  const { lang, setSearchOpen } = useApp();
  const [recents, setRecents] = useState<RecentVisitItem[]>(() => getRecentRoutes());
  const [alerts, setAlerts] = useState<string[]>([]);

  useEffect(() => {
    setRecents(getRecentRoutes());
    apiListAlerts().then(setAlerts).catch(() => {});
  }, []);

  const hasRecents = recents.length > 0;

  return (
    <section
      aria-label={lang === 'hi' ? 'हाल ही में देखे गए रिकॉर्ड व रिमाइंडर' : 'Recently viewed records and watchlist'}
      className="max-w-7xl mx-auto px-4 sm:px-6"
    >
      <div className="bg-white border border-[#E5DFD3] rounded-2xl p-3.5 sm:p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#13233A] shrink-0">
            <History className="w-3.5 h-3.5 text-[#C8501F]" aria-hidden="true" />
            {hasRecents
              ? lang === 'hi'
                ? 'इस डिवाइस पर हाल ही में देखा गया:'
                : 'Opened recently on this device:'
              : lang === 'hi'
                ? 'तुरंत शुरू करें:'
                : 'Popular citizen jumps:'}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {(hasRecents ? recents.slice(0, 4) : QUICK_POPULAR_JUMPS).map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#FDF0E9] border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-semibold text-[#13233A] transition"
              >
                <span className="truncate max-w-[175px]">
                  {lang === 'hi' ? item.labelHi : item.labelEn}
                </span>
                <span className="text-[10px] font-bold text-[#0E7A57]">
                  {lang === 'hi' ? item.badgeHi : item.badgeEn}
                </span>
              </Link>
            ))}

            {hasRecents && (
              <button
                type="button"
                onClick={() => {
                  clearRecentRoutes();
                  setRecents([]);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold text-[#526176] hover:text-[#C8501F] transition"
                title={lang === 'hi' ? 'हाल का इतिहास साफ़ करें' : 'Clear recent history'}
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" />
                <span>{lang === 'hi' ? 'साफ़ करें' : 'Clear'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E5DFD3]">
          <a
            href="#reminder-hub"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F4EE] border border-[#0E7A57]/20 text-[#0E7A57] text-xs font-bold hover:bg-[#0E7A57] hover:text-white transition"
          >
            <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'hi'
                ? `${alerts.length} रिमाइंडर सेव`
                : `${alerts.length} Saved Reminders`}
            </span>
          </a>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#13233A] hover:bg-[#1E3557] text-white text-xs font-bold transition"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'hi' ? 'सीट / गाँव खोजें' : 'Global Search'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};

interface FlowNode {
  step: number;
  icon: React.ReactNode;
  titleEn: string;
  titleHi: string;
  subEn: string;
  subHi: string;
  actionEn: string;
  actionHi: string;
  to: string;
  accent: string;
}

const FLOW_NODES: FlowNode[] = [
  {
    step: 1,
    icon: <MapPin className="w-4 h-4" />,
    titleEn: 'Village or Pincode',
    titleHi: 'गाँव या पिनकोड',
    subEn: 'Match LGD village across 6.77L+ places',
    subHi: '6.77 लाख+ LGD गाँवों में स्थान खोजें',
    actionEn: 'Find Village →',
    actionHi: 'गाँव खोजें →',
    to: '/villages',
    accent: '#C8501F',
  },
  {
    step: 2,
    icon: <Users className="w-4 h-4" />,
    titleEn: 'Gram Panchayat & Ward',
    titleHi: 'ग्राम पंचायत व वार्ड',
    subEn: 'Inspect 23,450+ SEC Sarpanch winners',
    subHi: '23,450+ सरपंच परिणाम व निकाय देखें',
    actionEn: 'Open Panchayat →',
    actionHi: 'पंचायत देखें →',
    to: '/panchayat',
    accent: '#0E7A57',
  },
  {
    step: 3,
    icon: <Building2 className="w-4 h-4" />,
    titleEn: 'Vidhan Sabha MLA Seat',
    titleHi: 'विधान सभा (MLA सीट)',
    subEn: 'Compare 4,122 MLAs, margins & party tally',
    subHi: '4,122 विधायकों, मत अंतर व दलवार आँकड़े',
    actionEn: 'Explore States →',
    actionHi: 'विधान सभा →',
    to: '/elections',
    accent: '#2563EB',
  },
  {
    step: 4,
    icon: <Landmark className="w-4 h-4" />,
    titleEn: 'Lok Sabha Sansad MP',
    titleHi: 'लोक सभा (सांसद MP)',
    subEn: '540 sitting MPs + Form 26 criminal/asset data',
    subHi: '540 वर्तमान सांसद व फॉर्म 26 हलफनामा',
    actionEn: 'Open Sansad →',
    actionHi: 'संसद खोलें →',
    to: '/sansad',
    accent: '#7C3AED',
  },
  {
    step: 5,
    icon: <FileCheck2 className="w-4 h-4" />,
    titleEn: 'Verify & Save Reminder',
    titleHi: 'सत्यापन व रिमाइंडर सेव',
    subEn: 'Save watchlist alerts & audit ECI/ADR links',
    subHi: 'अलर्ट सेव करें व ECI/ADR स्रोत जाँचें',
    actionEn: 'Verify Sources →',
    actionHi: 'स्रोत जाँचें →',
    to: '/methodology',
    accent: '#13233A',
  },
];

/**
 * Interactive 5-Step Citizen Discovery Diagram ("From Here to There") + Real Reminder Hub (.ics + Watchlist).
 */
export const CitizenJourneyFlowDiagram: React.FC = () => {
  const { lang, showToast } = useApp();
  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);
  const [busySlug, setBusySlug] = useState<string | null>(null);

  useEffect(() => {
    apiListAlerts().then(setSavedSlugs).catch(() => {});
  }, []);

  const handleToggleReminder = async (slug: string, label: string) => {
    const isSaved = savedSlugs.includes(slug);
    setBusySlug(slug);
    try {
      await apiToggleAlert(slug, label, !isSaved);
      const next = isSaved ? savedSlugs.filter((s) => s !== slug) : [...savedSlugs, slug];
      setSavedSlugs(next);
      showToast(
        !isSaved
          ? lang === 'hi'
            ? `"${label}" आपकी वॉचलिस्ट रिमाइंडर में सेव हो गया`
            : `Saved "${label}" to your reminder watchlist`
          : lang === 'hi'
            ? `"${label}" रिमाइंडर हटा दिया गया`
            : `Removed "${label}" reminder`
      );
    } catch {
      showToast(lang === 'hi' ? 'रिमाइंडर अपडेट नहीं हो सका।' : 'Could not update reminder.');
    } finally {
      setBusySlug(null);
    }
  };

  return (
    <section id="reminder-hub" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Part 1: Visual Connected Citizen Journey Diagram */}
      <div className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'इंटरएक्टिव खोज मानचित्र' : 'GUIDED CITIZEN JOURNEY MAP'}
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#13233A] mt-0.5">
              {lang === 'hi'
                ? 'आपके गाँव से संसद तक का 5-चरणीय रास्ता — जहाँ चाहें वहाँ से शुरू करें'
                : 'Follow the 5-Step Verification Path: From Your Village to Parliament'}
            </h2>
            <p className="text-xs sm:text-sm text-[#526176] mt-1 max-w-2xl">
              {lang === 'hi'
                ? 'हर स्तर एक दूसरे से जुड़ा है — किसी भी बॉक्स पर क्लिक करके सीधे उस परत के वास्तविक चुनाव रिकॉर्ड में गहराई से जाएँ।'
                : 'Every democratic tier connects upward. Click any stage in this diagram to trace your local Sarpanch, MLA, and MP records step by step.'}
            </p>
          </div>
          <Link
            to="/villages"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#13233A] hover:bg-[#1E3557] text-white text-xs font-bold transition"
          >
            {lang === 'hi' ? 'चरण 1 से शुरू करें →' : 'Start Step 1 Lookup →'}
          </Link>
        </div>

        {/* Diagram Grid with Directional Connectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-stretch relative">
          {FLOW_NODES.map((node, idx) => (
            <div key={node.step} className="relative flex items-stretch">
              <Link
                to={node.to}
                className="group w-full bg-[#FAF8F4] hover:bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 flex flex-col justify-between gap-3 transition shadow-2xs hover:shadow-md"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center justify-center w-8 h-8 rounded-xl text-white shadow-2xs"
                      style={{ backgroundColor: node.accent }}
                    >
                      {node.icon}
                    </span>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white border border-[#E5DFD3] text-[#526176]">
                      {lang === 'hi' ? `चरण ${node.step}` : `Step ${node.step}`}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-[#13233A] group-hover:text-[#C8501F] transition">
                      {lang === 'hi' ? node.titleHi : node.titleEn}
                    </h3>
                    <p className="text-xs text-[#526176] mt-1 leading-relaxed">
                      {lang === 'hi' ? node.subHi : node.subEn}
                    </p>
                  </div>
                </div>
                <div
                  className="pt-2 border-t border-[#E5DFD3] text-xs font-bold flex items-center justify-between"
                  style={{ color: node.accent }}
                >
                  <span>{lang === 'hi' ? node.actionHi : node.actionEn}</span>
                </div>
              </Link>

              {idx < FLOW_NODES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex items-center justify-center -mx-2.5 z-10 shrink-0 self-center"
                >
                  <span className="w-6 h-6 rounded-full bg-white border border-[#E5DFD3] shadow-xs flex items-center justify-center text-[#C8501F]">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Part 2: Reminder Hub & Upcoming Electoral Watchlist (No Login Required + Real .ics Calendar Export) */}
      <div className="bg-gradient-to-br from-[#FFF9F4] via-[#FAF8F4] to-[#F3F8F5] border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0E7A57] flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'नागरिक रिमाइंडर व चुनाव निगरानी' : 'CIVIC WATCHLIST & CALENDAR REMINDERS'}
            </div>
            <h3 className="font-editorial text-xl sm:text-2xl text-[#13233A] mt-0.5">
              {lang === 'hi'
                ? 'आगामी चुनावी चक्र व सीट अपडेट के लिए रिमाइंडर लगाएँ (बिना लॉगिन)'
                : 'Pin Upcoming Election Cycles & Set One-Click Calendar Reminders'}
            </h3>
            <p className="text-xs text-[#526176] mt-0.5">
              {lang === 'hi'
                ? 'अपने ब्राउज़र में वॉचलिस्ट सेव करें या सीधे Google/Apple Calendar (.ics) रिमाइंडर डाउनलोड करें।'
                : 'Pin updates directly to this device or download a calendar reminder (.ics) — free, private, zero account needed.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E5DFD3] text-xs font-bold text-[#13233A]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0E7A57]" aria-hidden="true" />
            {lang === 'hi'
              ? `${savedSlugs.length} सक्रिय रिमाइंडर`
              : `${savedSlugs.length} Active Watchlist Alerts`}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {CIVIC_MILESTONES.map((item) => {
            const isReminded = savedSlugs.includes(item.slug);
            const title = lang === 'hi' ? item.titleHi : item.titleEn;
            const summary = lang === 'hi' ? item.summaryHi : item.summaryEn;
            return (
              <div
                key={item.slug}
                className="bg-white border border-[#E5DFD3] rounded-2xl p-4 flex flex-col justify-between gap-3.5 shadow-2xs"
              >
                <div className="space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#C8501F]">
                    {lang === 'hi' ? item.tagHi : item.tagEn}
                  </div>
                  <Link
                    to={item.targetPath}
                    className="font-bold text-sm text-[#13233A] hover:text-[#C8501F] transition block leading-snug"
                  >
                    {title}
                  </Link>
                  <p className="text-xs text-[#526176] leading-relaxed">{summary}</p>
                </div>

                <div className="pt-2 border-t border-[#E5DFD3] flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busySlug === item.slug}
                    onClick={() => handleToggleReminder(item.slug, title)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition ${
                      isReminded
                        ? 'bg-[#0E7A57] text-white'
                        : 'bg-[#13233A] hover:bg-[#1E3557] text-white'
                    }`}
                  >
                    {isReminded ? (
                      <>
                        <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'hi' ? 'रिमाइंडर सेट ✓' : 'Reminded ✓'}</span>
                      </>
                    ) : (
                      <>
                        <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{lang === 'hi' ? 'रिमाइंडर लगाएँ' : 'Remind Me'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      downloadCalendarReminderIcs({
                        title,
                        description: summary,
                        startDateYmd: item.calendarDateYmd,
                        path: item.targetPath,
                      });
                      showToast(
                        lang === 'hi'
                          ? 'कैलेंडर रिमाइंडर (.ics) डाउनलोड हो गया।'
                          : 'Calendar reminder (.ics) downloaded.'
                      );
                    }}
                    title={lang === 'hi' ? 'कैलेंडर (.ics) में जोड़ें' : 'Add to Calendar (.ics)'}
                    aria-label={lang === 'hi' ? `${title} को कैलेंडर में जोड़ें` : `Add ${title} to calendar`}
                    className="inline-flex items-center justify-center px-2.5 py-2 rounded-xl bg-[#FAF8F4] hover:bg-[#FDF0E9] border border-[#E5DFD3] hover:border-[#C8501F] text-[#13233A] text-xs font-bold transition"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-[#C8501F]" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const QUICK_PILL_GROUPS = [
  {
    groupEn: 'Village & Gram Checks',
    groupHi: 'गाँव व ग्राम पंचायत जाँच',
    links: [
      { to: '/villages', en: 'Search by Pincode', hi: 'पिनकोड से खोजें' },
      { to: '/villages', en: '6.77L LGD Village Index', hi: '6.77 लाख गाँव सूची' },
      { to: '/panchayat', en: '23,450+ Sarpanch Winners', hi: '23,450+ सरपंच विजेता' },
      { to: '/seat/local-2020-rajasthan-bornadi', en: 'Bornadi SEC Example', hi: 'बोरनाडी SEC उदाहरण' },
      { to: '/panchayat', en: 'Telangana & Rajasthan GPs', hi: 'राजस्थान व तेलंगाना पंचायतें' },
      { to: '/villages', en: 'Block & District Mapping', hi: 'ब्लॉक व ज़िला मैपिंग' },
    ],
  },
  {
    groupEn: 'MP & MLA Verification',
    groupHi: 'सांसद व विधायक जाँच',
    links: [
      { to: '/sansad', en: '540 Sitting Sansad MPs', hi: '540 वर्तमान सांसद' },
      { to: '/netas', en: '4,662+ MPs & MLAs Index', hi: '4,662+ सांसद व विधायक' },
      { to: '/netas?chamber=Lok%20Sabha', en: 'Criminal Cases (Form 26)', hi: 'आपराधिक मामले (फॉर्म 26)' },
      { to: '/seat/lok-sabha-2024-uttar-pradesh-varanasi', en: 'Varanasi MP Scorecard', hi: 'वाराणसी MP रिपोर्ट' },
      { to: '/seat/lok-sabha-2024-uttar-pradesh-lucknow', en: 'Lucknow Lok Sabha', hi: 'लखनऊ लोक सभा' },
      { to: '/sansad', en: 'Party Balance Hemicycle', hi: 'दलीय संसद संतुलन' },
    ],
  },
  {
    groupEn: 'Major State Assemblies',
    groupHi: 'प्रमुख राज्य विधान सभाएँ',
    links: [
      { to: '/state/uttar-pradesh', en: 'Uttar Pradesh (403 VS)', hi: 'उत्तर प्रदेश (403 सीटें)' },
      { to: '/state/maharashtra', en: 'Maharashtra (288 VS)', hi: 'महाराष्ट्र (288 सीटें)' },
      { to: '/state/west-bengal', en: 'West Bengal (294 VS)', hi: 'पश्चिम बंगाल (294 सीटें)' },
      { to: '/state/bihar', en: 'Bihar (243 VS)', hi: 'बिहार (243 सीटें)' },
      { to: '/state/rajasthan', en: 'Rajasthan (200 VS)', hi: 'राजस्थान (200 सीटें)' },
      { to: '/state/tamil-nadu', en: 'Tamil Nadu (234 VS)', hi: 'तमिलनाडु (234 सीटें)' },
    ],
  },
  {
    groupEn: 'Elections & Audit Tools',
    groupHi: 'चुनाव व ऑडिट टूल्स',
    links: [
      { to: '/elections', en: '2024 Lok Sabha Breakdown', hi: '2024 लोक सभा विवरण' },
      { to: '/elections#simulator', en: 'Majority Coalition Tool', hi: 'बहुमत गठबंधन सिमुलेटर' },
      { to: '/methodology', en: 'ECI, SEC & ADR Methodology', hi: 'ECI, SEC व ADR कार्यप्रणाली' },
      { to: '/methodology#correction', en: 'Submit Data Correction', hi: 'डेटा सुधार रिपोर्ट करें' },
      { to: '/state/delhi', en: 'Delhi 70 Assembly Seats', hi: 'दिल्ली 70 विधान सभा' },
      { to: '/state/telangana', en: 'Telangana Sarpanch & MLA', hi: 'तेलंगाना सरपंच व विधायक' },
    ],
  },
];

const VOTER_QA_PROMPTS = [
  {
    id: 'village-map',
    qEn: 'How does my village map up to my MLA and MP?',
    qHi: 'मेरा गाँव मेरे विधायक और सांसद से कैसे जुड़ता है?',
    aEn: 'Chunav Plus connects Local Government Directory (LGD) village & Gram Panchayat hierarchy to Block, District, Assembly (Vidhan Sabha), and Parliamentary (Lok Sabha) jurisdictions — so searching a village or pincode shows the full chain in one view.',
    aHi: 'Chunav Plus LGD गाँव व ग्राम पंचायत डेटा को ब्लॉक, ज़िले, विधान सभा और लोक सभा क्षेत्र से जोड़ता है — ताकि एक खोज में पूरा त्रि-स्तरीय जनप्रतिनिधि चैन दिखे।',
    ctaEn: 'Try Village → MP Chain',
    ctaHi: 'गाँव → सांसद चैन देखें',
    to: '/villages',
  },
  {
    id: 'form26',
    qEn: 'Where do MP/MLA assets and criminal cases come from?',
    qHi: 'सांसद और विधायक की संपत्ति व मामलों का डेटा कहाँ से आता है?',
    aEn: 'Every asset, liability, education, and pending court case figure is sourced directly from statutory Form 26 affidavits filed before the Election Commission of India (ECI) and digitized with ADR public disclosures.',
    aHi: 'हर संपत्ति, देनदारी, शिक्षा और आपराधिक मामले का विवरण भारत निर्वाचन आयोग (ECI) के समक्ष दाखिल आधिकारिक फॉर्म 26 हलफनामों और ADR अभिलेखों से लिया जाता है।',
    ctaEn: 'Inspect Form 26 Profiles',
    ctaHi: 'फॉर्म 26 प्रोफ़ाइल जाँचें',
    to: '/netas',
  },
  {
    id: 'counting-mode',
    qEn: 'Why is there a Counting Day Preview toggle on top?',
    qHi: 'ऊपर "मतगणना पूर्वावलोकन" टॉगल क्यों दिया गया है?',
    aEn: 'Switching to Counting Day Preview lets citizens preview how Chunav Plus highlights live margins and result status on election counting days without mixing simulated states into certified regular ECI tallies.',
    aHi: 'मतगणना पूर्वावलोकन दिखाता है कि चुनाव परिणाम के दिन लाइव बढ़त और अंतर कैसे दिखेंगे — जबकि सामान्य मोड में हमेशा प्रमाणित आधिकारिक आँकड़े ही रहते हैं।',
    ctaEn: 'Open Election Hub',
    ctaHi: 'चुनाव केंद्र खोलें',
    to: '/elections',
  },
  {
    id: 'mobile-map',
    qEn: 'How do I explore a state’s seats on mobile?',
    qHi: 'मोबाइल पर किसी राज्य की सभी सीटें कैसे खोलें?',
    aEn: 'Tap any state on the India Interactive Atlas above to preview its cultural cards and lock it, then tap the orange "Open [State] Seats →" button pinned right beneath the map canvas.',
    aHi: 'नक्शे पर किसी भी राज्य को टैप करके लॉक करें और नक्शे के ठीक नीचे दिख रहे "सीटें देखें →" बटन पर क्लिक करके तुरंत राज्य पेज में प्रवेश करें।',
    ctaEn: 'Explore State Directory',
    ctaHi: 'सभी 36 राज्य देखें',
    to: '/state/rajasthan',
  },
];

/**
 * Dense Direct Check Directory + Interactive Question Answering Chips inspired by Swarn Siddhi's
 * high-dwell homepage hub architecture.
 */
export const CitizenQuickCheckHub: React.FC = () => {
  const { lang } = useApp();
  const [selectedQaId, setSelectedQaId] = useState<string>(VOTER_QA_PROMPTS[0].id);
  const activeQa = VOTER_QA_PROMPTS.find((q) => q.id === selectedQaId) || VOTER_QA_PROMPTS[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Dense Multi-Column Lookup Matrix */}
      <div className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'निःशुल्क नागरिक उपकरण निर्देशिका' : 'FREE PUBLIC VERIFICATION TOOLS'}
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#13233A] mt-0.5">
              {lang === 'hi'
                ? 'आप क्या जांचना चाहते हैं? सीधे विषय चुनें'
                : 'What Citizen Check Would You Like to Run Today?'}
            </h2>
          </div>
          <span className="text-xs text-[#526176]">
            {lang === 'hi' ? 'कोई लॉगिन नहीं · सीधे आधिकारिक डेटा' : 'Zero login needed · Verified ECI, SEC & LGD records'}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {QUICK_PILL_GROUPS.map((group) => (
            <div key={group.groupEn} className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#13233A] pb-1.5 border-b border-[#E5DFD3]">
                {lang === 'hi' ? group.groupHi : group.groupEn}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.links.map((item) => (
                  <Link
                    key={`${group.groupEn}-${item.en}`}
                    to={item.to}
                    className="px-2.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#FDF0E9] border border-[#E5DFD3] hover:border-[#C8501F] text-[11px] font-semibold text-[#13233A] transition"
                  >
                    {lang === 'hi' ? item.hi : item.en}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Voter Q&A Prompt Chips (Swarn Siddhi Ask-Chip Pattern) */}
      <div className="bg-[#FAF8F4] border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#0E7A57] flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'hi' ? 'त्वरित नागरिक प्रश्न' : 'INSTANT CITIZEN QUESTIONS'}
          </div>
          <h3 className="font-editorial text-xl sm:text-2xl text-[#13233A]">
            {lang === 'hi'
              ? 'कोई सवाल चुनें और तुरंत उत्तर + टूल देखें'
              : 'Tap Any Voter Question for a Direct Verified Answer'}
          </h3>
          <div className="flex flex-col gap-2 pt-1">
            {VOTER_QA_PROMPTS.map((q) => {
              const active = q.id === selectedQaId;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQaId(q.id)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-[#13233A] text-white border-[#13233A] shadow-xs'
                      : 'bg-white text-[#13233A] border-[#E5DFD3] hover:border-[#C8501F]'
                  }`}
                >
                  <span>{lang === 'hi' ? q.qHi : q.qEn}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-75" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="text-xs font-bold uppercase tracking-wider text-[#C8501F]">
            {lang === 'hi' ? 'प्रमाणित स्पष्टीकरण' : 'Verified Platform Explanation'}
          </div>
          <h4 className="font-bold text-base sm:text-lg text-[#13233A]">
            {lang === 'hi' ? activeQa.qHi : activeQa.qEn}
          </h4>
          <p className="text-sm text-[#526176] leading-relaxed">
            {lang === 'hi' ? activeQa.aHi : activeQa.aEn}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              to={activeQa.to}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs font-bold transition shadow-xs"
            >
              <span>{lang === 'hi' ? activeQa.ctaHi : activeQa.ctaEn}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/methodology"
              className="text-xs font-bold text-[#13233A] hover:text-[#C8501F] hover:underline"
            >
              {lang === 'hi' ? 'स्रोत दस्तावेज़ पढ़ें →' : 'Read Source Audit Method →'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
