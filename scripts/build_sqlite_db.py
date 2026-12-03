#!/usr/bin/env python3
"""
NetaAtlas SQLite FTS5 Database Builder (for Local API & Cloudflare D1 Export)

Builds data/netaatlas.db containing:
  - places + places_fts: ~940,000 official LGD Villages, Gram Panchayats, and ULBs
    mapped to Pincodes, District, Block, Assembly Seat (ac_slug + ECI ac_no), and Lok Sabha Seat (pc_slug + ECI pc_no)
  - local_results + local_results_fts: 23,450 SEC Sarpanch winners (Rajasthan 11,432 + Telangana 12,018)
  - leaders + leaders_fts: 4,662 MPs & MLAs across Lok Sabha & 31 State Assemblies
  - seat_alerts + correction_reports: preserved cleanly across rebuilds (never silently wiped)

Run with DuckDB venv:
  /tmp/na_venv/bin/python scripts/build_sqlite_db.py
"""

from __future__ import annotations

import csv
import difflib
import gzip
import json
import os
import re
import shutil
import sqlite3
from collections import defaultdict
from urllib.parse import urlparse
import duckdb

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA_PATH = os.path.join(BASE_DIR, 'migrations', '0001_schema.sql')
PUBLIC_DATA = os.path.join(BASE_DIR, 'public', 'data')
DB_DIR = os.path.join(BASE_DIR, 'data')
DB_PATH = os.path.join(DB_DIR, 'netaatlas.db')
TMP_DB_PATH = os.path.join(DB_DIR, 'netaatlas.db.tmp')

RAW_DIR = '/tmp/netaatlas_raw'
LGD_DIR = os.path.join(RAW_DIR, 'lgd')

STATE_DISPLAY_ALIASES = {
    'nct of delhi': 'Delhi',
    'andaman and nicobar islands': 'Andaman and Nicobar Islands',
    'andaman & nicobar islands': 'Andaman and Nicobar Islands',
    'dadra and nagar haveli and daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
    'the dadra and nagar haveli and daman and diu': 'Dadra and Nagar Haveli and Daman and Diu',
    'jammu and kashmir': 'Jammu and Kashmir',
    'jammu & kashmir': 'Jammu and Kashmir',
}

# LGD historical/spelling names -> ECI normalized names
SEAT_ALIASES = {
    'pataliputra': 'patliputra',
    'narasaraopet': 'narsaraopet',
    'kurnool': 'kurnoolu',
    'anantapur': 'ananthapur',
    'tirupati': 'thirupathi',
    'hardwar': 'haridwar',
    'hatkanangle': 'hatkanangale',
    'bahraich': 'baharaich',
    'dadraandnagarhaveli': 'dadarandnagarhaveli',
    'fatehpursikari': 'fatehpursikri',
    'autonomousdistrict': 'diphu',
    'mangaldoi': 'darrangudalguri',
    'gauhati': 'guwahati',
    'palamau': 'palamu',
    'tumakuru': 'tumkur',
    'shivamogga': 'shimoga',
    'bengalururural': 'bangalorerural',
    'bengalurunorth': 'bangalorenorth',
    'bengalurucentral': 'bangalorecentral',
    'bengalurusouth': 'bangaloresouth',
    'udupichikkamagaluru': 'udupichikmagalur',
    'mysuru': 'mysore',
    'kalaburagi': 'gulbarga',
    'vijayapura': 'bijapur',
    'belagavi': 'belgaum',
    'ballari': 'bellary',
    'mahabubnagar': 'mahbubnagar',
    'baithalangso': 'amri',
    'jhagadia': 'jhagadiya',
    'murtijapur': 'murtizapur',
    'chattarpur': 'chhatarpur',
    'bansdeeh': 'bansdih',
}


def sanitize_http_url(url: str | None, require_pdf: bool = False) -> str:
    s = (url or '').strip()
    if not s or len(s) > 500:
        return ''
    try:
        parsed = urlparse(s)
        if parsed.scheme not in ('https', 'http') or not parsed.netloc or parsed.username or parsed.password:
            return ''
        if require_pdf and (parsed.path.rstrip('/').endswith('/Nominations') or not parsed.path.lower().endswith('.pdf')):
            return ''
        return s
    except Exception:
        return ''


def clean_state_display(s: str) -> str:
    raw = (s or '').replace('_', ' ').replace('\xa0', ' ').strip()
    low = re.sub(r'\s+', ' ', raw.lower())
    if low in STATE_DISPLAY_ALIASES:
        return STATE_DISPLAY_ALIASES[low]
    return ' '.join(w.capitalize() for w in raw.split())


