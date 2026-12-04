import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ChevronDown, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

const CIVIC_GUIDES = [
  {
    tagEn: 'Civic Guide · 4 min read',
    tagHi: 'नागरिक गाइड · 4 मिनट पढ़ें',
    titleEn: 'Form 26 Affidavits Explained: How Assets, Debt & Pending Cases Are Read',
    titleHi: 'फॉर्म 26 हलफनामा समझें: संपत्ति, कर्ज व कोर्ट मामलों की जाँच कैसे करें',
    summaryEn:
      'Learn what candidates must declare before nomination — movable assets, immovable land, liabilities, education, and FIR sections — and verify any MP or MLA directly.',
    summaryHi:
      'जानें कि हर उम्मीदवार चुनाव से पहले चल-अचल संपत्ति, देनदारी, शिक्षा व लंबित मामलों का क्या विवरण देता है और आप इसे कैसे सत्यापित कर सकते हैं।',
    ctaEn: 'Check MP & MLA Affidavits →',
    ctaHi: 'सांसद व विधायक हलफनामे जाँचें →',
    to: '/netas',
  },
  {
    tagEn: 'Local Governance · 5 min read',
    tagHi: 'ग्रामीण व स्थानीय शासन · 5 मिनट',
    titleEn: 'Sarpanch vs MLA vs Sansad MP: Who Controls Roads, Water, & Local Funds?',
    titleHi: 'सरपंच, विधायक और सांसद में अंतर: सड़क, पानी और स्थानीय बजट किसके पास?',
    summaryEn:
      'Clear breakdown of Gram Sabha / Panchayat Finance Commission grants, MLA Local Area funds, and MPLADS so citizens know exactly whom to hold accountable.',
    summaryHi:
      'ग्राम पंचायत अनुदान, विधायक निधि व सांसद निधि (MPLADS) की ज़िम्मेदारियों का सरल विवरण — ताकि आपको पता रहे किस काम के लिए किससे सवाल पूछें।',
    ctaEn: 'Explore Gram Panchayat Atlas →',
    ctaHi: 'ग्राम पंचायत व सरपंच एटलस देखें →',
    to: '/panchayat',
  },
  {
    tagEn: 'Election Maths · 4 min read',
    tagHi: 'चुनावी गणित · 4 मिनट पढ़ें',
    titleEn: 'Victory Margins, SC/ST Reserved Seats & Turnout: Reading ECI Result Tables',
    titleHi: 'जीत का अंतर, आरक्षित सीटें (SC/ST) व मतदान प्रतिशत कैसे पढ़ें',
    summaryEn:
      'Understand first-past-the-post margins, Lok Sabha vs Assembly segment overlap, and why tight swings decide state majorities.',
    summaryHi:
      'लोक सभा और उसके भीतर आने वाली विधान सभा सीटों का गणित समझें और जानें कि कम वोट अंतर कैसे सरकार बनाते हैं।',
    ctaEn: 'Open Interactive Election Hub →',
    ctaHi: 'इंटरएक्टिव चुनाव केंद्र खोलें →',
    to: '/elections',
  },
];

const HOME_FAQS = [
  {
    qEn: 'What is Chunav Plus and is it free to use?',
    qHi: 'Chunav Plus क्या है और क्या इसका उपयोग निःशुल्क है?',
    aEn: 'Chunav Plus is an independent, non-partisan civic archive indexing 677,777+ LGD villages, Gram Panchayats, Assembly segments, 540 sitting Lok Sabha MPs, and 4,122+ MLAs. Every lookup tool, map, affidavit summary, and calendar reminder on this website is free with no login.',
    aHi: 'Chunav Plus एक स्वतंत्र, गैर-दलीय जन अभिलेख मंच है जहाँ 6.77 लाख+ गाँव, ग्राम पंचायतें, विधान सभाएँ व 540 वर्तमान सांसद दर्ज हैं। सभी खोज टूल्स व रिमाइंडर बिना लॉगिन निःशुल्क हैं।',
  },
  {
    qEn: 'Where do representative names, vote counts, and Form 26 data come from?',
    qHi: 'जनप्रतिनिधियों के नाम, वोट आँकड़े और फॉर्म 26 डेटा कहाँ से आते हैं?',
    aEn: 'Records map strictly to public releases by the Election Commission of India (ECI), State Election Commissions (Rajasthan & Telangana), Parliament of India (sansad.in), Local Government Directory (LGD), and ADR digitized Form 26 affidavits. Unverified figures remain blank (`—`) rather than estimated.',
    aHi: 'सारा डेटा भारत निर्वाचन आयोग (ECI), राज्य निर्वाचन आयोग (राजस्थान व तेलंगाना), संसद पोर्टल, LGD व ADR द्वारा डिजिटाइज़ फॉर्म 26 से लिया गया है। असत्यापित स्थान पर कभी अनुमानित संख्या नहीं भरी जाती।',
  },
  {
    qEn: 'How do I find my Gram Panchayat and higher MLA / MP representatives together?',
    qHi: 'अपने गाँव या ग्राम पंचायत के साथ-साथ विधायक व सांसद एक साथ कैसे खोजें?',
    aEn: 'Enter your village name, Gram Panchayat, or pincode in the home search bar or open the Villages Explorer. Clicking any matched place links directly to its local Panchayat result alongside its parent Assembly seat and Parliamentary constituency.',
    aHi: 'होम पेज सर्च बार या "गाँव व पिनकोड" पेज में अपना गाँव, पंचायत या पिनकोड लिखें। किसी भी परिणाम पर क्लिक करते ही पंचायत, विधान सभा व लोक सभा सीट का पूरा लिंक खुल जाएगा।',
  },
  {
    qEn: 'How do I open a state’s seats from the India map on mobile?',
    qHi: 'मोबाइल पर इंडिया मैप से किसी राज्य की सीटें कैसे खोलें?',
    aEn: 'Tap any state directly on the interactive map above. It locks your chosen state and immediately updates the "Open [State] Seats →" button pinned right beneath the map canvas so you do not have to hunt down the page.',
    aHi: 'नक्शे पर अपने राज्य पर टैप करें। राज्य लॉक होते ही नक्शे के ठीक नीचे "सीटें देखें →" का बटन अपने आप उस राज्य के लिए अपडेट हो जाता है — बस उसे दबाएँ।',
  },
  {
    qEn: 'How do the "Remind Me" and Calendar Download (.ics) buttons work without signing in?',
    qHi: 'बिना अकाउंट बनाए "रिमाइंडर लगाएँ" और कैलेंडर डाउनलोड कैसे काम करता है?',
    aEn: 'Clicking "Remind Me" saves seats and election cycles securely inside your own browser storage on this device, while clicking the calendar icon downloads a standard .ics calendar event for Google Calendar, Apple Calendar, or Outlook.',
    aHi: '"रिमाइंडर लगाएँ" आपके ब्राउज़र की लोकल स्टोरेज में वॉचलिस्ट सेव करता है, और कैलेंडर आइकन पर क्लिक करने से आपके फ़ोन/कंप्यूटर कैलेंडर के लिए .ics रिमाइंडर फाइल डाउनलोड हो जाती है।',
  },
  {
    qEn: 'Can citizens report an outdated or misspelled constituency entry?',
    qHi: 'यदि किसी सीट या नेता के विवरण में त्रुटि दिखे तो सुधार कैसे भेजें?',
    aEn: 'Yes. Every representative profile and the Sources & Methodology page contain a "Report a Correction" form where citizens can paste an official ECI/SEC/Sansad reference link for audit.',
    aHi: 'हाँ। हर सीट/नेता प्रोफ़ाइल व "स्रोत व कार्यप्रणाली" पेज पर "सुधार की रिपोर्ट करें" विकल्प दिया गया है जहाँ आप आधिकारिक स्रोत लिंक के साथ अपडेट भेज सकते हैं।',
  },
];

