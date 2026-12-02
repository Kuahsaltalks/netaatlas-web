#!/usr/bin/env python3
"""
NetaAtlas SQLite FTS5 Database Builder (for Local API & Cloudflare D1 Export)

Builds data/netaatlas.db containing:
  - places + places_fts: ~940,000 official LGD Villages, Gram Panchayats, and ULBs
    mapped to Pincodes, District, Block, Assembly Seat (ac_slug), and Lok Sabha Seat (pc_slug)
  - local_results + local_results_fts: 23,450 SEC Sarpanch winners (Rajasthan 11,432 + Telangana 12,018)
  - leaders + leaders_fts: 4,500+ MPs & MLAs across Lok Sabha & 31 State Assemblies
  - seat_alerts + correction_reports: preserved across rebuilds

Run with DuckDB venv:
  /tmp/na_venv/bin/python scripts/build_sqlite_db.py
"""

from __future__ import annotations

import csv
import gzip
import json
import os
import re
import shutil
import sqlite3
import duckdb

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA_PATH = os.path.join(BASE_DIR, 'migrations', '0001_schema.sql')
PUBLIC_DATA = os.path.join(BASE_DIR, 'public', 'data')
DB_DIR = os.path.join(BASE_DIR, 'data')
DB_PATH = os.path.join(DB_DIR, 'netaatlas.db')
TMP_DB_PATH = os.path.join(DB_DIR, 'netaatlas.db.tmp')

RAW_DIR = '/tmp/netaatlas_raw'
LGD_DIR = os.path.join(RAW_DIR, 'lgd')

STATE_ALIASES = {
    'nct of delhi': 'delhi',
    'andaman and nicobar islands': 'andaman and nicobar islands',
    'andaman & nicobar islands': 'andaman and nicobar islands',
    'dadra and nagar haveli and daman and diu': 'dadra and nagar haveli and daman and diu',
    'the dadra and nagar haveli and daman and diu': 'dadra and nagar haveli and daman and diu',
    'jammu and kashmir': 'jammu and kashmir',
    'jammu & kashmir': 'jammu and kashmir',
}


def slugify(text: str) -> str:
    s = (text or '').lower().replace('&', 'and')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def norm_state(s: str) -> str:
    low = (s or '').replace('_', ' ').strip().lower()
    low = STATE_ALIASES.get(low, low)
    if low == 'nct of delhi':
        low = 'delhi'
    return re.sub(r'[^a-z0-9]', '', low)


def norm_seat(s: str) -> str:
    low = (s or '').strip().lower().replace('&', 'and')
    low = re.sub(r'\s*\((sc|st|gen|bl)\)\s*', '', low)
    low = re.sub(r'[^a-z0-9]', '', low)
    return low


def title_case(s: str) -> str:
    if not s:
        return ''
    return ' '.join(w.capitalize() for w in str(s).strip().split())


def to_int(v) -> int | None:
    if v is None or v == '':
        return None
    try:
        return int(round(float(str(v).replace(',', '').strip())))
    except Exception:
        return None


