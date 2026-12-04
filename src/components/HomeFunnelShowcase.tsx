import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  HelpCircle,
  History,
  Landmark,
  MapPin,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiListAlerts } from '../services/api';
import { clearRecentRoutes, getRecentRoutes, RecentVisitItem } from '../utils/recentActivity';

const QUICK_POPULAR_JUMPS = [
  {
    path: '/seat/ls-2024-uttar-pradesh-varanasi',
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
    path: '/netas?house=MP&cases=true',
    labelEn: 'MP Criminal Cases (Form 26)',
    labelHi: 'सांसद केस व हलफनामे',
    badgeEn: 'Verified Filter',
    badgeHi: 'फ़िल्टर',
  },
];

/**
 * Continuity bar inspired by Swarn Siddhi ("Opened recently on this device" + Watchlist count).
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
      aria-label={lang === 'hi' ? 'हाल ही में देखे गए रिकॉर्ड व रिमाइंडर' : 'Recently viewed records and saved alerts'}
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
                ? 'सीधे आज़माएँ:'
                : 'Try an instant check:'}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {(hasRecents ? recents.slice(0, 4) : QUICK_POPULAR_JUMPS).map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FAF8F4] hover:bg-[#FDF0E9] border border-[#E5DFD3] hover:border-[#C8501F] text-xs font-semibold text-[#13233A] transition"
              >
                <span className="truncate max-w-[180px]">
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
          <Link
            to="/netas"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E6F4EE] border border-[#0E7A57]/20 text-[#0E7A57] text-xs font-bold hover:bg-[#0E7A57] hover:text-white transition"
          >
            <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {lang === 'hi'
                ? `${alerts.length} सेव्ड सीट अलर्ट`
                : `${alerts.length} Followed Seats`}
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#13233A] hover:bg-[#1E3557] text-white text-xs font-bold transition"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'hi' ? 'ग्लोबल खोज ⌘K' : 'Quick Search ⌘K'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};

interface DedicatedCheckCard {
  icon: React.ReactNode;
  accentBg: string;
  accentText: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  ctaEn: string;
  ctaHi: string;
  to: string;
}

const DEDICATED_CHECK_CARDS: DedicatedCheckCard[] = [
  {
    icon: <MapPin className="w-4 h-4" />,
    accentBg: 'bg-[#FDF0E9]',
    accentText: 'text-[#C8501F]',
    titleEn: 'Village & Pincode Lookup',
    titleHi: 'गाँव व पिनकोड से खोजें',
    descEn: 'Type your village, pincode, or block across 6.77L+ LGD villages to trace local representatives.',
    descHi: 'अपना गाँव, पिनकोड या ब्लॉक लिखकर पंचायत, विधायक और सांसद सीट खोजें।',
    ctaEn: 'Find my village →',
    ctaHi: 'मेरा गाँव खोजें →',
    to: '/villages',
  },
  {
    icon: <Scale className="w-4 h-4" />,
    accentBg: 'bg-[#FEF3C7]',
    accentText: 'text-[#B45309]',
    titleEn: 'MP Criminal Cases (Form 26)',
    titleHi: 'सांसदों के केस व हलफनामे',
    descEn: 'Inspect sitting Lok Sabha MPs who have declared pending criminal cases in ECI Form 26 affidavits.',
    descHi: 'लोक सभा के उन सांसदों को सीधे फ़िल्टर करें जिन पर फॉर्म-26 में घोषित मामले दर्ज हैं।',
    ctaEn: 'View MPs with cases →',
    ctaHi: 'घोषित मामले देखें →',
    to: '/netas?house=MP&cases=true',
  },
  {
    icon: <Users className="w-4 h-4" />,
    accentBg: 'bg-[#E6F4EE]',
    accentText: 'text-[#0E7A57]',
    titleEn: 'Gram Panchayat & Sarpanch Results',
    titleHi: 'सरपंच व ग्राम पंचायत विजेता',
    descEn: 'Check 23,450+ Rajasthan & Telangana Sarpanch winners, vote share, and reservation categories.',
    descHi: 'राजस्थान व तेलंगाना के 23,450+ सरपंच विजेताओं व आरक्षित श्रेणी का विवरण देखें।',
    ctaEn: 'Check Sarpanch list →',
    ctaHi: 'सरपंच सूची देखें →',
    to: '/panchayat',
  },
  {
    icon: <Building2 className="w-4 h-4" />,
    accentBg: 'bg-[#EEF2FF]',
    accentText: 'text-[#1E3A8A]',
    titleEn: 'State MLAs (All 4,122 Seats)',
    titleHi: 'सभी 4,122 राज्य विधायक',
    descEn: 'Filter state Vidhan Sabha winners by party, state, and winning margin from latest elections.',
    descHi: 'ताज़ा विधान सभा चुनावों के हर विधायक को राज्य, दल व जीत के अंतर से फ़िल्टर करें।',
    ctaEn: 'Browse MLAs →',
    ctaHi: 'विधायक देखें →',
    to: '/netas?house=MLA',
  },
  {
    icon: <SlidersHorizontal className="w-4 h-4" />,
    accentBg: 'bg-[#FDF0E9]',
    accentText: 'text-[#C8501F]',
    titleEn: '272+ Majority Coalition Simulator',
    titleHi: '272+ बहुमत गठबंधन सिमुलेटर',
    descEn: 'Test how Lok Sabha party balances shift when seats move between coalitions on 2024 tallies.',
    descHi: '2024 लोक सभा संख्या पर सीटें खिसकाकर देखें कि किस दल का बहुमत कैसे बदलता है।',
    ctaEn: 'Open simulator →',
    ctaHi: 'सिमुलेटर चलाएँ →',
    to: '/elections#simulator',
  },
  {
    icon: <Landmark className="w-4 h-4" />,
    accentBg: 'bg-[#F2EEE7]',
    accentText: 'text-[#13233A]',
    titleEn: '18th Lok Sabha Party Strength',
    titleHi: '18वीं लोक सभा दलीय शक्ति',
    descEn: 'Inspect party-wise seat stacked bar, vacant seats, and all 540 sitting MPs from sansad.in.',
    descHi: 'संसद में हर पार्टी की सीट हिस्सेदारी, रिक्त सीटें व सभी 540 वर्तमान सांसद देखें।',
    ctaEn: 'Inspect Parliament →',
    ctaHi: 'संसद विश्लेषण देखें →',
    to: '/sansad',
  },
];

const MICRO_CHECK_GROUPS = [
  {
    groupEn: 'Key Seats to Inspect Right Now',
    groupHi: 'लोकप्रिय सीट रिकॉर्ड (सीधे खोलें)',
    pills: [
      { to: '/seat/ls-2024-uttar-pradesh-varanasi', en: 'Varanasi (PM Modi)', hi: 'वाराणसी (PM सीट)' },
      { to: '/seat/ls-2024-kerala-wayanad', en: 'Wayanad Lok Sabha', hi: 'वायनाड लोक सभा' },
      { to: '/seat/ls-2024-uttar-pradesh-lucknow', en: 'Lucknow Lok Sabha', hi: 'लखनऊ लोक सभा' },
      { to: '/seat/ls-2024-madhya-pradesh-indore', en: 'Indore Lok Sabha', hi: 'इंदौर लोक सभा' },
      { to: '/seat/local-2020-rajasthan-bornadi', en: 'Bornadi Gram Panchayat', hi: 'बोरनाडी ग्राम पंचायत' },
    ],
  },
  {
    groupEn: 'Filter Leaders by Focus',
    groupHi: 'नेताओं को तुरंत फ़िल्टर करें',
    pills: [
      { to: '/netas?house=MP', en: 'All 540 Sitting MPs', hi: 'सभी 540 सांसद' },
      { to: '/netas?house=MP&cases=true', en: 'MPs With Cases (Form 26)', hi: 'केस वाले सांसद' },
      { to: '/netas?house=MLA&state=Uttar%20Pradesh', en: 'Uttar Pradesh MLAs', hi: 'उत्तर प्रदेश विधायक' },
      { to: '/netas?house=MLA&state=Maharashtra', en: 'Maharashtra MLAs', hi: 'महाराष्ट्र विधायक' },
      { to: '/netas?house=MLA&state=Rajasthan', en: 'Rajasthan MLAs', hi: 'राजस्थान विधायक' },
    ],
  },
  {
    groupEn: 'Verify Data & Upcoming Cycle Info',
    groupHi: 'सत्यापन व स्रोत जाँच',
    pills: [
      { to: '/elections', en: '2022–2026 Assembly Winners', hi: '2022–2026 विधान सभा नतीजे' },
      { to: '/panchayat', en: 'Telangana Sarpanch Data', hi: 'तेलंगाना सरपंच डेटा' },
      { to: '/methodology', en: 'ECI · SEC · ADR Sources', hi: 'ECI · SEC · ADR स्रोत' },
      { to: '/methodology#correction', en: 'Report a Data Error', hi: 'डेटा सुधार भेजें' },
    ],
  },
];

/**
 * Swarn-Siddhi-inspired "What would you like to explore?" 6-card task grid + non-overlapping micro-filter pills.
 * Every card & pill lands on a genuinely distinct tool, pre-filtered leader set, or verified seat page.
 */