/**
 * High-dwell Civic Guides + Search-Friendly Voter FAQ Accordion at the base of HomePage.
 */
export const HomeCivicGuidesAndFaq: React.FC = () => {
  const { lang } = useApp();

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
      {/* 1. Plain-Language Civic Guides */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0E7A57] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'मतदाता ज्ञान केंद्र' : 'PLAIN-LANGUAGE CIVIC GUIDES'}
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#13233A] mt-0.5">
              {lang === 'hi'
                ? 'चुनावी रिकॉर्ड, हलफनामे और निधियाँ आसानी से समझें'
                : 'Understand Affidavits, Margins & Local Budgets Before You Search'}
            </h2>
          </div>
          <Link to="/methodology" className="text-xs font-bold text-[#C8501F] hover:underline">
            {lang === 'hi' ? 'पूरा डेटा स्रोत लेज़र देखें →' : 'View Full Source Ledger →'}
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {CIVIC_GUIDES.map((guide) => (
            <Link
              key={guide.titleEn}
              to={guide.to}
              className="group bg-white border border-[#E5DFD3] hover:border-[#C8501F] rounded-2xl p-5 flex flex-col justify-between gap-4 transition shadow-2xs hover:shadow-md"
            >
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
                  {lang === 'hi' ? guide.tagHi : guide.tagEn}
                </div>
                <h3 className="font-bold text-base text-[#13233A] group-hover:text-[#C8501F] transition leading-snug">
                  {lang === 'hi' ? guide.titleHi : guide.titleEn}
                </h3>
                <p className="text-xs text-[#526176] leading-relaxed">
                  {lang === 'hi' ? guide.summaryHi : guide.summaryEn}
                </p>
              </div>
              <div className="pt-2 border-t border-[#E5DFD3] text-xs font-bold text-[#13233A] group-hover:text-[#C8501F] flex items-center gap-1 transition">
                <span>{lang === 'hi' ? guide.ctaHi : guide.ctaEn}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* 2. Expandable Voter FAQ Accordion */}
      <div className="bg-white border border-[#E5DFD3] rounded-3xl p-5 sm:p-8 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#C8501F] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              {lang === 'hi' ? 'अक्सर पूछे जाने वाले सवाल' : 'FREQUENTLY ASKED QUESTIONS'}
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl text-[#13233A] mt-0.5">
              {lang === 'hi' ? 'Chunav Plus के बारे में प्रश्न' : 'Questions About Chunav Plus & Data Accuracy'}
            </h2>
          </div>
          <Link
            to="/methodology#correction"
            className="text-xs font-bold text-[#0E7A57] hover:underline"
          >
            {lang === 'hi' ? 'डेटा सुधार भेजें →' : 'Submit a Data Correction →'}
          </Link>
        </div>

        <div className="divide-y divide-[#E5DFD3] border-t border-b border-[#E5DFD3]">
          {HOME_FAQS.map((item, idx) => (
            <details key={item.qEn} open={idx === 0} className="group py-3.5">
              <summary className="list-none cursor-pointer flex items-center justify-between gap-4 text-sm font-bold text-[#13233A] hover:text-[#C8501F] transition select-none">
                <span>{lang === 'hi' ? item.qHi : item.qEn}</span>
                <ChevronDown
                  className="w-4 h-4 text-[#526176] shrink-0 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-2.5 text-xs sm:text-sm text-[#526176] leading-relaxed max-w-4xl">
                {lang === 'hi' ? item.aHi : item.aEn}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};
