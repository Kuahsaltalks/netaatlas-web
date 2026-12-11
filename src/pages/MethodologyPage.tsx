import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  Send,
  Database,
  Copy,
  ExternalLink,
  AlertCircle,
  Camera,
  Scale,
} from 'lucide-react';
import { CmCredits } from '../components/CmCredits';
import { useApp } from '../context/AppContext';
import { usePageTitle } from '../components/InnerParts';
import { pageTitle } from '../lib/titles';
import { apiHealth, apiSubmitCorrection } from '../services/api';
import { loadMeta, MetaSnapshot, safeHttpUrl } from '../services/dataLoader';

const GITHUB_ISSUES_NEW_URL = 'https://github.com/Kuahsaltalks/netaatlas-web/issues/new';

const COPY = {
  en: {
    eyebrow: 'Data Integrity & Editorial Policy',
    title: 'Sources, Verification & Methodology',
    officialTitle: 'Official Sources Only',
    officialBody:
      'Parliamentary and Assembly tallies come from Election Commission of India Form 20 records and sansad.in; local panchayat records come from State Election Commissions (Rajasthan & Telangana); villages and pincodes come from LGD.',
    missingTitle: 'Missing Numbers Stay Blank',
    missingBody:
      'Chunav Plus never interpolates or guesses missing candidate totals. Criminal case summaries strictly mirror candidate self-declared Form 26 / ADR affidavits and do not imply legal guilt.',
    snapshotHeader: (label: string) => `Active Verified Snapshot (${label})`,
    disclaimerEyebrow: 'Legal & Affidavit Notice',
    disclaimerTitle: 'Affidavit & Civic Data Disclaimer',
    disclaimerPoints: [
      'Form 26 criminal case counts and case sections displayed on MP and constituency pages reproduce candidate self-declared affidavits submitted to the Election Commission of India and compiled via ADR/MyNeta summaries. Pending charges do not imply guilt or conviction.',
      'Unopposed, countermanded, or missing tally cells are intentionally displayed as “—” rather than estimated or backfilled.',
      'Chunav Plus is an independent public civic information platform and is not affiliated with, endorsed by, or an official portal of the Election Commission of India, Parliament of India, or any State Election Commission.',
      'Party symbols are reserved by the Election Commission of India and shown only to help identify parties. Chunav Plus is independent; no party is linked to or endorses this site.',
    ],
    photoEyebrow: 'Photo credits',
    photoTitle: 'Chief Minister photos',
    photoBody:
      'The photos of the Chief Ministers on the home page come from Wikimedia Commons and official government websites, used under their free licences or their rules for reuse with credit. We keep our own copy of each one, cut to the face and made smaller. Every Chief Minister gets a photo of the same size and style.',
    correctionTitle: 'Report a Correction',
    savedTicket: (id: number) => `Saved ticket #${id}`,
    staticNoticeTitle: 'Read-only static deployment',
    staticNoticeBody:
      'Direct database ticket writes require the local SQLite API server. Copy your correction summary below and submit it via GitHub Issues so editors can verify against ECI / SEC records.',
    liveModeBadge: 'Live SQLite API connected',
    pathPlaceholder: 'Seat or MP page path (e.g. /seat/local-2020-rajasthan-bornadi)',
    sourcePlaceholder: 'Official ECI / SEC / LGD reference URL (https://..., optional)',
    notePlaceholder: 'Describe the discrepancy and paste the official ECI / SEC reference...',
    invalidUrlError:
      'Please enter a valid http:// or https:// reference URL (unsafe or malformed URLs are rejected).',
    submitBtn: 'Submit Correction',
    submittingBtn: 'Saving...',
    prepareSummaryBtn: 'Copy Correction Summary',
    openGithubIssue: 'Open GitHub Issue →',
    toastLiveSaved: (id?: number | string) =>
      `Correction ticket #${id ?? 'new'} saved to local editorial queue.`,
    toastStaticCopied:
      'Read-only static mode: no server database write occurred. Correction summary copied — paste it in GitHub Issues.',
    toastSummaryCopied: 'Correction summary copied to clipboard!',
    toastSubmitFailed: (msg: string) => `Could not save correction: ${msg}`,
    fillRequiredFirst: 'Please enter the page path and discrepancy description first.',
  },
  hi: {
    eyebrow: 'डेटा सत्यनिष्ठा एवं संपादकीय नीति',
    title: 'स्रोत, सत्यापन और कार्यप्रणाली',
    officialTitle: 'केवल आधिकारिक स्रोत',
    officialBody:
      'संसदीय और विधानसभा परिणाम भारत निर्वाचन आयोग के फॉर्म-20 रिकॉर्ड और sansad.in से लिए जाते हैं; स्थानीय पंचायत आँकड़े राज्य निर्वाचन आयोगों (राजस्थान व तेलंगाना) से और गाँव व पिनकोड LGD से प्राप्त हैं।',
    missingTitle: 'अपुष्ट संख्याएँ रिक्त रहती हैं',
    missingBody:
      'Chunav Plus कभी भी अनुपलब्ध उम्मीदवार मतों का अनुमान नहीं लगाता। आपराधिक मामलों का विवरण केवल उम्मीदवारों के स्व-घोषित फॉर्म 26 / ADR शपथपत्रों पर आधारित है और इसका अर्थ दोषसिद्धि नहीं है।',
    snapshotHeader: (label: string) => `सक्रिय सत्यापित स्नैपशॉट (${label})`,
    disclaimerEyebrow: 'वैधानिक एवं शपथपत्र सूचना',
    disclaimerTitle: 'शपथपत्र और डेटा अस्वीकरण (Disclaimer)',
    disclaimerPoints: [
      'सांसद और निर्वाचन क्षेत्र पृष्ठों पर दिखाए गए फॉर्म 26 आपराधिक मामलों की संख्या और धाराएँ भारत निर्वाचन आयोग को सौंपे गए स्व-घोषित शपथपत्रों व ADR/MyNeta सारांश का प्रतिबिंब हैं। लंबित मामले अपराध सिद्धि नहीं दर्शाते।',
      'निर्विरोध, स्थगित या अनुपलब्ध मत आंकड़ों को अनुमान से भरने के बजाय जानबूझकर “—” दिखाया जाता है।',
      'Chunav Plus एक स्वतंत्र नागरिक सूचना मंच है और भारत निर्वाचन आयोग, भारत की संसद या किसी भी राज्य निर्वाचन आयोग से संबद्ध या आधिकारिक पोर्टल नहीं है।',
      'दल चिह्न भारत निर्वाचन आयोग द्वारा आरक्षित हैं और केवल दलों की पहचान के लिए दिखाए गए हैं। चुनाव प्लस स्वतंत्र है; कोई भी दल इस साइट से जुड़ा नहीं है।',
    ],
    photoEyebrow: 'फ़ोटो का श्रेय',
    photoTitle: 'मुख्यमंत्रियों की फ़ोटो',
    photoBody:
      'होम पेज पर मुख्यमंत्रियों की फ़ोटो Wikimedia Commons और सरकारी वेबसाइटों से हैं, और उनके मुफ़्त लाइसेंस या श्रेय के साथ दोबारा इस्तेमाल के नियमों के तहत इस्तेमाल की गई हैं। हम हर फ़ोटो की अपनी कॉपी रखते हैं, चेहरे तक काटी हुई और छोटी की हुई। हर मुख्यमंत्री की फ़ोटो एक जैसे आकार और रूप में है।',
    correctionTitle: 'डेटा सुधार रिपोर्ट करें',
    savedTicket: (id: number) => `टिकट #${id} सहेजा गया`,
    staticNoticeTitle: 'रीड-ऑनली स्टैटिक डिप्लॉयमेंट',
    staticNoticeBody:
      'सीधे डेटाबेस में टिकट सहेजने के लिए स्थानीय SQLite API सर्वर आवश्यक है। नीचे से सुधार सारांश कॉपी करें और ECI/SEC सत्यापन के लिए GitHub Issue के माध्यम से भेजें।',
    liveModeBadge: 'लाइव SQLite API सक्रिय',
    pathPlaceholder: 'सीट या सांसद पेज पथ (जैसे /seat/local-2020-rajasthan-bornadi)',
    sourcePlaceholder: 'आधिकारिक ECI / SEC / LGD संदर्भ URL (https://..., वैकल्पिक)',
    notePlaceholder: 'त्रुटि का विवरण लिखें और आधिकारिक ECI / SEC संदर्भ जोड़ें...',
    invalidUrlError:
      'कृपया मान्य http:// या https:// संदर्भ URL दर्ज करें (असुरक्षित या अमान्य URL स्वीकार नहीं हैं)।',
    submitBtn: 'सुधार भेजें',
    submittingBtn: 'सहेजा जा रहा है...',
    prepareSummaryBtn: 'सुधार सारांश कॉपी करें',
    openGithubIssue: 'GitHub Issue खोलें →',
    toastLiveSaved: (id?: number | string) =>
      `सुधार टिकट #${id ?? 'new'} स्थानीय संपादकीय कतार में सहेजा गया।`,
    toastStaticCopied:
      'रीड-ऑनली स्टैटिक मोड: कोई सर्वर डेटाबेस प्रविष्टि नहीं हुई। सुधार सारांश कॉपी हो गया है — कृपया GitHub Issue में पेस्ट करें।',
    toastSummaryCopied: 'सुधार सारांश क्लिपबोर्ड पर कॉपी किया गया!',
    toastSubmitFailed: (msg: string) => `सुधार सहेजा नहीं जा सका: ${msg}`,
    fillRequiredFirst: 'कृपया पहले पेज पथ और त्रुटि विवरण दर्ज करें।',
  },
} as const;