export const SwarnStyleCheckLauncher: React.FC = () => {
  const { lang } = useApp();

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {lang === 'hi' ? 'एक क्लिक में काम शुरू करें' : 'WHAT WOULD YOU LIKE TO CHECK?'}
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl text-[#13233A] mt-0.5">
            {lang === 'hi'
              ? 'आप क्या जानना चाहते हैं? सीधा विकल्प चुनें'
              : 'Pick the Exact Verification Tool You Came For'}
          </h2>
          <p className="text-xs sm:text-sm text-[#526176] mt-1 max-w-2xl">
            {lang === 'hi'
              ? 'हर कार्ड आपको सीधे संबंधित फ़िल्टर या सीट रिकॉर्ड पर ले जाता है — बिना किसी लॉगिन के मुफ़्त।'
              : 'Each tool below opens directly to its filtered official records — free and requires zero sign-up.'}
          </p>
        </div>
        <Link to="/methodology" className="text-xs font-bold text-[#0E7A57] hover:underline">
          {lang === 'hi' ? 'स्रोत व कार्यप्रणाली देखें →' : 'How data is verified →'}
        </Link>
      </div>

      {/* 6 Distinct Action Cards (Swarn Siddhi "What would you like to explore?" Grid) */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEDICATED_CHECK_CARDS.map((card) => (
          <Link
            key={card.titleEn}
            to={card.to}
            className="group bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-5 flex flex-col justify-between gap-3.5 transition shadow-2xs hover:shadow-md"
          >
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className={`w-9 h-9 rounded-xl ${card.accentBg} ${card.accentText} flex items-center justify-center shrink-0`}>
                  {card.icon}
                </span>
                <h3 className="font-bold text-base text-[#13233A] group-hover:text-[#C8501F] transition leading-snug">
                  {lang === 'hi' ? card.titleHi : card.titleEn}
                </h3>
              </div>
              <p className="text-xs text-[#526176] leading-relaxed">
                {lang === 'hi' ? card.descHi : card.descEn}
              </p>
            </div>
            <div className={`pt-2 border-t border-[#E5DFD3] text-xs font-bold ${card.accentText} flex items-center justify-between`}>
              <span>{lang === 'hi' ? card.ctaHi : card.ctaEn}</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" aria-hidden="true" />
            </div>
          </Link>
        ))}
      </div>

      {/* Compact Non-Duplicated Micro-Check Pills */}
      <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 grid md:grid-cols-3 gap-5 shadow-2xs">
        {MICRO_CHECK_GROUPS.map((group) => (
          <div key={group.groupEn} className="space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#13233A]">
              {lang === 'hi' ? group.groupHi : group.groupEn}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {group.pills.map((pill) => (
                <Link
                  key={pill.to}
                  to={pill.to}
                  className="px-2.5 py-1 rounded-full bg-[#FAF8F4] hover:bg-[#FDF0E9] border border-[#E5DFD3] hover:border-[#C8501F] text-[11px] font-semibold text-[#13233A] transition"
                >
                  {lang === 'hi' ? pill.hi : pill.en}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const VOTER_QA_PROMPTS = [
  {
    id: 'village-map',
    qEn: 'How does my village connect to my MLA and MP?',
    qHi: 'मेरा गाँव मेरे विधायक और सांसद से कैसे जुड़ता है?',
    aEn: 'Chunav Plus maps Local Government Directory (LGD) villages & Gram Panchayats directly upward to Block, District, Assembly (Vidhan Sabha), and Parliamentary (Lok Sabha) jurisdictions — so searching once shows all tiers together.',
    aHi: 'Chunav Plus LGD गाँव व ग्राम पंचायत डेटा को ब्लॉक, ज़िले, विधान सभा और लोक सभा क्षेत्र से जोड़ता है — ताकि एक खोज में सरपंच, विधायक और सांसद सब दिखें।',
    ctaEn: 'Try Village → MP Chain',
    ctaHi: 'गाँव से सांसद खोजें',
    to: '/villages',
  },
  {
    id: 'form26',
    qEn: 'Are MP/MLA court cases & assets real?',
    qHi: 'सांसद और विधायक की संपत्ति व केस का डेटा कहाँ से आता है?',
    aEn: 'Yes. Every asset, liability, education, and pending criminal case count comes strictly from statutory Form 26 affidavits filed before the Election Commission of India (ECI) and digitized in ADR records.',
    aHi: 'हाँ। हर संपत्ति, देनदारी, शिक्षा और आपराधिक मामले की संख्या भारत निर्वाचन आयोग (ECI) में दाखिल आधिकारिक फॉर्म-26 हलफनामों और ADR अभिलेखों से ली गई है।',
    ctaEn: 'Filter MPs With Declared Cases',
    ctaHi: 'घोषित केस वाले सांसद देखें',
    to: '/netas?house=MP&cases=true',
  },
  {
    id: 'upcoming-elections',
    qEn: 'Which states go to Assembly polls next?',
    qHi: 'आगे किन राज्यों में विधान सभा चुनाव होने हैं?',
    aEn: 'Upcoming ECI scheduled Assembly cycles in 2027 include Uttar Pradesh, Punjab, Uttarakhand, Goa, and Manipur. Open any state on the map above now to inspect current MLAs and margins.',
    aHi: 'आगामी बड़े 2027 विधान सभा चुनाव चक्रों में उत्तर प्रदेश, पंजाब, उत्तराखंड, गोवा और मणिपुर शामिल हैं — नक्शे पर राज्य चुनकर अभी मौजूदा विधायकों का रिकॉर्ड देख सकते हैं।',
    ctaEn: 'Inspect Current UP 403 Seats',
    ctaHi: 'UP की 403 सीटें देखें',
    to: '/state/uttar-pradesh',
  },
  {
    id: 'follow-seat',
    qEn: 'How can I save a constituency to re-check later?',
    qHi: 'मैं अपनी सीट को बाद में देखने के लिए सेव कैसे करूँ?',
    aEn: 'Open any constituency (/seat/...) or MP/MLA profile and tap "Follow Seat Alert". It pins straight to your device browser so your followed seats appear right at the top of Chunav Plus next time.',
    aHi: 'किसी भी सीट या नेता प्रोफ़ाइल पेज पर जाकर "अलर्ट फॉलो करें" दबाएँ। वह सीट आपके इसी डिवाइस पर सेव हो जाएगी और होम पेज पर दिखेगी।',
    ctaEn: 'Open Sample Varanasi Seat',
    ctaHi: 'उदाहरण सीट खोलें',
    to: '/seat/ls-2024-uttar-pradesh-varanasi',
  },
];

/**
 * Interactive Q&A + "3 Checks Behind Every Chunav Plus Record" transparency card
 * (adapted from Swarn Siddhi's "Ask Swarn" + "What it checks" sections, with zero fake reminders).
 */
export const CitizenVerificationQaSection: React.FC = () => {
  const { lang } = useApp();
  const [selectedQaId, setSelectedQaId] = useState<string>(VOTER_QA_PROMPTS[0].id);
  const activeQa = VOTER_QA_PROMPTS.find((q) => q.id === selectedQaId) || VOTER_QA_PROMPTS[0];

  const checks = [
    {
      num: '1',
      en: 'Official ECI Form-20 & SEC Winner Returns (exact vote tallies & margins)',
      hi: 'आधिकारिक ECI फॉर्म-20 व राज्य निर्वाचन आयोग (SEC) के सटीक वोट नतीजे',
    },
    {
      num: '2',
      en: 'LGD Boundary Hierarchy (links 677K+ villages to Gram Panchayat, Block & AC/PC)',
      hi: 'LGD सरकारी सीमा डेटा (गाँव को ग्राम पंचायत, विधान सभा व लोक सभा से जोड़ता है)',
    },
    {
      num: '3',
      en: 'Sworn Form 26 Affidavits (candidates’ own declared assets, education & court cases)',
      hi: 'शपथ-पत्र फॉर्म 26 (नेताओं द्वारा घोषित संपत्ति, शिक्षा व आपराधिक मामले)',
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6">
      <div className="bg-[#FAF8F4] border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 min-w-0 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0E7A57] flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'नए विज़िटर्स के आम सवाल' : 'FIRST TIME HERE? TAP A QUESTION'}
            </div>
            <h2 className="font-editorial text-xl sm:text-2xl text-[#13233A]">
              {lang === 'hi'
                ? 'किसी सवाल पर क्लिक करें — तुरंत उत्तर व सही पेज पाएँ'
                : 'Understand How Chunav Plus Works in 15 Seconds'}
            </h2>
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
        </div>

        <div className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-4">
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 space-y-3.5 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
              {lang === 'hi' ? 'स्पष्ट उत्तर' : 'Direct Verified Answer'}
            </div>
            <h3 className="font-bold text-base sm:text-lg text-[#13233A]">
              {lang === 'hi' ? activeQa.qHi : activeQa.qEn}
            </h3>
            <p className="text-sm text-[#526176] leading-relaxed">
              {lang === 'hi' ? activeQa.aHi : activeQa.aEn}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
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
                {lang === 'hi' ? 'डेटा स्रोत पढ़ें →' : 'Read Source Audit Method →'}
              </Link>
            </div>
          </div>

          {/* Compact Swarn-Siddhi style "3 Checks Before Showing Any Number" Box */}
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#0E7A57] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi'
                ? 'हर रिकॉर्ड दिखाने से पहले 3 सरकारी जाँच'
                : '3 OFFICIAL SOURCES BEHIND EVERY PROFILE'}
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5">
              {checks.map((c) => (
                <div key={c.num} className="rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]/80 p-2.5 flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#13233A] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {c.num}
                  </span>
                  <span className="text-[11px] text-[#13233A] font-medium leading-snug">
                    {lang === 'hi' ? c.hi : c.en}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
