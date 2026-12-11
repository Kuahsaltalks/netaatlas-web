import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  MessageCircle,
  FileCheck2,
  Scale,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  MapPin,
  Users,
  Landmark,
} from 'lucide-react';
import { loadMlasNear, loadSansad, RealMLA, RealMP, safeHttpUrl } from '../services/dataLoader';
import { useApp } from '../context/AppContext';
import { usePageTitle } from '../components/InnerParts';
import { netaTitle } from '../lib/titles';
import { localPath } from '../lib/lang';
import { PartyBadge, PartySymbol } from '../components/PartyBadge';
import { CivicFunnelHeader, CivicNextStepsSection, FunnelDestinationCard } from '../components/CivicFunnel';
import { partyShort } from '../data/party';
import { VOTING_2027, changeLines, seatPath } from '../lib/words27';

interface NeighborLeader {
  id: string;
  name: string;
  seat: string;
  constituencyNo: number;
  party: string;
  color: string;
  margin: string;
  house: 'MP' | 'MLA';
  year: string;
}

const COPY = {
  en: {
    loading: 'Loading verified representative record...',
    errorTitle: 'Unable to load representative record',
    errorSub: 'A network or snapshot error occurred while fetching this profile.',
    retry: 'Retry',
    notFoundTitle: 'Representative Record Not Found',
    notFoundSub: (id?: string) =>
      `No verified Lok Sabha MP or Vidhan Sabha MLA profile matched “${id || ''}”.`,
    browseAllLeaders: 'Browse All MPs & MLAs',
    viewSansadDir: 'Sansad MP Directory →',
    backAllLeaders: 'All MPs & MLAs',
    sansadDirectoryLink: 'Sansad MP Directory →',
    allStateSeats: (state: string) => `All ${state} Assembly Seats →`,
    mpRole: 'Member of Parliament • 18th Lok Sabha',
    mlaRole: (year: string, isBye?: boolean, gone?: boolean) =>
      `${gone ? 'Former MLA' : 'Member of Legislative Assembly (MLA)'} • ${year}${isBye ? ' By-Election' : ''}`,
    following: 'Following',
    followLeader: 'Follow Leader',
    share: 'Share',
    votes2024: '2024 Votes',
    votesYear: (year: string) => `${year} Votes`,
    shareSuffix: 'share',
    winMargin: 'Win Margin',
    seatTurnout: 'Seat Turnout',
    lsTerms: 'Lok Sabha Terms',
    educationLabel: 'Education',
    electionYearLabel: 'Election Year',
    byElectionSub: 'By-Election',
    generalAssemblySub: 'Assembly Term',
    officialProfileHeader: 'Official Lok Sabha Profile (sansad.in)',
    educationField: 'Education:',
    professionField: 'Profession:',
    genderField: 'Gender:',
    ageField: 'Age:',
    privacyNote:
      'Private contact info, residential addresses, and dates of birth are omitted per Chunav Plus privacy standards.',
    affidavitTitle: 'Court cases (as declared by the candidate)',
    affidavitSub:
      'Self-declared at ECI nomination & published via ADR summary. Pending cases do not imply guilt.',
    affidavitPdfBtn: 'See the original document',
    declaredCasesLabel: 'Declared Cases',
    seriousChargesLabel: 'Serious Charges',
    seriousYes: 'Yes (Declared)',
    seriousNone: 'None',
    convictionsLabel: 'Convictions',
    truncationNotice: (shown: number, total: number) =>
      `Showing first ${shown} of ${total} declared cases — see full MyNeta / ECI Form 26 PDF for complete details.`,
    casePrefix: (idx: number) => `Case #${idx}:`,
    chargesFramed: 'Charges Framed',
    courtFir: 'Court / FIR:',
    declaredSections: 'Declared Sections:',
    casesSummaryFallback: (total: number) =>
      `${total} criminal case(s) declared in the 2024 Form 26 summary — see the official Form 26 / ADR PDF above for full details.`,
    zeroCasesText:
      'Zero pending criminal cases declared in the 2024 ECI Form 26 summary record.',
    mlaRecordHeader: (year: string) => `Verified Assembly Election Record (${year})`,
    declaredEducationField: 'Declared Education:',
    constituencyField: 'Constituency:',
    statusField: 'Status:',
    viewSeatResult: (seat: string) => `Full Constituency Votes (${seat})`,
    funnelGuideEn:
      'You are at Level 4 — official leader profile & disclosures. Jump back to exact seat votes or compare other representatives from this state and party.',
    funnelGuideHi:
      'आप स्तर 4 पर हैं — यहाँ नेता का आधिकारिक रिकॉर्ड और हलफनामा है। अब आप इस सीट के पूरे वोट या इसी राज्य व दल के अन्य नेता देख सकते हैं।',
    nextActionsLabel: 'EXPLORE NEXT · RELATED RECORDS',
    otherStateLeaders: (state: string) => `Other Leaders in ${state}`,
    samePartyLeaders: (party: string) => `More ${party} Leaders`,
    areaVillagesBtn: (seat: string) => `Villages around ${seat}`,
    moreFromStateTitle: (state: string) => `More Representatives from ${state}`,
    moreFromStateSub: 'Compare nearby constituencies, winning margins, and leader records in the same state.',
    inspectProfileCta: 'Inspect Profile',
    mpHouseLabel: 'Lok Sabha MP',
    mlaHouseLabel: (year: string) => `MLA ${year}`,
  },
  hi: {
    loading: 'सत्यापित जनप्रतिनिधि रिकॉर्ड लोड हो रहा है...',
    errorTitle: 'जनप्रतिनिधि रिकॉर्ड लोड नहीं हो सका',
    errorSub: 'यह प्रोफ़ाइल प्राप्त करते समय नेटवर्क या स्नैपशॉट त्रुटि हुई।',
    retry: 'पुनः प्रयास करें',
    notFoundTitle: 'जनप्रतिनिधि रिकॉर्ड नहीं मिला',
    notFoundSub: (id?: string) =>
      `“${id || ''}” से मेल खाने वाला कोई सत्यापित लोकसभा सांसद या विधानसभा विधायक प्रोफ़ाइल नहीं मिला।`,
    browseAllLeaders: 'सभी सांसद व विधायक देखें',
    viewSansadDir: 'संसद सांसद निर्देशिका →',
    backAllLeaders: 'सभी सांसद और विधायक',
    sansadDirectoryLink: 'संसद सांसद निर्देशिका →',
    allStateSeats: (state: string) => `${state} की सभी विधानसभा सीटें →`,
    mpRole: 'सांसद (MP) • 18वीं लोकसभा',
    mlaRole: (year: string, isBye?: boolean, gone?: boolean) =>
      `${gone ? 'पूर्व विधायक' : 'विधानसभा सदस्य (MLA)'} • ${year}${isBye ? ' उपचुनाव' : ''}`,
    following: 'फ़ॉलो कर रहे हैं',
    followLeader: 'फ़ॉलो करें',
    share: 'साझा करें',
    votes2024: '2024 मत',
    votesYear: (year: string) => `${year} मत`,
    shareSuffix: 'वोट शेयर',
    winMargin: 'जीत अंतर',
    seatTurnout: 'सीट मतदान',
    lsTerms: 'लोकसभा कार्यकाल',
    educationLabel: 'शिक्षा',
    electionYearLabel: 'चुनाव वर्ष',
    byElectionSub: 'उपचुनाव',
    generalAssemblySub: 'विधानसभा कार्यकाल',
    officialProfileHeader: 'आधिकारिक लोकसभा प्रोफ़ाइल (sansad.in)',
    educationField: 'शिक्षा:',
    professionField: 'व्यवसाय:',
    genderField: 'लिंग:',
    ageField: 'आयु:',
    privacyNote:
      'Chunav Plus गोपनीयता मानकों के अनुसार निजी संपर्क जानकारी, घर का पता और जन्मतिथि प्रदर्शित नहीं की जाती है।',
    affidavitTitle: 'अदालती मामले (उम्मीदवार द्वारा घोषित)',
    affidavitSub:
      'ECI नामांकन के समय स्व-घोषित और ADR सारांश से प्रकाशित। लंबित मामलों का अर्थ दोषसिद्धि नहीं है।',
    affidavitPdfBtn: 'मूल दस्तावेज़ देखें',
    declaredCasesLabel: 'घोषित मामले',
    seriousChargesLabel: 'गंभीर आरोप',
    seriousYes: 'हाँ (घोषित)',
    seriousNone: 'कोई नहीं',
    convictionsLabel: 'दोषसिद्धि',
    truncationNotice: (shown: number, total: number) =>
      `कुल ${total} घोषित मामलों में से पहले ${shown} दिखाए जा रहे हैं — पूरा विवरण देखने के लिए आधिकारिक MyNeta / ECI फॉर्म 26 PDF देखें।`,
    casePrefix: (idx: number) => `मामला #${idx}:`,
    chargesFramed: 'आरोप तय',
    courtFir: 'न्यायालय / FIR:',
    declaredSections: 'घोषित धाराएँ:',
    casesSummaryFallback: (total: number) =>
      `2024 फॉर्म 26 सारांश में ${total} मामले घोषित हैं — पूर्ण विवरण के लिए ऊपर आधिकारिक फॉर्म 26 / ADR PDF देखें।`,
    zeroCasesText:
      '2024 ECI फॉर्म 26 सारांश रिकॉर्ड में कोई लंबित आपराधिक मामला घोषित नहीं है।',
    mlaRecordHeader: (year: string) => `सत्यापित विधानसभा चुनाव रिकॉर्ड (${year})`,
    declaredEducationField: 'घोषित शिक्षा:',
    constituencyField: 'निर्वाचन क्षेत्र:',
    statusField: 'स्थिति:',
    viewSeatResult: (seat: string) => `सीट के पूरे वोट देखें (${seat})`,
    funnelGuideEn:
      'You are at Level 4 — official leader profile & disclosures. Jump back to exact seat votes or compare other representatives from this state and party.',
    funnelGuideHi:
      'आप स्तर 4 पर हैं — यहाँ नेता का आधिकारिक रिकॉर्ड और हलफनामा है। अब आप इस सीट के पूरे वोट या इसी राज्य व दल के अन्य नेता देख सकते हैं।',
    nextActionsLabel: 'आगे देखें · संबंधित जानकारी',
    otherStateLeaders: (state: string) => `${state} के अन्य जनप्रतिनिधि`,
    samePartyLeaders: (party: string) => `${party} के अन्य नेता`,
    areaVillagesBtn: (seat: string) => `${seat} क्षेत्र के गाँव देखें`,
    moreFromStateTitle: (state: string) => `${state} के अन्य जनप्रतिनिधि`,
    moreFromStateSub: 'इसी राज्य की आस-पास की सीटों के जनप्रतिनिधि, जीत का अंतर व रिकॉर्ड देखें।',
    inspectProfileCta: 'प्रोफ़ाइल देखें',
    mpHouseLabel: 'लोकसभा सांसद',
    mlaHouseLabel: (year: string) => `विधायक ${year}`,
  },
} as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'NA';
}

