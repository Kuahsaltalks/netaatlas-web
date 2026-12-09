import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Bell,
  BellRing,
  MessageCircle,
  Copy,
  CheckCircle2,
  ArrowLeft,
  Clock,
  FileCheck2,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  ArrowRight,
  MapPin,
  Landmark,
} from 'lucide-react';
import {
  findSeatBySlug,
  loadMlas,
  loadSansad,
  loadStateBundle,
  RealSeatRecord,
  safeHttpUrl,
  VacantSeat,
} from '../services/dataLoader';
import { PartyBadge, PartySymbol } from '../components/PartyBadge';
import { useApp } from '../context/AppContext';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';

const COPY = {
  en: {
    loading: 'Loading verified official constituency record...',
    errorTitle: 'Unable to load seat record',
    errorSub: 'A network or snapshot error occurred while fetching this constituency.',
    retry: 'Retry',
    notFoundTitle: 'Seat record not found',
    notFoundSub: (slug: string) => `No verified snapshot record matched “${slug}”.`,
    returnHome: 'Return to Chunav Plus Home',
    allStateSeats: (state: string) => `All ${state} Seats`,
    copyPermalinkTitle: 'Copy permanent link',
    permalinkCopied: 'Permanent seat URL copied!',
    vacantBadge: 'VACANT SEAT — BY-ELECTION PENDING',
    vacantBannerTitle: 'Currently Vacant in 18th Lok Sabha (sansad.in)',
    vacantBannerBody: (member: string, party: string) =>
      `This Lok Sabha constituency is currently vacant pending a by-election. The 2024 ECI Form-20 result below reflects the original election won by ${member} (${party}).`,
    seatNoBadge: (no: number) => `Seat #${no}`,
    stateLabel: 'State:',
    categoryLabel: 'Category:',
    followingSeat: 'Following Seat',
    followSeat: 'Follow Seat Alerts',
    shareWa: 'Share on WhatsApp',
    winner2024Vacant: '2024 Winner (Seat Now Vacant)',
    declaredWinnerLabel: 'Declared Winner',
    viewMpProfile: 'View MP Profile →',
    viewMlaProfile: 'View MLA Profile →',
    marginLabel: 'Margin',
    ofValidVotes: 'of valid votes',
    electedUnopposed: 'Elected unopposed',
    marginUnavailable: 'Margin % unavailable',
    electorsLabel: 'Electors',
    validVotesLabel: 'Valid Votes',
    turnoutLabel: 'Turnout',
    totalCandidatesLabel: 'Total Candidates',
    contestedPlusNota: 'Contested (+ NOTA in table)',
    affidavitTitle: 'Form 26 Sworn Affidavit Disclosure (2024 Winner)',
    declaredCases: 'Declared cases:',
    seriousCharges: 'Serious charges:',
    seriousYes: 'Yes (declared)',
    seriousNone: 'None',
    convictions: 'Convictions:',
    viewAffidavitPdf: 'View Official ADR / Form 26 PDF →',
    candidatesTitle: 'Candidates & Vote Share',
    candidatesSubtitle: 'Missing/unopposed figures remain blank (—)',
    candidatesNotaHint: (count: number) => `${count} contested + NOTA / aggregate row`,
    colRank: '#',
    colCandidate: 'Candidate',
    colParty: 'Party',
    colVotes: 'Votes',
    colShare: 'Share',
    colFollow: 'Follow',
    winnerPill: 'Winner',
    followCandidateTitle: (name: string) => `Follow ${name}`,
    unfollowCandidateTitle: (name: string) => `Unfollow ${name}`,
    validationStatus: 'Validation status:',
    sumVerified: 'Sum-check verified',
    heldForReview: 'Held for review',
    reportCorrection: 'Report a correction with official record →',
    funnelGuideEn:
      'Compare every candidate’s vote count & margin below, then open the winner’s Form 26 profile or explore neighboring constituencies.',
    funnelGuideHi:
      'नीचे सभी उम्मीदवारों के वोट व जीत का अंतर देखें — फिर विजेता का फॉर्म-26 हलफनामा, अपने क्षेत्र के गाँव या आस-पास की सीटें देखें।',
    nextInspectCta: (winner: string) =>
      `Next: Inspect ${winner}'s Form 26 Profile, Terms & Cases`,
    browseVillagesBtn: (title: string) => `Browse Villages & GPs around ${title}`,
    allStateConstituenciesBtn: (state: string) => `All ${state} Constituencies`,
    deepDiveEyebrow: 'NEXT STEP · GO DEEPER',
    neighborsTitle: (state: string) => `4 Neighboring Constituencies in ${state} — Keep Exploring`,
    neighborsSub: 'Tap any nearby constituency to compare its margin, winner, and candidate tally.',
    viewSeatCta: 'View Seat Tally',
  },
  hi: {
    loading: 'सत्यापित आधिकारिक निर्वाचन क्षेत्र रिकॉर्ड लोड हो रहा है...',
    errorTitle: 'सीट रिकॉर्ड लोड नहीं हो सका',
    errorSub: 'इस निर्वाचन क्षेत्र का डेटा लाते समय नेटवर्क या स्नैपशॉट त्रुटि हुई।',
    retry: 'पुनः प्रयास करें',
    notFoundTitle: 'सीट रिकॉर्ड नहीं मिला',
    notFoundSub: (slug: string) => `“${slug}” से मेल खाने वाला कोई सत्यापित रिकॉर्ड नहीं मिला।`,
    returnHome: 'Chunav Plus होम पर लौटें',
    allStateSeats: (state: string) => `${state} की सभी सीटें`,
    copyPermalinkTitle: 'स्थायी लिंक कॉपी करें',
    permalinkCopied: 'सीट का स्थायी लिंक कॉपी किया गया!',
    vacantBadge: 'रिक्त सीट — उपचुनाव लंबित',
    vacantBannerTitle: '18वीं लोकसभा में वर्तमान में रिक्त (sansad.in)',
    vacantBannerBody: (member: string, party: string) =>
      `यह लोकसभा सीट वर्तमान में उपचुनाव लंबित होने के कारण रिक्त है। नीचे दिया गया 2024 ECI फॉर्म-20 परिणाम मूल चुनाव (${member}, ${party}) को दर्शाता है।`,
    seatNoBadge: (no: number) => `सीट #${no}`,
    stateLabel: 'राज्य:',
    categoryLabel: 'श्रेणी:',
    followingSeat: 'सीट फ़ॉलो कर रहे हैं',
    followSeat: 'सीट अलर्ट फ़ॉलो करें',
    shareWa: 'व्हाट्सएप पर साझा करें',
    winner2024Vacant: '2024 विजेता (सीट अब रिक्त)',
    declaredWinnerLabel: 'घोषित विजेता',
    viewMpProfile: 'सांसद प्रोफ़ाइल देखें →',
    viewMlaProfile: 'विधायक प्रोफ़ाइल देखें →',
    marginLabel: 'जीत अंतर',
    ofValidVotes: 'वैध मतों का',
    electedUnopposed: 'निर्विरोध निर्वाचित',
    marginUnavailable: 'जीत अंतर % उपलब्ध नहीं',
    electorsLabel: 'मतदाता',
    validVotesLabel: 'वैध मत',
    turnoutLabel: 'मतदान %',
    totalCandidatesLabel: 'कुल उम्मीदवार',
    contestedPlusNota: 'चुनाव लड़े (+ तालिका में NOTA)',
    affidavitTitle: 'फॉर्म 26 शपथपत्र विवरण (2024 विजेता)',
    declaredCases: 'घोषित मामले:',
    seriousCharges: 'गंभीर आरोप:',
    seriousYes: 'हाँ (घोषित)',
    seriousNone: 'कोई नहीं',
    convictions: 'दोषसिद्धि:',
    viewAffidavitPdf: 'आधिकारिक ADR / फॉर्म 26 PDF देखें →',
    candidatesTitle: 'उम्मीदवार और मत हिस्सेदारी',
    candidatesSubtitle: 'अपुष्ट / निर्विरोध आंकड़े रिक्त (—) रहते हैं',
    candidatesNotaHint: (count: number) => `${count} उम्मीदवार + NOTA / अन्य पंक्ति`,
    colRank: '#',
    colCandidate: 'उम्मीदवार',
    colParty: 'दल',
    colVotes: 'मत',
    colShare: 'मत शेयर',
    colFollow: 'फ़ॉलो',
    winnerPill: 'विजेता',
    followCandidateTitle: (name: string) => `${name} को फ़ॉलो करें`,
    unfollowCandidateTitle: (name: string) => `${name} को अनफ़ॉलो करें`,
    validationStatus: 'सत्यापन स्थिति:',
    sumVerified: 'योग-जाँच सत्यापित',
    heldForReview: 'समीक्षा के लिए रोका गया',
    reportCorrection: 'आधिकारिक रिकॉर्ड के साथ सुधार रिपोर्ट करें →',
    funnelGuideEn:
      'Compare every candidate’s vote count & margin below, then open the winner’s Form 26 profile or explore neighboring constituencies.',
    funnelGuideHi:
      'नीचे सभी उम्मीदवारों के वोट व जीत का अंतर देखें — फिर विजेता का फॉर्म-26 हलफनामा, अपने क्षेत्र के गाँव या आस-पास की सीटें देखें।',
    nextInspectCta: (winner: string) =>
      `आगे देखें: ${winner} का फॉर्म-26 प्रोफ़ाइल, कार्यकाल व मामले`,
    browseVillagesBtn: (title: string) => `${title} के आस-पास के गाँव व पंचायतें देखें`,
    allStateConstituenciesBtn: (state: string) => `${state} की सभी सीटें`,
    deepDiveEyebrow: 'अगला कदम · और गहराई से जानें',
    neighborsTitle: (state: string) => `${state} की 4 आस-पास की सीटें — और देखें`,
    neighborsSub: 'पास के निर्वाचन क्षेत्र के विजेता, जीत का अंतर और सभी उम्मीदवारों के वोट देखने के लिए क्लिक करें।',
    viewSeatCta: 'सीट व वोट देखें',
  },
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'NA';
}

