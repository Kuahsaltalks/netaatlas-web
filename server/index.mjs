import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = process.env.NETAATLAS_DB || path.join(ROOT_DIR, 'data', 'netaatlas.db');
const PORT = Number(process.env.API_PORT || 5180);
const HOST = process.env.API_HOST || '127.0.0.1';
const MAX_BODY_BYTES = 64 * 1024;

const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'http://localhost:5179,http://127.0.0.1:5179')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
);

if (!fs.existsSync(DB_PATH)) {
  console.error(`Missing SQLite database at ${DB_PATH}. Run build_sqlite_db.py first.`);
  process.exit(1);
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;');

// Simple sliding-window rate limiter per client IP for write routes (60 req/min)
const writeHits = new Map();
function allowWrite(req) {
  const ip = req.socket?.remoteAddress || 'local';
  const now = Date.now();
  const windowStart = now - 60_000;
  const arr = (writeHits.get(ip) || []).filter((t) => t > windowStart);
  if (arr.length >= 60) {
    writeHits.set(ip, arr);
    return false;
  }
  arr.push(now);
  writeHits.set(ip, arr);
  if (writeHits.size > 500) {
    for (const [k, v] of writeHits.entries()) {
      if (!v.length || v[v.length - 1] <= windowStart) writeHits.delete(k);
    }
  }
  return true;
}

function corsHeaders(req) {
  const origin = req.headers.origin;
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers.Vary = 'Origin';
  }
  return headers;
}

function sendJson(req, res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...corsHeaders(req),
  });
  res.end(body);
}

function parseIntBounded(raw, def, min, max) {
  if (raw === null || raw === undefined || raw === '') return def;
  if (!/^-?\d+$/.test(String(raw).trim())) return def;
  const n = Number.parseInt(String(raw).trim(), 10);
  if (!Number.isSafeInteger(n)) return def;
  return Math.min(max, Math.max(min, n));
}

function escapeLike(str) {
  return String(str).replace(/[\\%_]/g, '\\$&');
}

function isPrivateOrLocalHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h === '[::1]') return true;
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function sanitizeSourceUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > 500) return { ok: false, value: '' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return { ok: false, value: '' };
    if (parsed.username || parsed.password) return { ok: false, value: '' };
    if (isPrivateOrLocalHost(parsed.hostname)) return { ok: false, value: '' };
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, value: '' };
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const ct = String(req.headers['content-type'] || '').toLowerCase();
    if (!ct.includes('application/json')) {
      const err = new Error('Content-Type must be application/json');
      err.statusCode = 415;
      return reject(err);
    }
    const chunks = [];
    let byteLen = 0;
    let settled = false;

    const cleanup = () => {
      req.removeListener('data', onData);
      req.removeListener('end', onEnd);
      req.removeListener('error', onErr);
    };

    const fail = (msg, statusCode) => {
      if (settled) return;
      settled = true;
      cleanup();
      const err = new Error(msg);
      err.statusCode = statusCode;
      reject(err);
    };

    const onData = (chunk) => {
      byteLen += chunk.length;
      if (byteLen > MAX_BODY_BYTES) {
        req.destroy();
        return fail('Request payload too large', 413);
      }
      chunks.push(chunk);
    };

    const onEnd = () => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        const parsed = text ? JSON.parse(text) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          const err = new Error('JSON body must be an object');
          err.statusCode = 400;
          return reject(err);
        }
        resolve(parsed);
      } catch {
        const err = new Error('Malformed JSON payload');
        err.statusCode = 400;
        reject(err);
      }
    };

    const onErr = () => fail('Request stream error', 400);

    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onErr);
  });
}

function buildFtsQuery(raw) {
  const capped = String(raw || '').trim().slice(0, 100);
  const tokens = capped
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= 2)
    .slice(0, 8);
  if (!tokens.length) return null;
  return tokens.map((t) => `"${t}"*`).join(' AND ');
}