function getCleanSeatName(seat: string): string {
  return seat.replace(/\s*\((SC|ST|GEN|SC\/ST)\)/gi, '').trim() || seat;
}

export const NetaProfilePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { setWaPayload, lang } = useApp();
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];

  const [mp, setMp] = useState<RealMP | null>(null);
  const [mla, setMla] = useState<RealMLA | null>(null);
  const [neighborLeaders, setNeighborLeaders] = useState<NeighborLeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchProfile = useCallback(
    (isAlive: () => boolean) => {
      setLoading(true);
      setError(false);
      setMp(null);
      setMla(null);
      setNeighborLeaders([]);
      if (id && id.startsWith('mla-')) {
        loadMlasNear(id)
          .then((mlas) => {
            if (!isAlive()) return;
            const found = mlas.find((a) => a.id === id) || null;
            setMla(found);
            if (found) {
              const neighbors: NeighborLeader[] = mlas
                .filter((a) => a.id !== found.id)
                .sort(
                  (a, b) =>
                    Math.abs((a.constituencyNo || 0) - (found.constituencyNo || 0)) -
                    Math.abs((b.constituencyNo || 0) - (found.constituencyNo || 0))
                )
                .slice(0, 4)
                .map((a) => ({
                  id: a.id,
                  name: a.name,
                  seat: a.seat,
                  constituencyNo: a.constituencyNo,
                  party: a.party,
                  color: a.color,
                  margin: a.margin,
                  house: 'MLA',
                  year: a.year,
                }));
              setNeighborLeaders(neighbors);
            }
            setLoading(false);
          })
          .catch(() => {
            if (!isAlive()) return;
            setError(true);
            setLoading(false);
          });
      } else {
        loadSansad()
          .then((d) => {
            if (!isAlive()) return;
            const found = id ? d.mps.find((m) => m.id === id) || null : null;
            setMp(found);
            if (found) {
              const neighbors: NeighborLeader[] = d.mps
                .filter((m) => m.stateSlug === found.stateSlug && m.id !== found.id)
                .sort(
                  (a, b) =>
                    Math.abs((a.constituencyNo || 0) - (found.constituencyNo || 0)) -
                    Math.abs((b.constituencyNo || 0) - (found.constituencyNo || 0))
                )
                .slice(0, 4)
                .map((m) => ({
                  id: m.id,
                  name: m.name,
                  seat: m.seat,
                  constituencyNo: m.constituencyNo,
                  party: m.party,
                  color: m.color,
                  margin: m.margin,
                  house: 'MP',
                  year: '2024',
                }));
              setNeighborLeaders(neighbors);
            }
            setLoading(false);
          })
          .catch(() => {
            if (!isAlive()) return;
            setError(true);
            setLoading(false);
          });
      }
    },
    [id]
  );

  useEffect(() => {
    let alive = true;
    fetchProfile(() => alive);
    return () => {
      alive = false;
    };
  }, [fetchProfile]);

  const m = mp || mla;
  usePageTitle(
    m && !loading
      ? netaTitle({ lang, who: m.name, party: partyShort(m.party, lang), role: mp ? 'MP' : 'MLA', seat: m.seat, margin: m.margin, f: /^(F|Female|महिला)$/.test(m.gender), gone: Boolean(mla?.change?.empty) })
      : null
  );

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-[#526176]">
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
          onClick={() => fetchProfile(() => true)}
          className="inline-flex items-center gap-1.5 px-5 min-h-[44px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t.retry}
        </button>
      </div>
    );
  }

  if (!mp && !mla) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-[#13233A]">{t.notFoundTitle}</h1>
        <p className="text-sm text-[#526176]">{t.notFoundSub(id)}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/netas"
            className="inline-flex items-center px-5 min-h-[44px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold"
          >
            {t.browseAllLeaders}
          </Link>
          <Link
            to="/sansad"
            className="inline-flex items-center px-5 min-h-[44px] py-2.5 rounded-xl bg-white border border-[#E5DFD3] text-[#13233A] text-xs font-bold hover:border-[#13233A]"
          >
            {t.viewSansadDir}
          </Link>
        </div>
      </div>
    );
  }

  const targetId = mp ? mp.id : mla!.id;
  const targetName = mp ? mp.name : mla!.name;
  const targetParty = mp ? mp.party : mla!.party;
  const targetSeat = mp ? mp.seat : mla!.seat;
  const targetState = mp ? mp.state : mla!.state;
  const targetStateSlug = mp ? mp.stateSlug : mla!.stateSlug;
  const targetColor = mp ? mp.color : mla!.color;
  const targetSeatSlug = mp ? mp.seatSlug : mla!.seatSlug;
  const cleanSeatName = getCleanSeatName(targetSeat);
  const stateNetasUrl = `/netas?state=${targetStateSlug}`;
  const partyNetasUrl = `/netas?q=${encodeURIComponent(targetParty)}`;
  const areaVillagesUrl = `/villages?state=${targetStateSlug}&q=${encodeURIComponent(cleanSeatName)}`;

  const nextStepsCards: FunnelDestinationCard[] = [
    ...(targetSeatSlug
      ? [
          {
            badgeEn: 'LEVEL 3 · SEAT VOTE TALLY',
            badgeHi: 'स्तर 3 · सीट के पूरे वोट',
            titleEn: `Full Vote Tally for ${targetSeat}`,
            titleHi: `${targetSeat} सीट के सभी उम्मीदवारों के वोट`,
            descEn:
              'See runner-up votes, NOTA count, total electors, and voter turnout percentage for this seat.',
            descHi:
              'इस सीट पर उपविजेता के वोट, NOTA, कुल मतदाता और मतदान प्रतिशत की पूरी तालिका देखें।',
            ctaEn: 'Open Seat Vote Tally',
            ctaHi: 'सीट के वोट देखें',
            to: seatPath(targetSeatSlug),
            accent: 'orange' as const,
          },
        ]
      : []),
    {
      badgeEn: 'STATE REPRESENTATIVES',
      badgeHi: 'राज्य के अन्य नेता',
      titleEn: `All MPs & MLAs in ${targetState}`,
      titleHi: `${targetState} के सभी सांसद व विधायक`,
      descEn: `Compare sitting Lok Sabha MPs and Vidhan Sabha MLAs across every constituency in ${targetState}.`,
      descHi: `${targetState} के सभी लोकसभा सांसदों और विधानसभा विधायकों की तुलना करें।`,
      ctaEn: `Browse ${targetState} Leaders`,
      ctaHi: `${targetState} के नेता देखें`,
      to: stateNetasUrl,
      accent: 'navy',
    },
    {
      badgeEn: 'VILLAGES & PINCODES',
      badgeHi: 'गाँव व पिनकोड खोज',
      titleEn: `Villages & Panchayats around ${cleanSeatName}`,
      titleHi: `${cleanSeatName} क्षेत्र के गाँव व पंचायतें`,
      descEn: `Look up villages, Gram Panchayats, and pincodes mapped around ${cleanSeatName}, ${targetState}.`,
      descHi: `${targetState} के ${cleanSeatName} क्षेत्र के गाँव, ग्राम पंचायत और पिनकोड देखें।`,
      ctaEn: 'Explore Area Villages',
      ctaHi: 'क्षेत्र के गाँव देखें',
      to: areaVillagesUrl,
      accent: 'green',
    },
  ];
  const targetVotes = (mp ? mp.votes : mla!.votes) ?? '—';
  const targetVoteShare = (mp ? mp.voteShare : mla!.voteShare) || '—';
  const targetMargin = (mp ? mp.margin : mla!.margin) || '—';
  const targetTurnout = (mp ? mp.turnout : mla!.turnout) || '—';

  const safeAffidavitUrl = mp?.affidavitUrl ? safeHttpUrl(mp.affidavitUrl) : null;
  const declaredCasesCount = mp?.declaredCases ?? 0;
  const shownCases = mp?.cases || [];
  const hasMlaEdu = Boolean(mla?.education && mla.education !== '—');
  const hasMlaGender = Boolean(mla?.gender && mla.gender !== '—');

  // The seat is vacant, or the MLA changed party, since the result.
  const since = mla?.change
    ? changeLines({ lang, name: mla.name, f: /^(F|Female|महिला)$/.test(mla.gender), change: mla.change, soon: VOTING_2027.includes(mla.stateSlug) }, (c) => partyShort(c, lang))
    : [];

  const liveProfileUrl =
