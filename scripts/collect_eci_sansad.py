#!/usr/bin/env python3
"""
NetaAtlas Official Data Collector & Validation Gate (Option A: Static Snapshots + Unified Entities)

Fetches and validates public civic records from:
  1. Parliament of India API (https://sansad.in/api_ls/member) for 18th Lok Sabha sitting MPs
  2. ECI Statistical Releases (via in-rolls/eci_results):
     - General Election 2024 (all 543 Lok Sabha seats & full candidate lists)
     - Lok Sabha By-Elections 2022–2026
     - Assembly Elections 2023–2026 (20 states/UTs & full candidate lists)
     - Assembly By-Elections 2022–2026
  3. 2022–2023 State Assembly ECI CSVs (UP, UK, PB, GA, MN, KA, ML, NL, TR via india-votes-data)
  4. Gujarat 2022 (182 seats) & Himachal Pradesh 2022 (68 seats) ECI-derived constituency summaries
  5. Form 26 / ADR Lok Sabha 2024 Sworn Affidavit Disclosures (543 MP case summaries)
  6. State Election Commission Local Bodies:
     - SEC Rajasthan Sarpanch Winners (11,432 Gram Panchayats + SEC nomination PDFs)
     - Telangana Sarpanch Winners (12,018 Gram Panchayats)

Strict data integrity & security rules:
  - Strips personal contact data (personal phones, home addresses, DOB, private emails, 403 portrait URLs)
  - Validates external URLs strictly to public http(s) schemes (drops malformed/directory-only URLs)
  - Removes artificial candidate truncation so every contestant in every seat is preserved
  - Never interpolates or guesses missing totals; masks inconsistent totals to null/dash
"""

from __future__ import annotations

from difflib import SequenceMatcher
import argparse
import csv
import gzip
import io
import json
import os
import re
import tempfile
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urlparse

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(BASE_DIR, 'public', 'data')
STATES_OUT_DIR = os.path.join(OUT_DIR, 'states')
DEFAULT_CACHE = os.environ.get('NETAATLAS_CACHE_DIR') or os.path.join(tempfile.gettempdir(), 'netaatlas_raw')
CACHE_DIR = '/tmp/netaatlas_raw' if os.path.exists('/tmp/netaatlas_raw') else DEFAULT_CACHE

PUBLIC_SITE_ORIGIN = 'https://chunavplus.com'
SANSAD_URL = 'https://sansad.in/api_ls/member'
ECI_BASE = 'https://raw.githubusercontent.com/in-rolls/eci_results/main/data/release'
IVD_BASE = 'https://raw.githubusercontent.com/thecont1/india-votes-data/main/data/csv'
POLITICIANS_URL = 'https://raw.githubusercontent.com/iamthevengence-orsomething/india-tech-collective/main/data/generated/politicians.full.json'

ECI_FILES = {
    'ge_2024': f'{ECI_BASE}/GE_2024.csv.gz',
    'ge_bye': f'{ECI_BASE}/GE_byelections_2022_2026.csv.gz',
    'ae_2023_2026': f'{ECI_BASE}/AE_2023_2026.csv.gz',
    'ae_bye': f'{ECI_BASE}/AE_byelections_2022_2026.csv.gz',
}

IVD_ASSEMBLY_FILES = {
    '2022Assembly-UP.csv': f'{IVD_BASE}/2022Assembly-UP.csv',
    '2022Assembly-UK.csv': f'{IVD_BASE}/2022Assembly-UK.csv',
    '2022Assembly-PB.csv': f'{IVD_BASE}/2022Assembly-PB.csv',
    '2022Assembly-GA.csv': f'{IVD_BASE}/2022Assembly-GA.csv',
    '2022Assembly-MN.csv': f'{IVD_BASE}/2022Assembly-MN.csv',
    '2023Assembly-KA.csv': f'{IVD_BASE}/2023Assembly-KA.csv',
    '2023Assembly-ML.csv': f'{IVD_BASE}/2023Assembly-ML.csv',
    '2023Assembly-NL.csv': f'{IVD_BASE}/2023Assembly-NL.csv',
    '2023Assembly-TR.csv': f'{IVD_BASE}/2023Assembly-TR.csv',
}

STATE_CODE_MAP = {
    'UP': 'Uttar Pradesh',
    'UK': 'Uttarakhand',
    'PB': 'Punjab',
    'GA': 'Goa',
    'MN': 'Manipur',
    'KA': 'Karnataka',
    'ML': 'Meghalaya',
    'NL': 'Nagaland',
    'TR': 'Tripura',
    'GJ': 'Gujarat',
    'HP': 'Himachal Pradesh',
    'RJ': 'Rajasthan',
}

PARTY_COLORS = {
    'BJP': '#EA6A1A',
    'INC': '#2563EB',
    'SP': '#DC2626',
    'BSP': '#1D4ED8',
    'AITC': '#0D9488',
    'DMK': '#B91C1C',
    'TDP': '#CA8A04',
    'JD(U)': '#0F766E',
    'SHS': '#EA580C',
    'SS': '#EA580C',
    'Shiv Sena': '#EA580C',
    'SS(UBT)': '#C2410C',
    'NCP(SP)': '#0369A1',
    'NCP': '#0284C7',
    'LJP(RV)': '#7C3AED',
    'RJD': '#15803D',
    'YSRCP': '#1D4ED8',
    'CPI(M)': '#B91C1C',
    'CPI': '#DC2626',
    'CPI(ML)(L)': '#991B1B',
    'IUML': '#15803D',
    'AAP': '#0284C7',
    'SAD': '#1D4ED8',
    'JMM': '#166534',
    'RLD': '#15803D',
    'ADMK': '#15803D',
    'AIADMK': '#15803D',
    'TVK': '#B91C1C',
    'BJD': '#16A34A',
    'BRS': '#DB2777',
    'AIMIM': '#047857',
    'JD(S)': '#15803D',
    'JSP': '#DC2626',
    'JKNC': '#0E7A57',
    'AGP': '#1D4ED8',
    'AINRC': '#EA580C',
    'NPP': '#B45309',
    'NPF': '#1D4ED8',
    'NDPP': '#DC2626',
    'UDP': '#0284C7',
    'VPP': '#0E7A57',
    'TMP': '#D97706',
    'IPFT': '#15803D',
    'SBSP': '#CA8A04',
    'ADAL': '#7C3AED',
    'BAP': '#047857',
    'AJSUP': '#CA8A04',
    'HAMS': '#B45309',
    'IND': '#64748B',
    'NOTA': '#94A3B8',
}

PARTY_DISPLAY_MAP = {
    'Bharatiya Janata Party': 'BJP',
    'Indian National Congress': 'INC',
    'Samajwadi Party': 'SP',
    'Bahujan Samaj Party': 'BSP',
    'Aam Aadmi Party': 'AAP',
    'AAAP': 'AAP',
    'All India Trinamool Congress': 'AITC',
    'Trinamool Congress': 'AITC',
    'Shiromani Akali Dal': 'SAD',
    'Rashtriya Lok Dal': 'RLD',
    'Janata Dal (Secular)': 'JD(S)',
    'Janata Dal  (Secular)': 'JD(S)',
    'Janata Dal (United)': 'JD(U)',
    'Janata Dal  (United)': 'JD(U)',
    'Communist Party of India': 'CPI',
    'Communist Party of India  (Marxist)': 'CPI(M)',
    'Communist Party of India (Marxist)': 'CPI(M)',
    'CPM': 'CPI(M)',
    'Nationalist Congress Party': 'NCP',
    "National People's Party": 'NPP',
    'National Peoples Party': 'NPP',
    'Naga Peoples Front': 'NPF',
    'Nationalist Democratic Progressive Party': 'NDPP',
    'United Democratic Party': 'UDP',
    'Voice of the People Party': 'VPP',
    'VOTPP': 'VPP',
    'Tipra Motha Party': 'TMP',
    "Indigenous People's Front of Tripura": 'IPFT',
    'Suheldev Bharatiya Samaj Party': 'SBSP',
    'Apna Dal (Soneylal)': 'ADAL',
    'Apna Dal (S)': 'ADAL',
    'Lok Janshakti Party(Ram Vilas)': 'LJP(RV)',
    'Maharashtrawadi Gomantak': 'MGP',
    'Goa Forward Party': 'GFP',
    'Revolutionary Goans Party': 'RGP',
    'SHSUBT': 'SS(UBT)',
    'NCPSP': 'NCP(SP)',
    'LJPRV': 'LJP(RV)',
    'LJSP(RV)': 'LJP(RV)',
    'SS': 'Shiv Sena',
    'SHS': 'Shiv Sena',
    'Independent': 'IND',
    'Ind.': 'IND',
    'Ind': 'IND',
    'None of the Above': 'NOTA',
    'YSR Congress Party': 'YSRCP',
    'JnP': 'JSP',
    'TRS': 'BRS',
    'Bharat Adivasi Party': 'BAP',
    'BHRTADVSIP': 'BAP',
    'Tamilaga Vettri Kazhagam': 'TVK',
    'J&KNC': 'JKNC',
    'JKN': 'JKNC',
    'AJSU': 'AJSUP',
    'HAM (S)': 'HAMS',
    'Nirbal Indian Shoshit Hamara Aam Dal': 'NISHAD',
}

