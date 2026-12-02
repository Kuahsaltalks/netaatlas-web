import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DB_PATH = process.env.NETAATLAS_DB || path.join(ROOT_DIR, 'data', 'netaatlas.db');
const PORT = Number(process.env.API_PORT || 5180);

if (!fs.existsSync(DB_PATH)) {
  console.error(`Missing SQLite database at ${DB_PATH}. Run build_sqlite_db.py first.`);
  process.exit(1);
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function buildFtsQuery(raw) {
  const tokens = String(raw || '')
    .trim()
    .split(/[^a-zA-Z0-9]+/)
    .filter((t) => t.length >= 2);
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

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const u = new URL(req.url || '/', `http://localhost:${PORT}`);
  const p = u.pathname;

  try {
    // 1. Health / Index Counts
    if (req.method === 'GET' && p === '/api/health') {
      return sendJson(res, 200, {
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
      const q = (u.searchParams.get('q') || '').trim();
      const stateSlug = (u.searchParams.get('state') || '').trim();
      const limit = Math.min(40, Math.max(1, Number(u.searchParams.get('limit') || 12)));

      if (q.length < 2) {
        return sendJson(res, 200, { query: q, places: [], localResults: [], leaders: [] });
      }

      let places = [];
      if (/^\d{6}$/.test(q)) {
        places = stmtPlacesByPin.all(q, limit);
      } else {
        const fts = buildFtsQuery(q);
        if (fts) {
          places = stateSlug
            ? stmtPlacesFtsState.all(fts, stateSlug, limit)
            : stmtPlacesFts.all(fts, limit);
        }
      }

      const fts = buildFtsQuery(q);
      const localResults = fts ? stmtLocalFts.all(fts, 8) : [];
      const leaders = fts ? stmtLeadersFts.all(fts, 10) : [];

      return sendJson(res, 200, { query: q, places, localResults, leaders });
    }

    // 3. Local Sarpanch / Gram Panchayat Directory (/api/local/:stateSlug)
    if (req.method === 'GET' && p.startsWith('/api/local/')) {
      const stateSlug = decodeURIComponent(p.replace('/api/local/', '').trim());
      const district = (u.searchParams.get('district') || '').trim();
      const block = (u.searchParams.get('block') || '').trim();
      const category = (u.searchParams.get('category') || '').trim();
      const q = (u.searchParams.get('q') || '').trim();
      const page = Math.max(1, Number(u.searchParams.get('page') || 1));
      const limit = Math.min(100, Math.max(1, Number(u.searchParams.get('limit') || 24)));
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
        wheres.push('(panchayat LIKE ? OR winner_name LIKE ? OR block LIKE ? OR district LIKE ?)');
        const pat = `%${q}%`;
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

      return sendJson(res, 200, { stateSlug, total, page, limit, districts, blocks, rows });
    }

    // 4. Cascading Place Hierarchy (for District/Block -> GP/Village Lookup)
    if (req.method === 'GET' && p === '/api/places/browse') {
      const stateSlug = (u.searchParams.get('state') || 'rajasthan').trim();
      const district = (u.searchParams.get('district') || '').trim();
      const block = (u.searchParams.get('block') || '').trim();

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

      const places = district
        ? db
            .prepare(
              `SELECT id, place_type, lgd_code, name, state_name, state_slug, district_name,
                      block_name, gp_name, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug
               FROM places
               WHERE state_slug = ? AND district_name = ? ${block ? 'AND block_name = ?' : ''}
               ORDER BY CASE place_type WHEN 'ulb' THEN 0 WHEN 'gp' THEN 1 ELSE 2 END, name
               LIMIT 100`
            )
            .all(...(block ? [stateSlug, district, block] : [stateSlug, district]))
        : [];

      return sendJson(res, 200, { stateSlug, districts, blocks, places });
    }

    // 5. Follow Seat / Candidate Alerts Persistence
    if (p === '/api/alerts') {
      if (req.method === 'GET') {
        const rows = db
          .prepare('SELECT id, target_slug, target_label, channel, created_at FROM seat_alerts ORDER BY id DESC')
          .all();
        return sendJson(res, 200, { alerts: rows });
      }
      if (req.method === 'POST') {
        const body = await readBody(req);
        const slug = String(body.targetSlug || '').trim();
        const label = String(body.targetLabel || slug).trim();
        if (!slug) return sendJson(res, 400, { error: 'targetSlug required' });
        db.prepare(
          "INSERT OR IGNORE INTO seat_alerts (target_slug, target_label, channel, contact_hint) VALUES (?, ?, ?, ?)"
        ).run(slug, label, String(body.channel || 'web'), String(body.contactHint || ''));
        const rows = db
          .prepare('SELECT id, target_slug, target_label, channel, created_at FROM seat_alerts ORDER BY id DESC')
          .all();
        return sendJson(res, 200, { ok: true, alerts: rows });
      }
      if (req.method === 'DELETE') {
        const slug = (u.searchParams.get('targetSlug') || '').trim();
        if (slug) db.prepare('DELETE FROM seat_alerts WHERE target_slug = ?').run(slug);
        const rows = db
          .prepare('SELECT id, target_slug, target_label, channel, created_at FROM seat_alerts ORDER BY id DESC')
          .all();
        return sendJson(res, 200, { ok: true, alerts: rows });
      }
    }

    // 6. Report a Correction Persistence
    if (p === '/api/corrections') {
      if (req.method === 'GET') {
        const rows = db
          .prepare('SELECT id, page_slug, note, source_url, status, created_at FROM correction_reports ORDER BY id DESC LIMIT 50')
          .all();
        return sendJson(res, 200, { corrections: rows });
      }
      if (req.method === 'POST') {
        const body = await readBody(req);
        const pageSlug = String(body.pageSlug || '/').trim();
        const note = String(body.note || '').trim();
        const sourceUrl = String(body.sourceUrl || '').trim();
        if (note.length < 3) return sendJson(res, 400, { error: 'note required' });
        const info = db
          .prepare('INSERT INTO correction_reports (page_slug, note, source_url) VALUES (?, ?, ?)')
          .run(pageSlug, note, sourceUrl);
        return sendJson(res, 201, {
          ok: true,
          id: Number(info.lastInsertRowid),
          status: 'queued_for_review',
        });
      }
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('API Error:', err);
    return sendJson(res, 500, { error: String(err?.message || err) });
  }
});

server.listen(PORT, () => {
  console.log(`NetaAtlas API listening on http://localhost:${PORT} (DB: ${DB_PATH})`);
});