function getCleanSeatName(title: string): string {
  return (
    title
      .replace(/\s*\((SC|ST|GEN|SC\/ST|Bornari)\)/gi, '')
      .replace(/\s*Gram Panchayat\s*—\s*Sarpanch\s*$/i, '')
      .trim() || title
  );
}

export const SeatPage: React.FC = () => {
  const { slug = 'local-2020-rajasthan-bornadi' } = useParams<{ slug: string }>();
  const { setWaPayload, alerts, toggleAlert, showToast, lang } = useApp();
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];

  const [seat, setSeat] = useState<RealSeatRecord | null>(null);
  const [winnerProfileId, setWinnerProfileId] = useState<string | null>(null);
  const [vacantEntry, setVacantEntry] = useState<VacantSeat | null>(null);
  const [sittingSuccessor, setSittingSuccessor] = useState<{ id: string; name: string; party: string; seatSlug: string | null } | null>(null);
  const [neighborSeats, setNeighborSeats] = useState<RealSeatRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchSeat = useCallback(
    (isAlive: () => boolean) => {
      setLoading(true);
      setError(false);
      setWinnerProfileId(null);
      setVacantEntry(null);
      setSittingSuccessor(null);
      setNeighborSeats([]);
      findSeatBySlug(slug)
        .then(async (res) => {
          if (!isAlive()) return;
          setSeat(res);
          if (!res) {
            setLoading(false);
            return;
          }
          const [bundle, sansad, mlas] = await Promise.all([
            loadStateBundle(res.stateSlug).catch(() => null),
            res.level === 'Lok Sabha' ? loadSansad().catch(() => null) : Promise.resolve(null),
            res.level === 'Assembly' ? loadMlas().catch(() => null) : Promise.resolve(null),
          ]);
          if (!isAlive()) return;
          if (sansad) {
            const ownMp = sansad.mps.find((m) => m.seatSlug === res.slug);
            setWinnerProfileId(ownMp?.id || null);
            setVacantEntry(sansad.vacantSeats.find((v) => v.seatSlug === res.slug) || null);
            if (!ownMp) {
              // The 2024 winner may have left the seat; a by-election winner now holds it.
              const successor = sansad.mps.find(
                (m) => m.stateSlug === res.stateSlug && m.constituencyNo === res.constituencyNo
              );
              if (successor) {
                setSittingSuccessor({ id: successor.id, name: successor.name, party: successor.party, seatSlug: successor.seatSlug });
              }
            }
          }
          if (mlas) {
            setWinnerProfileId(mlas.mlas.find((a) => a.seatSlug === res.slug)?.id || null);
          }
          if (bundle?.seats?.length) {
            const neighbors = bundle.seats
              .filter((s) => s.slug !== res.slug)
              .sort((a, b) => {
                const levelDiffA = a.level === res.level ? 0 : 1;
                const levelDiffB = b.level === res.level ? 0 : 1;
                if (levelDiffA !== levelDiffB) return levelDiffA - levelDiffB;
                const distA = Math.abs((a.constituencyNo || 0) - (res.constituencyNo || 0));
                const distB = Math.abs((b.constituencyNo || 0) - (res.constituencyNo || 0));
                if (distA !== distB) return distA - distB;
                return (a.constituencyNo || 0) - (b.constituencyNo || 0);
              })
              .slice(0, 4);
            setNeighborSeats(neighbors);
          }
          setLoading(false);
        })
        .catch(() => {
          if (!isAlive()) return;
          setSeat(null);
          setError(true);
          setLoading(false);
        });
    },
    [slug]
  );

  useEffect(() => {
    let alive = true;
    fetchSeat(() => alive);
    return () => {
      alive = false;
    };
  }, [fetchSeat]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#526176]">
        {t.loading}
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-[#13233A]">{t.errorTitle}</h1>
        <p className="text-sm text-[#526176]">{t.errorSub}</p>
        <button
          onClick={() => fetchSeat(() => true)}
          className="inline-flex items-center gap-1.5 px-5 min-h-[42px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t.retry}
        </button>
      </div>
    );
  }

  if (!seat) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-[#13233A]">{t.notFoundTitle}</h1>
        <p className="text-sm text-[#526176]">{t.notFoundSub(slug)}</p>
        <Link
          to="/"
          className="inline-flex items-center px-5 min-h-[42px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold"
        >
          {t.returnHome}
        </Link>
      </div>
    );
  }

  const isFollowed = alerts.includes(seat.slug);
  const isVacantSeat = Boolean(vacantEntry) || seat.status === 'vacant';
  const liveUrl = `https://chunavplus.com/seat/${seat.slug}`;
  const safeAffidavitUrl = seat.affidavit?.affidavitUrl ? safeHttpUrl(seat.affidavit.affidavitUrl) : null;
  // Number candidates 1..n by votes; NOTA comes last with no number (data rule 6).
  const isNotaRow = (c: { isNota?: boolean; party: string }) =>
    Boolean(c.isNota) || c.party === 'NOTA' || c.party === 'OTH / NOTA';
  const rankedCandidates = [
    ...seat.candidates
      .filter((c) => !isNotaRow(c))
      .sort((a, b) => (b.votesNum ?? -1) - (a.votesNum ?? -1))
      .map((c, i) => ({ ...c, rank: i + 1, displayRank: String(i + 1) })),
    ...seat.candidates.filter(isNotaRow).map((c) => ({ ...c, rank: 0, displayRank: '' })),
  ];
  const hasNotaRow = seat.candidates.some(
    (c) => c.isNota || c.party === 'NOTA' || c.party === 'OTH / NOTA'
  );

  const marginSubText =
    seat.marginPct && seat.marginPct !== '—'
      ? `${seat.marginPct} ${t.ofValidVotes}`
      : seat.margin === 'Unopposed' || seat.status === 'unopposed'
      ? t.electedUnopposed
      : t.marginUnavailable;

  const handleCopyPermalink = () => {
    navigator.clipboard?.writeText(liveUrl);
    showToast(t.permalinkCopied);
  };

  const cleanSeatName = getCleanSeatName(seat.title);
  const villagesUrl = `/villages?state=${seat.stateSlug}&q=${encodeURIComponent(cleanSeatName)}`;

  const nextStepCards: FunnelDestinationCard[] = [
    ...(winnerProfileId
      ? [
          {
            badgeEn: 'LEVEL 4 · LEADER RECORD',
            badgeHi: 'स्तर 4 · नेता हलफनामा',
            titleEn: `${seat.leaderName} — Full Profile & Cases`,
            titleHi: `${seat.leaderName} — पूरा प्रोफ़ाइल व मामले`,
            descEn:
              'Check sworn Form 26 criminal disclosures, past Lok Sabha terms, education, and election margins.',
            descHi:
              'नेता के फॉर्म-26 शपथपत्र में घोषित मामले, कार्यकाल, शिक्षा और जीत के आंकड़े देखें।',
            ctaEn: 'Inspect Leader Profile',
            ctaHi: 'नेता प्रोफ़ाइल देखें',
            to: `/neta/${winnerProfileId}`,
            accent: 'orange' as const,
          },
        ]
      : []),
    {
      badgeEn: 'LOCAL VILLAGES & GPs',
      badgeHi: 'गाँव व ग्राम पंचायतें',
      titleEn: `Browse Villages & GPs around ${seat.title}`,
      titleHi: `${seat.title} के आस-पास के गाँव व पंचायतें देखें`,
      descEn: `Look up villages, Gram Panchayats, and 6-digit pincodes mapped around ${cleanSeatName} in ${seat.state}.`,
      descHi: `${seat.state} में ${cleanSeatName} क्षेत्र के गाँव, ग्राम पंचायतें और पिनकोड खोजें।`,
      ctaEn: 'Explore Local Villages',
      ctaHi: 'क्षेत्र के गाँव देखें',
      to: villagesUrl,
      accent: 'green',
    },
    {
      badgeEn: 'STATE CONSTITUENCY HUB',
      badgeHi: 'राज्य सीट निर्देशिका',
      titleEn: `All ${seat.state} Constituencies`,
      titleHi: `${seat.state} की सभी सीटें देखें`,
      descEn: `Compare every Lok Sabha, Assembly, and Panchayat seat result across ${seat.state}.`,
      descHi: `${seat.state} की सभी लोकसभा, विधानसभा और पंचायत सीटों के नतीजे देखें।`,
      ctaEn: `Open ${seat.state} Hub`,
      ctaHi: `${seat.state} हब खोलें`,
      to: `/state/${seat.stateSlug}`,
      accent: 'navy',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 pb-12 space-y-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/state/${seat.stateSlug}`}
          className="inline-flex items-center gap-1.5 min-h-[40px] text-xs font-bold text-[#526176] hover:text-[#13233A]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t.allStateSeats(seat.state)}
        </Link>
        <div className="flex items-center gap-2 min-w-0 max-w-full">
          <span
            title={liveUrl}
            className="text-[11px] font-mono px-3 py-2 rounded-lg bg-white border border-[#E5DFD3] text-[#526176] truncate max-w-[230px] sm:max-w-md"
          >
            {liveUrl}
          </span>
          <button
            onClick={handleCopyPermalink}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white border border-[#E5DFD3] text-[#526176] hover:text-[#13233A] shrink-0"
            title={t.copyPermalinkTitle}
            aria-label={t.copyPermalinkTitle}
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      <CivicFunnelHeader
        currentDepth={3}
        trail={[
          { labelEn: 'Home', labelHi: 'होम', to: '/' },
          { labelEn: seat.state, labelHi: seat.state, to: `/state/${seat.stateSlug}` },
          { labelEn: seat.title, labelHi: seat.title },
        ]}
        guideEn={t.funnelGuideEn}
        guideHi={t.funnelGuideHi}
      />

      <div className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-8 shadow-sm space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {isVacantSeat ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-600 text-white text-xs font-bold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {t.vacantBadge}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E7A57] text-white text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {seat.statusLabel}
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full bg-[#F4EFE6] text-xs font-semibold text-[#526176]">
                {seat.level} {seat.year}
              </span>
              {seat.constituencyNo > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] text-xs font-mono text-[#526176]">
                  {t.seatNoBadge(seat.constituencyNo)}
                </span>
              )}
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#13233A] break-words">
              {seat.title}
            </h1>
            <p className="text-sm text-[#526176]">
              {t.stateLabel}{' '}
              <Link to={`/state/${seat.stateSlug}`} className="font-bold text-[#C8501F] hover:underline">
                {seat.state}
              </Link>{' '}
              • {t.categoryLabel} <strong className="text-[#13233A]">{seat.seatType}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => toggleAlert(seat.slug, seat.title)}
              className={`inline-flex items-center gap-1.5 px-4 min-h-[42px] py-2.5 rounded-xl border text-xs font-bold transition ${
                isFollowed
                  ? 'bg-[#FDF0E9] border-[#C8501F] text-[#C8501F]'
                  : 'bg-[#FAF8F4] border-[#E5DFD3] text-[#13233A] hover:border-[#13233A]'
              }`}
            >
              {isFollowed ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
              {isFollowed ? t.followingSeat : t.followSeat}
            </button>

            <button
              onClick={() =>
                setWaPayload({
                  title: `${seat.title} (${seat.state}) — ${seat.level} ${seat.year}`,
                  url: liveUrl,
                  summary: `${isVacantSeat ? t.vacantBadge : seat.statusLabel}\n${
                    isVacantSeat ? t.winner2024Vacant : t.declaredWinnerLabel
                  }: ${seat.leaderName} (${seat.leaderParty})\nMargin: ${seat.margin}\nSource: ${
                    seat.sourceName
                  } (${seat.checkedAt})`,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 min-h-[42px] py-2.5 rounded-xl bg-[#128C7E] hover:bg-[#0f766a] text-white text-xs font-bold transition shadow-xs"
            >
              <MessageCircle className="w-4 h-4" />
              {t.shareWa}
            </button>
          </div>
        </div>

        {isVacantSeat && vacantEntry && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3 text-xs">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-sm">{t.vacantBannerTitle}</div>
              <p className="leading-relaxed">
                {t.vacantBannerBody(vacantEntry.formerMember, vacantEntry.formerParty)}
              </p>
            </div>
          </div>
        )}

        {sittingSuccessor && !isVacantSeat && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-300 text-sky-950 flex items-start gap-3 text-xs">
            <AlertCircle className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-sm">
                {lang === 'hi' ? 'वर्तमान सांसद बदल चुके हैं' : 'This seat has a new sitting MP'}
              </div>
              <p className="leading-relaxed">
                {lang === 'hi'
                  ? `${seat.leaderName} ने 2024 का आम चुनाव जीता था। उपचुनाव के बाद अब ${sittingSuccessor.name} (${sittingSuccessor.party}) इस सीट के सांसद हैं।`
                  : `${seat.leaderName} won the 2024 general election here. After a by-election, ${sittingSuccessor.name} (${sittingSuccessor.party}) is now the sitting MP.`}
              </p>
              <div className="flex flex-wrap gap-3 pt-1 font-bold">
                <Link to={`/neta/${sittingSuccessor.id}`} className="underline hover:text-sky-700">
                  {lang === 'hi' ? 'सांसद प्रोफ़ाइल देखें' : 'View sitting MP profile'}
                </Link>
                {sittingSuccessor.seatSlug && sittingSuccessor.seatSlug !== seat.slug && (
                  <Link to={`/seat/${sittingSuccessor.seatSlug}`} className="underline hover:text-sky-700">
                    {lang === 'hi' ? 'उपचुनाव परिणाम' : 'By-election result'}
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Winner Highlight Box */}
        <div className="grid md:grid-cols-12 gap-4 p-5 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] items-center tabular">
          <div className="md:col-span-5 flex items-center gap-4 min-w-0">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0"
              style={{ backgroundColor: seat.leaderPartyColor }}
            >
              {getInitials(seat.leaderName)}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-semibold text-[#526176]">
                {isVacantSeat ? t.winner2024Vacant : t.declaredWinnerLabel}
              </div>
              {winnerProfileId ? (
                <Link
                  to={`/neta/${winnerProfileId}`}
                  className="font-editorial text-2xl font-semibold text-[#13233A] hover:text-[#C8501F] hover:underline block break-words"
                >
                  {seat.leaderName}
                </Link>
              ) : (
                <div className="font-editorial text-2xl font-semibold text-[#13233A] break-words">
                  {seat.leaderName}
                </div>
              )}
              <div className="pt-1">
                <PartyBadge code={seat.leaderParty} size={44} />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#526176]">
                {winnerProfileId && (
                  <Link
                    to={`/neta/${winnerProfileId}`}
                    className="font-bold text-[#C8501F] hover:underline"
                  >
                    {seat.level === 'Lok Sabha' ? t.viewMpProfile : t.viewMlaProfile}
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="md:col-span-3 border-t md:border-t-0 md:border-l border-[#E5DFD3] pt-3 md:pt-0 md:pl-5">
            <div className="text-xs text-[#526176]">{t.marginLabel}</div>
            <div className="text-2xl font-extrabold text-[#0E7A57]">{seat.margin}</div>
            <div className="text-xs text-[#526176]">{marginSubText}</div>
          </div>

          <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-[#E5DFD3] pt-3 md:pt-0 md:pl-5 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#13233A]">
              <FileCheck2 className="w-4 h-4 text-[#0E7A57] shrink-0" />
              <span>{seat.sourceName}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#526176]">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{seat.checkedAt}</span>
            </div>
          </div>
        </div>

        {/* Prominent Level 4 + Local Deep-Dive Action Panel */}
        <div className="rounded-2xl bg-[#FDF0E9]/70 border border-[#C8501F]/30 p-4 space-y-3 min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#A63E14]">
            {t.deepDiveEyebrow}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {winnerProfileId && (
              <Link
                to={`/neta/${winnerProfileId}`}
                className="inline-flex items-center gap-2 px-4 min-h-[44px] py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs sm:text-sm font-bold transition shadow-xs"
              >
                <span>{t.nextInspectCta(seat.leaderName)}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            )}
            <Link
              to={villagesUrl}
              className="inline-flex items-center gap-1.5 px-4 min-h-[42px] py-2 rounded-xl bg-white hover:bg-[#E6F4EE] border border-[#E5DFD3] hover:border-[#0E7A57] text-[#13233A] text-xs font-bold transition"
            >
              <MapPin className="w-3.5 h-3.5 text-[#0E7A57] shrink-0" />
              <span>{t.browseVillagesBtn(seat.title)}</span>
            </Link>
            <Link
              to={`/state/${seat.stateSlug}`}
              className="inline-flex items-center gap-1.5 px-4 min-h-[42px] py-2 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#E5DFD3] hover:border-[#13233A] text-[#13233A] text-xs font-bold transition"
            >
              <Landmark className="w-3.5 h-3.5 text-[#13233A] shrink-0" />
              <span>{t.allStateConstituenciesBtn(seat.state)}</span>
            </Link>
          </div>
        </div>

        {/* Turnout KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular">
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">{t.electorsLabel}</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{seat.electors}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">{t.validVotesLabel}</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{seat.totalVotes}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">{t.turnoutLabel}</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{seat.turnout}</div>
          </div>
          <div className="p-3.5 rounded-xl border border-[#E5DFD3]">
            <div className="text-[11px] font-bold uppercase text-[#526176]">{t.totalCandidatesLabel}</div>
            <div className="text-lg font-extrabold text-[#526176] mt-0.5">{seat.totalCandidates ?? '—'}</div>
            {hasNotaRow && (
              <div className="text-[11px] text-[#526176]">{t.contestedPlusNota}</div>
            )}
          </div>
        </div>

        {seat.affidavit && (
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-bold text-[#13233A]">{t.affidavitTitle}</div>
              <div className="text-[#526176]">
                {t.declaredCases} <strong>{seat.affidavit.declaredCases}</strong> · {t.seriousCharges}{' '}
                <strong>{seat.affidavit.hasSeriousDeclared ? t.seriousYes : t.seriousNone}</strong> ·{' '}
                {t.convictions} <strong>{seat.affidavit.convictionsDeclared}</strong>
              </div>
            </div>
            {safeAffidavitUrl && (
              <a
                href={safeAffidavitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] py-1.5 rounded-lg bg-white border border-[#E5DFD3] hover:border-[#C8501F] font-bold text-[#13233A]"
              >
                {t.viewAffidavitPdf}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {/* Candidate Breakdown — Mobile Cards + Desktop Table */}
        <div className="space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#13233A]">
              {t.candidatesTitle}
            </h2>
            <span className="text-xs text-[#526176]">
              {hasNotaRow && seat.totalCandidates !== null
                ? t.candidatesNotaHint(seat.totalCandidates)
                : t.candidatesSubtitle}
            </span>
          </div>

          <div className="border border-[#E5DFD3] rounded-2xl overflow-hidden min-w-0">
            {/* Mobile Stacked Cards (390px friendly, zero horizontal clipping) */}
            <div className="sm:hidden divide-y divide-[#E5DFD3]">
              {rankedCandidates.map((c) => {
                const followKey = `${seat.slug}-${c.name}`;
                const isCandFollowed = alerts.includes(followKey);
                const clampedShare = c.share !== null ? Math.min(100, Math.max(0, c.share)) : null;

                return (
                  <div
                    key={`${c.rank}-${c.name}`}
                    className={`p-4 space-y-2.5 min-w-0 ${c.isWinner ? 'bg-[#E6F4EE]/35' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          {c.displayRank && <span className="font-mono text-[#526176]">#{c.displayRank}</span>}
                          {c.isWinner && (
                            <span className="px-2 py-0.5 rounded-full bg-[#0E7A57] text-white text-[10px] font-bold">
                              {t.winnerPill}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-sm text-[#13233A] break-words mt-0.5">
                          {c.name}
                        </div>
                        <div className="mt-1">
                          <PartyBadge code={c.party} size={30} />
                        </div>
                      </div>
                      <button
                        onClick={() => toggleAlert(followKey, c.name)}
                        aria-pressed={isCandFollowed}
                        aria-label={isCandFollowed ? t.unfollowCandidateTitle(c.name) : t.followCandidateTitle(c.name)}
                        title={isCandFollowed ? t.unfollowCandidateTitle(c.name) : t.followCandidateTitle(c.name)}
                        className={`min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border transition shrink-0 ${
                          isCandFollowed
                            ? 'bg-[#FDF0E9] border-[#C8501F] text-[#C8501F]'
                            : 'bg-white border-[#E5DFD3] text-[#526176] hover:bg-[#FAF8F4]'
                        }`}
                      >
                        {isCandFollowed ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1 text-xs tabular">
                      <div>
                        <span className="text-[#526176]">{t.colVotes}: </span>
                        <strong className="font-mono text-[#13233A]">{c.votes ?? '—'}</strong>
                      </div>
                      {clampedShare !== null ? (
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 rounded-full bg-[#F4EFE6] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${clampedShare}%`, backgroundColor: c.partyColor }}
                            />
                          </div>
                          <span className="font-semibold">{c.share}%</span>
                        </div>
                      ) : (
                        <span className="text-[#526176]">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm tabular">
                <thead className="bg-[#F4EFE6] border-b border-[#E5DFD3] text-[11px] uppercase text-[#526176]">
                  <tr>
                    <th className="px-4 py-3 font-bold">{t.colRank}</th>
                    <th className="px-4 py-3 font-bold">{t.colCandidate}</th>
                    <th className="px-4 py-3 font-bold">{t.colParty}</th>
                    <th className="px-4 py-3 font-bold text-right">{t.colVotes}</th>
                    <th className="px-4 py-3 font-bold">{t.colShare}</th>
                    <th className="px-4 py-3 font-bold text-right">{t.colFollow}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD3]">
                  {rankedCandidates.map((c) => {
                    const followKey = `${seat.slug}-${c.name}`;
                    const isCandFollowed = alerts.includes(followKey);
                    const clampedShare = c.share !== null ? Math.min(100, Math.max(0, c.share)) : null;

                    return (
                      <tr key={`${c.rank}-${c.name}`} className={c.isWinner ? 'bg-[#E6F4EE]/35' : ''}>
                        <td className="px-4 py-3 font-mono text-xs text-[#526176]">{c.displayRank}</td>
                        <td className="px-4 py-3 font-bold text-[#13233A]">
                          {c.name}
                          {c.isWinner && (
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-[#0E7A57] text-white text-[10px] font-bold">
                              {t.winnerPill}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <PartyBadge code={c.party} size={30} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold">{c.votes ?? '—'}</td>
                        <td className="px-4 py-3">
                          {clampedShare !== null ? (
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-2 rounded-full bg-[#F4EFE6] overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{ width: `${clampedShare}%`, backgroundColor: c.partyColor }}
                                />
                              </div>
                              <span className="text-xs font-semibold">{c.share}%</span>
                            </div>
                          ) : (
                            <span className="text-xs text-[#526176]">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => toggleAlert(followKey, c.name)}
                            aria-pressed={isCandFollowed}
                            aria-label={isCandFollowed ? t.unfollowCandidateTitle(c.name) : t.followCandidateTitle(c.name)}
                            title={isCandFollowed ? t.unfollowCandidateTitle(c.name) : t.followCandidateTitle(c.name)}
                            className={`min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border transition ${
                              isCandFollowed
                                ? 'bg-[#FDF0E9] border-[#C8501F] text-[#C8501F]'
                                : 'bg-white border-[#E5DFD3] text-[#526176] hover:bg-[#FAF8F4]'
                            }`}
                          >
                            {isCandFollowed ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#526176]">
        <span>
          {t.validationStatus}{' '}
          <strong className="text-[#0E7A57]">
            {seat.validationPassed ? t.sumVerified : t.heldForReview}
          </strong>
        </span>
        <Link to="/methodology#correction" className="font-bold text-[#C8501F] hover:underline">
          {t.reportCorrection}
        </Link>
      </div>

      {/* 4 Neighboring Constituencies in Same State */}
      {neighborSeats.length > 0 && (
        <section className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 shadow-2xs space-y-4 min-w-0">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">
              {t.neighborsTitle(seat.state)}
            </h2>
            <p className="text-xs sm:text-sm text-[#526176] mt-0.5">{t.neighborsSub}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 min-w-0">
            {neighborSeats.map((ns) => (
              <Link
                key={ns.slug}
                to={`/seat/${ns.slug}`}
                className="group min-w-0 bg-[#FAF8F4] hover:bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition shadow-2xs"
                style={{ borderLeft: `4px solid ${ns.leaderPartyColor}` }}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#526176]">
                    <span className="truncate">
                      {ns.level} {ns.year}
                      {ns.constituencyNo > 0 ? ` · #${ns.constituencyNo}` : ''}
                    </span>
                    <PartyBadge code={ns.leaderParty} size={22} className="shrink-0 max-w-[110px]" />
                  </div>
                  <div className="font-bold text-sm text-[#13233A] group-hover:text-[#C8501F] transition truncate">
                    {ns.title}
                  </div>
                  <div className="text-xs text-[#526176] truncate">{ns.leaderName}</div>
                </div>
                <div className="pt-2 border-t border-[#E5DFD3] flex items-center justify-between gap-2 text-[11px] font-bold tabular">
                  <span className="text-[#0E7A57] truncate">{ns.margin}</span>
                  <span className="inline-flex items-center gap-1 text-[#C8501F] shrink-0">
                    {t.viewSeatCta} <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <CivicNextStepsSection cards={nextStepCards} />
    </div>
  );
};