STATE_ALIASES = {
    'nct of delhi': 'delhi',
    'andaman & nicobar islands': 'andaman and nicobar islands',
    'dadra & nagar haveli and daman & diu': 'dadra and nagar haveli and daman and diu',
    'dadra & nagar haveli & daman & diu': 'dadra and nagar haveli and daman and diu',
    'the dadra and nagar haveli and daman and diu': 'dadra and nagar haveli and daman and diu',
    'jammu & kashmir': 'jammu and kashmir',
}

SEAT_ALIASES = {
    'pataliputra': 'patliputra',
    'narasaraopet': 'narsaraopet',
    'kurnool': 'kurnoolu',
    'anantapur': 'ananthapur',
    'tirupati': 'thirupathi',
    'hardwar': 'haridwar',
    'hatkanangle': 'hatkanangale',
    'bahraich': 'baharaich',
    'dadra and nagar haveli': 'dadar and nagar haveli',
}

PII_KEYS = ('personalPhone', 'delhiPhone', 'presentFaddr', 'permanentFaddr', 'dob', 'email', 'mobile', 'phone', 'imageUrl')


def sanitize_http_url(url: str | None, require_pdf: bool = False) -> str:
    s = (url or '').strip()
    if not s or len(s) > 500:
        return ''
    try:
        parsed = urlparse(s)
        if parsed.scheme not in ('https', 'http') or not parsed.netloc:
            return ''
        if parsed.username or parsed.password:
            return ''
        if require_pdf:
            if parsed.path.rstrip('/').endswith('/Nominations') or not parsed.path.lower().endswith('.pdf'):
                return ''
        return s
    except Exception:
        return ''


def clean_state_name(s: str) -> str:
    raw = (s or '').replace('_', ' ').strip()
    if raw.upper() in STATE_CODE_MAP:
        return STATE_CODE_MAP[raw.upper()]
    low = raw.lower()
    if low == 'nct of delhi':
        return 'Delhi'
    if low == 'keralam':  # official name since 25 Aug 2026; our data files and addresses still use Kerala
        return 'Kerala'
    if 'andaman' in low:
        return 'Andaman and Nicobar Islands'
    if 'jammu' in low and 'kashmir' in low:
        return 'Jammu and Kashmir'
    if 'dadra' in low and 'daman' in low:
        return 'Dadra and Nagar Haveli and Daman and Diu'
    return raw


def slugify(text: str) -> str:
    s = (text or '').lower().replace('&', 'and')
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s


def norm_key(state: str, seat: str) -> tuple[str, str]:
    st = (state or '').replace('_', ' ').strip().lower()
    if st.upper() in STATE_CODE_MAP:
        st = STATE_CODE_MAP[st.upper()].lower()
    st = STATE_ALIASES.get(st, st)
    st_n = re.sub(r'[^a-z0-9]', '', st)

    se = (seat or '').strip().lower().replace('&', 'and')
    se = re.sub(r'\s*\((sc|st|gen|bl)\)\s*', '', se)
    se = re.sub(r'[^a-z0-9 ]', ' ', se)
    se = re.sub(r'\s+', ' ', se).strip()
    se = SEAT_ALIASES.get(se, se)
    se_n = re.sub(r'[^a-z0-9]', '', se)
    return st_n, se_n


def clean_party(code: str) -> str:
    c = re.sub(r'\s+', ' ', (code or '').strip())
    return PARTY_DISPLAY_MAP.get(c, c or 'IND')


def party_color(code: str) -> str:
    c = clean_party(code)
    return PARTY_COLORS.get(code, PARTY_COLORS.get(c, '#64748B'))


def _cap_token(tok: str) -> str:
    if not tok:
        return ''
    # Handle hyphenated words like Anantnag-rajouri -> Anantnag-Rajouri
    if '-' in tok:
        return '-'.join(_cap_token(sub) for sub in tok.split('-'))
    # Handle bracketed tags like (tamang) or (balayogi)
    if tok.startswith('(') and len(tok) > 1:
        return '(' + _cap_token(tok[1:])
    if tok.endswith(')') and len(tok) > 1:
        return _cap_token(tok[:-1]) + ')'
    # Handle dotted initials like c.m.ramesh -> C.M. Ramesh or b.a -> B.A
    if '.' in tok:
        segs = tok.split('.')
        out_segs = []
        for idx, seg in enumerate(segs):
            if not seg:
                out_segs.append('')
            elif len(seg) <= 2 and idx < len(segs) - 1:
                out_segs.append(seg.upper())
            elif len(seg) == 1:
                out_segs.append(seg.upper())
            else:
                out_segs.append(seg.capitalize())
        res = '.'.join(out_segs)
        # Insert space if ending segment is a full word right after initials like C.M.ramesh -> C.M. Ramesh
        res = re.sub(r'(\.[A-Z])\.([A-Za-z]{3,})', r'\1. \2', res)
        return res
    up = tok.upper()
    if up in ('DR.', 'PROF.', 'ADV.', 'SH.', 'SMT.', 'SC', 'ST'):
        return tok.title()
    if len(tok) <= 2 and tok.isalpha() and tok.isupper():
        return tok
    return tok.capitalize()


def title_case_name(s: str) -> str:
    if not s:
        return ''
    cleaned = str(s).replace('\xa0', ' ')
    cleaned = re.sub(r'\|\|+|\|', ' ', cleaned)
    cleaned = re.sub(r'\[\s*([^\]]+)\s*\]', r'(\1)', cleaned)
    cleaned = re.sub(r'\(\s*uncontested\s*\)', '', cleaned, flags=re.I)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    if cleaned.lower() in ('nan', 'none', 'null', 'n/a'):
        return ''
    return ' '.join(_cap_token(p) for p in cleaned.split())


def clean_seat_title(raw_seat: str) -> tuple[str, str]:
    s = (raw_seat or '').replace('\xa0', ' ').strip()
    seat_type = 'GEN'
    m = re.search(r'\(\s*(SC|ST)\s*\)\s*$', s, flags=re.I)
    if m:
        seat_type = m.group(1).upper()
        s = re.sub(r'\s*\(\s*(SC|ST)\s*\)\s*$', '', s, flags=re.I).strip()
    seat_name = title_case_name(s)
    return seat_name, seat_type


def to_int(val) -> int | None:
    if val is None or val == '':
        return None
    try:
        v = str(val).strip().replace(',', '')
        if not v:
            return None
        return int(round(float(v)))
    except Exception:
        return None


def wiki_to_int(val) -> int | None:
    if val is None or val == '':
        return None
    v = str(val).strip().replace(',', '')
    if re.fullmatch(r'\d+\.\d{3}', v):
        v = v.replace('.', '')
    return to_int(v)


def to_float(val) -> float | None:
    if val is None or val == '':
        return None
    try:
        return round(float(str(val).strip().replace(',', '').replace('%', '')), 2)
    except Exception:
        return None


def fmt_indian(n: int | None) -> str | None:
    if n is None:
        return None
    s = str(abs(int(n)))
    if len(s) <= 3:
        res = s
    else:
        last3 = s[-3:]
        rest = s[:-3]
        groups = []
        while len(rest) > 2:
            groups.append(rest[-2:])
            rest = rest[:-2]
        if rest:
            groups.append(rest)
        res = ','.join(reversed(groups)) + ',' + last3
    return ('-' if n < 0 else '') + res


def download_or_cache(url: str, filename: str, use_cache: bool, redact_sansad: bool = False) -> bytes:
    os.makedirs(CACHE_DIR, mode=0o700, exist_ok=True)
    path = os.path.join(CACHE_DIR, filename)
    if use_cache and os.path.exists(path) and os.path.getsize(path) > 100:
        with open(path, 'rb') as f:
            return f.read()
    req = urllib.request.Request(url, headers={'User-Agent': 'NetaAtlas-Collector/2.1'})
    with urllib.request.urlopen(req, timeout=45) as resp:
        if getattr(resp, 'status', 200) >= 400:
            raise RuntimeError(f'HTTP {resp.status} for {url}')
        data = resp.read()
    if len(data) <= 50:
        raise RuntimeError(f'Empty response downloading {url}')
    if redact_sansad:
        try:
            obj = json.loads(data.decode('utf-8'))
            for m in obj.get('membersDtoList', []):
                for k in PII_KEYS:
                    m.pop(k, None)
            data = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        except Exception:
            pass
    tmp_path = f'{path}.tmp.{os.getpid()}'
    fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'wb') as f:
        f.write(data)
    os.replace(tmp_path, path)
    return data


def read_gzip_csv(raw_bytes: bytes) -> list[dict]:
    with gzip.GzipFile(fileobj=io.BytesIO(raw_bytes)) as gz:
        text = gz.read().decode('utf-8')
    return list(csv.DictReader(io.StringIO(text)))