def slugify(text: str) -> str:
    s = (text or '').lower().replace('&', 'and')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def norm_state(s: str) -> str:
    st = clean_state_display(s).lower()
    return re.sub(r'[^a-z0-9]', '', st)


def norm_seat(s: str) -> str:
    low = (s or '').replace('\xa0', ' ').strip().lower().replace('&', 'and')
    low = re.sub(r'\s*\((sc|st|gen|bl)\)\s*', '', low)
    low = re.sub(r'[^a-z0-9]', '', low)
    return SEAT_ALIASES.get(low, low)


def clean_label(s: str | None) -> str:
    if not s:
        return ''
    val = re.sub(r'\s+', ' ', str(s).replace('\xa0', ' ').strip())
    if val.lower() in ('nan', 'none', 'null', 'n/a'):
        return ''
    return val


def title_case(s: str | None) -> str:
    c = clean_label(s)
    if not c:
        return ''
    return ' '.join(w.capitalize() for w in c.split())


def to_int(v) -> int | None:
    if v is None or v == '':
        return None
    try:
        return int(round(float(str(v).replace(',', '').strip())))
    except Exception:
        return None


def to_float(v) -> float | None:
    if v is None or v == '':
        return None
    try:
        return round(float(str(v).replace(',', '').strip()), 2)
    except Exception:
        return None