def main():
    os.makedirs(DB_DIR, exist_ok=True)
    if os.path.exists(TMP_DB_PATH):
        os.remove(TMP_DB_PATH)

    # Preserve user rows if netaatlas.db already exists
    saved_alerts = []
    saved_corrections = []
    if os.path.exists(DB_PATH):
        try:
            old_con = sqlite3.connect(DB_PATH)
            saved_alerts = old_con.execute('SELECT target_slug, target_label, channel, contact_hint, created_at FROM seat_alerts').fetchall()
            saved_corrections = old_con.execute('SELECT page_slug, note, source_url, status, created_at FROM correction_reports').fetchall()
            old_con.close()
        except Exception:
            pass

    # Build seat lookup tables from collector output
    with open(os.path.join(PUBLIC_DATA, 'seats_index.json'), encoding='utf-8') as f:
        seats_index = json.load(f)

    # Prefer latest year, non-by-election for default constituency lookup
    seat_by_name = {}
    seat_by_no = {}
    for s in sorted(seats_index, key=lambda x: int(x.get('year') or 0)):
        st_n = norm_state(s['state'])
        lvl = s['level']
        if lvl not in ('Lok Sabha', 'Assembly'):
            continue
        se_n = norm_seat(s['title'])
        seat_by_name[(st_n, lvl, se_n)] = s['slug']
        if s.get('no'):
            seat_by_no[(st_n, lvl, int(s['no']))] = s['slug']

    def resolve_seat_slug(state_name: str, level: str, c_name: str | None, c_no: int | None) -> str | None:
        st_n = norm_state(state_name)
        if c_name:
            se_n = norm_seat(c_name)
            hit = seat_by_name.get((st_n, level, se_n))
            if hit:
                return hit
            # Partial containment match within the same state & house (handles spelling variants)
            for (k_st, k_lvl, k_se), slug in seat_by_name.items():
                if k_st == st_n and k_lvl == level and (k_se in se_n or se_n in k_se) and min(len(k_se), len(se_n)) >= 4:
                    return slug
        elif c_no:
            return seat_by_no.get((st_n, level, int(c_no)))
        return None

    sql = sqlite3.connect(TMP_DB_PATH)
    with open(SCHEMA_PATH, encoding='utf-8') as f:
        sql.executescript(f.read())

    ddb = duckdb.connect()

    # 1. Insert LGD Villages (~677k)
    print('Joining and inserting LGD Villages...')
    village_query = f"""
    WITH gp AS (
      SELECT village_code, ANY_VALUE(local_body_code) AS gp_code, ANY_VALUE(local_body_name) AS gp_name
      FROM '{LGD_DIR}/gp_mapping.parquet'
      GROUP BY 1
    ),
    cm AS (
      SELECT village_code,
             ANY_VALUE(block_name) AS block_name,
             ANY_VALUE(assembly_constituency_name) AS ac_name,
             TRY_CAST(ANY_VALUE(assembly_constituency_eci_code) AS INTEGER) AS ac_no,
             ANY_VALUE(parliament_constituency_name) AS pc_name,
             TRY_CAST(ANY_VALUE(parliament_constituency_eci_code) AS INTEGER) AS pc_no
      FROM '{LGD_DIR}/constituencies_mapping_pri.parquet'
      GROUP BY 1
    ),
    pv AS (
      SELECT village_code, ANY_VALUE(pincode) AS pincode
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
            st_clean = title_case(st_name)
            st_slug = slugify(st_clean)
            ac_slug = resolve_seat_slug(st_clean, 'Assembly', ac_nm, ac_no)
            pc_slug = resolve_seat_slug(st_clean, 'Lok Sabha', pc_nm, pc_no)
            batch.append((
                'village', str(v_code), v_name or '', local_nm, str(st_code or ''),
                st_clean, st_slug, dist or '', blk or '', gp_nm or '',
                str(gp_code or ''), pin or '', ac_nm or '', ac_no, ac_slug,
                pc_nm or '', pc_no, pc_slug,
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
             ANY_VALUE(district_name) AS district_name,
             ANY_VALUE(block_name) AS block_name,
             ANY_VALUE(assembly_constituency_name) AS ac_name,
             TRY_CAST(ANY_VALUE(assembly_constituency_eci_code) AS INTEGER) AS ac_no,
             ANY_VALUE(parliament_constituency_name) AS pc_name,
             TRY_CAST(ANY_VALUE(parliament_constituency_eci_code) AS INTEGER) AS pc_no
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
            st_clean = title_case(st_name)
            st_slug = slugify(st_clean)
            ac_slug = resolve_seat_slug(st_clean, 'Assembly', ac_nm, ac_no)
            pc_slug = resolve_seat_slug(st_clean, 'Lok Sabha', pc_nm, pc_no)
            batch.append((
                'gp', str(lb_code), lb_name or '', local_nm, str(st_code or ''),
                st_clean, st_slug, dist or '', blk or '', lb_name or '',
                str(lb_code), '', ac_nm or '', ac_no, ac_slug,
                pc_nm or '', pc_no, pc_slug,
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
           ANY_VALUE(cu.district_name),
           ANY_VALUE(cu.assembly_constituency_name),
           TRY_CAST(ANY_VALUE(cu.assembly_constituency_eci_code) AS INTEGER),
           ANY_VALUE(cu.parliament_constituency_name),
           TRY_CAST(ANY_VALUE(cu.parliament_constituency_eci_code) AS INTEGER),
           ANY_VALUE(pu.pincode)
    FROM '{LGD_DIR}/urban_local_bodies.parquet' u
    LEFT JOIN '{LGD_DIR}/constituencies_mapping_urban.parquet' cu ON u.local_body_code = cu.local_body_code
    LEFT JOIN '{LGD_DIR}/pincode_urban.parquet' pu ON u.local_body_code = pu.local_body_code
    GROUP BY 1,2,3,4,5
    """
    ulb_rows = ddb.execute(ulb_query).fetchall()
    for r in ulb_rows:
        lb_code, lb_name, local_nm, st_code, st_name, dist, ac_nm, ac_no, pc_nm, pc_no, pin = r
        st_clean = title_case(st_name)
        st_slug = slugify(st_clean)
        ac_slug = resolve_seat_slug(st_clean, 'Assembly', ac_nm, ac_no)
        pc_slug = resolve_seat_slug(st_clean, 'Lok Sabha', pc_nm, pc_no)
        batch.append((
            'ulb', str(lb_code), lb_name or '', local_nm, str(st_code or ''),
            st_clean, st_slug, dist or '', '', '', '', pin or '',
            ac_nm or '', ac_no, ac_slug, pc_nm or '', pc_no, pc_slug,
        ))
    sql.executemany(
        """INSERT INTO places (place_type, lgd_code, name, local_name, state_code, state_name, state_slug,
           district_name, block_name, gp_name, gp_lgd_code, pincode, ac_name, ac_no, ac_slug, pc_name, pc_no, pc_slug)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        batch,
    )
    print(f'Inserted {len(batch)} Urban Local Bodies.')
    batch.clear()

    # 4. Insert Local Sarpanch Results (RJ 11,432 + TS 12,018)
    local_rows = []
    rj_path = os.path.join(RAW_DIR, 'rj_winners_sarpanch.csv.gz')
    if os.path.exists(rj_path):
        with gzip.open(rj_path, 'rt', encoding='utf-8') as f:
            for r in csv.DictReader(f):
                wv = to_int(r.get('VoteSecureByWinner'))
                rv = to_int(r.get('VoteSecureByRunnerup'))
                vv = to_int(r.get('TotalValidVotes'))
                ev = to_int(r.get('TotalElectorateVotes'))
                pct = float(r['PollPercent']) if r.get('PollPercent') else None
                margin = (wv - rv) if (wv is not None and rv is not None) else None
                local_rows.append((
                    'Rajasthan', 'rajasthan', r.get('ElectionDuration') or '2020',
                    'Gram Panchayat Sarpanch',
                    title_case(r.get('District') or ''),
                    title_case(r.get('PanchayatSamiti') or ''),
                    title_case(r.get('NameOfGramPanchyat') or ''),
                    r.get('CategoryOfGramPanchyat') or 'General',
                    title_case(r.get('WinnerCandidateName') or ''),
                    'Non-Party (PRI)',
                    title_case(r.get('RunnerupCandidateName') or ''),
                    wv, rv, margin, vv, ev, pct,
                    to_int(r.get('TotalNoOfContestingCandidate')),
                    1 if (r.get('ElectedUnoppose') or '').upper() == 'YES' else 0,
                    r.get('ViewPledge') or '',
                    f"SEC Rajasthan ({r.get('ElectionDuration') or '2020'})",
                ))
    ts_path = os.path.join(RAW_DIR, 'ts_sarpanch_2019.csv')
    if os.path.exists(ts_path):
        with open(ts_path, 'rt', encoding='utf-8') as f:
            for r in csv.DictReader(f):
                local_rows.append((
                    'Telangana', 'telangana', '2019',
                    'Gram Panchayat Sarpanch',
                    title_case(r.get('District') or ''),
                    title_case(r.get('Mandal Name') or ''),
                    title_case(r.get('Grampanchayat Name') or ''),
                    (r.get('Reserved For') or 'GEN').strip(),
                    title_case(r.get('Name Of The Contesting Candidate') or ''),
                    (r.get('Party Affiliation') or 'IND').strip(),
                    '', None, None, None, None, None, None, None, 0, '',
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

    # 5. Insert Unified Leaders (540 MPs + ~4,000 MLAs)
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
            m.get('affidavitUrl'), m.get('seatSlug'), '2024',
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

    # Restore saved alerts & corrections
    if saved_alerts:
        sql.executemany(
            'INSERT OR IGNORE INTO seat_alerts (target_slug, target_label, channel, contact_hint, created_at) VALUES (?,?,?,?,?)',
            saved_alerts,
        )
    if saved_corrections:
        sql.executemany(
            'INSERT INTO correction_reports (page_slug, note, source_url, status, created_at) VALUES (?,?,?,?,?)',
            saved_corrections,
        )

    print('Rebuilding SQLite FTS5 full-text search indexes...')
    sql.execute("INSERT INTO places_fts(places_fts) VALUES('rebuild')")
    sql.execute("INSERT INTO local_results_fts(local_results_fts) VALUES('rebuild')")
    sql.execute("INSERT INTO leaders_fts(leaders_fts) VALUES('rebuild')")
    sql.execute('PRAGMA optimize')
    sql.commit()
    sql.close()

    shutil.move(TMP_DB_PATH, DB_PATH)
    size_mb = round(os.path.getsize(DB_PATH) / (1024 * 1024), 1)
    print(f'SQLite FTS5 DB ready at {DB_PATH} ({size_mb} MB)')


if __name__ == '__main__':
    main()
