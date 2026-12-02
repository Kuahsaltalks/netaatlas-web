import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadSansad, SansadParty } from '../services/dataLoader';
import { useApp } from '../context/AppContext';

const FALLBACK_PARTIES: SansadParty[] = [
  { code: 'BJP', seats: 241, color: '#EA6A1A' },
  { code: 'INC', seats: 98, color: '#2563EB' },
  { code: 'SP', seats: 37, color: '#DC2626' },
  { code: 'AITC', seats: 28, color: '#0D9488' },
  { code: 'DMK', seats: 22, color: '#B91C1C' },
  { code: 'TDP', seats: 16, color: '#CA8A04' },
  { code: 'Shiv Sena', seats: 13, color: '#EA580C' },
  { code: 'JD(U)', seats: 12, color: '#0F766E' },
  { code: 'Others', seats: 73, color: '#64748B' },
];

function buildHemicycleDots(parties: SansadParty[]) {
  const dots: { x: number; y: number; color: string; party: string }[] = [];
  const partySeats: { color: string; party: string }[] = [];
  parties.forEach((p) => {
    for (let i = 0; i < p.seats; i++) {
      partySeats.push({ color: p.color, party: p.code });
    }
  });

  const rows = [34, 42, 49, 56, 62, 68, 73, 77, 79]; // sum = 540
  const cx = 180;
  const cy = 192;
  const allCoords: { angle: number; x: number; y: number }[] = [];

  rows.forEach((count, rowIdx) => {
    const radius = 76 + rowIdx * 11.5;
    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0.5 : i / (count - 1);
      const angle = Math.PI - frac * Math.PI;
      allCoords.push({
        angle,
        x: cx + Math.cos(angle) * radius,
        y: cy - Math.sin(angle) * radius,
      });
    }
  });

  allCoords.sort((a, b) => b.angle - a.angle);

  allCoords.forEach((coord, idx) => {
    const info = partySeats[idx] || { color: '#64748B', party: 'Others' };
    dots.push({ x: coord.x, y: coord.y, color: info.color, party: info.party });
  });
  return dots;
}

export const LokSabhaHemicycle: React.FC = () => {
  const { lang } = useApp();
  const [parties, setParties] = useState<SansadParty[]>(FALLBACK_PARTIES);
  const [totalSitting, setTotalSitting] = useState(540);
  const [vacantCount, setVacantCount] = useState(3);

  useEffect(() => {
    loadSansad()
      .then((data) => {
        setParties(data.parties);
        setTotalSitting(data.totalSitting);
        setVacantCount(data.vacantCount);
      })
      .catch(() => {});
  }, []);

  const dots = useMemo(() => buildHemicycleDots(parties), [parties]);

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#526176]">
            {lang === 'hi' ? 'भारतीय संसद' : 'Parliament of India'}
          </div>
          <h3 className="font-editorial text-2xl font-semibold text-[#13233A]">
            {lang === 'hi' ? 'लोक सभा (18वीं)' : 'Lok Sabha'}
          </h3>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57] text-[11px] font-bold">
          272 Majority
        </span>
      </div>

      <div className="relative flex justify-center">
        <svg viewBox="0 0 360 205" className="w-full max-w-[330px] h-auto">
          {dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r="2.65" fill={d.color} opacity={0.92}>
              <title>{d.party}</title>
            </circle>
          ))}
        </svg>
        <div className="absolute bottom-2 text-center">
          <div className="text-3xl font-extrabold text-[#13233A] tabular leading-none">{totalSitting}</div>
          <div className="text-[11px] text-[#526176] font-medium mt-1">
            {lang === 'hi' ? `सांसद दर्ज · ${vacantCount} रिक्त` : `MPs recorded · ${vacantCount} vacant`}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 pt-2 border-t border-[#E5DFD3] text-xs tabular">
        {parties.slice(0, 8).map((p) => (
          <Link
            key={p.code}
            to={`/sansad?party=${encodeURIComponent(p.code)}`}
            className="inline-flex items-center gap-1.5 hover:underline"
          >
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
            <span className="text-[#526176]">{p.code}</span>
            <strong className="text-[#13233A]">{p.seats}</strong>
          </Link>
        ))}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[#E5DFD3] text-xs">
        <span className="text-[#526176]">Source: sansad.in &amp; ECI</span>
        <Link to="/sansad" className="font-bold text-[#C8501F] hover:underline">
          {lang === 'hi' ? 'सभी 540 सांसद देखें →' : 'Explore all 540 MPs →'}
        </Link>
      </div>
    </div>
  );
};