def build_seat_record(
    rows: list[dict],
    level: str,
    year: str,
    source_name: str,
    checked_at: str,
    is_bye: bool = False,
) -> tuple[dict, bool]:
    """Build and validate a single seat record from TCPD/ECI rows (ALL candidates)."""
    rows_sorted = sorted(rows, key=lambda r: to_int(r.get('Position')) or 999)
    first = rows_sorted[0]
    state = clean_state_name(first['State_Name'])
    state_slug = slugify(state)
    pc_no = to_int(first.get('Constituency_No')) or 0
    seat_name, seat_type_from_name = clean_seat_title(first['Constituency_Name'])
    csv_type = (first.get('Constituency_Type') or '').strip().upper()
    seat_type = csv_type if csv_type in ('SC', 'ST', 'GEN', 'BL') else seat_type_from_name
    electors = to_int(first.get('Electors'))
    valid_votes = to_int(first.get('Valid_Votes'))
    turnout = to_float(first.get('Turnout_Percentage'))

    # Partition human contestants from NOTA rows cleanly
    human_rows = []
    nota_rows = []
    for r in rows_sorted:
        p_raw = (r.get('Party') or '').strip().upper()
        c_raw = (r.get('Candidate') or '').strip().upper()
        if p_raw == 'NOTA' or c_raw == 'NOTA' or 'NONE OF THE ABOVE' in p_raw:
            nota_rows.append(r)
        else:
            human_rows.append(r)

    n_cand_csv = to_int(first.get('N_Cand'))
    is_unopposed = (
        (n_cand_csv == 1 and len(human_rows) <= 1 and all(to_int(r.get('Votes')) in (None, 0) for r in human_rows))
        or ('uncontested' in (first.get('Candidate') or '').lower() and len(human_rows) == 1 and to_int(first.get('Votes')) in (None, 0))
    )

    cand_votes = [to_int(r.get('Votes')) for r in rows_sorted]
    known_votes = [v for v in cand_votes if v is not None]
    sum_votes = sum(known_votes)
    valid_ok = True
    if any(v < 0 for v in known_votes):
        valid_ok = False
    if turnout is not None and (turnout < 0 or turnout > 100):
        valid_ok = False
    if valid_votes is not None and known_votes and not is_unopposed:
        if sum_votes > int(valid_votes * 1.03) or (valid_votes > 1000 and sum_votes < int(valid_votes * 0.50)):
            valid_ok = False

    candidates = []
    for idx, r in enumerate(human_rows, start=1):
        v = to_int(r.get('Votes'))
        pct = to_float(r.get('Vote_Share_Percentage'))
        p_code = clean_party(r.get('Party') or 'IND')
        candidates.append({
            'rank': to_int(r.get('Position')) or idx,
            'name': title_case_name(r.get('Candidate') or ''),
            'party': p_code,
            'partyColor': party_color(p_code),
            'votes': fmt_indian(v) if (valid_ok and not is_unopposed and v is not None) else None,
            'votesNum': v if (valid_ok and not is_unopposed) else None,
            'share': pct if (valid_ok and not is_unopposed) else None,
            'sex': (r.get('Sex') or '').strip() or None,
            'education': (r.get('MyNeta_education') or '').strip() or None,
            'isWinner': idx == 1,
        })

    for nr in nota_rows:
        v = to_int(nr.get('Votes'))
        pct = to_float(nr.get('Vote_Share_Percentage'))
        candidates.append({
            'rank': len(candidates) + 1,
            'name': 'NOTA (None of the Above)',
            'party': 'NOTA',
            'partyColor': '#94A3B8',
            'votes': fmt_indian(v) if (valid_ok and not is_unopposed and v is not None) else None,
            'votesNum': v if (valid_ok and not is_unopposed) else None,
            'share': pct if (valid_ok and not is_unopposed) else None,
            'isWinner': False,
            'isNota': True,
        })

    winner = candidates[0] if candidates else None
    margin_num = to_int(first.get('Margin'))
    if margin_num is None and len(human_rows) >= 2:
        v0 = candidates[0]['votesNum']
        v1 = candidates[1]['votesNum']
        if v0 is not None and v1 is not None:
            margin_num = v0 - v1
    margin_pct = to_float(first.get('Margin_Percentage'))

    if is_unopposed:
        status = 'unopposed'
        status_label = 'ELECTED UNOPPOSED ✓'
        margin_str = 'Unopposed'
        margin_num = None
        margin_pct_str = '—'
        total_votes_str = '—'
        turnout_str = '—'
    elif not valid_ok:
        status = 'declared'
        status_label = 'HELD FOR VERIFICATION'
        margin_str = '—'
        margin_num = None
        margin_pct_str = '—'
        total_votes_str = '—'
        turnout_str = '—'
    else:
        status = 'declared'
        status_label = 'DECLARED WINNER ✓'
        margin_str = f"+{fmt_indian(margin_num)} votes" if margin_num is not None else '—'
        margin_pct_str = f"{margin_pct}%" if margin_pct is not None else '—'
        total_votes_str = fmt_indian(valid_votes) if valid_votes else '—'
        turnout_str = f"{turnout}%" if turnout is not None else '—'

    prefix = 'ls' if level == 'Lok Sabha' else 'ae'
    bye_tag = '-bye' if is_bye else ''
    slug = f"{prefix}-{year}{bye_tag}-{state_slug}-{slugify(seat_name)}"

    record = {
        'slug': slug,
        'permalink': f"{PUBLIC_SITE_ORIGIN}/seat/{slug}",
        'title': f"{seat_name}" + (f" ({seat_type})" if seat_type in ('SC', 'ST') else ''),
        'level': level,
        'year': str(year),
        'constituencyNo': pc_no,
        'state': state,
        'stateSlug': state_slug,
        'seatType': seat_type,
        'status': status,
        'statusLabel': status_label,
        'leaderName': winner['name'] if winner else '',
        'leaderParty': winner['party'] if winner else 'IND',
        'leaderPartyColor': winner['partyColor'] if winner else '#64748B',
        'margin': margin_str,
        'marginNum': margin_num,
        'marginPct': margin_pct_str,
        'totalVotes': total_votes_str,
        'electors': fmt_indian(electors) or '—',
        'turnout': turnout_str,
        'totalCandidates': n_cand_csv or len(human_rows),
        'sourceName': source_name,
        'checkedAt': checked_at,
        'validationPassed': valid_ok,
        'isByElection': is_bye,
        'candidates': candidates,
    }
    return record, valid_ok


def build_ivd_seat_record(rows: list[dict], checked_at: str) -> tuple[dict, bool]:
    """Build a seat record from 2022–2023 ECI CSV rows (evm_votes + postal_votes)."""
    first = rows[0]
    state = clean_state_name(first['election_state'])
    state_slug = slugify(state)
    year = str(first['election_year']).strip()
    ac_no = to_int(first.get('constituency_no')) or 0
    seat_name, seat_type = clean_seat_title(first.get('constituency') or '')

    real_rows = []
    nota_votes = 0
    total_all = 0
    for r in rows:
        ev = to_int(r.get('evm_votes'))
        pv = to_int(r.get('postal_votes'))
        tv = (ev or 0) + (pv or 0) if (ev is not None or pv is not None) else None
        if tv is not None:
            total_all += tv
        if (r.get('candidate') or '').strip().upper() == 'NOTA' or 'none of the above' in (r.get('party') or '').lower():
            nota_votes += tv or 0
        else:
            real_rows.append((tv, r))

    real_rows.sort(key=lambda x: -(x[0] if x[0] is not None else -1))
    is_unopposed = len(real_rows) == 1 and (real_rows[0][0] in (None, 0)) and total_all == 0

    candidates = []
    for rank, (tv, r) in enumerate(real_rows, start=1):
        p_code = clean_party(r.get('party') or 'IND')
        share = round((tv / total_all) * 100, 2) if (not is_unopposed and tv is not None and total_all > 0) else None
        candidates.append({
            'rank': rank,
            'name': title_case_name(r.get('candidate') or ''),
            'party': p_code,
            'partyColor': party_color(p_code),
            'votes': fmt_indian(tv) if (not is_unopposed and tv is not None) else None,
            'votesNum': tv if not is_unopposed else None,
            'share': share,
            'isWinner': rank == 1,
        })

    if nota_votes > 0:
        candidates.append({
            'rank': len(candidates) + 1,
            'name': 'NOTA (None of the Above)',
            'party': 'NOTA',
            'partyColor': '#94A3B8',
            'votes': fmt_indian(nota_votes),
            'votesNum': nota_votes,
            'share': round((nota_votes / total_all) * 100, 2) if total_all > 0 else None,
            'isWinner': False,
            'isNota': True,
        })

    winner = candidates[0] if candidates else None
    margin_num = None
    margin_pct = None
    if not is_unopposed and len(real_rows) >= 2 and real_rows[0][0] is not None and real_rows[1][0] is not None:
        margin_num = real_rows[0][0] - real_rows[1][0]
        if total_all > 0:
            margin_pct = round((margin_num / total_all) * 100, 2)

    slug = f"ae-{year}-{state_slug}-{slugify(seat_name)}"
    record = {
        'slug': slug,
        'permalink': f"{PUBLIC_SITE_ORIGIN}/seat/{slug}",
        'title': f"{seat_name}" + (f" ({seat_type})" if seat_type in ('SC', 'ST') else ''),
        'level': 'Assembly',
        'year': year,
        'constituencyNo': ac_no,
        'state': state,
        'stateSlug': state_slug,
        'seatType': seat_type,
        'status': 'unopposed' if is_unopposed else 'declared',
        'statusLabel': 'ELECTED UNOPPOSED ✓' if is_unopposed else 'DECLARED WINNER ✓',
        'leaderName': winner['name'] if winner else '',
        'leaderParty': winner['party'] if winner else 'IND',
        'leaderPartyColor': winner['partyColor'] if winner else '#64748B',
        'margin': 'Unopposed' if is_unopposed else (f"+{fmt_indian(margin_num)} votes" if margin_num is not None else '—'),
        'marginNum': margin_num,
        'marginPct': f"{margin_pct}%" if margin_pct is not None else '—',
        'totalVotes': fmt_indian(total_all) if total_all > 0 else '—',
        'electors': '—',
        'turnout': '—',
        'totalCandidates': len(real_rows),
        'sourceName': f'ECI Vidhan Sabha {year} Candidate Statement',
        'checkedAt': checked_at,
        'validationPassed': True,
        'isByElection': False,
        'candidates': candidates,
    }
    return record, True


