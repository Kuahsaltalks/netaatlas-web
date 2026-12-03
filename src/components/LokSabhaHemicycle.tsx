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

function buildHemicycleDots(parties: SansadParty[], totalSitting: number) {
  const dots: { x: number; y: number; color: string; party: string }[] = [];
  const partySeats: { color: string; party: string }[] = [];
  parties.forEach((p) => {
    for (let i = 0; i < p.seats; i++) {
      partySeats.push({ color: p.color, party: p.code });
    }
  });

  const rows = [34, 42, 49, 56, 62, 68, 73, 77, 82]; // sum = 543 (supports up to full 543 House)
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

  allCoords.slice(0, Math.min(allCoords.length, Math.max(totalSitting, partySeats.length))).forEach((coord, idx) => {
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
    let alive = true;
    loadSansad()
      .then((data) => {
        if (!alive) return;
        setParties(data.parties);
        setTotalSitting(data.totalSitting);
        setVacantCount(data.vacantCount);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const dots = useMemo(() => buildHemicycleDots(parties, totalSitting), [parties, totalSitting]);

  const { topParties, othersCount } = useMemo(() => {
    const nonOthers = parties.filter((p) => p.code !== 'Others').slice(0, 8);
    const topSum = nonOthers.reduce((acc, p) => acc + p.seats, 0);
    return {
      topParties: nonOthers,
      othersCount: Math.max(0, totalSitting - topSum),
    };
  }, [parties, totalSitting]);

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
          {lang === 'hi' ? '272 बहुमत' : '272 Majority'}
        </span>
      </div>

      <div className="relative flex justify-center">
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[330px] h-auto"
          role="img"
          aria-label={
            lang === 'hi'
              ? `18वीं लोक सभा का सीट मानचित्र: ${totalSitting} वर्तमान सांसद और ${vacantCount} रिक्त सीटें`
              : `18th Lok Sabha seat hemicycle showing ${totalSitting} sitting MPs and ${vacantCount} vacant seats`
          }
        >
          {dots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r="2.65" fill={d.color} opacity={0.92}>
              <title>{d.party}</title>
            </circle>
          ))}
        </svg>
        <div className="absolute bottom-2 text-center pointer-events-none select-none">
          <div className="text-3xl font-extrabold text-[#13233A] tabular leading-none">{totalSitting}</div>
          <div className="text-[11px] text-[#526176] font-medium mt-1">
            {lang === 'hi' ? `सांसद दर्ज · ${vacantCount} रिक्त` : `MPs recorded · ${vacantCount} vacant`}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 pt-2 border-t border-[#E5DFD3] text-xs tabular">
        {topParties.map((p) => (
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
        {othersCount > 0 && (
          <Link to="/sansad" className="inline-flex items-center gap-1.5 hover:underline">
            <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#64748B]" />
            <span className="text-[#526176]">{lang === 'hi' ? 'अन्य' : 'Others'}</span>
            <strong className="text-[#13233A]">{othersCount}</strong>
          </Link>
        )}
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[#E5DFD3] text-xs gap-2">
        <span className="text-[#526176]">{lang === 'hi' ? 'स्रोत: sansad.in व ECI' : 'Source: sansad.in & ECI'}</span>
        <Link to="/sansad" className="font-bold text-[#C8501F] hover:underline whitespace-nowrap">
          {lang === 'hi' ? `सभी ${totalSitting} सांसद देखें →` : `Explore all ${totalSitting} MPs →`}
        </Link>
      </div>
    </div>
  );
};