`https://chunavplus.com${localPath(`/neta/${targetId}`)}`;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-12 space-y-6 min-w-0">
      {/* one row on every phone: a long state name wraps inside its link, so nothing moves when the font arrives */}
      <div className="flex items-center gap-4">
        <Link
          to="/netas"
          className="inline-flex items-center gap-1.5 min-h-[44px] shrink-0 text-xs font-bold text-[#526176] hover:text-[#13233A]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {t.backAllLeaders}
        </Link>
        {mp ? (
          <Link
            to={`/sansad/${targetStateSlug}`}
            className="inline-flex items-center min-h-[44px] text-xs font-bold text-[#C8501F] hover:underline"
          >
            {t.sansadDirectoryLink}
          </Link>
        ) : (
          <Link
            to={`/state/${mla!.stateSlug}`}
            className="inline-flex items-center min-h-[44px] text-xs font-bold text-[#C8501F] hover:underline"
          >
            {t.allStateSeats(mla!.state)}
          </Link>
        )}
      </div>

      <CivicFunnelHeader
        currentDepth={4}
        trail={[
          { labelEn: 'Home', labelHi: 'होम', to: '/' },
          { labelEn: targetState, labelHi: targetState, to: `/state/${targetStateSlug}` },
          {
            labelEn: targetSeat,
            labelHi: targetSeat,
            to: targetSeatSlug ? seatPath(targetSeatSlug) : `/state/${targetStateSlug}`,
          },
          { labelEn: targetName, labelHi: targetName },
        ]}
        guideEn={t.funnelGuideEn}
        guideHi={t.funnelGuideHi}
      />

      <div className="bg-white border border-[#E5DFD3] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-xl font-extrabold shrink-0"
              style={{ backgroundColor: targetColor }}
            >
              {getInitials(targetName)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-[#C8501F]">
                {mp ? t.mpRole : t.mlaRole(mla!.year, mla!.isByElection, Boolean(mla!.change?.empty))}
              </div>
              <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#13233A] break-words">
                {targetName}
              </h1>
              <p className="text-sm text-[#526176]">
                {mp
                  ? lang === 'hi'
                    ? `लोकसभा सीट ${mp.constituencyNo}`
                    : `Lok Sabha seat ${mp.constituencyNo}`
                  : lang === 'hi'
                    ? `विधानसभा सीट ${mla!.constituencyNo}`
                    : `Assembly seat ${mla!.constituencyNo}`}{' '}
                · {targetSeat}, {targetState}
              </p>
              <div className="pt-2">
                <PartyBadge code={targetParty} size={44} className="max-w-full" />
              </div>
              {since.length > 0 && <p className="mt-3 max-w-xl rounded-xl border border-[#F0C9A8] bg-[#FFF6EC] px-4 py-3 text-sm text-[#13233A]">{since.join(' ')}</p>}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() =>
                setWaPayload({
                  title: `${targetName} — ${mp ? 'MP' : 'MLA'} (${targetSeat})`,
                  url: liveProfileUrl,
                  summary: `${mp ? '18th Lok Sabha' : `${targetState} Assembly ${mla!.year}`} • ${targetParty}\nVotes: ${targetVotes} (${targetVoteShare})\nMargin: ${targetMargin}\nSource: ${
                    mp ? 'Parliament of India (sansad.in) & ECI Form 20' : `ECI Form-20 (${mla!.year})`
                  }`,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] py-2 rounded-xl bg-[#128C7E] hover:bg-[#0f766a] text-white text-xs font-bold transition"
            >
              <MessageCircle className="w-4 h-4" /> {t.share}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular">
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-xs font-bold uppercase text-[#526176]">
              {mp ? t.votes2024 : t.votesYear(mla!.year)}
            </div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{targetVotes}</div>
            <div className="text-xs text-[#526176]">
              {targetVoteShare !== '—' ? `${targetVoteShare} ${t.shareSuffix}` : '—'}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-xs font-bold uppercase text-[#526176]">{t.winMargin}</div>
            <div className="text-lg font-extrabold text-[#0E7A57] mt-0.5">{targetMargin}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-xs font-bold uppercase text-[#526176]">{t.seatTurnout}</div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">{targetTurnout}</div>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3]">
            <div className="text-xs font-bold uppercase text-[#526176]">
              {mp ? t.lsTerms : hasMlaEdu ? t.educationLabel : t.electionYearLabel}
            </div>
            <div className="text-lg font-extrabold text-[#13233A] mt-0.5">
              {mp ? mp.noOfTerms : hasMlaEdu ? mla!.education : mla!.year}
            </div>
            {!mp && !hasMlaEdu && (
              <div className="text-xs text-[#526176]">
                {mla!.isByElection ? t.byElectionSub : t.generalAssemblySub}
              </div>
            )}
          </div>
        </div>

        {mp ? (
          <>
            <div className="p-4 rounded-xl border border-[#E5DFD3] space-y-1.5 text-xs">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-[#0E7A57]" /> {t.officialProfileHeader}
              </div>
              <p className="text-[#526176]">
                {t.educationField} <strong>{mp.qualification || '—'}</strong> • {t.professionField}{' '}
                <strong>{mp.profession || '—'}</strong> • {t.genderField}{' '}
                <strong>{mp.gender || '—'}</strong>
                {mp.age ? (
                  <>
                    {' '}
                    • {t.ageField} <strong>{lang === 'hi' ? `${mp.age} (2024 में)` : `${mp.age} (in 2024)`}</strong>
                  </>
                ) : null}
              </p>
            </div>

            {/* Form 26 / ADR Sworn Affidavit Case Disclosure */}
            <div className="rounded-2xl border border-[#E5DFD3] bg-[#FAF8F4] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-[#C8501F] shrink-0" />
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#13233A]">
                      {t.affidavitTitle}
                    </h2>
                    <p className="text-xs text-[#526176]">{t.affidavitSub}</p>
                  </div>
                </div>
                {safeAffidavitUrl && (
                  <a
                    href={safeAffidavitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 min-h-[44px] py-1.5 rounded-lg bg-white border border-[#E5DFD3] text-xs font-bold text-[#13233A] hover:border-[#C8501F]"
                  >
                    {t.affidavitPdfBtn} <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {mp.declaredCases == null ? (
                <p className="text-sm text-[#526176]">
                  {lang === 'hi'
                    ? 'इस सांसद का अपना शपथ-पत्र अभी हमारे डेटा में नहीं है, इसलिए यहाँ कोई संख्या नहीं दिखाई गई।'
                    : 'This MP’s own affidavit is not in our data yet, so no numbers are shown here.'}
                </p>
              ) : (
              <>
              <div className="grid grid-cols-3 gap-3 text-center tabular">
                <div className="p-3 rounded-xl bg-white border border-[#E5DFD3]">
                  <div className="text-xs font-bold uppercase text-[#526176]">{t.declaredCasesLabel}</div>
                  <div className="text-xl font-extrabold text-[#13233A]">{declaredCasesCount}</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E5DFD3]">
                  <div className="text-xs font-bold uppercase text-[#526176]">{t.seriousChargesLabel}</div>
                  <div
                    className={`text-xl font-extrabold ${
                      mp.hasSeriousDeclared ? 'text-[#C8501F]' : 'text-[#0E7A57]'
                    }`}
                  >
                    {mp.hasSeriousDeclared ? t.seriousYes : t.seriousNone}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E5DFD3]">
                  <div className="text-xs font-bold uppercase text-[#526176]">{t.convictionsLabel}</div>
                  <div className="text-xl font-extrabold text-[#13233A]">{mp.convictionsDeclared ?? 0}</div>
                </div>
              </div>

              {shownCases.length > 0 ? (
                <div className="space-y-2.5">
                  {declaredCasesCount > shownCases.length && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                      {t.truncationNotice(shownCases.length, declaredCasesCount)}
                    </div>
                  )}
                  {shownCases.map((c, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-white border border-[#E5DFD3] text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-[#C8501F] shrink-0" />
                          {t.casePrefix(idx + 1)} {c.status}
                        </span>
                        {c.chargesFramed && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-xs font-bold">
                            {t.chargesFramed}
                          </span>
                        )}
                      </div>
                      {c.court && (
                        <div className="text-[#526176]">
                          <strong>{t.courtFir}</strong> {c.court} {c.fir ? `(${c.fir})` : ''}
                        </div>
                      )}
                      {c.acts && (
                        <div className="text-[#526176] leading-relaxed">
                          <strong>{t.declaredSections}</strong> {c.acts}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : declaredCasesCount > 0 ? (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                  {t.casesSummaryFallback(declaredCasesCount)}
                </div>
              ) : (
                <div className="text-xs text-[#0E7A57] font-medium">{t.zeroCasesText}</div>
              )}
              </>
              )}
            </div>
          </>
        ) : (
          <div className="p-4 rounded-xl border border-[#E5DFD3] space-y-1.5 text-xs">
            <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
              <FileCheck2 className="w-4 h-4 text-[#0E7A57]" /> {t.mlaRecordHeader(mla!.year)}
            </div>
            <p className="text-[#526176]">
              {t.constituencyField} <strong>{lang === 'hi' ? 'विधानसभा सीट' : 'Assembly seat'} {mla!.constituencyNo} · {mla!.seat}, {mla!.state}</strong>
              {hasMlaGender && (
                <>
                  {' '}
                  • {t.genderField} <strong>{mla!.gender}</strong>
                </>
              )}
              {hasMlaEdu && (
                <>
                  {' '}
                  • {t.declaredEducationField} <strong>{mla!.education}</strong>
                </>
              )}
              {!hasMlaGender && !hasMlaEdu && mla!.status && !mla!.change?.empty && (
                <>
                  {' '}
                  • {t.statusField} <strong>{mla!.status}</strong>
                </>
              )}
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-[#E5DFD3] space-y-3 min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-[#A63E14]">
            {t.nextActionsLabel}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {targetSeatSlug && (
              <Link
                to={seatPath(targetSeatSlug)}
                className="inline-flex items-center justify-between gap-2 px-4 min-h-[44px] py-2.5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-xs sm:text-sm font-bold transition shadow-xs"
              >
                <span className="truncate">{t.viewSeatResult(targetSeat)}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            )}
            <Link
              to={stateNetasUrl}
              className="inline-flex items-center justify-between gap-2 px-4 min-h-[44px] py-2.5 rounded-xl bg-[#13233A] hover:bg-[#1E3352] text-white text-xs sm:text-sm font-bold transition"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Users className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.otherStateLeaders(targetState)}</span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
            <Link
              to={partyNetasUrl}
              className="inline-flex items-center justify-between gap-2 px-4 min-h-[44px] py-2.5 rounded-xl bg-[#FAF8F4] hover:bg-white border border-[#E5DFD3] hover:border-[#C8501F] text-[#13233A] text-xs sm:text-sm font-bold transition"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Landmark className="w-4 h-4 text-[#C8501F] shrink-0" />
                <span className="truncate">{t.samePartyLeaders(targetParty)}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#C8501F] shrink-0" />
            </Link>
            <Link
              to={areaVillagesUrl}
              className="inline-flex items-center justify-between gap-2 px-4 min-h-[44px] py-2.5 rounded-xl bg-[#FAF8F4] hover:bg-[#E6F4EE]/60 border border-[#E5DFD3] hover:border-[#0E7A57] text-[#13233A] text-xs sm:text-sm font-bold transition"
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <MapPin className="w-4 h-4 text-[#0E7A57] shrink-0" />
                <span className="truncate">{t.areaVillagesBtn(cleanSeatName)}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#0E7A57] shrink-0" />
            </Link>
          </div>
        </div>
      </div>

      {/* More Representatives from Same State */}
      {neighborLeaders.length > 0 && (
        <section className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-7 shadow-2xs space-y-4 min-w-0">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">
              {t.moreFromStateTitle(targetState)}
            </h2>
            <p className="text-xs sm:text-sm text-[#526176] mt-0.5">{t.moreFromStateSub}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 min-w-0">
            {neighborLeaders.map((nl) => (
              <Link
                key={nl.id}
                to={`/neta/${nl.id}`}
                className="group min-w-0 bg-[#FAF8F4] hover:bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition shadow-2xs"
                style={{ borderLeft: `4px solid ${nl.color}` }}
              >
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <div className="min-w-0 space-y-1">
                    <span className="inline-block px-2 py-0.5 rounded bg-white border border-[#E5DFD3] text-xs font-bold text-[#526176]">
                      {nl.house === 'MP' ? t.mpHouseLabel : t.mlaHouseLabel(nl.year)}
                    </span>
                    <div className="font-bold text-sm text-[#13233A] group-hover:text-[#C8501F] transition truncate">
                      {nl.name}
                    </div>
                    <div className="text-xs text-[#526176] truncate">
                      {lang === 'hi' ? 'सीट' : 'Seat'} {nl.constituencyNo} · {nl.seat}
                    </div>
                  </div>
                  <PartyBadge code={nl.party} size={22} className="shrink-0 max-w-[130px]" />
                </div>
                <div className="pt-2 border-t border-[#E5DFD3] flex items-center justify-between gap-2 text-xs font-bold tabular">
                  <span className="text-[#0E7A57] truncate">{nl.margin || '—'}</span>
                  <span className="inline-flex items-center gap-1 text-[#C8501F] shrink-0">
                    {t.inspectProfileCta} <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <CivicNextStepsSection cards={nextStepsCards} />
    </div>
  );
};
