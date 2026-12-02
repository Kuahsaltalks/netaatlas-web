import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../i18n/translations';

export const Footer: React.FC = () => {
  const { lang } = useApp();
  const t = TRANSLATIONS[lang];

  return (
    <footer className="bg-[#13233A] text-slate-300 mt-16 pb-20 lg:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-12 gap-8 border-b border-slate-800">
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white text-[#13233A] flex items-center justify-center font-extrabold text-sm">
              N
            </div>
            <div>
              <div className="font-bold text-white text-base leading-none">NetaAtlas</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Panchayat to Parliament</div>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-400 max-w-md">{t.footerNote}</p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 border border-slate-700 text-[11px] text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Every number links back to ECI / SEC official records &amp; check time</span>
          </div>
        </div>

        <div className="md:col-span-2 space-y-2.5 text-xs">
          <div className="font-bold text-white uppercase tracking-wider text-[11px]">Directory</div>
          <ul className="space-y-2 text-slate-400">
            <li><Link to="/villages" className="hover:text-white transition">Villages &amp; Pincode Lookup</Link></li>
            <li><Link to="/panchayat" className="hover:text-white transition">Panchayat &amp; Sarpanch Results</Link></li>
            <li><Link to="/sansad" className="hover:text-white transition">India Sansad (540 MPs)</Link></li>
            <li><Link to="/netas" className="hover:text-white transition">All MPs &amp; MLAs (4,662)</Link></li>
            <li><Link to="/elections" className="hover:text-white transition">Lok Sabha &amp; 31 Assemblies</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-xs">
          <div className="font-bold text-white uppercase tracking-wider text-[11px]">Popular Records</div>
          <ul className="space-y-2 text-slate-400">
            <li><Link to="/seat/local-2026-rajasthan-bornari" className="hover:text-white transition">Bornadi Sarpanch (SEC Pali)</Link></li>
            <li><Link to="/seat/ae-2023-rajasthan-sanganer" className="hover:text-white transition">Sanganer (Jaipur) Assembly</Link></li>
            <li><Link to="/seat/ls-2024-gujarat-gandhinagar" className="hover:text-white transition">Gandhinagar (Gujarat LS)</Link></li>
            <li><Link to="/seat/ls-2024-uttar-pradesh-varanasi" className="hover:text-white transition">Varanasi (Uttar Pradesh LS)</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-2.5 text-xs">
          <div className="font-bold text-white uppercase tracking-wider text-[11px]">Trust &amp; Policy</div>
          <ul className="space-y-2 text-slate-400">
            <li><Link to="/methodology" className="hover:text-white transition">Sources &amp; Method</Link></li>
            <li><Link to="/methodology" className="hover:text-white transition">Report a Correction</Link></li>
            <li><Link to="/methodology" className="hover:text-white transition">Affidavit Disclaimer</Link></li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
        <span>© 2026 NetaAtlas • Independent Civic Election Platform</span>
        <span>Built for desktop &amp; mobile across English and हिन्दी</span>
      </div>
    </footer>
  );
};