const stmtHealthPlaces = db.prepare('SELECT COUNT(*) as c FROM places');
const stmtHealthLocal = db.prepare('SELECT COUNT(*) as c FROM local_results');
const stmtHealthLeaders = db.prepare('SELECT COUNT(*) as c FROM leaders');
const stmtHealthAlerts = db.prepare('SELECT COUNT(*) as c FROM seat_alerts');
const stmtHealthCorrections = db.prepare('SELECT COUNT(*) as c FROM correction_reports');

const stmtPlacesByPin = db.prepare(`
  SELECT id, place_type, lgd_code, name, state_name, state_slug, district_name,
         block_name, gp_name, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug
  FROM places WHERE pincode = ? LIMIT ?
`);

const stmtPlacesByPinState = db.prepare(`
  SELECT id, place_type, lgd_code, name, state_name, state_slug, district_name,
         block_name, gp_name, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug
  FROM places WHERE pincode = ? AND state_slug = ? LIMIT ?
`);

const stmtPlacesFts = db.prepare(`
  SELECT p.id, p.place_type, p.lgd_code, p.name, p.state_name, p.state_slug, p.district_name,
         p.block_name, p.gp_name, p.pincode, p.ac_name, p.ac_no, p.ac_slug, p.pc_name, p.pc_no, p.pc_slug
  FROM places_fts f
  JOIN places p ON p.id = f.rowid
  WHERE places_fts MATCH ?
  ORDER BY bm25(places_fts), CASE p.place_type WHEN 'ulb' THEN 0 WHEN 'gp' THEN 1 ELSE 2 END
  LIMIT ?
`);

const stmtPlacesFtsState = db.prepare(`
  SELECT p.id, p.place_type, p.lgd_code, p.name, p.state_name, p.state_slug, p.district_name,
         p.block_name, p.gp_name, p.pincode, p.ac_name, p.ac_no, p.ac_slug, p.pc_name, p.pc_no, p.pc_slug
  FROM places_fts f
  JOIN places p ON p.id = f.rowid
  WHERE places_fts MATCH ? AND p.state_slug = ?
  ORDER BY bm25(places_fts), CASE p.place_type WHEN 'ulb' THEN 0 WHEN 'gp' THEN 1 ELSE 2 END
  LIMIT ?
`);

const stmtLocalFts = db.prepare(`
  SELECT l.id, l.state_name, l.state_slug, l.year, l.body_type, l.district, l.block, l.panchayat,
         l.category, l.winner_name, l.party, l.runner_up_name, l.winner_votes, l.runner_up_votes,
         l.margin, l.total_valid_votes, l.electors, l.turnout_pct, l.total_candidates, l.unopposed,
         l.source_url, l.source_name
  FROM local_results_fts f
  JOIN local_results l ON l.id = f.rowid
  WHERE local_results_fts MATCH ?
  ORDER BY bm25(local_results_fts)
  LIMIT ?
`);

const stmtLocalFtsState = db.prepare(`
  SELECT l.id, l.state_name, l.state_slug, l.year, l.body_type, l.district, l.block, l.panchayat,
         l.category, l.winner_name, l.party, l.runner_up_name, l.winner_votes, l.runner_up_votes,
         l.margin, l.total_valid_votes, l.electors, l.turnout_pct, l.total_candidates, l.unopposed,
         l.source_url, l.source_name
  FROM local_results_fts f
  JOIN local_results l ON l.id = f.rowid
  WHERE local_results_fts MATCH ? AND l.state_slug = ?
  ORDER BY bm25(local_results_fts)
  LIMIT ?
`);

