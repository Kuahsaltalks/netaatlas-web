import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import {
  loadStateBundle,
  loadStatesSummary,
  RealSeatRecord,
  StateSummaryMeta,
} from '../services/dataLoader';
import { useApp } from '../context/AppContext';
import { TRANSLATIONS } from '../i18n/translations';

export const RepresentativeFinder: React.FC = () => {
  const { lang } = useApp();
  const t = TRANSLATIONS[lang];
  const navigate = useNavigate();

  const [states, setStates] = useState<StateSummaryMeta[]>([]);
  const [stateSlug, setStateSlug] = useState<string>('rajasthan');
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat'>('ALL');
  const [seats, setSeats] = useState<RealSeatRecord[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStatesSummary()
      .then((map) => {
        const list = Object.values(map).sort((a, b) => a.state.localeCompare(b.state));
        setStates(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadStateBundle(stateSlug)
      .then((bundle) => {
        if (!alive) return;
        setSeats(bundle.seats);
        setLoading(false);
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [stateSlug]);

  const filteredSeats = seats.filter((s) => levelFilter === 'ALL' || s.level === levelFilter);

  useEffect(() => {
    if (filteredSeats.length > 0 && !filteredSeats.some((s) => s.slug === selectedSlug)) {
      setSelectedSlug(filteredSeats[0].slug);
    }
  }, [filteredSeats, selectedSlug]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlug) navigate(`/seat/${selectedSlug}`);
    else navigate(`/state/${stateSlug}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-7 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C8501F]">
            <MapPin className="w-3.5 h-3.5" />
            <span>All-India Seat Lookup</span>
          </div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#13233A] mt-0.5">
            {t.finderTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#526176] mt-0.5">{t.finderSubtitle}</p>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#F4EFE6] text-[#526176]">
          36 States &amp; UTs • {(states.reduce((acc, st) => acc + st.totalRecords, 0) || 4826).toLocaleString()} Seats
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-3.5">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#13233A]">{t.finderState}</span>
          <select
            value={stateSlug}
            onChange={(e) => setStateSlug(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] focus:outline-none focus:border-[#C8501F]"
          >
            {states.map((st) => (
              <option key={st.stateSlug} value={st.stateSlug}>
                {st.state} ({st.totalRecords})
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#13233A]">Election Level</span>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat')}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] focus:outline-none focus:border-[#C8501F]"
          >
            <option value="ALL">All Available Seats ({seats.length})</option>
            <option value="Lok Sabha">Lok Sabha (Parliament)</option>
            <option value="Assembly">Vidhan Sabha (Assembly)</option>
            <option value="Panchayat">Panchayat / Local Body</option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#13233A]">Constituency / Panchayat</span>
          <select
            value={selectedSlug}
            disabled={loading || filteredSeats.length === 0}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] focus:outline-none focus:border-[#C8501F]"
          >
            {loading && <option>Loading seats...</option>}
            {!loading && filteredSeats.length === 0 && <option>No records for this level</option>}
            {!loading &&
              filteredSeats.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.constituencyNo ? `#${s.constituencyNo} ` : ''}
                  {s.title} ({s.level} {s.year})
                </option>
              ))}
          </select>
        </label>
      </div>

      <button
        type="submit"
        className="w-full py-3 px-5 rounded-xl bg-[#C8501F] hover:bg-[#A63E14] text-white text-sm font-bold shadow-xs transition"
      >
        {t.finderSubmit}
      </button>
    </form>
  );
};