export const MethodologyPage: React.FC = () => {
  const { showToast, lang } = useApp();
  usePageTitle(pageTitle('methodology', lang));
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];
  const location = useLocation();

  const [url, setUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [note, setNote] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastId, setLastId] = useState<number | null>(null);
  const [isLiveApi, setIsLiveApi] = useState<boolean | null>(null);
  const [staticSummaryCopied, setStaticSummaryCopied] = useState(false);
  const [meta, setMeta] = useState<MetaSnapshot | null>(null);

  useEffect(() => {
    let alive = true;
    loadMeta()
      .then((m) => {
        if (alive) setMeta(m);
      })
      .catch(() => {});
    apiHealth()
      .then((h) => {
        if (alive) setIsLiveApi(Boolean(h));
      })
      .catch(() => {
        if (alive) setIsLiveApi(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace(/^#/, '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const validateSourceUrl = (): string | null | false => {
    const trimmed = sourceUrl.trim();
    if (!trimmed) {
      setUrlError(null);
      return '';
    }
    const validated = safeHttpUrl(trimmed);
    if (!validated) {
      setUrlError(t.invalidUrlError);
      return false;
    }
    setUrlError(null);
    return validated;
  };

  const buildCorrectionSummary = (validatedRef: string) =>
    [
      'Chunav Plus Data Correction Request',
      `Page Path: ${url.trim()}`,
      `Official Source URL: ${validatedRef || 'Not provided'}`,
      `Details: ${note.trim()}`,
    ].join('\n');

  const githubIssueHref = (() => {
    const validated = sourceUrl.trim() ? safeHttpUrl(sourceUrl.trim()) || '' : '';
    const title = `Data correction: ${url.trim() || 'Chunav Plus record'}`;
    const body = buildCorrectionSummary(validated);
    return `${GITHUB_ISSUES_NEW_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  })();

  const handleCopySummary = () => {
    if (!url.trim() || !note.trim()) {
      showToast(t.fillRequiredFirst);
      return;
    }
    const validated = validateSourceUrl();
    if (validated === false) return;
    navigator.clipboard?.writeText(buildCorrectionSummary(validated || ''));
    setStaticSummaryCopied(true);
    showToast(t.toastSummaryCopied);
  };

  const submitCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    const validated = validateSourceUrl();
    if (validated === false) return;

    if (isLiveApi === false) {
      navigator.clipboard?.writeText(buildCorrectionSummary(validated || ''));
      setStaticSummaryCopied(true);
      showToast(t.toastStaticCopied);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiSubmitCorrection(url.trim(), note.trim(), validated || '');
      setLastId(res.id ?? null);
      showToast(t.toastLiveSaved(res.id));
      setUrl('');
      setSourceUrl('');
      setNote('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Static snapshot mode';
      if (msg.includes('Static snapshot mode')) {
        setIsLiveApi(false);
        navigator.clipboard?.writeText(buildCorrectionSummary(validated || ''));
        setStaticSummaryCopied(true);
        showToast(t.toastStaticCopied);
      } else {
        showToast(t.toastSubmitFailed(msg));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 min-w-0">
      <section
        id="sources"
        className="scroll-mt-20 bg-white border border-[#E5DFD3] rounded-3xl overflow-hidden shadow-sm"
      >
        <img
          src="/images/webp/trust-records-1376.webp"
          srcSet="/images/webp/trust-records-768.webp 768w, /images/webp/trust-records-1376.webp 1376w"
          sizes="(max-width: 640px) 60vw, 100vw"
          alt="Official Civic Records"
          className="w-full h-56 object-cover"
        />
        <div className="p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0E7A57]">
            <ShieldCheck className="w-4 h-4" /> {t.eyebrow}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#13233A]">{t.title}</h1>
          <div className="grid sm:grid-cols-2 gap-4 text-sm text-[#526176] leading-relaxed">
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] space-y-1.5">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E7A57]" /> {t.officialTitle}
              </div>
              <p className="text-xs">{t.officialBody}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] space-y-1.5">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0E7A57]" /> {t.missingTitle}
              </div>
              <p className="text-xs">{t.missingBody}</p>
            </div>
          </div>

          {meta && (
            <div className="p-4 rounded-xl bg-[#F4EFE6]/70 border border-[#E5DFD3] space-y-2 text-xs">
              <div className="font-bold text-[#13233A] inline-flex items-center gap-1.5">
                <Database className="w-4 h-4 text-[#C8501F]" /> {t.snapshotHeader(meta.checkedLabel)}
              </div>
              <ul className="list-disc pl-5 space-y-1 text-[#526176]">
                {meta.sources.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section
        id="disclaimer"
        className="scroll-mt-20 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-3 shadow-xs"
      >
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C8501F]">
          <Scale className="w-4 h-4" /> {t.disclaimerEyebrow}
        </div>
        <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">{t.disclaimerTitle}</h2>
        <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-[#526176] leading-relaxed">
          {t.disclaimerPoints.map((pt, i) => (
            <li key={i}>{pt}</li>
          ))}
        </ul>
      </section>

      <section id="photo-credits" className="scroll-mt-20 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-3 shadow-xs">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0E7A57]">
          <Camera className="w-4 h-4" /> {t.photoEyebrow}
        </div>
        <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">{t.photoTitle}</h2>
        <p className="text-xs sm:text-sm text-[#526176] leading-relaxed">{t.photoBody}</p>
        <CmCredits
          lang={lang === 'hi' ? 'hi' : 'en'}
          className="space-y-3 text-xs sm:text-sm text-[#526176] leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-1.5 [&_a]:text-[#A8411A] [&_a]:underline"
        />
      </section>

      <form
        id="correction"
        onSubmit={submitCorrection}
        className="scroll-mt-20 bg-white border border-[#E5DFD3] rounded-2xl p-6 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">{t.correctionTitle}</h2>
          <div className="flex items-center gap-2">
            {isLiveApi === true && (
              <span className="px-3 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold">
                {t.liveModeBadge}
              </span>
            )}
            {lastId !== null && (
              <span className="px-3 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-xs font-bold">
                {t.savedTicket(lastId)}
              </span>
            )}
          </div>
        </div>

        {isLiveApi === false && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold">{t.staticNoticeTitle}</div>
              <p className="leading-relaxed">{t.staticNoticeBody}</p>
            </div>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setStaticSummaryCopied(false);
            }}
            placeholder={t.pathPlaceholder}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm"
          />
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => {
              setSourceUrl(e.target.value);
              setUrlError(null);
              setStaticSummaryCopied(false);
            }}
            placeholder={t.sourcePlaceholder}
            aria-invalid={Boolean(urlError)}
            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border bg-[#FAF8F4] text-sm ${
              urlError ? 'border-rose-500 focus:outline-rose-500' : 'border-[#E5DFD3]'
            }`}
          />
        </div>

        {urlError && (
          <div className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{urlError}</span>
          </div>
        )}

        <textarea
          required
          rows={3}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setStaticSummaryCopied(false);
          }}
          placeholder={t.notePlaceholder}
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm"
        />

        <div className="flex flex-wrap items-center gap-3">
          {isLiveApi !== false && (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] py-2.5 rounded-xl bg-[#13233A] text-white text-xs font-bold hover:bg-[#1E3352] disabled:opacity-60 transition"
            >
              <Send className="w-3.5 h-3.5" /> {submitting ? t.submittingBtn : t.submitBtn}
            </button>
          )}

          <button
            type={isLiveApi === false ? 'submit' : 'button'}
            onClick={isLiveApi === false ? undefined : handleCopySummary}
            className={`inline-flex items-center gap-2 px-4 min-h-[44px] py-2.5 rounded-xl text-xs font-bold transition ${
              isLiveApi === false
                ? 'bg-[#13233A] text-white hover:bg-[#1E3352]'
                : 'bg-[#FAF8F4] border border-[#E5DFD3] text-[#13233A] hover:border-[#13233A]'
            }`}
          >
            <Copy className="w-3.5 h-3.5" />
            {t.prepareSummaryBtn}
          </button>

          <a
            href={githubIssueHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 min-h-[44px] py-2.5 rounded-xl border border-[#E5DFD3] bg-white hover:border-[#C8501F] text-xs font-bold text-[#13233A] transition"
          >
            {t.openGithubIssue}
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          {staticSummaryCopied && (
            <span className="text-xs font-semibold text-[#0E7A57]">
              {t.toastSummaryCopied}
            </span>
          )}
        </div>
      </form>
    </div>
  );
};
