import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { translations } from '../i18n/translations';
import { ChunavPlusMark } from './ChunavPlusLogo';

export const Footer: React.FC = () => {
  const { lang } = useApp();
  const t = translations[lang];

  return (
    <footer className="bg-[#13233A] text-[#E5DFD3] mt-16 pb-20 lg:pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-8 grid grid-cols-1 md:grid-cols-4 gap-8 border-b border-white/10">
        <div className="space-y-3 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <ChunavPlusMark variant="dark" className="w-9 h-9 shrink-0 rounded-xl shadow-xs" />
            <div>
              <div className="font-editorial font-extrabold text-white tracking-[-0.025em] text-[1.05rem]">
                Chunav <span className="text-[#F8C49B]">Plus</span>
              </div>
              <div className="text-xs text-[#E5DFD3]/70">{t.brandTagline}</div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#E5DFD3]/80">{t.footerNote}</p>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-white font-bold uppercase tracking-wider text-xs">{t.footerDirectory}</div>
          <ul className="text-sm text-[#E5DFD3]/85">
            <li>
              <Link to="/villages" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'गाँव और पंचायत खोज' : 'Village & panchayat search'}
              </Link>
            </li>
            <li>
              <Link to="/panchayat" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'सरपंच नतीजे (राजस्थान, तेलंगाना)' : 'Sarpanch results (Rajasthan, Telangana)'}
              </Link>
            </li>
            <li>
              <Link to="/sansad" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'लोकसभा के मौजूदा सांसद' : 'Sitting Lok Sabha MPs'}
              </Link>
            </li>
            <li>
              <Link to="/vidhayak" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'सभी विधायक' : 'All MLAs'}
              </Link>
            </li>
            <li>
              <Link to="/elections" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'लोकसभा और विधानसभा नतीजे' : 'Lok Sabha & assembly results'}
              </Link>
            </li>
            <li>
              <Link to="/elections/uttar-pradesh-2027" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'यूपी चुनाव 2027' : 'UP election 2027'}
              </Link>
            </li>
            <li>
              <Link to="/voter-list" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'वोटर लिस्ट 2027' : 'Voter list 2027'}
              </Link>
            </li>
            <li>
              <Link to="/netas" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'सांसद और विधायक खोजें' : 'Find your MP or MLA'}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-white font-bold uppercase tracking-wider text-xs">{t.footerPopular}</div>
          <ul className="text-sm text-[#E5DFD3]/85">
            <li>
              <Link to="/seat/ls-2024-uttar-pradesh-varanasi" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'वाराणसी लोक सभा (मोदी)' : 'Varanasi Lok Sabha (Modi)'}
              </Link>
            </li>
            <li>
              <Link to="/seat/ls-2024-gujarat-gandhinagar" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'गांधीनगर लोक सभा (अमित शाह)' : 'Gandhinagar Lok Sabha (Amit Shah)'}
              </Link>
            </li>
            <li>
              <Link to="/seat/ls-2024-bye-kerala-wayanad" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'वायनाड लोक सभा (प्रियंका गांधी)' : 'Wayanad Lok Sabha (Priyanka Gandhi)'}
              </Link>
            </li>
            <li>
              <Link to="/seat/ls-2024-maharashtra-nagpur" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {lang === 'hi' ? 'नागपुर लोक सभा (नितिन गडकरी)' : 'Nagpur Lok Sabha (Nitin Gadkari)'}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-white font-bold uppercase tracking-wider text-xs">{t.footerTrust}</div>
          <ul className="text-sm text-[#E5DFD3]/85">
            <li>
              <Link to="/methodology#sources" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {t.footerSourceLink}
              </Link>
            </li>
            <li>
              <Link to="/corrections" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {t.footerCorrectionLink}
              </Link>
            </li>
            <li>
              <Link to="/disclaimer" className="inline-flex items-center min-h-[44px] py-1 hover:text-white transition">
                {t.footerDisclaimerLink}
              </Link>
            </li>
          </ul>
          <div className="pt-2 flex items-center gap-2 text-xs text-[#A7F3D0]">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.footerVerificationBadge}</span>
          </div>
        </div>
      </div>

      <nav
        aria-label={lang === 'hi' ? 'नीतियाँ' : 'Policies'}
        className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 flex flex-wrap justify-center sm:justify-start gap-x-4 text-xs text-[#E5DFD3]/75"
      >
        {[
          ['/about', 'About us', 'हमारे बारे में'],
          ['/contact', 'Contact', 'संपर्क'],
          ['/disclaimer', 'Disclaimer', 'अस्वीकरण'],
          ['/privacy', 'Privacy', 'गोपनीयता'],
          ['/terms', 'Terms', 'शर्तें'],
          ['/methodology', 'Methodology', 'तरीका'],
          ['/corrections', 'Corrections', 'सुधार'],
        ].map(([to, en, hi]) => (
          <Link key={to} to={to} className="inline-flex items-center min-h-[44px] hover:text-white hover:underline transition">
            {lang === 'hi' ? hi : en}
          </Link>
        ))}
      </nav>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#E5DFD3]/65">
        <div>{t.footerCopyright}</div>
        <div>
          {lang === 'hi'
            ? 'लोकसभा और विधानसभा के नतीजे: भारत निर्वाचन आयोग (ECI)'
            : 'Lok Sabha and Vidhan Sabha results: Election Commission of India (ECI)'}
        </div>
      </div>
    </footer>
  );
};