def main():
    os.makedirs(DB_DIR, exist_ok=True)
    if os.path.exists(TMP_DB_PATH):
        os.remove(TMP_DB_PATH)

    # Preserve user rows safely (do NOT silently swallow lock errors)
    saved_alerts = []
    saved_corrections = []
    if os.path.exists(DB_PATH):
        old_con = sqlite3.connect(DB_PATH, timeout=15)
        old_con.execute('PRAGMA busy_timeout = 10000')
        saved_alerts = old_con.execute('SELECT id, target_slug, target_label, channel, contact_hint, created_at FROM seat_alerts').fetchall()
        saved_corrections = old_con.execute('SELECT id, page_slug, note, source_url, status, created_at FROM correction_reports').fetchall()
        old_con.close()

    # Build seat lookup tables from collector output (both slug and real ECI constituencyNo)
    with open(os.path.join(PUBLIC_DATA, 'seats_index.json'), encoding='utf-8') as f:
        seats_index = json.load(f)

    # Sort so regular latest non-bye elections win for primary seat matching
    sorted_idx = sorted(
        seats_index,
        key=lambda x: (1 if '-bye-' in x['slug'] else 0, -(int(x.get('year') or 0))),
    )
    seats_by_name = defaultdict(list)  # (st_n, lvl, se_n) -> [(cno, slug), ...]
    seat_by_no = {}  # (st_n, lvl, cno) -> (title, slug)
    seats_by_state_lvl = defaultdict(list)  # (st_n, lvl) -> [(se_n, cno, slug), ...]

    for s in sorted_idx:
        lvl = s['level']
        if lvl not in ('Lok Sabha', 'Assembly'):
            continue
        if '-bye-' in s['slug']:
            continue
        st_n = norm_state(s['state'])
        se_n = norm_seat(s['title'])
        cno = int(s.get('no') or 0)
        entry = (cno, s['slug'], s['title'])
        if not any(e[1] == s['slug'] for e in seats_by_name[(st_n, lvl, se_n)]):
            seats_by_name[(st_n, lvl, se_n)].append(entry)
        if cno:
            seat_by_no.setdefault((st_n, lvl, cno), entry)
        seats_by_state_lvl[(st_n, lvl)].append((se_n, cno, s['slug'], s['title']))

    def resolve_seat(state_name: str, level: str, c_name: str | None, c_no: int | None) -> tuple[str | None, int | None]:
        st_n = norm_state(state_name)
        name_clean = clean_label(c_name)
        if name_clean:
            se_n = norm_seat(name_clean)
            hits = seats_by_name.get((st_n, level, se_n), [])
            if len(hits) == 1:
                return hits[0][1], hits[0][0] or c_no
            if len(hits) > 1 and c_no:
                for hcno, hslug, _ in hits:
                    if hcno == int(c_no):
                        return hslug, hcno
                return hits[0][1], hits[0][0] or c_no

            # High-threshold fuzzy match (0.85+) within exact state & house avoids substring false positives like Fatehpur/Fatehpur Sikri
            best_score = 0.0
            best_hit = None
            for cand_se_n, hcno, hslug, _ in seats_by_state_lvl.get((st_n, level), []):
                if se_n and cand_se_n and se_n[0] != cand_se_n[0]:
                    continue
                ratio = difflib.SequenceMatcher(None, se_n, cand_se_n).ratio()
                if ratio > best_score:
                    best_score = ratio
                    best_hit = (hslug, hcno)
            if best_score >= 0.85 and best_hit:
                return best_hit[0], best_hit[1] or c_no

        if c_no and not name_clean:
            hit = seat_by_no.get((st_n, level, int(c_no)))
            if hit:
                return hit[1], hit[0]
        return None, c_no

    sql = sqlite3.connect(TMP_DB_PATH)
    sql.executescript('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;')
    with open(SCHEMA_PATH, encoding='utf-8') as f:
        sql.executescript(f.read())

    ddb = duckdb.connect()

    # 1. Insert LGD Villages (~677k) deterministically ordered BEFORE ANY_VALUE
    print('Joining and inserting LGD Villages...')
    village_query = f"""
    WITH gp AS (
      SELECT village_code,
             FIRST(local_body_code ORDER BY local_body_code) AS gp_code,
             FIRST(local_body_name ORDER BY local_body_code) AS gp_name
      FROM '{LGD_DIR}/gp_mapping.parquet'
      GROUP BY 1
    ),
    cm AS (
      SELECT village_code,
             FIRST(block_name ORDER BY constituency_code) AS block_name,
             FIRST(assembly_constituency_name ORDER BY constituency_code) AS ac_name,
             TRY_CAST(FIRST(assembly_constituency_eci_code ORDER BY constituency_code) AS INTEGER) AS ac_no,
             FIRST(parliament_constituency_name ORDER BY constituency_code) AS pc_name,
             TRY_CAST(FIRST(parliament_constituency_eci_code ORDER BY constituency_code) AS INTEGER) AS pc_no
      FROM '{LGD_DIR}/constituencies_mapping_pri.parquet'
      GROUP BY 1
    ),
    pv AS (
      SELECT village_code, FIRST(pincode ORDER BY pincode) AS pincode
      FROM '{LGD_DIR}/pincode_villages.parquet'
      GROUP BY 1
    )
    SELECT v.village_code,
           v.village_name,
           NULLIF(TRIM(v.village_name_local), '') AS local_name,
           v.state_code,
           v.state_name,
           v.district_name,
           COALESCE(NULLIF(TRIM(cm.block_name), ''), NULLIF(TRIM(v.subdistrict_name), '')) AS block_name,
           gp.gp_name,
           gp.gp_code,
           pv.pincode,
           cm.ac_name,
           cm.ac_no,
           cm.pc_name,
           cm.pc_no
    FROM '{LGD_DIR}/villages.parquet' v
    LEFT JOIN gp ON v.village_code = gp.village_code
    LEFT JOIN cm ON v.village_code = cm.village_code
    LEFT JOIN pv ON v.village_code = pv.village_code
    """
    cur_v = ddb.execute(village_query)
    batch = []
    v_count = 0
    while True:
        rows = cur_v.fetchmany(25000)
        if not rows:
            break
        for r in rows:
            v_code, v_name, local_nm, st_code, st_name, dist, blk, gp_nm, gp_code, pin, ac_nm, ac_no, pc_nm, pc_no = r
            st_clean = clean_state_display(st_name)
            st_slug = slugify(st_clean)
            ac_clean = title_case(ac_nm)
            pc_clean = title_case(pc_nm)
            ac_slug, eci_ac_no = resolve_seat(st_clean, 'Assembly', ac_clean, ac_no)
            pc_slug, eci_pc_no = resolve_seat(st_clean, 'Lok Sabha', pc_clean, pc_no)
            batch.append((
                'village', str(v_code), clean_label(v_name) or str(v_code), clean_label(local_nm) or None,
                str(st_code or ''), st_clean, st_slug, clean_label(dist), clean_label(blk),
                clean_label(gp_nm), str(gp_code or ''), clean_label(pin),
                ac_clean, eci_ac_no if ac_slug else None, ac_slug,
                pc_clean, eci_pc_no if pc_slug else None, pc_slug,
            ))
        sql.executemany(
            """INSERT INTO places (place_type, lgd_code, name, local_name, state_code, state_name, state_slug,
               district_name, block_name, gp_name, gp_lgd_code, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            batch,
        )
        v_count += len(batch)
        batch.clear()
    print(f'Inserted {v_count} LGD villages.')

    # 2. Insert LGD Gram Panchayats (~258k)
    print('Joining and inserting LGD Gram Panchayats...')
    gp_query = f"""
    WITH cm_lb AS (
      SELECT local_body_code,
             FIRST(district_name ORDER BY constituency_code) AS district_name,
             FIRST(block_name ORDER BY constituency_code) AS block_name,
             FIRST(assembly_constituency_name ORDER BY constituency_code) AS ac_name,
             TRY_CAST(FIRST(assembly_constituency_eci_code ORDER BY constituency_code) AS INTEGER) AS ac_no,
             FIRST(parliament_constituency_name ORDER BY constituency_code) AS pc_name,
             TRY_CAST(FIRST(parliament_constituency_eci_code ORDER BY constituency_code) AS INTEGER) AS pc_no
      FROM '{LGD_DIR}/constituencies_mapping_pri.parquet'
      GROUP BY 1
    )
    SELECT p.local_body_code,
           p.local_body_name,
           NULLIF(TRIM(p.local_body_name_local), ''),
           p.state_code,
           p.state_name,
           cm_lb.district_name,
           cm_lb.block_name,
           cm_lb.ac_name,
           cm_lb.ac_no,
           cm_lb.pc_name,
           cm_lb.pc_no
    FROM '{LGD_DIR}/pri_local_bodies.parquet' p
    LEFT JOIN cm_lb ON p.local_body_code = cm_lb.local_body_code
    WHERE LOWER(p.local_body_type_name) LIKE '%gram%'
       OR LOWER(p.local_body_type_name) LIKE '%village%'
       OR LOWER(p.local_body_type_name) LIKE '%halqa%'
       OR LOWER(p.local_body_type_name) LIKE '%gaon%'
    """
    cur_gp = ddb.execute(gp_query)
    gp_count = 0
    while True:
        rows = cur_gp.fetchmany(25000)
        if not rows:
            break
        for r in rows:
            lb_code, lb_name, local_nm, st_code, st_name, dist, blk, ac_nm, ac_no, pc_nm, pc_no = r
            st_clean = clean_state_display(st_name)
            st_slug = slugify(st_clean)
            ac_clean = title_case(ac_nm)
            pc_clean = title_case(pc_nm)
            ac_slug, eci_ac_no = resolve_seat(st_clean, 'Assembly', ac_clean, ac_no)
            pc_slug, eci_pc_no = resolve_seat(st_clean, 'Lok Sabha', pc_clean, pc_no)
            lb_clean = clean_label(lb_name) or f'GP-{lb_code}'
            batch.append((
                'gp', str(lb_code), lb_clean, clean_label(local_nm) or None,
                str(st_code or ''), st_clean, st_slug, clean_label(dist), clean_label(blk),
                lb_clean, str(lb_code), '',
                ac_clean, eci_ac_no if ac_slug else None, ac_slug,
                pc_clean, eci_pc_no if pc_slug else None, pc_slug,
            ))
        sql.executemany(
            """INSERT INTO places (place_type, lgd_code, name, local_name, state_code, state_name, state_slug,
               district_name, block_name, gp_name, gp_lgd_code, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            batch,
        )
        gp_count += len(batch)
        batch.clear()
    print(f'Inserted {gp_count} Gram Panchayats.')

    # 3. Insert LGD Urban Local Bodies (~5k)
    ulb_query = f"""
    SELECT u.local_body_code,
           u.local_body_name,
           NULLIF(TRIM(u.local_body_name_local), ''),
           u.state_code,
           u.state_name,
           FIRST(cu.district_name ORDER BY cu.ward_code),
           FIRST(cu.assembly_constituency_name ORDER BY cu.ward_code),
           TRY_CAST(FIRST(cu.assembly_constituency_eci_code ORDER BY cu.ward_code) AS INTEGER),
           FIRST(cu.parliament_constituency_name ORDER BY cu.ward_code),
           TRY_CAST(FIRST(cu.parliament_constituency_eci_code ORDER BY cu.ward_code) AS INTEGER),
           FIRST(pu.pincode ORDER BY pu.pincode)
    FROM '{LGD_DIR}/urban_local_bodies.parquet' u
    LEFT JOIN '{LGD_DIR}/constituencies_mapping_urban.parquet' cu ON u.local_body_code = cu.local_body_code
    LEFT JOIN '{LGD_DIR}/pincode_urban.parquet' pu ON u.local_body_code = pu.local_body_code
    GROUP BY 1,2,3,4,5
    """
    ulb_rows = ddb.execute(ulb_query).fetchall()
    for r in ulb_rows:
        lb_code, lb_name, local_nm, st_code, st_name, dist, ac_nm, ac_no, pc_nm, pc_no, pin = r
        st_clean = clean_state_display(st_name)
        st_slug = slugify(st_clean)
        ac_clean = title_case(ac_nm)
        pc_clean = title_case(pc_nm)
        ac_slug, eci_ac_no = resolve_seat(st_clean, 'Assembly', ac_clean, ac_no)
        pc_slug, eci_pc_no = resolve_seat(st_clean, 'Lok Sabha', pc_clean, pc_no)
        batch.append((
            'ulb', str(lb_code), clean_label(lb_name) or str(lb_code), clean_label(local_nm) or None,
            str(st_code or ''), st_clean, st_slug, clean_label(dist), '', '', '',
            clean_label(pin),
            ac_clean, eci_ac_no if ac_slug else None, ac_slug,
            pc_clean, eci_pc_no if pc_slug else None, pc_slug,
        ))
    sql.executemany(
        """INSERT INTO places (place_type, lgd_code, name, local_name, state_code, state_name, state_slug,
           district_name, block_name, gp_name, gp_lgd_code, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        batch,
    )
    print(f'Inserted {len(batch)} Urban Local Bodies.')
    batch.clear()

    # 4. Insert Local Sarpanch Results cleanly (stripping 'Nan', anomalous margins & >100% turnouts, directory-only URLs)
    local_rows = []
    rj_path = os.path.join(RAW_DIR, 'rj_winners_sarpanch.csv.gz')
    if os.path.exists(rj_path):
        with gzip.open(rj_path, 'rt', encoding='utf-8') as f:
            for r in csv.DictReader(f):
                unopp = 1 if (r.get('ElectedUnoppose') or '').upper() == 'YES' else 0
                ev = to_int(r.get('TotalElectorateVotes'))
                wv = None if unopp else to_int(r.get('VoteSecureByWinner'))
                rv = None if unopp else to_int(r.get('VoteSecureByRunnerup'))
                vv = None if unopp else to_int(r.get('TotalValidVotes'))
                pct = None if unopp else to_float(r.get('PollPercent'))
                if pct is not None and (pct <= 0 or pct > 100):
                    pct = None
                margin = (wv - rv) if (wv is not None and rv is not None and wv >= rv) else None
                cand_cnt = 1 if unopp else to_int(r.get('TotalNoOfContestingCandidate'))
                local_rows.append((
                    'Rajasthan', 'rajasthan', r.get('ElectionDuration') or '2020',
                    'Gram Panchayat Sarpanch',
                    title_case(r.get('District')),
                    title_case(r.get('PanchayatSamiti')),
                    title_case(r.get('NameOfGramPanchyat')),
                    clean_label(r.get('CategoryOfGramPanchyat')) or 'General',
                    title_case(r.get('WinnerCandidateName')),
                    'Non-Party (PRI)',
                    '' if unopp else title_case(r.get('RunnerupCandidateName')),
                    wv, rv, margin, vv, ev, pct,
                    cand_cnt, unopp,
                    sanitize_http_url(r.get('ViewPledge'), require_pdf=True),
                    f"SEC Rajasthan ({r.get('ElectionDuration') or '2020'})",
                ))
    ts_path = os.path.join(RAW_DIR, 'ts_sarpanch_2019.csv')
    if os.path.exists(ts_path):
        with open(ts_path, 'rt', encoding='utf-8') as f:
            for r in csv.DictReader(f):
                status_str = clean_label(r.get('Result Status')).lower()
                unopp = 1 if 'unoppos' in status_str else 0
                local_rows.append((
                    'Telangana', 'telangana', '2019',
                    'Gram Panchayat Sarpanch',
                    title_case(r.get('District')),
                    title_case(r.get('Mandal Name')),
                    title_case(r.get('Grampanchayat Name')),
                    clean_label(r.get('Reserved For')) or 'GEN',
                    title_case(r.get('Name Of The Contesting Candidate')),
                    clean_label(r.get('Party Affiliation')) or 'IND',
                    '', None, None, None, None, None, None, None, unopp, '',
                    'SEC Telangana Sarpanch Roll (2019)',
                ))

    sql.executemany(
        """INSERT INTO local_results (state_name, state_slug, year, body_type, district, block, panchayat,
           category, winner_name, party, runner_up_name, winner_votes, runner_up_votes, margin,
           total_valid_votes, electors, turnout_pct, total_candidates, unopposed, source_url, source_name)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        local_rows,
    )
    print(f'Inserted {len(local_rows)} local Sarpanch results.')

    # 5. Insert Unified Leaders (540 MPs + 4,122 MLAs)
    with open(os.path.join(PUBLIC_DATA, 'sansad.json'), encoding='utf-8') as f:
        mps = json.load(f)['mps']
    with open(os.path.join(PUBLIC_DATA, 'mlas.json'), encoding='utf-8') as f:
        mlas = json.load(f)['mlas']

    leader_rows = []
    for m in mps:
        leader_rows.append((
            m['id'], 'Lok Sabha', m['name'], m['seat'], m.get('constituencyNo'),
            m['state'], m['stateSlug'], m['party'], m['color'],
            m.get('votes'), m.get('margin'), m.get('turnout'), m.get('gender'),
            m.get('qualification'), m.get('age'), m.get('declaredCases', 0),
            1 if m.get('hasSeriousDeclared') else 0, m.get('convictionsDeclared', 0),
            sanitize_http_url(m.get('affidavitUrl')), m.get('seatSlug'), '2024',
        ))
    for a in mlas:
        leader_rows.append((
            a['id'], 'Vidhan Sabha', a['name'], a['seat'], a.get('constituencyNo'),
            a['state'], a['stateSlug'], a['party'], a['color'],
            a.get('votes'), a.get('margin'), a.get('turnout'), a.get('gender'),
            a.get('education'), None, None, 0, 0,
            None, a.get('seatSlug'), a.get('year'),
        ))
    sql.executemany(
        """INSERT INTO leaders (id, house, name, seat_title, constituency_no, state_name, state_slug,
           party, party_color, votes, margin, turnout, gender, education, age, declared_cases,
           has_serious_cases, convictions, affidavit_url, seat_slug, year)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        leader_rows,
    )
    print(f'Inserted {len(leader_rows)} MPs & MLAs.')

    # Restore saved alerts & corrections preserving ticket IDs
    if saved_alerts:
        sql.executemany(
            'INSERT OR IGNORE INTO seat_alerts (id, target_slug, target_label, channel, contact_hint, created_at) VALUES (?,?,?,?,?,?)',
            saved_alerts,
        )
    if saved_corrections:
        sql.executemany(
            'INSERT INTO correction_reports (id, page_slug, note, source_url, status, created_at) VALUES (?,?,?,?,?,?)',
            [(i, ps, note, sanitize_http_url(su), st, ca) for (i, ps, note, su, st, ca) in saved_corrections],
        )

    print('Rebuilding SQLite FTS5 full-text search indexes...')
    sql.execute("INSERT INTO places_fts(places_fts) VALUES('rebuild')")
    sql.execute("INSERT INTO local_results_fts(local_results_fts) VALUES('rebuild')")
    sql.execute("INSERT INTO leaders_fts(leaders_fts) VALUES('rebuild')")
    sql.commit()
    sql.execute('PRAGMA optimize')
    sql.execute('PRAGMA wal_checkpoint(TRUNCATE)')
    sql.close()

    # Remove stale WAL/SHM files before replacing DB cleanly
    for ext in ('-wal', '-shm'):
        if os.path.exists(TMP_DB_PATH + ext):
            os.remove(TMP_DB_PATH + ext)
        if os.path.exists(DB_PATH + ext):
            os.remove(DB_PATH + ext)
    shutil.move(TMP_DB_PATH, DB_PATH)

    # Check unmatched stats cleanly
    chk = sqlite3.connect(DB_PATH)
    tot_p = chk.execute('SELECT COUNT(*) FROM places').fetchone()[0]
    null_ac = chk.execute("SELECT COUNT(*) FROM places WHERE ac_name != '' AND ac_slug IS NULL").fetchone()[0]
    null_pc = chk.execute("SELECT COUNT(*) FROM places WHERE pc_name != '' AND pc_slug IS NULL").fetchone()[0]
    chk.close()
    size_mb = round(os.path.getsize(DB_PATH) / (1024 * 1024), 1)
    print(f'SQLite FTS5 DB ready at {DB_PATH} ({size_mb} MB) — {tot_p} places, unmatched ac_slug={null_ac}, unmatched pc_slug={null_pc}')


if __name__ == '__main__':
    main()
