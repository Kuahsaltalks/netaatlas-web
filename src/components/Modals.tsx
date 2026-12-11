import React, { useEffect, useMemo, useRef, useState } from 'react';
import { districtName } from '../data/localNamesHi';
import { marginLine } from '../data/localWords';
import { bestLocal, loadAllLocal, type LocalRow } from '../services/panchayat';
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
import { partyShort } from '../data/party';
import { stateName } from '../data/stateNamesHi';
import { hasHindi, hindiKey, matchesText } from '../lib/match';
import { loadHindiNames, type HindiNames } from '../services/hindiNames';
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
import { seatPath } from '../lib/words27';

const FEATURED_DEFAULT_SLUGS = [
  'ls-2024-uttar-pradesh-varanasi',
  'ls-2024-gujarat-gandhinagar',
  'ls-2024-bye-kerala-wayanad',
  'ls-2024-maharashtra-nagpur',
];


// Other common names people type (handoff C1).
const SEARCH_ALIASES: Record<string, string> = {
  banaras: 'varanasi',
  benares: 'varanasi',
  kashi: 'varanasi',
  allahabad: 'prayagraj',
  gurgaon: 'gurugram',
  bombay: 'mumbai',
  bangalore: 'bengaluru',
  calcutta: 'kolkata',
  madras: 'chennai',
  poona: 'pune',
};

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** Closest seat names by spelling, so a search never ends at a bare "nothing found". */
function closestTitles(query: string, seats: SeatIndexEntry[]): string[] {
  const q = query.trim().toLowerCase();
  if (q.length < 3 || /[^a-z\s.-]/.test(q)) return [];
  const seen = new Set<string>();
  const scored: [number, string][] = [];
  for (const s of seats) {
    const t = (s.titleEn || s.title).replace(/\s*\((SC|ST)\)\s*$/i, '');
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    const d = editDistance(q, k.slice(0, Math.max(q.length, Math.min(k.length, q.length + 2))));
    if (d <= Math.max(1, Math.floor(q.length / 3))) scored.push([d, t]);
  }
  return scored.sort((a, b) => a[0] - b[0]).slice(0, 5).map((x) => x[1]);
}

