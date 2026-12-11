import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { translations } from '../i18n/translations';
import { loadStateBundle, loadStatesSummary, RealSeatRecord, StateSummaryMeta } from '../services/dataLoader';
import { seatPath } from '../lib/words27';

export const RepresentativeFinder: React.FC = () => {
  const { lang } = useApp();
  const t = translations[lang];
  const navigate = useNavigate();

  const [statesList, setStatesList] = useState<StateSummaryMeta[]>([]);
  const [selectedState, setSelectedState] = useState('uttar-pradesh');
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat'>('ALL');
  const [seats, setSeats] = useState<RealSeatRecord[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState(false);

  useEffect(() => {
    let alive = true;
    loadStatesSummary()
      .then((map) => {
        if (alive) {
          const list = Object.values(map).sort((a, b) => a.state.localeCompare(b.state));
          setStatesList(list);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setLoadErr(false);
    loadStateBundle(selectedState)
      .then((bundle) => {
        if (!alive) return;
        setSeats(bundle.seats);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setSeats([]);
        setSelectedSlug('');
        setLoading(false);
        setLoadErr(true);
      });
    return () => {
      alive = false;
    };
  }, [selectedState]);

  const counts = useMemo(() => {
    return {
      ls: seats.filter((s) => s.level === 'Lok Sabha').length,
      vs: seats.filter((s) => s.level === 'Assembly').length,
      pr: seats.filter((s) => s.level === 'Panchayat').length,
    };
  }, [seats]);

  const filteredSeats = useMemo(() => {
    const subset = levelFilter === 'ALL' ? seats : seats.filter((s) => s.level === levelFilter);
    return subset.slice().sort((a, b) => a.title.localeCompare(b.title));
  }, [seats, levelFilter]);

  useEffect(() => {
    if (filteredSeats.length === 0) {
      setSelectedSlug('');
    } else if (!filteredSeats.some((s) => s.slug === selectedSlug)) {
      setSelectedSlug(filteredSeats[0].slug);
    }
  }, [filteredSeats, selectedSlug]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSlug) {
      navigate(seatPath(selectedSlug));
    } else {
      navigate(`/state/${encodeURIComponent(selectedState)}`);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#E5DFD3] rounded-2xl p-5 sm:p-7 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center">
            <MapPin className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[#13233A]">{t.finderTitle}</h3>
            <p className="text-xs text-[#526176]">{t.finderSubtitle}</p>
          </div>
        </div>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#E6F4EE] text-[#0E7A57]">
          {seats.length} {lang === 'hi' ? 'सत्यापित सीटें लोड' : 'Verified Seats Loaded'}
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#13233A]">{t.finderState}</span>
          <select
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              setLevelFilter('ALL');
            }}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] focus:outline-none focus:ring-2 focus:ring-[#C8501F] focus:border-[#C8501F]"
          >
            {statesList.length === 0 ? (
              <option value="uttar-pradesh">{lang === 'hi' ? 'उत्तर प्रदेश' : 'Uttar Pradesh'}</option>
            ) : (
              statesList.map((st) => (
                <option key={st.stateSlug} value={st.stateSlug}>
                  {st.state} ({st.totalRecords})
                </option>
              ))
            )}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#13233A]">{t.finderLevel}</span>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as 'ALL' | 'Lok Sabha' | 'Assembly' | 'Panchayat')}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] focus:outline-none focus:ring-2 focus:ring-[#C8501F] focus:border-[#C8501F]"
          >
            <option value="ALL">
              {t.finderAllSeats} ({seats.length})
            </option>
            <option value="Lok Sabha" disabled={!loading && counts.ls === 0}>
              {t.finderLokSabha} ({counts.ls})
            </option>
            <option value="Assembly" disabled={!loading && counts.vs === 0}>
              {t.finderAssembly} ({counts.vs})
            </option>
            <option value="Panchayat" disabled={!loading && counts.pr === 0}>
              {t.finderPanchayat} ({counts.pr})
            </option>
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#13233A]">{t.finderSeat}</span>
          <select
            value={selectedSlug}
            disabled={loading || filteredSeats.length === 0}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] text-sm font-medium text-[#13233A] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#C8501F] focus:border-[#C8501F]"
          >
            {loading && <option value="">{t.finderLoading}</option>}
            {!loading && filteredSeats.length === 0 && <option value="">{t.finderNoRecords}</option>}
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

      {loadErr && (
        <div className="text-xs text-[#A63E14] font-medium">
          {lang === 'hi'
            ? 'इस राज्य की सीट सूची लोड नहीं हो सकी। आप सीधे राज्य पृष्ठ खोल सकते हैं।'
            : 'Unable to load seats for this state right now; submitting opens the State Hub.'}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 px-5 min-h-[44px] rounded-xl bg-[#C8501F] hover:bg-[#A63E14] disabled:opacity-60 text-white text-sm font-bold shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13233A]"
      >
        {t.finderSubmit}
      </button>
    </form>
  );
};
