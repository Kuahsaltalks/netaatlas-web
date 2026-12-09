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
              <div className="text-[11px] text-[#E5DFD3]/70">{t.brandTagline}</div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[#E5DFD3]/80">{t.footerNote}</p>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-white font-bold uppercase tracking-wider text-[11px]">{t.footerDirectory}</div>
          <ul className="space-y-1.5 text-[#E5DFD3]/80">
            <li>
              <Link to="/villages" className="hover:text-white transition">
                {lang === 'hi' ? '6.77 लाख+ गाँव व 2.58 लाख पंचायतें' : '677K+ Villages & 258K Panchayats'}
              </Link>
            </li>
            <li>
              <Link to="/panchayat" className="hover:text-white transition">
                {lang === 'hi' ? '23,450+ सरपंच परिणाम (RJ & TS)' : '23,450+ Sarpanch Winners (RJ & TS)'}
              </Link>
            </li>
            <li>
              <Link to="/sansad" className="hover:text-white transition">
                {lang === 'hi' ? 'संसद — 540 वर्तमान सांसद' : 'Sansad — 540 Sitting MPs'}
              </Link>
            </li>
            <li>
              <Link to="/elections" className="hover:text-white transition">
                {lang === 'hi' ? 'लोक सभा व 31 विधान सभा अभिलेख' : 'Lok Sabha & 31 State Assemblies'}
              </Link>
            </li>
            <li>
              <Link to="/netas" className="hover:text-white transition">
                {lang === 'hi' ? '4,662 सांसद व विधायक प्रोफ़ाइल' : '4,662 MPs & MLAs Directory'}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-white font-bold uppercase tracking-wider text-[11px]">{t.footerPopular}</div>
          <ul className="space-y-1.5 text-[#E5DFD3]/80">
            <li>
              <Link to="/seat/ls-2024-uttar-pradesh-varanasi" className="hover:text-white transition">
                {lang === 'hi' ? 'वाराणसी लोक सभा (मोदी)' : 'Varanasi Lok Sabha (Modi)'}
              </Link>
            </li>
            <li>
              <Link to="/seat/ls-2024-gujarat-gandhinagar" className="hover:text-white transition">
                {lang === 'hi' ? 'गांधीनगर लोक सभा (अमित शाह)' : 'Gandhinagar Lok Sabha (Amit Shah)'}
              </Link>
            </li>
            <li>
              <Link to="/seat/ls-2024-bye-kerala-wayanad" className="hover:text-white transition">
                {lang === 'hi' ? 'वायनाड लोक सभा (प्रियंका गांधी)' : 'Wayanad Lok Sabha (Priyanka Gandhi)'}
              </Link>
            </li>
            <li>
              <Link to="/seat/ls-2024-maharashtra-nagpur" className="hover:text-white transition">
                {lang === 'hi' ? 'नागपुर लोक सभा (नितिन गडकरी)' : 'Nagpur Lok Sabha (Nitin Gadkari)'}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2 text-xs">
          <div className="text-white font-bold uppercase tracking-wider text-[11px]">{t.footerTrust}</div>
          <ul className="space-y-1.5 text-[#E5DFD3]/80">
            <li>
              <Link to="/methodology#sources" className="hover:text-white transition">
                {t.footerSourceLink}
              </Link>
            </li>
            <li>
              <Link to="/methodology#correction" className="hover:text-white transition">
                {t.footerCorrectionLink}
              </Link>
            </li>
            <li>
              <Link to="/methodology#disclaimer" className="hover:text-white transition">
                {t.footerDisclaimerLink}
              </Link>
            </li>
          </ul>
          <div className="pt-2 flex items-center gap-2 text-[11px] text-[#A7F3D0]">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.footerVerificationBadge}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#E5DFD3]/65">
        <div>{t.footerCopyright}</div>
        <div>
          {lang === 'hi'
            ? 'डेटा स्रोत: ECI · राज्य चुनाव आयोग · संसद · LGD · ADR'
            : 'Data Sources: ECI · SEC · Sansad · LGD · ADR'}
        </div>
      </div>
    </footer>
  );
};
