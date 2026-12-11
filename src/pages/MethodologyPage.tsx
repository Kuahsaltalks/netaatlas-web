// The Sources page: where the results come from, what this site is not, and how to report a mistake (by e-mail).
// Only the Election Commission of India is named here (owner's wish, 11 Dec 2026); every result page names its own source itself.
import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Copy, ExternalLink, Mail, Scale, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePageTitle } from '../components/InnerParts';
import { SITE_OWNER } from '../data/siteOwner';
import { checkedDate } from '../lib/seats';
import { pageTitle } from '../lib/titles';
import { loadMeta, safeHttpUrl } from '../services/dataLoader';

const COPY = {
  en: {
    eyebrow: 'Sources',
    title: 'Where our results come from',
    eci: 'Election Commission of India',
    eciBody: 'Lok Sabha and Vidhan Sabha results on Chunav Plus are copied from the official records of the Election Commission of India. Every page also names the source of what it shows.',
    checked: (d: string) => `Last checked: ${d}`,
    missing: 'Missing numbers stay blank',
    missingBody: 'We never guess a number. When the official record does not give it, the page shows “—”.',
    noteEyebrow: 'Please note',
    noteTitle: 'What this site is, and what it is not',
    notes: [
      'Chunav Plus is an independent website. It is not an official website of the Election Commission of India, of Parliament or of any government, and it is not linked to any party.',
      'Court cases shown here are what the candidates declared in the affidavit they gave to the Election Commission (Form 26). A pending case is not proof of guilt.',
      'Party symbols are reserved by the Election Commission of India. They are shown only to help you tell the parties apart.',
    ],
    fixTitle: 'Report a mistake',
    fixBody: 'Tell us the page and what is wrong. The button opens your mail app with everything filled in.',
    page: 'Address of the page, e.g. chunavplus.com/seat/rajasthan/kotputli',
    link: 'Link to the official record (if you have one)',
    what: 'What is wrong, and what would be right?',
    badLink: 'Please check the link. It must start with https:// or http://.',
    first: 'Please fill in the page and what is wrong first.',
    send: 'Send by e-mail',
    copy: 'Copy the text',
    copied: 'Copied. Paste it into a mail to us.',
    or: 'Or write to',
    subject: 'Mistake on Chunav Plus',
    lines: ['Page', 'Official record', 'What is wrong'],
  },
  hi: {
    eyebrow: 'स्रोत',
    title: 'हमारे नतीजे कहाँ से आते हैं',
    eci: 'भारत निर्वाचन आयोग',
    eciBody: 'चुनाव प्लस पर लोकसभा और विधानसभा के नतीजे भारत निर्वाचन आयोग के आधिकारिक रिकॉर्ड से लिए गए हैं। हर पेज पर यह भी लिखा है कि वहाँ की जानकारी कहाँ से है।',
    checked: (d: string) => `पिछली जाँच: ${d}`,
    missing: 'जो आंकड़ा नहीं मिला, वह खाली रहता है',
    missingBody: 'हम कोई आंकड़ा अंदाज़े से नहीं लिखते। सरकारी रिकॉर्ड में न हो, तो पेज पर “—” दिखता है।',
    noteEyebrow: 'ध्यान दें',
    noteTitle: 'यह साइट क्या है और क्या नहीं',
    notes: [
      'चुनाव प्लस एक स्वतंत्र वेबसाइट है। यह भारत निर्वाचन आयोग, संसद या किसी सरकार की आधिकारिक वेबसाइट नहीं है और किसी पार्टी से जुड़ी नहीं है।',
      'यहाँ दिखाए गए कोर्ट केस वही हैं जो उम्मीदवार ने चुनाव आयोग को दिए अपने हलफ़नामे (फ़ॉर्म 26) में बताए। लंबित केस का मतलब दोषी होना नहीं है।',
      'पार्टी के चुनाव चिह्न भारत निर्वाचन आयोग के पास आरक्षित हैं। यहाँ वे सिर्फ़ पार्टियों की पहचान के लिए हैं।',
    ],
    fixTitle: 'गलती बताएँ',
    fixBody: 'बताइए किस पेज पर क्या गलत है। बटन दबाने पर आपका ईमेल ऐप खुलेगा, सब कुछ पहले से भरा होगा।',
    page: 'पेज का पता, जैसे chunavplus.com/hi/seat/rajasthan/kotputli',
    link: 'सरकारी रिकॉर्ड का लिंक (अगर आपके पास हो)',
    what: 'क्या गलत है, और सही क्या होना चाहिए?',
    badLink: 'लिंक जाँच लें। वह https:// या http:// से शुरू होना चाहिए।',
    first: 'पहले पेज और गलती लिखें।',
    send: 'ईमेल से भेजें',
    copy: 'लिखा हुआ कॉपी करें',
    copied: 'कॉपी हो गया। इसे हमें भेजे जाने वाले ईमेल में पेस्ट करें।',
    or: 'या सीधे लिखें',
    subject: 'चुनाव प्लस पर गलती',
    lines: ['पेज', 'सरकारी रिकॉर्ड', 'क्या गलत है'],
  },
};

const CARD = 'scroll-mt-20 bg-white border border-[#E5DFD3] rounded-2xl p-6 sm:p-8 shadow-xs';
const BUTTON = 'inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-xl text-[15px] font-bold transition';
const FIELD = 'w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border bg-[#FAF8F4] text-base';

