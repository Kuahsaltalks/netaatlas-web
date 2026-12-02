export interface ApiPlace {
  id: number;
  place_type: 'village' | 'gp' | 'ulb';
  lgd_code: string;
  name: string;
  state_name: string;
  state_slug: string;
  district_name: string;
  block_name: string;
  gp_name: string;
  pincode: string;
  ac_name: string;
  ac_no: number | null;
  ac_slug: string | null;
  pc_name: string;
  pc_no: number | null;
  pc_slug: string | null;
}

export interface ApiLocalResult {
  id: number;
  state_name: string;
  state_slug: string;
  year: string;
  body_type: string;
  district: string;
  block: string;
  panchayat: string;
  category: string;
  winner_name: string;
  party: string;
  runner_up_name: string;
  winner_votes: number | null;
  runner_up_votes: number | null;
  margin: number | null;
  total_valid_votes: number | null;
  electors: number | null;
  turnout_pct: number | null;
  total_candidates: number | null;
  unopposed: number;
  source_url: string;
  source_name: string;
}

export interface ApiLeaderHit {
  id: string;
  house: string;
  name: string;
  seat_title: string;
  constituency_no: number;
  state_name: string;
  state_slug: string;
  party: string;
  party_color: string;
  votes: string | null;
  margin: string | null;
  turnout: string | null;
  declared_cases: number | null;
  has_serious_cases: number;
  seat_slug: string | null;
  year: string;
}

export interface UnifiedSearchResponse {
  query: string;
  places: ApiPlace[];
  localResults: ApiLocalResult[];
  leaders: ApiLeaderHit[];
}

export interface LocalBrowseResponse {
  stateSlug: string;
  total: number;
  page: number;
  limit: number;
  districts: string[];
  blocks: string[];
  rows: ApiLocalResult[];
}

export interface ApiHealth {
  ok: boolean;
  placesCount: number;
  localResultsCount: number;
  leadersCount: number;
  alertsCount: number;
  correctionsCount: number;
}

export async function apiHealth(): Promise<ApiHealth | null> {
  try {
    const r = await fetch('/api/health');
    if (!r.ok) return null;
    return (await r.json()) as ApiHealth;
  } catch {
    return null;
  }
}

export async function apiUnifiedSearch(
  q: string,
  state?: string,
  limit = 12
): Promise<UnifiedSearchResponse> {
  const params = new URLSearchParams({ q, limit: String(limit) });
  if (state) params.set('state', state);
  const r = await fetch(`/api/search?${params.toString()}`);
  if (!r.ok) throw new Error(`Search failed: ${r.status}`);
  return (await r.json()) as UnifiedSearchResponse;
}

export async function apiLocalDirectory(
  stateSlug: string,
  opts: { district?: string; block?: string; q?: string; category?: string; page?: number; limit?: number }
): Promise<LocalBrowseResponse> {
  const params = new URLSearchParams();
  if (opts.district) params.set('district', opts.district);
  if (opts.block) params.set('block', opts.block);
  if (opts.q) params.set('q', opts.q);
  if (opts.category) params.set('category', opts.category);
  if (opts.page) params.set('page', String(opts.page));
  if (opts.limit) params.set('limit', String(opts.limit));
  const r = await fetch(`/api/local/${encodeURIComponent(stateSlug)}?${params.toString()}`);
  if (!r.ok) throw new Error(`Local directory failed: ${r.status}`);
  return (await r.json()) as LocalBrowseResponse;
}

export async function apiBrowsePlaces(
  stateSlug: string,
  district?: string,
  block?: string
): Promise<{ districts: string[]; blocks: string[]; places: ApiPlace[] }> {
  const params = new URLSearchParams({ state: stateSlug });
  if (district) params.set('district', district);
  if (block) params.set('block', block);
  const r = await fetch(`/api/places/browse?${params.toString()}`);
  if (!r.ok) throw new Error(`Places browse failed: ${r.status}`);
  return await r.json();
}

export async function apiListAlerts(): Promise<string[]> {
  try {
    const r = await fetch('/api/alerts');
    if (!r.ok) return [];
    const data = await r.json();
    return (data.alerts || []).map((a: { target_slug: string }) => a.target_slug);
  } catch {
    return [];
  }
}

export async function apiToggleAlert(slug: string, label: string, add: boolean): Promise<void> {
  if (add) {
    await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetSlug: slug, targetLabel: label, channel: 'web' }),
    });
  } else {
    await fetch(`/api/alerts?targetSlug=${encodeURIComponent(slug)}`, { method: 'DELETE' });
  }
}

export async function apiSubmitCorrection(pageSlug: string, note: string, sourceUrl = ''): Promise<{ ok: boolean; id?: number }> {
  const r = await fetch('/api/corrections', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pageSlug, note, sourceUrl }),
  });
  if (!r.ok) throw new Error(`Submit failed: ${r.status}`);
  return await r.json();
}
