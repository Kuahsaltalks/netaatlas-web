"""One-off import for the sarpanch pages (phase 2, SP-G0, SP-G9, SP-G10). Run again only when the raw data changes.

  python3 -I scripts/sarpanch-data.py <rajasthan-sarpanch-2026.json> <netaatlas.db>

Writes (kept in the repo, read by scripts/build-panchayat.mjs):
  data/sarpanch/rajasthan-2026.json.gz      every Oct-Nov 2026 result, numbers exactly as SEC Rajasthan published them
  data/sarpanch/rajasthan-previous.json.gz  the earlier result (2020-2022) of a 2026 panchayat, where the match is sure
  data/sarpanch/telangana-2019.json.gz      the 2019 winners (SEC Telangana sarpanch roll; no votes in the source)
  data/sarpanch/check-old-names.csv         doubtful old/new spellings for a person to check; these are NOT linked
Never store phone numbers, assets or education from the SEC pages.
"""
import collections, csv, difflib, gzip, json, re, sqlite3, sys

raw26, db = sys.argv[1], sys.argv[2]
OUT = 'data/sarpanch/'


def dump(name, obj):
    with gzip.GzipFile(OUT + name, 'wb', mtime=0) as f:
        f.write(json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode('utf8'))


def slugify(s):
    return re.sub(r'(^-|-$)', '', re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', ' and ')))


def tidy(s):
    """'Teja KA Was' -> 'Teja Ka Was', 'Atmakur_s' -> 'Atmakur (S)', 'PEDDAPALLY' -> 'Peddapally'"""
    s = re.sub(r'\s+', ' ', s or '').strip()
    s = re.sub(r'_([a-z])$', lambda m: ' (%s)' % m.group(1).upper(), s, flags=re.I)
    def w(x):
        l = re.sub(r'[^A-Za-z]', '', x)
        return x[0] + x[1:].lower() if len(l) >= 2 and l == l.upper() and not re.search(r'\d', x) else x
    return ' '.join(w(x) for x in s.split(' '))


CAT = {'General': 'gen', 'OBC': 'obc', 'SC': 'sc', 'ST': 'st', 'UR': 'gen', 'BC': 'obc'}


def cat(c):
    m = re.match(r'(General|OBC|SC|ST|UR|BC)\s*(?:\((Woman|G|W)\))?$', c)
    return CAT[m.group(1)], int((m.group(2) or 'G') != 'G')


# ---- Rajasthan 2026
rows, waiting = [], []
F26 = ['slug', 'd', 'bl', 'gp', 'c', 'w', 'win', 'v', 'ru', 'rv', 'el', 'pol', 'val', 'rej', 'nc', 'nota', 'uo', 'bad', 'u']
for x in json.load(open(raw26, encoding='utf8')):
    if not x.get('winner'):
        waiting.append([x['gramPanchayat'], x['block'], x['district']])
        continue
    c, w = cat(x['reservedFor'])
    uo = int(x['unopposed'])
    rows.append([x['slug'], x['district'], x['block'], x['gramPanchayat'], c, w, x['winner'], x['winnerVotes'], x['runnerUp'], x['runnerUpVotes'],
                 x['electors'] if not uo or (x['electors'] or 0) > 1 else None, None if uo else x['votesPolled'], None if uo else x['validVotes'],
                 None if uo else x['rejectedVotes'], x['candidates'], None if uo else x['nota'], uo, ' '.join(x['secNumbersDontAddUp'] or []), x['winnerPledgePdf'] or ''])
dump('rajasthan-2026.json.gz', {'year': 2026, 'checked': '9 Dec 2026', 'waiting': waiting, 'f': F26, 'r': rows})

# ---- earlier Rajasthan results, linked by place + name
con = sqlite3.connect(db)
con.row_factory = sqlite3.Row
old = [dict(r) for r in con.execute("select * from local_results where state_slug='rajasthan'")]
MON = {m: i for i, m in enumerate(['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'])}


def when(y):
    m = re.match(r'([A-Za-z]{3}).*?(\d{4})$', y)
    return int(m.group(2)) * 12 + MON[m.group(1).upper()]


def key(s):
    """The same village is spelled many ways: Bornadi = Bornari, Lalavandi = Lalawandi, Mazavada = Majawada."""
    s = re.sub(r'[^a-z]', '', s.lower())
    for a, b in (('w', 'v'), ('z', 'j'), ('ee', 'i'), ('oo', 'u'), ('aa', 'a'), ('ou', 'au'), ('kh', 'k'), ('h', ''), ('d', 'r')):
        s = s.replace(a, b)
    return re.sub(r'(.)\1', r'\1', s)


OLD_D = {'S. Madhopur': 'Sawai Madhopur', 'Sri Ganganagar': 'Ganganagar', 'Chittaurgarh': 'Chittorgarh', 'Jalor': 'Jalore', 'Dhaulpur': 'Dholpur'}
# districts made in 2023 and the districts they were cut from
FROM = {'Phalodi': ['Jodhpur'], 'Balotra': ['Barmer'], 'Beawar': ['Ajmer', 'Pali', 'Rajsamand', 'Bhilwara'], 'Deeg': ['Bharatpur'],
        'Deedwana-Kuchaman': ['Nagaur'], 'Khairthal-Tijara': ['Alwar'], 'Kotputli-Behror': ['Jaipur', 'Alwar'], 'Salumber': ['Udaipur']}
for o in old:
    o['d'] = OLD_D.get(o['district'], o['district'])
    o['bl'] = tidy(re.sub(r'\s*Panchayat Samiti$', '', o['block']))
    o['gp'] = tidy(o['panchayat'])
new_d = {r[1] for r in rows}
print('old districts not in 2026:', sorted({o['d'] for o in old} - new_d))

# one place = district + block + name; keep its latest earlier result
last = {}
for o in old:
    k = (o['d'], o['bl'], o['gp'])
    if k not in last or when(o['year']) > when(last[k]['year']):
        last[k] = o
olds = list(last.values())
link, used = {}, set()


def run(label, kn, ko):
    a, b = collections.defaultdict(list), collections.defaultdict(list)
    for r in rows:
        if r[0] not in link:
            for k in kn(r): a[k].append(r)
    for i, o in enumerate(olds):
        if i not in used: b[ko(o)].append(i)
    n = 0
    for k, rs in a.items():
        if len(rs) == 1 and len(b.get(k, [])) == 1 and rs[0][0] not in link and b[k][0] not in used:
            link[rs[0][0]] = b[k][0]; used.add(b[k][0]); n += 1
    print(label, n)


exact = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
run('same district, block, name', lambda r: [(r[1], key(r[2]), exact(r[3]))], lambda o: (o['d'], key(o['bl']), exact(o['gp'])))
run('same district, block, other spelling', lambda r: [(r[1], key(r[2]), key(r[3]))], lambda o: (o['d'], key(o['bl']), key(o['gp'])))
run('same district, new block, same name', lambda r: [(r[1], exact(r[3]))], lambda o: (o['d'], exact(o['gp'])))
run('new district, same block and name', lambda r: [(p, key(r[2]), key(r[3])) for p in FROM.get(r[1], [])], lambda o: (o['d'], key(o['bl']), key(o['gp'])))
run('new district, same name', lambda r: [(p, exact(r[3])) for p in FROM.get(r[1], [])], lambda o: (o['d'], exact(o['gp'])))
print('linked', len(link), 'of', len(rows), '| old places', len(olds))

FP = ['slug', 'y', 'when', 'd', 'bl', 'gp', 'c', 'w', 'win', 'v', 'ru', 'mg', 'uo', 'u']
prev = []
for s, i in link.items():
    o = olds[i]
    c, w = cat(o['category'])
    prev.append([s, int(o['year'][-4:]), o['year'], o['d'], o['bl'], o['gp'], c, w, tidy(o['winner_name']), o['winner_votes'], tidy(o['runner_up_name']) or None,
                 None if o['unopposed'] else o['margin'], int(o['unopposed'] or 0), o['source_url'] or ''])
dump('rajasthan-previous.json.gz', {'f': FP, 'r': sorted(prev)})

# near misses in the same block, for a person to check
left = collections.defaultdict(list)
for i, o in enumerate(olds):
    if i not in used: left[(o['d'], key(o['bl']))].append(o)
with open(OUT + 'check-old-names.csv', 'w', newline='', encoding='utf-8-sig') as f:
    cw = csv.writer(f)
    cw.writerow(['District', 'Block', 'Name in 2026', 'Name in 2020-22', 'Same place? (yes/no)', 'Slug 2026'])
    n = 0
    for r in sorted(rows):
        if r[0] in link: continue
        # block AND spelling both changed: probably the same place, but a person should say so
        far = [o for i, o in enumerate(olds) if i not in used and o['d'] == r[1] and key(o['gp']) == key(r[3]) and key(o['bl']) != key(r[2])]
        if len(far) == 1 and len(key(r[3])) > 4:
            cw.writerow([r[1], r[2], r[3], far[0]['gp'] + ' (' + far[0]['bl'] + ' block)', '', r[0]]); n += 1
            continue
        for o in left.get((r[1], key(r[2])), []):
            if difflib.SequenceMatcher(None, key(r[3]), key(o['gp'])).ratio() >= 0.8:
                cw.writerow([r[1], r[2], r[3], o['gp'], '', r[0]]); n += 1
print('doubtful pairs for a person to check', n)

# ---- Telangana 2019
T, seen = [], collections.Counter()
tel = [dict(r) for r in con.execute("select * from local_results where state_slug='telangana' order by district, block, panchayat, id")]
for o in tel: seen[(o['district'], slugify(tidy(o['panchayat'])))] += 1
slugs = set()
for o in tel:
    d = re.sub(r'-([a-z])', lambda m: '-' + m.group(1).upper(), tidy(o['district']))
    bl, gp = tidy(o['block']), tidy(o['panchayat'])
    c, w = cat(o['category'])
    s = 'local-2019-telangana-' + slugify(d) + '-' + (slugify(bl) + '-' if seen[(o['district'], slugify(gp))] > 1 else '') + slugify(gp)
    base, n = s, 2
    while s in slugs: s = '%s-%d' % (base, n); n += 1
    slugs.add(s)
    T.append([s, d, bl, gp, c, w, tidy(o['winner_name'])])
dump('telangana-2019.json.gz', {'year': 2019, 'checked': '3 Dec 2026', 'f': ['slug', 'd', 'bl', 'gp', 'c', 'w', 'win'], 'r': T})
print('telangana', len(T), T[0], T[5000])