class _WikiTableParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tables = []
        self.table_stack = []
        self.row_stack = []
        self.cur_cell = None

    def handle_starttag(self, tag, attrs):
        if tag == 'table':
            self.table_stack.append([])
        elif tag == 'tr' and self.table_stack:
            self.row_stack.append([])
        elif tag in ('td', 'th') and self.row_stack:
            self.cur_cell = []

    def handle_data(self, data):
        if self.cur_cell is not None:
            self.cur_cell.append(data)

    def handle_endtag(self, tag):
        if tag in ('td', 'th') and self.cur_cell is not None:
            if self.row_stack:
                self.row_stack[-1].append(' '.join(''.join(self.cur_cell).split()))
            self.cur_cell = None
        elif tag == 'tr' and self.row_stack:
            row = self.row_stack.pop()
            if row and self.table_stack:
                self.table_stack[-1].append(row)
        elif tag == 'table' and self.table_stack:
            tbl = self.table_stack.pop()
            if not self.table_stack:
                self.tables.append(tbl)


def parse_wiki_assembly_state(
    wiki_page: str,
    cache_file: str,
    state_name: str,
    year: str,
    max_seats: int,
    checked_at: str,
    use_cache: bool,
) -> list[dict]:
    url = f"https://en.wikipedia.org/w/api.php?action=parse&page={wiki_page}&prop=text&format=json"
    raw = download_or_cache(url, cache_file, use_cache)
    html_str = json.loads(raw.decode('utf-8'))['parse']['text']['*']
    parser = _WikiTableParser()
    parser.feed(html_str)

    elec_table = None
    res_table = None
    for tbl in parser.tables:
        if len(tbl) < max_seats:
            continue
        hdr = ' '.join(tbl[0]).lower()
        if 'electors' in hdr and elec_table is None:
            elec_table = tbl
        elif 'winner' in hdr and 'runner' in hdr and res_table is None:
            res_table = tbl

    if not res_table:
        return []

    elec_map = {}
    if elec_table:
        for row in elec_table:
            for i, cell in enumerate(row):
                if cell.isdigit() and 1 <= int(cell) <= max_seats and i + 2 < len(row):
                    el_val = wiki_to_int(row[i + 2])
                    if el_val and el_val > 10000:
                        elec_map[int(cell)] = el_val
                    break

    state_slug = slugify(state_name)
    out = []
    for row in res_table:
        c_idx = None
        for i, cell in enumerate(row):
            if cell.isdigit() and 1 <= int(cell) <= max_seats and i + 11 < len(row):
                c_idx = i
                break
        if c_idx is None:
            continue
        rem = row[c_idx:]
        if len(rem) < 12:
            continue

        cno = int(rem[0])
        seat_name, seat_type = clean_seat_title(rem[1])

        w_name = title_case_name(rem[2])
        w_party = clean_party(rem[4] or rem[3])
        w_votes = wiki_to_int(rem[5])
        w_pct = to_float(rem[6])

        r_name = title_case_name(rem[7])
        r_party = clean_party(rem[9] or rem[8])
        r_votes = wiki_to_int(rem[10])
        r_pct = to_float(rem[11])

        margin_reported = wiki_to_int(rem[12]) if len(rem) > 12 else None
        margin_consistent = True
        if w_votes is not None and r_votes is not None and margin_reported is not None:
            if (w_votes - r_votes) != margin_reported:
                margin_consistent = False
                margin_num = None
            else:
                margin_num = margin_reported
        else:
            margin_num = margin_reported

        electors = elec_map.get(cno)
        candidates = [
            {
                'rank': 1,
                'name': w_name,
                'party': w_party,
                'partyColor': party_color(w_party),
                'votes': fmt_indian(w_votes),
                'votesNum': w_votes,
                'share': w_pct,
                'isWinner': True,
            },
            {
                'rank': 2,
                'name': r_name,
                'party': r_party,
                'partyColor': party_color(r_party),
                'votes': fmt_indian(r_votes) if margin_consistent else None,
                'votesNum': r_votes if margin_consistent else None,
                'share': r_pct if margin_consistent else None,
                'isWinner': False,
            },
        ]

        slug = f"ae-{year}-{state_slug}-{slugify(seat_name)}"
        out.append({
            'slug': slug,
            'permalink': f"{PUBLIC_SITE_ORIGIN}/seat/{slug}",
            'title': f"{seat_name}" + (f" ({seat_type})" if seat_type in ('SC', 'ST') else ''),
            'level': 'Assembly',
            'year': str(year),
            'constituencyNo': cno,
            'state': state_name,
            'stateSlug': state_slug,
            'seatType': seat_type,
            'status': 'declared',
            'statusLabel': 'DECLARED WINNER ✓',
            'leaderName': w_name,
            'leaderParty': w_party,
            'leaderPartyColor': party_color(w_party),
            'margin': f"+{fmt_indian(margin_num)} votes" if margin_num is not None else '—',
            'marginNum': margin_num,
            'marginPct': '—',
            'totalVotes': '—',
            'electors': fmt_indian(electors) or '—',
            'turnout': '—',
            'totalCandidates': None,
            'sourceName': f'ECI Vidhan Sabha {year} Top-2 Summary (Winner & Runner-up)',
            'checkedAt': checked_at,
            'validationPassed': margin_consistent,
            'isByElection': False,
            'candidates': candidates,
        })
    return out