export const MethodologyPage: React.FC = () => {
  const { showToast, lang } = useApp();
  usePageTitle(pageTitle('methodology', lang));
  const t = COPY[lang === 'hi' ? 'hi' : 'en'];
  const { hash } = useLocation();
  const [checked, setChecked] = useState('');
  const [page, setPage] = useState('');
  const [link, setLink] = useState('');
  const [what, setWhat] = useState('');
  const [badLink, setBadLink] = useState(false);

  useEffect(() => {
    loadMeta().then((m) => setChecked(checkedDate(m.checkedLabel)), () => undefined);
  }, []);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  /** The message, or null when something is missing. */
  const message = (): string | null => {
    const record = link.trim() ? safeHttpUrl(link.trim()) : '';
    setBadLink(record === null);
    if (!page.trim() || !what.trim()) {
      showToast(t.first);
      return null;
    }
    if (record === null) return null;
    const [a, b, c] = t.lines;
    return [`${a}: ${page.trim()}`, record && `${b}: ${record}`, `${c}: ${what.trim()}`].filter(Boolean).join('\n');
  };
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = message();
    if (text) window.location.href = `mailto:${SITE_OWNER.email}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(text)}`;
  };
  const copy = () => {
    const text = message();
    if (!text) return;
    void navigator.clipboard?.writeText(`${SITE_OWNER.email}\n\n${text}`);
    showToast(t.copied);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8 min-w-0">
      <section id="sources" className="scroll-mt-20 bg-white border border-[#E5DFD3] rounded-3xl overflow-hidden shadow-sm">
        <img
          src="/images/webp/trust-records-1376.webp"
          srcSet="/images/webp/trust-records-768.webp 768w, /images/webp/trust-records-1376.webp 1376w"
          sizes="(max-width: 640px) 60vw, 100vw"
          alt=""
          className="w-full h-56 object-cover"
        />
        <div className="p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E7A57]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" /> {t.eyebrow}
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#13233A]">{t.title}</h1>
          <div className="p-5 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] space-y-3">
            <h2 className="font-editorial text-xl font-semibold text-[#13233A]">{t.eci}</h2>
            <p className="text-base text-[#2A3B52] leading-relaxed">{t.eciBody}</p>
            <div className="flex flex-wrap gap-3">
              {['eci.gov.in', 'results.eci.gov.in'].map((site) => (
                <a key={site} href={`https://${site === 'eci.gov.in' ? 'www.' : ''}${site}`} target="_blank" rel="noopener noreferrer" className={`${BUTTON} border border-[#E5DFD3] bg-white text-[#13233A] hover:border-[#C8501F]`}>
                  {site}
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              ))}
            </div>
            {checked && <p className="text-sm text-[#526176]">{t.checked(checked)}</p>}
          </div>
          <p className="text-base text-[#2A3B52] leading-relaxed">
            <CheckCircle2 className="w-4 h-4 inline-block mr-1.5 -mt-0.5 text-[#0E7A57]" aria-hidden="true" />
            <b className="text-[#13233A]">{t.missing}.</b> {t.missingBody}
          </p>
        </div>
      </section>

      <section id="disclaimer" className={`${CARD} space-y-3`}>
        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#A8411A]">
          <Scale className="w-4 h-4" aria-hidden="true" /> {t.noteEyebrow}
        </div>
        <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">{t.noteTitle}</h2>
        <ul className="list-disc pl-5 space-y-2 text-base text-[#2A3B52] leading-relaxed">
          {t.notes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>

      <form id="correction" onSubmit={send} className={`${CARD} space-y-4`} noValidate>
        <h2 className="font-editorial text-2xl font-semibold text-[#13233A]">{t.fixTitle}</h2>
        <p className="text-base text-[#526176]">{t.fixBody}</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <input value={page} onChange={(e) => setPage(e.target.value)} placeholder={t.page} aria-label={t.page} className={`${FIELD} border-[#E5DFD3]`} />
          <input type="url" value={link} onChange={(e) => (setLink(e.target.value), setBadLink(false))} placeholder={t.link} aria-label={t.link} aria-invalid={badLink} className={`${FIELD} ${badLink ? 'border-rose-500' : 'border-[#E5DFD3]'}`} />
        </div>
        {badLink && (
          <p className="text-sm font-semibold text-rose-700 flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> {t.badLink}
          </p>
        )}
        <textarea rows={3} value={what} onChange={(e) => setWhat(e.target.value)} placeholder={t.what} aria-label={t.what} className={`${FIELD} border-[#E5DFD3]`} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={`${BUTTON} bg-[#13233A] text-white hover:bg-[#1E3352]`}>
            <Mail className="w-4 h-4" aria-hidden="true" /> {t.send}
          </button>
          <button type="button" onClick={copy} className={`${BUTTON} border border-[#E5DFD3] bg-white text-[#13233A] hover:border-[#13233A]`}>
            <Copy className="w-4 h-4" aria-hidden="true" /> {t.copy}
          </button>
        </div>
        <p className="text-sm text-[#526176]">
          {t.or}{' '}
          <a href={`mailto:${SITE_OWNER.email}`} className="font-semibold text-[#A8411A] underline underline-offset-2 inline-block py-3 -my-3">
            {SITE_OWNER.email}
          </a>
        </p>
      </form>
    </div>
  );
};
