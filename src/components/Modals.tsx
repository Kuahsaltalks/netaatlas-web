import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  X,
  ArrowRight,
  Users,
  MapPin,
  Copy,
  Check,
  MessageCircle,
  Globe,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  loadMlas,
  loadSansad,
  loadSeatsIndex,
  loadStatesSummary,
  RealMLA,
  RealMP,
  SeatIndexEntry,
  StateSummaryMeta,
} from '../services/dataLoader';
import { apiHealth, apiUnifiedSearch, UnifiedSearchResponse } from '../services/api';

const FEATURED_DEFAULT_SLUGS = [
  'ls-2024-uttar-pradesh-varanasi',
  'ae-2023-rajasthan-kotputli',
  'local-2020-rajasthan-bornadi',
  'ls-2024-uttar-pradesh-rae-bareli',
];

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, lang } = useApp();
  const [query, setQuery] = useState('');
  const [seatsIdx, setSeatsIdx] = useState<SeatIndexEntry[]>([]);
  const [mpsList, setMpsList] = useState<RealMP[]>([]);
  const [mlasList, setMlasList] = useState<RealMLA[]>([]);
  const [statesList, setStatesList] = useState<StateSummaryMeta[]>([]);
  const [apiResults, setApiResults] = useState<UnifiedSearchResponse | null>(null);
  const [apiSearching, setApiSearching] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reqIdRef = useRef(0);

  useEffect(() => {
    if (!searchOpen) return;
    setTimeout(() => inputRef.current?.focus(), 40);
    if (seatsIdx.length === 0) {
      loadSeatsIndex().then(setSeatsIdx).catch(() => {});
      loadSansad().then((d) => setMpsList(d.mps)).catch(() => {});
      loadMlas().then((d) => setMlasList(d.mlas)).catch(() => {});
      loadStatesSummary().then((m) => setStatesList(Object.values(m))).catch(() => {});
    }
    apiHealth()
      .then((h) => setIsLiveApi(Boolean(h?.ok)))
      .catch(() => setIsLiveApi(false));
  }, [searchOpen, seatsIdx.length]);

  useEffect(() => {
    if (!searchOpen) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [searchOpen]);

  // Debounced live SQLite FTS5 query when local API is online
  useEffect(() => {
    const q = query.trim();
    if (!searchOpen || q.length < 2) {
      setApiResults(null);
      setApiSearching(false);
      return;
    }
    const curReqId = ++reqIdRef.current;
    const t = setTimeout(() => {
      setApiSearching(true);
      apiUnifiedSearch(q, undefined, 8)
        .then((res) => {
          if (reqIdRef.current !== curReqId) return;
          setApiResults(res);
          setIsLiveApi(true);
        })
        .catch(() => {
          if (reqIdRef.current !== curReqId) return;
          setApiResults(null);
        })
        .finally(() => {
          if (reqIdRef.current === curReqId) setApiSearching(false);
        });
    }, 180);
    return () => clearTimeout(t);
  }, [query, searchOpen]);

  const { stateHits, seatHits, mpHits, mlaHits } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const flagship = FEATURED_DEFAULT_SLUGS.map((slug) => seatsIdx.find((s) => s.slug === slug)).filter(
        Boolean,
      ) as SeatIndexEntry[];
      return {
        stateHits: statesList.filter((st) => ['rajasthan', 'uttar-pradesh', 'maharashtra', 'telangana'].includes(st.stateSlug)),
        seatHits: flagship.length > 0 ? flagship : seatsIdx.slice(0, 4),
        mpHits: mpsList.slice(0, 3),
        mlaHits: [] as RealMLA[],
      };
    }
    return {
      stateHits: statesList.filter((st) => st.state.toLowerCase().includes(q)).slice(0, 4),
      seatHits: seatsIdx
        .filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.state.toLowerCase().includes(q) ||
            s.leader.toLowerCase().includes(q) ||
            (s.party || '').toLowerCase().includes(q),
        )
        .slice(0, 8),
      mpHits: mpsList
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.seat.toLowerCase().includes(q) ||
            m.state.toLowerCase().includes(q) ||
            m.party.toLowerCase().includes(q),
        )
        .slice(0, 6),
      mlaHits: mlasList
        .filter(
          (m) =>
            m.name.toLowerCase().includes(q) ||
            m.seat.toLowerCase().includes(q) ||
            m.state.toLowerCase().includes(q) ||
            m.party.toLowerCase().includes(q),
        )
        .slice(0, 6),
    };
  }, [query, seatsIdx, mpsList, mlasList, statesList]);

  if (!searchOpen) return null;

  const placeHits = apiResults?.places || [];
  const localHits = apiResults?.localResults || [];
  const apiMlas = (apiResults?.leaders || []).filter((l) => l.house === 'Vidhan Sabha');
  const displayMlas: Array<{
    id: string;
    name: string;
    seat: string;
    state: string;
    party: string;
    color: string;
    year: string;
  }> =
    apiMlas.length > 0
      ? apiMlas.map((l) => ({
          id: l.id,
          name: l.name,
          seat: l.seat_title,
          state: l.state_name,
          party: l.party,
          color: l.party_color,
          year: l.year,
        }))
      : mlaHits.map((m) => ({
          id: m.id,
          name: m.name,
          seat: m.seat,
          state: m.state,
          party: m.party,
          color: m.color,
          year: m.year,
        }));

  const hasAny =
    stateHits.length > 0 ||
    seatHits.length > 0 ||
    mpHits.length > 0 ||
    placeHits.length > 0 ||
    localHits.length > 0 ||
    displayMlas.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#13233A]/55 backdrop-blur-xs flex items-start justify-center pt-10 sm:pt-16 px-4"
      onClick={() => setSearchOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'hi' ? 'ग्लोबल खोज' : 'Global Search'}
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-[#E5DFD3] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E5DFD3]">
          <Search className="w-4 h-4 text-[#C8501F] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={
              lang === 'hi'
                ? 'सांसद, विधायक, सीट, गाँव या ग्राम पंचायत खोजें'
                : 'Search MPs, MLAs, seats, villages, pincodes or Panchayats'
            }
            placeholder={
              isLiveApi
                ? lang === 'hi'
                  ? 'गाँव, पिनकोड (306103), ग्राम पंचायत, सांसद या विधायक खोजें...'
                  : 'Search village, pincode (306103), Gram Panchayat, MP, MLA or seat...'
                : lang === 'hi'
                  ? 'सांसद, विधायक, सीट या राज्य खोजें (जैसे वाराणसी, कोटपूतली, मोदी, बोरनाडी)...'
                  : 'Search MP, MLA, seat or state (e.g. Varanasi, Kotputli, Modi, Bornadi)...'
            }
            className="w-full text-sm text-[#13233A] placeholder-[#526176]/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label={lang === 'hi' ? 'खोज बंद करें' : 'Close search'}
            className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#FAF8F4] text-[#526176]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[440px] overflow-y-auto divide-y divide-[#E5DFD3]/60">
          {query.trim().length >= 2 && (
            <Link
              to={`/villages?q=${encodeURIComponent(query.trim())}`}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-2.5 bg-[#FDF0E9]/60 hover:bg-[#FDF0E9] transition text-xs font-bold text-[#C8501F]"
            >
              <span>
                {isLiveApi
                  ? lang === 'hi'
                    ? `6.77 लाख+ गाँव व 23,450+ सरपंच अभिलेखों में “${query.trim()}” खोलें`
                    : `Full 677K+ Village & 23,450+ Sarpanch Lookup for “${query.trim()}”`
                  : lang === 'hi'
                    ? `गाँव व सीट निर्देशिका में “${query.trim()}” खोलें`
                    : `Open Constituency & Village Directory for “${query.trim()}”`}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          )}

          {/* Local Sarpanch Results */}
          {localHits.slice(0, 4).map((lr) => (
            <Link
              key={`lr-${lr.id}`}
              to={`/panchayat?state=${encodeURIComponent(lr.state_slug)}&q=${encodeURIComponent(lr.panchayat)}`}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#13233A] truncate">
                    {lr.panchayat} {lang === 'hi' ? 'ग्राम पंचायत' : 'GP'}
                  </div>
                  <div className="text-[11px] text-[#526176] truncate">
                    {lang === 'hi' ? 'सरपंच:' : 'Sarpanch:'} <strong>{lr.winner_name}</strong> · {lr.block} ({lr.district})
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#C8501F] shrink-0">
                {lang === 'hi' ? 'सरपंच' : 'Sarpanch'}
              </span>
            </Link>
          ))}

          {/* LGD Villages / Panchayats / ULBs */}
          {placeHits.slice(0, 5).map((pl) => {
            const targetUrl = pl.ac_slug
              ? `/seat/${pl.ac_slug}`
              : pl.pc_slug
                ? `/seat/${pl.pc_slug}`
                : `/state/${pl.state_slug}`;
            return (
              <Link
                key={`pl-${pl.id}`}
                to={targetUrl}
                onClick={() => setSearchOpen(false)}
                className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-[#E6F4EE] text-[#0E7A57] flex items-center justify-center shrink-0">
                    <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#13233A] truncate">
                      {pl.name}{' '}
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FAF8F4] border border-[#E5DFD3] text-[#526176]">
                        {pl.place_type.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#526176] truncate">
                      {[pl.block_name, pl.district_name, pl.state_name].filter(Boolean).join(' · ')}
                      {pl.pincode ? ` · PIN ${pl.pincode}` : ''}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#0E7A57] shrink-0">
                  {pl.ac_name ? `${lang === 'hi' ? 'वि.स.:' : 'MLA:'} ${pl.ac_name}` : pl.pc_name ? `${lang === 'hi' ? 'लो.स.:' : 'MP:'} ${pl.pc_name}` : ''}
                </span>
              </Link>
            );
          })}

          {stateHits.map((st) => (
            <Link
              key={`state-${st.stateSlug}`}
              to={`/state/${st.stateSlug}`}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#E6F4EE] text-[#0E7A57] flex items-center justify-center shrink-0">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#13233A] truncate">{st.state}</div>
                  <div className="text-[11px] text-[#526176] truncate">
                    {st.lsSeats} {lang === 'hi' ? 'लोक सभा' : 'Lok Sabha'} · {st.vsSeats}{' '}
                    {lang === 'hi' ? 'विधान सभा' : 'Assembly'} · {st.totalRecords} {lang === 'hi' ? 'कुल सीटें' : 'total seats'}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#0E7A57] shrink-0">
                {lang === 'hi' ? 'राज्य केंद्र' : 'State Hub'}
              </span>
            </Link>
          ))}

          {seatHits.map((s) => (
            <Link
              key={s.slug}
              to={`/seat/${s.slug}`}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#13233A] truncate">{s.title}</div>
                  <div className="text-[11px] text-[#526176] truncate">
                    {s.level} {s.year} · {s.state} · {s.leader}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C8501F] shrink-0">
                <span>{s.party}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            </Link>
          ))}

          {mpHits.map((m) => (
            <Link
              key={m.id}
              to={`/neta/${m.id}`}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#F2EEE7] text-[#13233A] flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#13233A] truncate">{m.name}</div>
                  <div className="text-[11px] text-[#526176] truncate">
                    {m.seat} · {m.state}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] text-[#13233A] shrink-0">
                {lang === 'hi' ? 'सांसद' : 'Sansad MP'} · {m.party}
              </span>
            </Link>
          ))}

          {displayMlas.map((l) => (
            <Link
              key={l.id}
              to={`/neta/${l.id}`}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#F2EEE7] text-[#13233A] flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#13233A] truncate">{l.name}</div>
                  <div className="text-[11px] text-[#526176] truncate">
                    {l.seat} · {l.state} ({l.year})
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] text-[#13233A] shrink-0">
                {lang === 'hi' ? 'विधायक' : 'MLA'} · {l.party}
              </span>
            </Link>
          ))}

          {!hasAny && !apiSearching && (
            <div className="px-4 py-8 text-center text-xs text-[#526176]">
              {isLiveApi
                ? lang === 'hi'
                  ? 'कोई परिणाम नहीं मिला। जैसे "306103", "Bornadi", "Varanasi", "Modi", या "Pawan Kalyan" खोजें।'
                  : 'No matching results. Try searching "306103", "Bornadi", "Varanasi", "Modi", or "Pawan Kalyan".'
                : lang === 'hi'
                  ? 'कोई परिणाम नहीं मिला। जैसे "Varanasi", "Kotputli", "Bornadi", "Modi", या "Pawan Kalyan" खोजें।'
                  : 'No matching results. Try searching "Varanasi", "Kotputli", "Bornadi", "Modi", or "Pawan Kalyan".'}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#FAF8F4] border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526176]">
          <span>
            {isLiveApi
              ? lang === 'hi'
                ? `सूचकांक: 9.41 लाख स्थान · 23,450 सरपंच · ${seatsIdx.length} सीटें · ${mpsList.length + mlasList.length} नेता`
                : `Index: 941K places · 23,450 Sarpanch · ${seatsIdx.length} seats · ${mpsList.length + mlasList.length} MPs & MLAs`
              : lang === 'hi'
                ? `स्थायी अभिलेख: ${seatsIdx.length} सीटें · ${mpsList.length} सांसद · ${mlasList.length} विधायक`
                : `Archive: ${seatsIdx.length} seats · ${mpsList.length} MPs · ${mlasList.length} MLAs · 36 States`}
          </span>
          <span>{lang === 'hi' ? 'बंद करने के लिए ESC' : 'ESC to close'}</span>
        </div>
      </div>
    </div>
  );
};

export const WhatsAppShareModal: React.FC = () => {
  const { waPayload, setWaPayload, showToast, lang } = useApp();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!waPayload) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [waPayload]);

  if (!waPayload) return null;

  const liveOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://netaatlas-web.vercel.app';
  const normalizedUrl = waPayload.url.startsWith('http')
    ? waPayload.url
    : `${liveOrigin}${waPayload.url.startsWith('/') ? '' : '/'}${waPayload.url}`;

  const messageText = `*${waPayload.title}*\n${waPayload.summary}\n${
    lang === 'hi' ? 'सत्यापित जन अभिलेख:' : 'Verified public record:'
  } ${normalizedUrl}`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(messageText)}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(messageText);
    setCopied(true);
    showToast(lang === 'hi' ? 'व्हाट्सएप संदेश कॉपी हो गया!' : 'WhatsApp message copied!');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#13233A]/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setWaPayload(null)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'hi' ? 'व्हाट्सएप पर साझा करें' : 'Share on WhatsApp'}
        className="w-full max-w-md bg-white rounded-2xl border border-[#E5DFD3] shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[#E6F4EE] text-[#0E7A57] flex items-center justify-center">
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
            </span>
            <h3 className="font-bold text-base text-[#13233A]">
              {lang === 'hi' ? 'व्हाट्सएप पर परिणाम साझा करें' : 'Share Result on WhatsApp'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setWaPayload(null)}
            aria-label={lang === 'hi' ? 'बंद करें' : 'Close share dialog'}
            className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#FAF8F4] text-[#526176]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <pre className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#E5DFD3] text-xs text-[#13233A] whitespace-pre-wrap font-sans leading-relaxed">
          {messageText}
        </pre>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 min-h-[42px] rounded-xl bg-[#F2EEE7] hover:bg-[#E5DFD3] text-xs font-bold text-[#13233A] transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#0E7A57]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? (lang === 'hi' ? 'कॉपी किया गया' : 'Copied') : lang === 'hi' ? 'संदेश कॉपी करें' : 'Copy Message'}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 min-h-[42px] rounded-xl bg-[#0E7A57] hover:bg-[#0B6346] text-xs font-bold text-white transition"
          >
            {lang === 'hi' ? 'व्हाट्सएप खोलें →' : 'Open WhatsApp →'}
          </a>
        </div>
      </div>
    </div>
  );
};

export const ToastNotification: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 bg-[#13233A] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 max-w-[calc(100vw-2rem)]"
    >
      <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
      <span>{toast}</span>
    </div>
  );
};