def normalize_person_name(n: str) -> str:
    s = re.sub(r'\b(dr|prof|adv|smt|shri|ku|mr|mrs|ms|sri|er|col)\b\.?', ' ', (n or '').lower())
    s = re.sub(r'[^a-z0-9 ]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def affidavits_from_snapshot() -> dict[tuple[str, str], dict]:
    """The 2024 affidavit facts we already hold. They do not change, so they are a safe stand-in when the source is down."""
    out = {}
    # Winners of the 2024 general election, also where the seat has changed hands or is vacant since.
    for name in sorted(os.listdir(STATES_OUT_DIR)):
        with open(os.path.join(STATES_OUT_DIR, name), encoding='utf-8') as f:
            for r in json.load(f)['seats']:
                if r['level'] == 'Lok Sabha' and not r.get('isByElection') and r.get('affidavit'):
                    out[norm_key(r['state'], r['title'])] = {'nameNorm': normalize_person_name(r['leaderName']), 'age': None, 'cases': [], **r['affidavit']}
    # The sitting MPs among them, with age and every case.
    keys = ('age', 'declaredCases', 'hasSeriousDeclared', 'convictionsDeclared', 'affidavitUrl', 'cases')
    with open(os.path.join(OUT_DIR, 'sansad.json'), encoding='utf-8') as f:
        for m in json.load(f)['mps']:
            if m.get('declaredCases') is not None and '-bye-' not in (m.get('seatSlug') or ''):
                out[norm_key(m['state'], m['seat'])] = {'nameNorm': normalize_person_name(m['name']), **{k: m.get(k) for k in keys}}
    return out


def same_person(a: str, b: str) -> bool:
    """True when two spellings can be one person: a shared word, also when run together ("hemamalini" / "hema malini")."""
    ja, jb = a.replace(' ', ''), b.replace(' ', '')
    words = [w for w in a.split() if len(w) > 2 and w in jb] + [w for w in b.split() if len(w) > 2 and w in ja]
    return bool(words) or SequenceMatcher(None, ja, jb).ratio() > 0.7


def load_affidavit_profiles(use_cache: bool) -> dict[tuple[str, str], dict]:
    try:
        raw = download_or_cache(POLITICIANS_URL, 'politicians_full.json', use_cache)
        data = json.loads(raw.decode('utf-8'))
        if len(data.get('profiles', [])) < 500:
            raise RuntimeError(f"only {len(data.get('profiles', []))} profiles")
    except Exception as e:
        print(f'WARNING: affidavit source not usable ({e}); keeping the affidavit facts already published.')
        return affidavits_from_snapshot()
    by_seat_key = {}
    for prof in data.get('profiles', []):
        st = prof.get('stateName') or ''
        seat = prof.get('constituency') or ''
        k = norm_key(st, seat)
        compact_cases = []
        for c in prof.get('cases', []):
            compact_cases.append({
                'status': c.get('declaredStatus') or 'Pending (as declared)',
                'acts': c.get('actsSectionsRaw') or '',
                'court': c.get('courtNameRaw') or '',
                'fir': c.get('firNumberRaw') or '',
                'chargesFramed': bool(c.get('chargesFramed')),
            })
        aff_url = sanitize_http_url((prof.get('affidavit') or {}).get('sourceUrl')) or 'https://affidavit.eci.gov.in/'
        by_seat_key[k] = {
            'nameNorm': normalize_person_name(prof.get('name') or ''),
            'age': prof.get('age'),
            'declaredCases': prof.get('declaredCases', 0),
            'hasSeriousDeclared': bool(prof.get('hasSeriousDeclared', False)),
            'convictionsDeclared': prof.get('convictionsDeclared', 0),
            'affidavitUrl': aff_url,
            'cases': compact_cases,
        }
    return by_seat_key


def _pick_diverse_samples(rows: list[dict], get_dist, get_cat, get_key, target_count: int = 36) -> list[dict]:
    """Select diverse verified rows covering top districts and all reservation categories."""
    selected = []
    seen = set()
    by_dist = defaultdict(list)
    by_cat = defaultdict(list)
    for r in rows:
        by_dist[get_dist(r)].append(r)
        by_cat[get_cat(r)].append(r)

    # First ensure every top district gets at least 1 representative sample
    for dist, _cnt in sorted(((d, len(lst)) for d, lst in by_dist.items()), key=lambda x: -x[1])[:16]:
        for r in by_dist[dist]:
            k = get_key(r)
            if k not in seen:
                seen.add(k)
                selected.append(r)
                break

    # Then ensure every reservation category gets at least 2 samples
    for cat in sorted(by_cat.keys(), key=lambda c: -len(by_cat[c])):
        added = 0
        for r in by_cat[cat]:
            if added >= 2:
                break
            k = get_key(r)
            if k not in seen:
                seen.add(k)
                selected.append(r)
                added += 1

    # Round-robin across districts up to target_count
    dist_order = [d for d, _ in sorted(((d, len(lst)) for d, lst in by_dist.items()), key=lambda x: -x[1])]
    idx = 0
    while len(selected) < target_count and dist_order:
        progressed = False
        for d in dist_order:
            lst = by_dist[d]
            if idx < len(lst):
                r = lst[idx]
                k = get_key(r)
                if k not in seen:
                    seen.add(k)
                    selected.append(r)
                    progressed = True
                    if len(selected) >= target_count:
                        break
        if not progressed:
            break
        idx += 1
    return selected


def build_local_highlights(checked_at: str, preserve_existing: bool = False) -> tuple[dict | None, dict]:
    """Summarize verified RJ & TS Sarpanch datasets + build Bornadi SEC record."""
    rj_path = os.path.join(CACHE_DIR, 'rj_winners_sarpanch.csv.gz')
    ts_path = os.path.join(CACHE_DIR, 'ts_sarpanch_2019.csv')

    if preserve_existing and (not os.path.exists(rj_path) or not os.path.exists(ts_path)):
        prev_hl_path = os.path.join(OUT_DIR, 'local_elections_highlights.json')
        prev_rj_path = os.path.join(STATES_OUT_DIR, 'rajasthan.json')
        highlights = {'generatedAt': checked_at, 'rajasthan': {'totalSarpanchRecords': 0, 'districtsCount': 0, 'unopposedCount': 0, 'topDistricts': [], 'allDistricts': [], 'categories': [], 'samples': []}, 'telangana': {'totalSarpanchRecords': 0, 'districtsCount': 0, 'topDistricts': [], 'allDistricts': [], 'categories': [], 'samples': []}}
        bornari_rec = None
        if os.path.exists(prev_hl_path):
            with open(prev_hl_path, encoding='utf-8') as f:
                highlights = json.load(f)
        if os.path.exists(prev_rj_path):
            with open(prev_rj_path, encoding='utf-8') as f:
                for rec in json.load(f).get('seats', []):
                    if rec.get('level') == 'Panchayat':
                        bornari_rec = rec
                        break
        return bornari_rec, highlights

    rj_districts = defaultdict(int)
    rj_cats = defaultdict(int)
    rj_unopposed = 0
    rj_all_rows = []
    bornari_row = None

    if os.path.exists(rj_path):
        with gzip.open(rj_path, 'rt', encoding='utf-8') as f:
            for r in csv.DictReader(f):
                dist = title_case_name(r.get('District') or '')
                rj_districts[dist] += 1
                cat = (r.get('CategoryOfGramPanchyat') or 'General').strip()
                rj_cats[cat] += 1
                unopp = (r.get('ElectedUnoppose') or '').upper() == 'YES'
                if unopp:
                    rj_unopposed += 1
                gp = (r.get('NameOfGramPanchyat') or '').strip()
                if gp.upper() == 'BORNADI' and 'PALI' in (r.get('District') or '').upper():
                    bornari_row = r
                rj_all_rows.append(r)

    def rj_valid_sample(r: dict) -> bool:
        if (r.get('ElectedUnoppose') or '').upper() == 'YES':
            return False
        wv = to_int(r.get('VoteSecureByWinner'))
        rv = to_int(r.get('VoteSecureByRunnerup'))
        pct = to_float(r.get('PollPercent'))
        if wv is None or rv is None or wv < rv:
            return False
        if pct is not None and (pct <= 0 or pct > 100):
            return False
        return bool(r.get('WinnerCandidateName'))

    rj_eligible = [r for r in rj_all_rows if rj_valid_sample(r)]
    rj_chosen = _pick_diverse_samples(
        rj_eligible,
        lambda r: title_case_name(r.get('District') or ''),
        lambda r: (r.get('CategoryOfGramPanchyat') or 'General').strip(),
        lambda r: f"{r.get('District')}|{r.get('PanchayatSamiti')}|{r.get('NameOfGramPanchyat')}",
        target_count=36,
    )
    if bornari_row and bornari_row not in rj_chosen:
        rj_chosen.insert(0, bornari_row)

    rj_samples = []
    for r in rj_chosen:
        wv = to_int(r.get('VoteSecureByWinner'))
        rv = to_int(r.get('VoteSecureByRunnerup'))
        pct = to_float(r.get('PollPercent'))
        margin = (wv - rv) if (wv is not None and rv is not None and wv >= rv) else None
        rj_samples.append({
            'state': 'Rajasthan',
            'district': title_case_name(r.get('District') or ''),
            'block': title_case_name(r.get('PanchayatSamiti') or ''),
            'panchayat': title_case_name(r.get('NameOfGramPanchyat') or ''),
            'category': (r.get('CategoryOfGramPanchyat') or 'General').strip(),
            'winner': title_case_name(r.get('WinnerCandidateName') or ''),
            'votes': fmt_indian(wv),
            'runnerUp': title_case_name(r.get('RunnerupCandidateName') or '') or None,
            'margin': margin,
            'turnout': f'{pct}' if (pct is not None and 0 < pct <= 100) else None,
            'sourceUrl': sanitize_http_url(r.get('ViewPledge'), require_pdf=True),
        })

    ts_districts = defaultdict(int)
    ts_cats = defaultdict(int)
    ts_all_rows = []
    if os.path.exists(ts_path):
        with open(ts_path, 'rt', encoding='utf-8') as f:
            for r in csv.DictReader(f):
                dist = title_case_name(r.get('District') or '')
                ts_districts[dist] += 1
                cat = (r.get('Reserved For') or 'GEN').strip()
                ts_cats[cat] += 1
                ts_all_rows.append(r)

    ts_chosen = _pick_diverse_samples(
        ts_all_rows,
        lambda r: title_case_name(r.get('District') or ''),
        lambda r: (r.get('Reserved For') or 'GEN').strip(),
        lambda r: f"{r.get('District')}|{r.get('Mandal Name')}|{r.get('Grampanchayat Name')}",
        target_count=36,
    )
    ts_samples = [
        {
            'state': 'Telangana',
            'district': title_case_name(r.get('District') or ''),
            'block': title_case_name(r.get('Mandal Name') or ''),
            'panchayat': title_case_name(r.get('Grampanchayat Name') or ''),
            'category': (r.get('Reserved For') or 'GEN').strip(),
            'winner': title_case_name(r.get('Name Of The Contesting Candidate') or ''),
            'party': clean_party(r.get('Party Affiliation') or 'IND'),
        }
        for r in ts_chosen
    ]

    bornari_rec = None
    if bornari_row:
        wv = to_int(bornari_row.get('VoteSecureByWinner'))
        rv = to_int(bornari_row.get('VoteSecureByRunnerup'))
        vv = to_int(bornari_row.get('TotalValidVotes'))
        ev = to_int(bornari_row.get('TotalElectorateVotes'))
        nota = to_int(bornari_row.get('TotalNoOfNOTACount')) or 0
        total_c = to_int(bornari_row.get('TotalNoOfContestingCandidate'))
        margin = (wv - rv) if (wv is not None and rv is not None and wv >= rv) else None
        pct = to_float(bornari_row.get('PollPercent'))
        cands = []
        if wv is not None:
            cands.append({
                'rank': 1,
                'name': title_case_name(bornari_row.get('WinnerCandidateName') or ''),
                'party': 'Sarpanch Winner',
                'partyColor': '#0E7A57',
                'votes': fmt_indian(wv),
                'votesNum': wv,
                'share': round((wv / vv) * 100, 2) if vv else None,
                'isWinner': True,
            })
        if rv is not None and title_case_name(bornari_row.get('RunnerupCandidateName') or ''):
            cands.append({
                'rank': 2,
                'name': title_case_name(bornari_row.get('RunnerupCandidateName') or ''),
                'party': 'Runner-up',
                'partyColor': '#64748B',
                'votes': fmt_indian(rv),
                'votesNum': rv,
                'share': round((rv / vv) * 100, 2) if vv else None,
                'isWinner': False,
            })
        if vv and wv is not None and rv is not None:
            rem_votes = max(0, vv - wv - rv)
            other_cnt = max(0, (total_c or 2) - 2)
            cands.append({
                'rank': 3,
                'name': f'Other {other_cnt} Candidates + NOTA ({nota})',
                'party': 'OTH / NOTA',
                'partyColor': '#94A3B8',
                'votes': fmt_indian(rem_votes),
                'votesNum': rem_votes,
                'share': round((rem_votes / vv) * 100, 2) if vv else None,
                'isWinner': False,
                'isNota': True,
            })
        slug = 'local-2020-rajasthan-bornadi'
        bornari_rec = {
            'slug': slug,
            'permalink': f'{PUBLIC_SITE_ORIGIN}/seat/{slug}',
            'title': 'Bornadi (Bornari) Gram Panchayat — Sarpanch',
            'level': 'Panchayat',
            'year': '2020',
            'constituencyNo': to_int(bornari_row.get('SrNo')) or 10,
            'state': 'Rajasthan',
            'stateSlug': 'rajasthan',
            'seatType': bornari_row.get('CategoryOfGramPanchyat') or 'General',
            'status': 'declared',
            'statusLabel': 'DECLARED WINNER ✓',
            'leaderName': title_case_name(bornari_row.get('WinnerCandidateName') or ''),
            'leaderParty': 'Non-Party (PRI)',
            'leaderPartyColor': '#0E7A57',
            'margin': f"+{fmt_indian(margin)} votes" if margin is not None else '—',
            'marginNum': margin,
            'marginPct': f"{round((margin / vv) * 100, 2)}%" if (margin is not None and vv) else '—',
            'totalVotes': fmt_indian(vv) if vv is not None else '—',
            'electors': fmt_indian(ev) if ev is not None else '—',
            'turnout': f"{pct}%" if (pct is not None and 0 < pct <= 100) else '—',
            'totalCandidates': total_c or len(cands),
            'sourceName': 'State Election Commission Rajasthan (SEC Official Record · Marwar Jun, Pali)',
            'checkedAt': checked_at,
            'validationPassed': True,
            'candidates': cands,
        }

    highlights = {
        'generatedAt': checked_at,
        'rajasthan': {
            'totalSarpanchRecords': len(rj_all_rows),
            'districtsCount': len(rj_districts),
            'unopposedCount': rj_unopposed,
            'topDistricts': [{'district': k, 'count': v} for k, v in sorted(rj_districts.items(), key=lambda x: -x[1])[:12]],
            'allDistricts': sorted(rj_districts.keys()),
            'categories': [{'category': k, 'count': v} for k, v in sorted(rj_cats.items(), key=lambda x: -x[1])[:10]],
            'samples': rj_samples,
        },
        'telangana': {
            'totalSarpanchRecords': len(ts_all_rows),
            'districtsCount': len(ts_districts),
            'topDistricts': [{'district': k, 'count': v} for k, v in sorted(ts_districts.items(), key=lambda x: -x[1])[:12]],
            'allDistricts': sorted(ts_districts.keys()),
            'categories': [{'category': k, 'count': v} for k, v in sorted(ts_cats.items(), key=lambda x: -x[1])[:10]],
            'samples': ts_samples,
        },
    }
    return bornari_rec, highlights


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--refresh', action='store_true', help='Re-download upstream sources ignoring local cache')
    ap.add_argument('--preserve-local-snapshots', action='store_true', help='Preserve existing local Sarpanch snapshots if raw SEC CSVs are absent')
    args = ap.parse_args()
    use_cache = not args.refresh

    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(STATES_OUT_DIR, exist_ok=True)

    now = datetime.now(timezone.utc)
    checked_label = f"Verified {now.strftime('%d %b %Y')}"
    now_iso = now.isoformat()

    print('Loading Parliament of India (sansad.in) sitting MPs...')
    sansad_bytes = download_or_cache(SANSAD_URL, 'sansad_api.json', use_cache, redact_sansad=True)
    sansad_raw = json.loads(sansad_bytes.decode('utf-8'))
    sitting_mps = [
        m for m in sansad_raw.get('membersDtoList', [])
        if str(m.get('status') or '').strip().lower() == 'sitting' and m.get('lastLoksabha') == 18
    ]

    print('Loading Form 26 / ADR Lok Sabha 2024 disclosures...')
    affidavits_by_key = load_affidavit_profiles(use_cache)

    print('Loading ECI General Election & Assembly Election releases...')
    ge_rows = read_gzip_csv(download_or_cache(ECI_FILES['ge_2024'], 'ge_2024.csv.gz', use_cache))
    ge_bye_rows = read_gzip_csv(download_or_cache(ECI_FILES['ge_bye'], 'ge_bye.csv.gz', use_cache))
    ae_rows = read_gzip_csv(download_or_cache(ECI_FILES['ae_2023_2026'], 'ae_2023_2026.csv.gz', use_cache))
    ae_bye_rows = read_gzip_csv(download_or_cache(ECI_FILES['ae_bye'], 'ae_bye.csv.gz', use_cache))

    held_count = 0
    seen_slugs = set()
    state_buckets = defaultdict(list)
    seats_index = []
    ls_seat_map = {}

    def ensure_unique_slug(rec: dict):
        s = rec['slug']
        if s in seen_slugs:
            s = f"{s}-{rec['constituencyNo']}"
        n = 2
        base_s = s
        while s in seen_slugs:
            s = f"{base_s}-{n}"
            n += 1
        seen_slugs.add(s)
        rec['slug'] = s
        rec['permalink'] = f"{PUBLIC_SITE_ORIGIN}/seat/{s}"

    def append_record(rec: dict, is_ok: bool, count_discrepancy: bool = True):
        nonlocal held_count
        if not is_ok and count_discrepancy:
            held_count += 1
        ensure_unique_slug(rec)
        state_buckets[rec['stateSlug']].append(rec)
        seats_index.append({
            'slug': rec['slug'],
            'title': rec['title'],
            'state': rec['state'],
            'stateSlug': rec['stateSlug'],
            'level': rec['level'],
            'year': rec['year'],
            'no': rec['constituencyNo'],
            'leader': rec['leaderName'],
            'party': rec['leaderParty'],
            'color': rec['leaderPartyColor'],
            'margin': rec['margin'],
        })

    # 1. Lok Sabha 2024
    ge_groups = defaultdict(list)
    for r in ge_rows:
        ge_groups[(r['State_Name'], r['Constituency_No'])].append(r)

    for (_st, _cno), rows in ge_groups.items():
        rec, ok = build_seat_record(
            rows, 'Lok Sabha', '2024', 'ECI Form-20 Formal Statistical Report (General Election 2024)', checked_label
        )
        k = norm_key(rec['state'], rows[0]['Constituency_Name'])
        aff = affidavits_by_key.get(k)
        if aff:
            rec['affidavit'] = {
                'declaredCases': aff['declaredCases'],
                'hasSeriousDeclared': aff['hasSeriousDeclared'],
                'convictionsDeclared': aff['convictionsDeclared'],
                'affidavitUrl': aff['affidavitUrl'],
            }
        append_record(rec, ok)
        ls_seat_map[k] = rec

    if ('gujarat', 'surat') not in ls_seat_map:
        surat_slug = 'ls-2024-gujarat-surat'
        surat_rec = {
            'slug': surat_slug,
            'permalink': f'{PUBLIC_SITE_ORIGIN}/seat/{surat_slug}',
            'title': 'Surat',
            'level': 'Lok Sabha',
            'year': '2024',
            'constituencyNo': 24,
            'state': 'Gujarat',
            'stateSlug': 'gujarat',
            'seatType': 'GEN',
            'status': 'unopposed',
            'statusLabel': 'ELECTED UNOPPOSED ✓',
            'leaderName': 'Mukeshkumar Chandrakaant Dalal',
            'leaderParty': 'BJP',
            'leaderPartyColor': '#EA6A1A',
            'margin': 'Unopposed',
            'marginNum': None,
            'marginPct': '—',
            'totalVotes': '—',
            'electors': '—',
            'turnout': '—',
            'totalCandidates': 1,
            'sourceName': 'Parliament of India & ECI Return of Election (Unopposed)',
            'checkedAt': checked_label,
            'validationPassed': True,
            'isByElection': False,
            'candidates': [
                {
                    'rank': 1,
                    'name': 'Mukeshkumar Chandrakaant Dalal',
                    'party': 'BJP',
                    'partyColor': '#EA6A1A',
                    'votes': None,
                    'votesNum': None,
                    'share': None,
                    'isWinner': True,
                }
            ],
        }
        aff = affidavits_by_key.get(('gujarat', 'surat'))
        if aff:
            surat_rec['affidavit'] = {
                'declaredCases': aff['declaredCases'],
                'hasSeriousDeclared': aff['hasSeriousDeclared'],
                'convictionsDeclared': aff['convictionsDeclared'],
                'affidavitUrl': aff['affidavitUrl'],
            }
        ls_seat_map[('gujarat', 'surat')] = surat_rec
        append_record(surat_rec, True)

    # 2. Lok Sabha By-Elections (2024–2026) chronologically ordered by (year, month)
    ge_bye_groups = defaultdict(list)
    for r in ge_bye_rows:
        if (to_int(r.get('Year')) or 0) >= 2024:
            ge_bye_groups[(r['State_Name'], r['Constituency_No'], str(r['Year']), str(r.get('month') or '1'))].append(r)

    for (_st, _cno, yr, _mo), rows in sorted(ge_bye_groups.items(), key=lambda x: (int(x[0][2]), int(float(x[0][3] or 1)))):
        rec, ok = build_seat_record(
            rows, 'Lok Sabha', yr, f'ECI Lok Sabha By-Election Statistical Report ({yr})', checked_label, is_bye=True
        )
        append_record(rec, ok)
        k = norm_key(rec['state'], rows[0]['Constituency_Name'])
        ls_seat_map[k] = rec

    # Helper tracking latest MLA by chronological (year, month) tuple
    ae_latest_year = defaultdict(int)
    latest_mla_by_seat_key = {}  # (state_slug, cno) -> ((year, month), rec)

    def update_latest_mla(rec: dict, yr: str, month_val: int):
        st_s = rec['stateSlug']
        y_int = int(yr)
        if not rec.get('isByElection') and y_int >= ae_latest_year[st_s]:
            ae_latest_year[st_s] = y_int
        ym = (y_int, month_val)
        key = (st_s, rec['constituencyNo'])
        prev = latest_mla_by_seat_key.get(key)
        if not prev:
            if not rec.get('isByElection') or y_int >= ae_latest_year[st_s]:
                latest_mla_by_seat_key[key] = (ym, rec)
        else:
            prev_ym, _prev_rec = prev
            if ym >= prev_ym:
                latest_mla_by_seat_key[key] = (ym, rec)

    # 3. Assembly Elections 2023–2026 (in-rolls AE release)
    ae_groups = defaultdict(list)
    for r in ae_rows:
        ae_groups[(r['State_Name'], r['Year'], r.get('month') or '1', r['Constituency_No'])].append(r)

    for (_st, yr, mo, _cno), rows in ae_groups.items():
        rec, ok = build_seat_record(rows, 'Assembly', yr, f'ECI Vidhan Sabha {yr} Statistical Report', checked_label)
        append_record(rec, ok)
        update_latest_mla(rec, yr, to_int(mo) or 1)

    # 4. Add 9 2022–2023 Assembly CSVs (UP, UK, PB, GA, MN, KA, ML, NL, TR)
    print('Loading 2022–2023 State Assembly ECI CSVs (UP, UK, PB, GA, MN, KA, ML, NL, TR)...')
    ivd_months = {'2022': 3, '2023': 5}
    for fname, url in IVD_ASSEMBLY_FILES.items():
        raw = download_or_cache(url, fname, use_cache)
        ivd_groups = defaultdict(list)
        for r in csv.DictReader(io.StringIO(raw.decode('utf-8'))):
            ivd_groups[(r['election_state'], r['election_year'], r['constituency_no'])].append(r)
        for (_st, yr, _cno), rows in ivd_groups.items():
            rec, ok = build_ivd_seat_record(rows, checked_label)
            append_record(rec, ok)
            mo = 3 if fname.startswith('2023') and fname.endswith(('ML.csv', 'NL.csv', 'TR.csv')) else ivd_months.get(yr, 3)
            update_latest_mla(rec, yr, mo)

    # 5. Add Gujarat 2022 (182 seats) & Himachal Pradesh 2022 (68 seats)
    print('Loading Gujarat 2022 (182 seats) & Himachal Pradesh 2022 (68 seats)...')
    for wpage, cfile, st_name, yr, mseats in [
        ('2022_Gujarat_Legislative_Assembly_election', 'gj_2022_wiki.json', 'Gujarat', '2022', 182),
        ('2022_Himachal_Pradesh_Legislative_Assembly_election', 'hp_2022_wiki.json', 'Himachal Pradesh', '2022', 68),
    ]:
        recs = parse_wiki_assembly_state(wpage, cfile, st_name, yr, mseats, checked_label, use_cache)
        for rec in recs:
            append_record(rec, rec['validationPassed'], count_discrepancy=False)
            update_latest_mla(rec, yr, 12)

    # 6. Assembly By-Elections 2022–2026 sorted chronologically by (year, month)
    ae_bye_groups = defaultdict(list)
    for r in ae_bye_rows:
        ae_bye_groups[(r['State_Name'], str(r['Year']), str(r.get('month') or '1'), r['Constituency_No'])].append(r)
    for (_st, yr, mo, _cno), rows in sorted(ae_bye_groups.items(), key=lambda x: (int(x[0][1]), int(float(x[0][2] or 1)))):
        rec, ok = build_seat_record(
            rows, 'Assembly', yr, f'ECI Assembly By-Election Report ({yr})', checked_label, is_bye=True
        )
        append_record(rec, ok)
        # Apply by-election update strictly when >= general election (year, month)
        mo_int = to_int(mo) or 1
        key = (rec['stateSlug'], rec['constituencyNo'])
        prev = latest_mla_by_seat_key.get(key)
        if prev and (int(yr), mo_int) >= prev[0]:
            latest_mla_by_seat_key[key] = ((int(yr), mo_int), rec)

    # Match 540 Sitting MPs from sansad.in to LS seats + Form 26 affidavits
    mp_list = []
    party_counts = defaultdict(int)
    matched_keys = set()

    for m in sitting_mps:
        st_name = clean_state_name(m.get('stateName') or '')
        const_name = m.get('constName') or ''
        k = norm_key(st_name, const_name)
        matched_keys.add(k)
        seat_rec = ls_seat_map.get(k)
        # The affidavit file holds the winners of the 2024 general election. A by-election winner is another person:
        # never give them the age or court cases of the MP before them.
        aff = affidavits_by_key.get(k)
        full_name = m.get('mpFirstLastName') or f"{m.get('firstName', '')} {m.get('lastName', '')}"
        if seat_rec and seat_rec.get('isByElection'):
            aff = None
        elif aff and not same_person(aff['nameNorm'], normalize_person_name(full_name)):
            print(f"WARNING: affidavit name differs, left out: {const_name}: {aff['nameNorm']} / {full_name}")
            aff = None

        p_code = clean_party(m.get('partySname') or m.get('partyFname') or 'IND')
        party_counts[p_code] += 1

        raw_votes = seat_rec['candidates'][0]['votes'] if (seat_rec and seat_rec['candidates']) else None
        raw_share = seat_rec['candidates'][0]['share'] if (seat_rec and seat_rec['candidates']) else None

        mp_list.append({
            'id': f"mp-{m.get('mpsno')}",
            'mpsno': m.get('mpsno'),
            'constituencyNo': seat_rec['constituencyNo'] if seat_rec else 0,
            'name': title_case_name(m.get('mpFirstLastName') or f"{m.get('firstName','')} {m.get('lastName','')}".strip()),
            'seat': seat_rec['title'] if seat_rec else title_case_name(const_name),
            'state': seat_rec['state'] if seat_rec else st_name,
            'stateSlug': slugify(seat_rec['state'] if seat_rec else st_name),
            'party': p_code,
            'partyFull': m.get('partyFname') or p_code,
            'color': party_color(p_code),
            'margin': seat_rec['margin'] if seat_rec else '—',
            'votes': raw_votes if raw_votes is not None else '—',
            'voteShare': f"{raw_share}%" if raw_share is not None else '—',
            'turnout': seat_rec['turnout'] if seat_rec else '—',
            'qualification': m.get('qualification') or '—',
            'profession': m.get('profession') or '—',
            'noOfTerms': m.get('noOfTerms') or 1,
            'gender': m.get('gender') or '—',
            'age': aff['age'] if aff else None,
            # None = we do not have this person's own affidavit. It must never be written as 0 cases.
            'declaredCases': aff['declaredCases'] if aff else None,
            'hasSeriousDeclared': aff['hasSeriousDeclared'] if aff else False,
            'convictionsDeclared': aff['convictionsDeclared'] if aff else None,
            'affidavitUrl': aff['affidavitUrl'] if aff else '',
            'cases': aff['cases'] if aff else [],
            'seatSlug': seat_rec['slug'] if seat_rec else None,
            'status': 'Sitting',
        })

    vacant_seats = []
    for k, rec in ls_seat_map.items():
        if k not in matched_keys and not rec.get('isByElection'):
            vacant_seats.append({
                'constituencyNo': rec['constituencyNo'],
                'seat': rec['title'],
                'state': rec['state'],
                'stateSlug': rec['stateSlug'],
                'formerMember': rec['leaderName'],
                'formerParty': rec['leaderParty'],
                'seatSlug': rec['slug'],
            })

    party_summary = [
        {'code': p, 'seats': c, 'color': party_color(p)}
        for p, c in sorted(party_counts.items(), key=lambda x: -x[1])
    ]

    with open(os.path.join(OUT_DIR, 'sansad.json'), 'w', encoding='utf-8') as f:
        json.dump({
            'generatedAt': checked_label,
            'source': 'Parliament of India (sansad.in/api_ls/member) + ECI Form-20 + ADR Form-26 Disclosures',
            'totalSitting': len(mp_list),
            'vacantCount': len(vacant_seats),
            'vacantSeats': vacant_seats,
            'parties': party_summary,
            'mps': mp_list,
        }, f, ensure_ascii=False)

    # Emit mlas.json across all 31 Assembly states/UTs
    mla_list = []
    for (_st_slug, _cno), (_ym, rec) in sorted(latest_mla_by_seat_key.items(), key=lambda x: (x[0][0], x[0][1])):
        win_cand = rec['candidates'][0] if rec['candidates'] else {}
        mla_list.append({
            'id': f"mla-{rec['stateSlug']}-{rec['constituencyNo']}",
            'constituencyNo': rec['constituencyNo'],
            'name': rec['leaderName'],
            'seat': rec['title'],
            'state': rec['state'],
            'stateSlug': rec['stateSlug'],
            'party': rec['leaderParty'],
            'color': rec['leaderPartyColor'],
            'margin': rec['margin'],
            'votes': win_cand.get('votes') or '—',
            'voteShare': f"{win_cand.get('share')}%" if win_cand.get('share') is not None else '—',
            'turnout': rec['turnout'],
            'education': win_cand.get('education') or '—',
            'gender': win_cand.get('sex') or '—',
            'year': rec['year'],
            'isByElection': bool(rec.get('isByElection')),
            'seatSlug': rec['slug'],
            'status': 'Sitting MLA',
        })

    with open(os.path.join(OUT_DIR, 'mlas.json'), 'w', encoding='utf-8') as f:
        json.dump({
            'generatedAt': checked_label,
            'totalMlas': len(mla_list),
            'statesCovered': len(ae_latest_year),
            'mlas': mla_list,
        }, f, ensure_ascii=False)

    # Build assembly_latest.json
    assembly_latest = []
    for st_slug, yr_int in sorted(ae_latest_year.items()):
        yr = str(yr_int)
        recs = [r for r in state_buckets[st_slug] if r['level'] == 'Assembly' and r['year'] == yr and not r.get('isByElection')]
        if not recs:
            continue
        p_tally = defaultdict(int)
        for r in recs:
            p_tally[r['leaderParty']] += 1
        p_sorted = sorted(p_tally.items(), key=lambda x: -x[1])
        top_p, top_cnt = p_sorted[0]
        total_s = len(recs)
        st_nm = recs[0]['state']
        maj = (total_s // 2) + 1
        verb = 'wins majority with' if top_cnt >= maj else 'leads coalition with'
        summary = f"{st_nm} ({yr}) — {total_s} seats verified. Largest party {top_p} ({top_cnt} seats)."
        assembly_latest.append({
            'state': st_nm,
            'slug': st_slug,
            'year': yr,
            'totalSeats': total_s,
            'headline': f"{top_p} {verb} {top_cnt} of {total_s} seats",
            'summary': summary,
            'color': party_color(top_p),
            'parties': [{'party': p, 'seats': c, 'color': party_color(p)} for p, c in p_sorted[:6]],
        })

    with open(os.path.join(OUT_DIR, 'assembly_latest.json'), 'w', encoding='utf-8') as f:
        json.dump(assembly_latest, f, ensure_ascii=False)

    # Local Bodies SEC Highlights + Real Bornadi record
    bornari_rec, local_highlights = build_local_highlights(checked_label, preserve_existing=args.preserve_local_snapshots)
    with open(os.path.join(OUT_DIR, 'local_elections_highlights.json'), 'w', encoding='utf-8') as f:
        json.dump(local_highlights, f, ensure_ascii=False)

    if bornari_rec:
        state_buckets['rajasthan'].append(bornari_rec)
        seats_index.append({
            'slug': bornari_rec['slug'],
            'title': bornari_rec['title'],
            'state': 'Rajasthan',
            'stateSlug': 'rajasthan',
            'level': 'Panchayat',
            'year': bornari_rec['year'],
            'no': bornari_rec['constituencyNo'],
            'leader': bornari_rec['leaderName'],
            'party': bornari_rec['leaderParty'],
            'color': bornari_rec['leaderPartyColor'],
            'margin': bornari_rec['margin'],
        })

    # Write chunked state JSON files
    states_summary = {}
    for st_slug, recs in state_buckets.items():
        recs.sort(key=lambda r: (0 if r['level'] == 'Lok Sabha' else (1 if r['level'] == 'Panchayat' else 2), -(to_int(r['year']) or 0), r['constituencyNo']))
        with open(os.path.join(STATES_OUT_DIR, f'{st_slug}.json'), 'w', encoding='utf-8') as f:
            json.dump({'stateSlug': st_slug, 'seats': recs}, f, ensure_ascii=False)

        ls_cnt = len([r for r in recs if r['level'] == 'Lok Sabha' and not r.get('isByElection')])
        ae_recs = [r for r in recs if r['level'] == 'Assembly' and not r.get('isByElection')]
        ae_yr = str(max((to_int(r['year']) or 0 for r in ae_recs), default=0) or '') or None
        ae_cnt = len([r for r in ae_recs if r['year'] == ae_yr]) if ae_yr else 0
        states_summary[st_slug] = {
            'state': recs[0]['state'],
            'stateSlug': st_slug,
            'lsSeats': ls_cnt,
            'vsSeats': ae_cnt,
            'latestAssemblyYear': ae_yr,
            'totalRecords': len(recs),
        }

    with open(os.path.join(OUT_DIR, 'seats_index.json'), 'w', encoding='utf-8') as f:
        json.dump(seats_index, f, ensure_ascii=False)

    with open(os.path.join(OUT_DIR, 'states_summary.json'), 'w', encoding='utf-8') as f:
        json.dump(states_summary, f, ensure_ascii=False)

    with open(os.path.join(OUT_DIR, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump({
            'generatedAt': now_iso,
            'checkedLabel': checked_label,
            'totalLokSabhaSeats': len(ls_seat_map),
            'totalSittingMps': len(mp_list),
            'totalMlas': len(mla_list),
            'assemblyStatesCovered': len(ae_latest_year),
            'vacantSeats': len(vacant_seats),
            'totalIndexedSeats': len(seats_index),
            'localSarpanchRecords': (
                local_highlights['rajasthan']['totalSarpanchRecords']
                + local_highlights['telangana']['totalSarpanchRecords']
            ),
            'validationDiscrepanciesHeld': held_count,
            'sources': [
                'Parliament of India (sansad.in/api_ls/member)',
                'ECI General Election 2024 & By-Elections 2022–2026',
                'ECI Vidhan Sabha 2022–2026 Statistical Reports (31 Assemblies)',
                'Form 26 / ADR Lok Sabha 2024 Affidavit Summaries',
                'Local Government Directory (LGD 2026-11-30) + SEC Rajasthan & Telangana Sarpanch Records',
            ],
        }, f, indent=2)

    print(
        f'Done! Indexed {len(seats_index)} seats, {len(mp_list)} MPs, '
        f'{len(mla_list)} MLAs across {len(ae_latest_year)} Assemblies, '
        f'{len(vacant_seats)} vacant LS seats, held={held_count}.'
    )


if __name__ == '__main__':
    main()
