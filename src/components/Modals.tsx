import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, MessageCircle, Copy, Check, MapPin } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  loadSansad,
  loadSeatsIndex,
  loadStatesSummary,
  RealMP,
  SeatIndexEntry,
  StateSummaryMeta,
} from '../services/dataLoader';
import { apiUnifiedSearch, UnifiedSearchResponse } from '../services/api';

export const Modals: React.FC = () => {
  const { searchOpen, setSearchOpen, waPayload, closeWhatsApp, toast, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [seatsIdx, setSeatsIdx] = useState<SeatIndexEntry[]>([]);
  const [mps, setMps] = useState<RealMP[]>([]);
  const [states, setStates] = useState<StateSummaryMeta[]>([]);
  const [apiResults, setApiResults] = useState<UnifiedSearchResponse | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchOpen) return;
    loadSeatsIndex().then(setSeatsIdx).catch(() => {});
    loadSansad().then((d) => setMps(d.mps)).catch(() => {});
    loadStatesSummary().then((m) => setStates(Object.values(m))).catch(() => {});
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setApiResults(null);
      return;
    }
    const timer = setTimeout(() => {
      apiUnifiedSearch(trimmed, undefined, 6)
        .then(setApiResults)
        .catch(() => setApiResults(null));
    }, 150);
    return () => clearTimeout(timer);
  }, [query, searchOpen]);

  const q = query.trim().toLowerCase();

  const stateHits = q ? states.filter((st) => st.state.toLowerCase().includes(q)).slice(0, 3) : [];
  const seatHits = q
    ? seatsIdx
        .filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.state.toLowerCase().includes(q) ||
            s.leader.toLowerCase().includes(q)
        )
        .slice(0, 5)
    : seatsIdx.slice(0, 4);
  const mpHits = q
    ? mps
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.seat.toLowerCase().includes(q) ||
            m.party.toLowerCase().includes(q)
        )
        .slice(0, 4)
    : [];

  const go = (to: string) => {
    setSearchOpen(false);
    setQuery('');
    navigate(to);
  };

  const waFormatted = waPayload
    ? `*${waPayload.title}*\nStatus: ${waPayload.status}\n${waPayload.leaderLine}\nMargin: ${waPayload.margin}\nSource: ${waPayload.source}\n\nVerify full record: https://${waPayload.url}`
    : '';

  const handleCopyWa = () => {
    if (!waFormatted) return;
    navigator.clipboard?.writeText(waFormatted);
    setCopied(true);
    showToast('WhatsApp message copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#13233A]/55 backdrop-blur-xs flex items-start justify-center p-4 pt-14 sm:pt-20"
          onClick={() => setSearchOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global Search"
            className="bg-white border border-[#E5DFD3] rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E5DFD3]">
              <Search className="w-5 h-5 text-[#526176] shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 6.77L villages, pincodes (e.g. 306103), 23k Sarpanchs, 4,826 seats, or MPs/MLAs..."
                className="w-full text-sm text-[#13233A] placeholder:text-[#526176] focus:outline-none"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded-lg text-[#526176] hover:bg-[#F4EFE6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[420px] overflow-y-auto divide-y divide-[#E5DFD3]">
              {/* SQLite FTS5 Villages / GPs / Pincodes */}
              {apiResults?.places.map((pl) => (
                <button
                  key={`pl-${pl.id}`}
                  onClick={() =>
                    go(pl.ac_slug ? `/seat/${pl.ac_slug}` : pl.pc_slug ? `/seat/${pl.pc_slug}` : `/villages?q=${encodeURIComponent(pl.name)}`)
                  }
                  className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3 transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#13233A] inline-flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-[#C8501F] shrink-0" />
                      {pl.name} {pl.pincode ? `(${pl.pincode})` : ''}
                    </div>
                    <div className="text-xs text-[#526176] truncate">
                      {pl.gp_name ? `GP ${pl.gp_name} · ` : ''}
                      {pl.block_name ? `${pl.block_name} · ` : ''}
                      {pl.district_name}, {pl.state_name}
                      {pl.ac_name ? ` → MLA: ${pl.ac_name}` : ''}
                      {pl.pc_name ? ` · MP: ${pl.pc_name}` : ''}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[10px] font-bold text-[#1E3A8A] shrink-0 uppercase">
                    {pl.place_type}
                  </span>
                </button>
              ))}

              {/* Sarpanch Winners from SQLite FTS5 */}
              {apiResults?.localResults.slice(0, 3).map((lr) => (
                <button
                  key={`lr-${lr.id}`}
                  onClick={() => go(`/panchayat?state=${lr.state_slug}&q=${encodeURIComponent(lr.panchayat)}`)}
                  className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3 transition"
                >
                  <div>
                    <div className="text-sm font-bold text-[#13233A]">
                      {lr.panchayat} Gram Panchayat — {lr.winner_name}
                    </div>
                    <div className="text-xs text-[#526176]">
                      Sarpanch ({lr.category}) · {lr.block}, {lr.district}, {lr.state_name}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#E6F4EE] text-[10px] font-bold text-[#0E7A57] shrink-0">
                    Sarpanch
                  </span>
                </button>
              ))}

              {stateHits.map((st) => (
                <button
                  key={st.stateSlug}
                  onClick={() => go(`/state/${st.stateSlug}`)}
                  className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3 transition"
                >
                  <div>
                    <div className="text-sm font-bold text-[#13233A]">{st.state}</div>
                    <div className="text-xs text-[#526176]">
                      {st.lsSeats} Lok Sabha • {st.vsSeats ? `${st.vsSeats} Assembly (${st.latestAssemblyYear})` : 'State Hub'}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#F4EFE6] text-[10px] font-bold text-[#526176]">
                    State Hub
                  </span>
                </button>
              ))}

              {seatHits.map((s) => (
                <button
                  key={s.slug}
                  onClick={() => go(`/seat/${s.slug}`)}
                  className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3 transition"
                >
                  <div>
                    <div className="text-sm font-bold text-[#13233A]">
                      {s.title} ({s.year})
                    </div>
                    <div className="text-xs text-[#526176]">
                      {s.state} • {s.leader} ({s.party})
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#FDF0E9] text-[10px] font-bold text-[#C8501F] shrink-0">
                    {s.level}
                  </span>
                </button>
              ))}

              {mpHits.map((m) => (
                <button
                  key={m.id}
                  onClick={() => go(`/neta/${m.id}`)}
                  className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3 transition"
                >
                  <div>
                    <div className="text-sm font-bold text-[#13233A]">{m.name}</div>
                    <div className="text-xs text-[#526176]">
                      MP • PC #{m.constituencyNo} {m.seat}, {m.state} ({m.party})
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#E6F4EE] text-[10px] font-bold text-[#0E7A57] shrink-0">
                    Sansad MP
                  </span>
                </button>
              ))}

              {/* Matching MLAs from FTS5 */}
              {apiResults?.leaders
                .filter((l) => l.house === 'Vidhan Sabha')
                .slice(0, 4)
                .map((l) => (
                  <button
                    key={l.id}
                    onClick={() => go(`/neta/${l.id}`)}
                    className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] flex items-center justify-between gap-3 transition"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#13233A]">{l.name}</div>
                      <div className="text-xs text-[#526176]">
                        MLA ({l.year}) · {l.seat_title}, {l.state_name} ({l.party})
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#EEF2FF] text-[10px] font-bold text-[#1E3A8A] shrink-0">
                      MLA
                    </span>
                  </button>
                ))}

              {q &&
                seatHits.length === 0 &&
                mpHits.length === 0 &&
                stateHits.length === 0 &&
                !(apiResults && (apiResults.places.length || apiResults.localResults.length || apiResults.leaders.length)) && (
                  <div className="px-4 py-6 text-center text-xs text-[#526176]">
                    No matching results. Try searching <strong>306103</strong>, <strong>Bornadi</strong>,{' '}
                    <strong>Varanasi</strong>, <strong>Sanganer</strong>, or <strong>Gujarat</strong>.
                  </div>
                )}
            </div>

            <div className="px-4 py-2.5 bg-[#FAF8F4] border-t border-[#E5DFD3] flex items-center justify-between text-[11px] text-[#526176]">
              <span>Index: 6.77L Villages · 23k Sarpanchs · {seatsIdx.length.toLocaleString()} Seats</span>
              <span>ESC to close</span>
            </div>
          </div>
        </div>
      )}

      {waPayload && (
        <div
          className="fixed inset-0 z-50 bg-[#13233A]/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={closeWhatsApp}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Share Result on WhatsApp"
            className="bg-white border border-[#E5DFD3] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-[#128C7E]" />
                <h3 className="font-bold text-base text-[#13233A]">Share Result on WhatsApp</h3>
              </div>
              <button onClick={closeWhatsApp} className="text-[#526176] hover:text-[#13233A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl bg-[#E7F8EE] border border-[#BBE5CB] text-xs sm:text-sm text-[#111B21] whitespace-pre-line leading-relaxed">
              {waFormatted}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={handleCopyWa}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#13233A] hover:bg-[#1E3352] text-white text-xs font-bold transition"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Message'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(waFormatted)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#128C7E] hover:bg-[#0f766a] text-white text-xs font-bold transition"
              >
                Open WhatsApp →
              </a>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-50 bg-[#13233A] text-white px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 text-xs font-medium flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
};