function levelShort(level: string, lang: string): string {
  if (lang !== 'hi') return level;
  return level === 'Lok Sabha' ? 'लोकसभा' : level === 'Assembly' ? 'विधानसभा' : level === 'Panchayat' ? 'पंचायत' : level;
}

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
  const [hiNames, setHiNames] = useState<HindiNames | null>(null);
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

  // Load the Hindi names the first time someone types in Hindi (on English pages too).
  const typedHindi = hasHindi(query);
  useEffect(() => {
    if (searchOpen && typedHindi && !hiNames) loadHindiNames('names').then(setHiNames);
  }, [searchOpen, typedHindi, hiNames]);

  // Sarpanch results of every panchayat, loaded once someone has typed three letters.
  const [localRows, setLocalRows] = useState<LocalRow[] | null>(null);
  const trimmed = query.trim();
  useEffect(() => {
    if (searchOpen && trimmed.length > 2 && !localRows) loadAllLocal().then(setLocalRows).catch(() => setLocalRows([]));
  }, [searchOpen, trimmed, localRows]);
  const sarpanchHits = useMemo(() => (localRows && trimmed.length > 2 && !/^\d+$/.test(trimmed) ? bestLocal(localRows, trimmed, 4) : []), [localRows, trimmed]);

  const { stateHits, seatHits, mpHits, mlaHits } = useMemo(() => {
    const rawQ = query.trim();
    const lowered = rawQ.toLowerCase();
    const q = SEARCH_ALIASES[lowered] || lowered;
    if (hasHindi(rawQ)) {
      // Hindi typing: state names, then seats and winners from the Hindi names file.
      const h = hindiKey(rawQ);
      const inPerson = (en: string) => hindiKey(hiNames?.people[en] || en).includes(h);
      const inSeat = (slug: string | null, t: string) => hindiKey((slug && hiNames?.seats[slug]) || t).includes(h);
      return {
        stateHits: statesList.filter((st) => hindiKey(stateName(st.state, 'hi')).includes(h)).slice(0, 4),
        seatHits: seatsIdx.filter((x) => x.level !== 'Panchayat' && inSeat(x.slug, x.title)).slice(0, 8),
        mpHits: mpsList.filter((m) => inPerson(m.name)).slice(0, 6),
        mlaHits: mlasList.filter((m) => inPerson(m.name)).slice(0, 6),
      };
    }
    if (!q) {
      const flagship = FEATURED_DEFAULT_SLUGS.map((slug) => seatsIdx.find((s) => s.slug === slug)).filter(
        Boolean,
      ) as SeatIndexEntry[];
      return {
        stateHits: statesList.filter((st) => ['uttar-pradesh', 'maharashtra', 'tamil-nadu', 'gujarat'].includes(st.stateSlug)),
        seatHits: flagship.length > 0 ? flagship : seatsIdx.slice(0, 4),
        mpHits: mpsList.slice(0, 3),
        mlaHits: [] as RealMLA[],
      };
    }
    return {
      stateHits: statesList.filter((st) => matchesText(q, [st.state, st.stateSlug.replace(/-/g, ' ')])).slice(0, 4),
      seatHits: seatsIdx
        .filter(
          (s) =>
            s.level !== 'Panchayat' && matchesText(q, [s.title, s.state, s.leader, s.party], s.searchEn),
        )
        .slice(0, 8),
      mpHits: mpsList
        .filter(
          (m) =>
            matchesText(q, [m.name, m.seat, m.state, m.party], m.searchEn),
        )
        .slice(0, 6),
      mlaHits: mlasList
        .filter(
          (m) =>
            matchesText(q, [m.name, m.seat, m.state, m.party], m.searchEn),
        )
        .slice(0, 6),
    };
  }, [query, seatsIdx, mpsList, mlasList, statesList, hiNames]);

  if (!searchOpen) return null;

  const placeHits = apiResults?.places || [];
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

  const popularSeats = FEATURED_DEFAULT_SLUGS.map((slug) => seatsIdx.find((x) => x.slug === slug)).filter(
    Boolean,
  ) as SeatIndexEntry[];
  const closest = closestTitles(query, seatsIdx);

  const hasAny =
    stateHits.length > 0 ||
    seatHits.length > 0 ||
    mpHits.length > 0 ||
    placeHits.length > 0 ||
    sarpanchHits.length > 0 ||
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

          {/* Local Sarpanch Results */}
          {sarpanchHits.map((lr) => (
            <Link
              key={lr.slug}
              to={seatPath(lr.slug)}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#13233A] truncate">{lr.gp}</div>
                  <div className="text-xs text-[#526176] truncate">
                    <strong>{lr.winner}</strong> · {marginLine(lr, lang)} · {districtName(lr.district, lang)} {lr.slug.split('-')[1]}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#C8501F] shrink-0">{lang === 'hi' ? 'सरपंच' : 'Sarpanch'}</span>
            </Link>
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
                  <div className="text-sm font-semibold text-[#13233A] truncate">{stateName(st.state, lang)}</div>
                  <div className="text-xs text-[#526176] truncate">
                    {st.lsSeats} {lang === 'hi' ? 'लोक सभा' : 'Lok Sabha'} · {st.vsSeats}{' '}
                    {lang === 'hi' ? 'विधान सभा' : 'Assembly'} · {st.totalRecords} {lang === 'hi' ? 'कुल सीटें' : 'total seats'}
                  </div>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#0E7A57] shrink-0">
                {lang === 'hi' ? 'राज्य केंद्र' : 'State Hub'}
              </span>
            </Link>
          ))}

          {seatHits.map((s) => (
            <Link
              key={s.slug}
              to={seatPath(s.slug)}
              onClick={() => setSearchOpen(false)}
              className="flex items-center justify-between px-4 py-3 hover:bg-[#FAF8F4] transition gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-[#FDF0E9] text-[#C8501F] flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#13233A] truncate">{s.title}</div>
                  <div className="text-xs text-[#526176] truncate">
                    {levelShort(s.level, lang)} {s.year} · {stateName(s.state, lang)} · {s.leader}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C8501F] shrink-0">
                <span>{partyShort(s.party, lang)}</span>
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
                  <div className="text-xs text-[#526176] truncate">
                    {m.seat} · {m.state}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] text-[#13233A] shrink-0">
                {lang === 'hi' ? 'सांसद' : 'Sansad MP'} · {partyShort(m.party, lang)}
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
                  <div className="text-xs text-[#526176] truncate">
                    {l.seat} · {l.state} ({l.year})
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] text-[#13233A] shrink-0">
                {lang === 'hi' ? 'विधायक' : 'MLA'} · {partyShort(l.party, lang)}
              </span>
            </Link>
          ))}

          {!hasAny && !apiSearching && (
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
                  {popularSeats.map((st) => (
                    <Link
                      key={st.slug}
                      to={seatPath(st.slug)}
                      onClick={() => setSearchOpen(false)}
                      className="inline-flex items-center min-h-[44px] px-3 rounded-xl border border-[#E5DFD3] bg-[#FAF8F4] font-semibold text-[#13233A] hover:border-[#C8501F]"
                    >
                      {st.title}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-[#FAF8F4] border-t border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#526176]">
          <span>
            {lang === 'hi'
              ? `${seatsIdx.length.toLocaleString('en-IN')} सीटें · ${mpsList.length} सांसद · ${mlasList.length.toLocaleString('en-IN')} विधायक`
              : `${seatsIdx.length.toLocaleString('en-IN')} seats · ${mpsList.length} MPs · ${mlasList.length.toLocaleString('en-IN')} MLAs`}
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
