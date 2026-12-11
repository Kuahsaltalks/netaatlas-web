import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, Users, MapPin, Copy, Check, MessageCircle, Globe, ShieldCheck, Building2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiUnifiedSearch, UnifiedSearchResponse } from '../services/api';
import { closestSeats, firstHits, searchCounts, useSearchLoaded, useSiteSearch, type SiteHit } from '../services/search';
import { seatPath } from '../lib/words27';

const SEARCH = { limit: 12 };

const ICON: Record<SiteHit['type'], [React.ElementType, string]> = {
  state: [Globe, 'bg-[#E6F4EE] text-[#0E7A57]'],
  ls: [MapPin, 'bg-[#FDF0E9] text-[#C8501F]'],
  as: [MapPin, 'bg-[#FDF0E9] text-[#C8501F]'],
  leader: [Users, 'bg-[#F2EEE7] text-[#13233A]'],
  village: [ShieldCheck, 'bg-[#FDF0E9] text-[#C8501F]'],
};

/** One result: what it is, where, and who won there. */
const HitRow: React.FC<{ h: SiteHit; onOpen: () => void }> = ({ h, onOpen }) => {
  const [Ic, colour] = ICON[h.type];
  return (
    <Link to={h.to} onClick={onOpen} data-type={h.type} className="hit flex items-center gap-3 px-4 py-3 min-h-[56px] hover:bg-[#FAF8F4] transition">
      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${colour}`}>
        <Ic className="w-3.5 h-3.5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#13233A] break-words">{h.name}</span>
        <span className="block text-xs text-[#526176]">{h.line}</span>
      </span>
      {h.side && (
        <span className="min-w-0 max-w-[46%] text-right">
          <span className="block text-xs font-bold text-[#13233A] break-words">{h.side}</span>
          {h.sideLine && <span className="block text-xs text-[#526176]">{h.sideLine}</span>}
        </span>
      )}
    </Link>
  );
};

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, lang } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [apiResults, setApiResults] = useState<UnifiedSearchResponse | null>(null);
  const [apiSearching, setApiSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reqIdRef = useRef(0);
  const loaded = useSearchLoaded(searchOpen);
  const trimmed = query.trim();
  const { q: answered, hits, ready } = useSiteSearch(query, searchOpen, SEARCH);

  useEffect(() => {
    if (searchOpen) setTimeout(() => inputRef.current?.focus(), 40);
  }, [searchOpen]);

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

  if (!searchOpen) return null;

  const placeHits = apiResults?.places || [];
  const first = loaded && !trimmed ? firstHits() : null;
  const closest = ready && trimmed && !hits.length ? closestSeats(trimmed) : [];
  const counts = loaded ? searchCounts() : null;
  const close = () => setSearchOpen(false);
  const waiting = trimmed.length >= 2 && (answered !== trimmed || !ready);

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
            onKeyDown={(e) => {
              // Enter opens the first result
              if (e.key !== 'Enter' || !hits[0] || answered !== trimmed) return;
              close();
              navigate(hits[0].to);
            }}
            aria-label={
              lang === 'hi'
                ? 'सांसद, विधायक, सीट, गाँव या ग्राम पंचायत खोजें'
                : 'Search MPs, MLAs, seats, villages, pincodes or Panchayats'
            }
            placeholder={
              lang === 'hi'
                ? 'सीट, सांसद, विधायक या राज्य (जैसे Varanasi, Modi)'
                : 'Seat, MP, MLA or state (e.g. Varanasi, Modi)'
            }
            className="w-full min-h-[44px] text-base text-[#13233A] placeholder-[#526176]/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label={lang === 'hi' ? 'खोज बंद करें' : 'Close search'}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[#FAF8F4] text-[#526176]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[440px] overflow-y-auto divide-y divide-[#E5DFD3]/60">
          {query.trim().length >= 2 && (
            <Link
              to={`/villages?q=${encodeURIComponent(query.trim())}`}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-2.5 min-h-[44px] bg-[#FDF0E9]/60 hover:bg-[#FDF0E9] transition text-xs font-bold text-[#C8501F]"
            >
              <span>
                {lang === 'hi' ? `गाँव और पंचायत खोज में “${query.trim()}” खोलें` : `Search villages and panchayats for “${query.trim()}”`}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          )}

          {[...(first ? [...first.states, ...first.seats, ...first.leaders] : []), ...hits].map((h) => (
            <HitRow key={h.key} h={h} onOpen={close} />
          ))}

          {/* LGD Villages / Panchayats / ULBs */}
          {placeHits.slice(0, 5).map((pl) => {
            const targetUrl = pl.ac_slug
              ? seatPath(pl.ac_slug)
              : pl.pc_slug
                ? seatPath(pl.pc_slug)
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
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-[#FAF8F4] border border-[#E5DFD3] text-[#526176]">
                        {pl.place_type.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-xs text-[#526176] truncate">
                      {[pl.block_name, pl.district_name, pl.state_name].filter(Boolean).join(' · ')}
                      {pl.pincode ? ` · PIN ${pl.pincode}` : ''}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#0E7A57] shrink-0">
                  {pl.ac_name ? `${lang === 'hi' ? 'वि.स.:' : 'MLA:'} ${pl.ac_name}` : pl.pc_name ? `${lang === 'hi' ? 'लो.स.:' : 'MP:'} ${pl.pc_name}` : ''}
                </span>
              </Link>
            );
          })}

          {waiting && !hits.length && <div className="px-4 py-5 text-sm text-[#526176]">{lang === 'hi' ? 'खोज रहे हैं…' : 'Searching…'}</div>}

          {trimmed.length >= 2 && !waiting && !hits.length && !placeHits.length && !apiSearching && (
            <div className="px-4 py-5 space-y-3 text-sm text-[#526176]">
              {/^\d{3,6}$/.test(query.trim()) ? (
                <p>
                  {lang === 'hi'
                    ? 'पिनकोड से खोज गाँवों की पूरी सूची के साथ आएगी। अभी सीट या नेता का नाम लिखें।'
                    : 'Pincode search comes with the full village list. For now, type a seat or leader name.'}
                </p>
              ) : (
                <p>{lang === 'hi' ? 'इस नाम से कुछ नहीं मिला।' : 'Nothing found with that name.'}</p>
              )}
              {closest.length > 0 && (
                <div className="space-y-1">
                  <div className="font-bold text-[#13233A]">{lang === 'hi' ? 'क्या आप यह खोज रहे थे?' : 'Did you mean'}</div>
                  <div className="flex flex-wrap gap-2">
                    {closest.map((title) => (
                      <button
                        key={title}
                        type="button"
                        onClick={() => setQuery(title)}
                        className="min-h-[44px] px-3 rounded-xl border border-[#E5DFD3] bg-white font-semibold text-[#13233A] hover:border-[#C8501F]"
                      >
                        {title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="space-y-1">
                <div className="font-bold text-[#13233A]">{lang === 'hi' ? 'लोकप्रिय सीटें' : 'Popular seats'}</div>
                <div className="flex flex-wrap gap-2">
                  {firstHits().seats.map((h) => (
                    <Link
                      key={h.key}
                      to={h.to}
                      onClick={close}
                      className="inline-flex items-center min-h-[44px] px-3 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] font-semibold text-[#13233A] hover:border-[#C8501F]"
                    >
                      {h.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#FAF8F4] border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#526176]">
          <span>
            {counts &&
              (lang === 'hi'
                ? `${counts.seats.toLocaleString('en-IN')} सीटें · ${counts.mps} सांसद · ${counts.mlas.toLocaleString('en-IN')} विधायक`
                : `${counts.seats.toLocaleString('en-IN')} seats · ${counts.mps} MPs · ${counts.mlas.toLocaleString('en-IN')} MLAs`)}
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

  const liveOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://chunavplus.com';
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
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[#FAF8F4] text-[#526176]"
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
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] rounded-xl bg-[#F2EEE7] hover:bg-[#E5DFD3] text-xs font-bold text-[#13233A] transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#0E7A57]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? (lang === 'hi' ? 'कॉपी किया गया' : 'Copied') : lang === 'hi' ? 'संदेश कॉपी करें' : 'Copy Message'}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 min-h-[44px] rounded-xl bg-[#0E7A57] hover:bg-[#0B6346] text-xs font-bold text-white transition"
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