const stmtLeadersFts = db.prepare(`
  SELECT l.id, l.house, l.name, l.seat_title, l.constituency_no, l.state_name, l.state_slug,
         l.party, l.party_color, l.votes, l.margin, l.turnout, l.declared_cases,
         l.has_serious_cases, l.seat_slug, l.year
  FROM leaders_fts f
  JOIN leaders l ON l.rowid = f.rowid
  WHERE leaders_fts MATCH ?
  ORDER BY bm25(leaders_fts), CASE l.house WHEN 'Lok Sabha' THEN 0 ELSE 1 END
  LIMIT ?
`);

const stmtLeadersFtsState = db.prepare(`
  SELECT l.id, l.house, l.name, l.seat_title, l.constituency_no, l.state_name, l.state_slug,
         l.party, l.party_color, l.votes, l.margin, l.turnout, l.declared_cases,
         l.has_serious_cases, l.seat_slug, l.year
  FROM leaders_fts f
  JOIN leaders l ON l.rowid = f.rowid
  WHERE leaders_fts MATCH ? AND l.state_slug = ?
  ORDER BY bm25(leaders_fts), CASE l.house WHEN 'Lok Sabha' THEN 0 ELSE 1 END
  LIMIT ?
`);

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders(req));
    return res.end();
  }

  let u;
  try {
    u = new URL(req.url || '/', `http://localhost:${PORT}`);
  } catch {
    return sendJson(req, res, 400, { error: 'Invalid request URL' });
  }
  const p = u.pathname;

  try {
    // 1. Health / Index Counts
    if (req.method === 'GET' && p === '/api/health') {
      return sendJson(req, res, 200, {
        ok: true,
        placesCount: stmtHealthPlaces.get().c,
        localResultsCount: stmtHealthLocal.get().c,
        leadersCount: stmtHealthLeaders.get().c,
        alertsCount: stmtHealthAlerts.get().c,
        correctionsCount: stmtHealthCorrections.get().c,
      });
    }

    // 2. Unified Village + Panchayat + ULB + Sarpanch + MP/MLA FTS5 Search
    if (req.method === 'GET' && p === '/api/search') {
      const q = (u.searchParams.get('q') || '').trim().slice(0, 100);
      const stateSlug = (u.searchParams.get('state') || '').trim().slice(0, 80);
      const limit = parseIntBounded(u.searchParams.get('limit'), 12, 1, 40);

      if (q.length < 2) {
        return sendJson(req, res, 200, { query: q, places: [], localResults: [], leaders: [] });
      }

      const isPincode = /^\d{6}$/.test(q);
      let places = [];
      let localResults = [];
      let leaders = [];

      if (isPincode) {
        places = stateSlug
          ? stmtPlacesByPinState.all(q, stateSlug, limit)
          : stmtPlacesByPin.all(q, limit);
      } else {
        const fts = buildFtsQuery(q);
        if (fts) {
          places = stateSlug
            ? stmtPlacesFtsState.all(fts, stateSlug, limit)
            : stmtPlacesFts.all(fts, limit);
          localResults = stateSlug
            ? stmtLocalFtsState.all(fts, stateSlug, 8)
            : stmtLocalFts.all(fts, 8);
          leaders = stateSlug
            ? stmtLeadersFtsState.all(fts, stateSlug, 10)
            : stmtLeadersFts.all(fts, 10);
        }
      }

      return sendJson(req, res, 200, { query: q, places, localResults, leaders });
    }

    // 3. Local Sarpanch / Gram Panchayat Directory (/api/local/:stateSlug)
    if (req.method === 'GET' && p.startsWith('/api/local/')) {
      let stateSlug;
      try {
        stateSlug = decodeURIComponent(p.replace('/api/local/', '').trim()).slice(0, 80);
      } catch {
        return sendJson(req, res, 400, { error: 'Invalid state parameter' });
      }
      if (!stateSlug) return sendJson(req, res, 400, { error: 'State slug required' });

      const district = (u.searchParams.get('district') || '').trim().slice(0, 100);
      const block = (u.searchParams.get('block') || '').trim().slice(0, 100);
      const category = (u.searchParams.get('category') || '').trim().slice(0, 60);
      const q = (u.searchParams.get('q') || '').trim().slice(0, 100);
      const page = parseIntBounded(u.searchParams.get('page'), 1, 1, 1000);
      const limit = parseIntBounded(u.searchParams.get('limit'), 24, 1, 100);
      const offset = (page - 1) * limit;

      const districts = db
        .prepare('SELECT DISTINCT district FROM local_results WHERE state_slug = ? ORDER BY district')
        .all(stateSlug)
        .map((r) => r.district);

      const blocks = district
        ? db
            .prepare('SELECT DISTINCT block FROM local_results WHERE state_slug = ? AND district = ? ORDER BY block')
            .all(stateSlug, district)
            .map((r) => r.block)
        : [];

      const wheres = ['state_slug = ?'];
      const params = [stateSlug];
      if (district) {
        wheres.push('district = ?');
        params.push(district);
      }
      if (block) {
        wheres.push('block = ?');
        params.push(block);
      }
      if (category) {
        wheres.push('category = ?');
        params.push(category);
      }
      if (q.length >= 2) {
        const pat = `%${escapeLike(q)}%`;
        wheres.push(
          "(panchayat LIKE ? ESCAPE '\\' OR winner_name LIKE ? ESCAPE '\\' OR block LIKE ? ESCAPE '\\' OR district LIKE ? ESCAPE '\\')"
        );
        params.push(pat, pat, pat, pat);
      }

      const whereSql = wheres.join(' AND ');
      const total = db.prepare(`SELECT COUNT(*) as c FROM local_results WHERE ${whereSql}`).get(...params).c;
      const rows = db
        .prepare(
          `SELECT id, state_name, state_slug, year, body_type, district, block, panchayat,
                  category, winner_name, party, runner_up_name, winner_votes, runner_up_votes,
                  margin, total_valid_votes, electors, turnout_pct, total_candidates, unopposed,
                  source_url, source_name
           FROM local_results
           WHERE ${whereSql}
           ORDER BY district, block, panchayat
           LIMIT ? OFFSET ?`
        )
        .all(...params, limit, offset);

      return sendJson(req, res, 200, { stateSlug, total, page, limit, districts, blocks, rows });
    }

    // 4. Cascading Place Hierarchy (for District/Block -> GP/Village Lookup)
    if (req.method === 'GET' && p === '/api/places/browse') {
      const stateSlug = (u.searchParams.get('state') || 'rajasthan').trim().slice(0, 80);
      const district = (u.searchParams.get('district') || '').trim().slice(0, 100);
      const block = (u.searchParams.get('block') || '').trim().slice(0, 100);

      const districts = db
        .prepare("SELECT DISTINCT district_name FROM places WHERE state_slug = ? AND district_name != '' ORDER BY district_name")
        .all(stateSlug)
        .map((r) => r.district_name);

      const blocks = district
        ? db
            .prepare("SELECT DISTINCT block_name FROM places WHERE state_slug = ? AND district_name = ? AND block_name != '' ORDER BY block_name")
            .all(stateSlug, district)
            .map((r) => r.block_name)
        : [];

      let places = [];
      let totalInSelection = 0;
      if (district) {
        const whereSql = block
          ? 'state_slug = ? AND district_name = ? AND block_name = ?'
          : 'state_slug = ? AND district_name = ?';
        const args = block ? [stateSlug, district, block] : [stateSlug, district];
        totalInSelection = db.prepare(`SELECT COUNT(*) as c FROM places WHERE ${whereSql}`).get(...args).c;
        places = db
          .prepare(
            `SELECT id, place_type, lgd_code, name, state_name, state_slug, district_name,
                    block_name, gp_name, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug
             FROM places
             WHERE ${whereSql}
             ORDER BY CASE place_type WHEN 'ulb' THEN 0 WHEN 'gp' THEN 1 ELSE 2 END, name
             LIMIT 100`
          )
          .all(...args);
      }

      return sendJson(req, res, 200, { stateSlug, districts, blocks, totalInSelection, places });
    }

    // 5. Follow Seat / Candidate Alerts Persistence
    if (p === '/api/alerts') {
      if (req.method === 'GET') {
        const rows = db
          .prepare('SELECT id, target_slug, target_label, channel, created_at FROM seat_alerts ORDER BY id DESC LIMIT 100')
          .all();
        return sendJson(req, res, 200, { alerts: rows });
      }
      if (req.method === 'POST') {
        if (!allowWrite(req)) return sendJson(req, res, 429, { error: 'Too many requests' });
        const body = await readJsonBody(req);
        const slug = String(body.targetSlug || '').trim().slice(0, 120);
        const label = String(body.targetLabel || slug).trim().slice(0, 160);
        const channel = String(body.channel || 'web').trim().slice(0, 20);
        if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
          return sendJson(req, res, 400, { error: 'Valid targetSlug is required' });
        }
        db.prepare(
          'INSERT OR IGNORE INTO seat_alerts (target_slug, target_label, channel, contact_hint) VALUES (?, ?, ?, ?)'
        ).run(slug, label, channel || 'web', '');
        const rows = db
          .prepare('SELECT id, target_slug, target_label, channel, created_at FROM seat_alerts ORDER BY id DESC LIMIT 100')
          .all();
        return sendJson(req, res, 200, { ok: true, alerts: rows });
      }
      if (req.method === 'DELETE') {
        if (!allowWrite(req)) return sendJson(req, res, 429, { error: 'Too many requests' });
        const slug = (u.searchParams.get('targetSlug') || '').trim().slice(0, 120);
        if (slug) db.prepare('DELETE FROM seat_alerts WHERE target_slug = ?').run(slug);
        const rows = db
          .prepare('SELECT id, target_slug, target_label, channel, created_at FROM seat_alerts ORDER BY id DESC LIMIT 100')
          .all();
        return sendJson(req, res, 200, { ok: true, alerts: rows });
      }
    }

    // 6. Report a Correction Persistence (write-only public endpoint; moderation reads stay internal)
    if (p === '/api/corrections') {
      if (req.method === 'POST') {
        if (!allowWrite(req)) return sendJson(req, res, 429, { error: 'Too many requests' });
        const body = await readJsonBody(req);
        const pageSlug = String(body.pageSlug || '/').trim().slice(0, 180);
        const note = String(body.note || '').trim().slice(0, 2000);
        const urlCheck = sanitizeSourceUrl(body.sourceUrl);
        if (note.length < 3) return sendJson(req, res, 400, { error: 'Correction description must be at least 3 characters' });
        if (!urlCheck.ok) return sendJson(req, res, 400, { error: 'Source URL must be a valid public http(s) URL' });

        const info = db
          .prepare('INSERT INTO correction_reports (page_slug, note, source_url) VALUES (?, ?, ?)')
          .run(pageSlug, note, urlCheck.value);
        return sendJson(req, res, 201, {
          ok: true,
          id: Number(info.lastInsertRowid),
          status: 'queued_for_review',
        });
      }
    }

    return sendJson(req, res, 404, { error: 'Not found' });
  } catch (err) {
    const code = Number(err?.statusCode) || 500;
    if (code >= 400 && code < 500) {
      return sendJson(req, res, code, { error: err.message || 'Bad request' });
    }
    console.error('API Error:', err);
    return sendJson(req, res, 500, { error: 'Internal server error' });
  }
});

server.requestTimeout = 10_000;
server.headersTimeout = 10_000;

function shutdown() {
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
    db.close();
  } catch {
    // Ignore close errors
  }
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

server.listen(PORT, HOST, () => {
  console.log(`NetaAtlas API listening on http://${HOST}:${PORT}`);
});
