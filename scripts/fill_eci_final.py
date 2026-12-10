"""Fills 11 assemblies from the Election Commission's final Statistical Reports (phase 2, data fixes D1 to D4).

  python3 scripts/fill_eci_final.py

Reads  data/eci/assembly-2022-23.json.gz  (every candidate, sex and votes; voters; seat type; from old.eci.gov.in)
Writes public/data/states/*.json, mlas.json, sansad.json (3 seat names), seats_index.json, assembly_latest.json, states_summary.json, meta.json

Why: for these states the first data came from candidate lists made before the count was final, or had only the top two.
Votes, margins, voters and seat types now come from the final report. Our spelling of names is kept, so Hindi names still match.
Safe to run again: the result is the same. Run it after scripts/collect_eci_sansad.py.
"""
import collections, difflib, gzip, json, re, sys

CHECKED = 'Verified 10 Dec 2026'
D = 'public/data/'
SRC = json.load(gzip.open('data/eci/assembly-2022-23.json.gz'))['states']
load = lambda f: json.load(open(D + f, encoding='utf8'))
def save(f, o):
    with open(D + f, 'w', encoding='utf8') as h: json.dump(o, h, ensure_ascii=False, separators=(',', ':'))

def inr(n):
    s = str(int(n)); h, t = s[:-3], s[-3:]
    return (re.sub(r'(\d)(?=(\d\d)+$)', r'\1,', h) + ',' if h else '') + t

key = lambda s: re.sub(r'[^a-z]', '', re.sub(r'\b(dr|adv|smt|shri|prof)\b\.?', '', s.lower()))
like = lambda a, b: difflib.SequenceMatcher(None, key(a), key(b)).ratio()
bare = lambda t: re.sub(r'\s*\((SC|ST)\)\s*$', '', t).strip()
tag = lambda t, ty: bare(t) + ('' if ty == 'GEN' else ' (%s)' % ty)
colours = json.load(open('src/data/party/party_colours.json', encoding='utf8'))['colours']
log = collections.Counter(); notes = []

def pair(ours, theirs):
    """Our candidate -> row in the report: same votes and a similar name first, then similar names, then the only one left."""
    got, left = {}, list(range(len(theirs)))
    score = sorted(((like(c['name'], theirs[j][0]) + (1 if c['votesNum'] and c['votesNum'] == theirs[j][3] else 0), i, j) for i, c in enumerate(ours) for j in left), reverse=True)
    for s, i, j in score:
        if i in got or j not in left or s < 0.6: continue
        got[i] = j; left.remove(j)
    top = max(range(len(theirs)), key=lambda j: theirs[j][3] or 0)
    for i, c in enumerate(ours):
        if i in got: continue
        j = top if c['isWinner'] and top in left else left[0] if len(left) == 1 and len(ours) == len(theirs) else None
        if j is None: notes.append(('replaced by the report', c['name'])); continue
        notes.append(('paired by position', c['name'], theirs[j][0])); got[i] = j; left.remove(j)
    return {j: ours[i] for i, j in got.items()}

changed = []
win = {}  # seat slug -> (record, winner) for mlas.json
for st, src in SRC.items():
    S = load('states/%s.json' % st); seats = S['seats']
    byno = {x['constituencyNo']: x for x in seats if x['level'] == 'Assembly' and not x.get('isByElection')}
    for no, a in sorted(src['seats'].items(), key=lambda x: int(x[0])):
        no = int(no); x = byno.get(no)
        real = [c for c in a['c'] if c[2] != 'NOTA']; nota = [c for c in a['c'] if c[2] == 'NOTA']
        if not x:
            like_me = next(iter(byno.values())); name = bare(a['name']); slug = 'ae-%d-%s-%s' % (src['year'], st, re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-'))
            x = {'slug': slug, 'permalink': 'https://chunavplus.com/seat/' + slug, 'title': name, 'level': 'Assembly', 'year': str(src['year']), 'constituencyNo': no,
                 'state': like_me['state'], 'stateSlug': st, 'seatType': 'GEN', 'status': 'declared', 'statusLabel': 'DECLARED WINNER ✓', 'leaderName': '', 'leaderParty': '', 'leaderPartyColor': '',
                 'margin': '', 'marginNum': None, 'marginPct': '', 'totalVotes': '', 'electors': '', 'turnout': '', 'totalCandidates': 0, 'sourceName': '', 'checkedAt': '', 'validationPassed': True, 'isByElection': False, 'candidates': []}
            seats.insert(next((i for i, y in enumerate(seats) if y['level'] == 'Assembly' and not y.get('isByElection') and y['constituencyNo'] > no), len(seats)), x); log['seats added'] += 1
        if x['seatType'] != a['type']: log['seat type fixed'] += 1
        for y in seats:
            if y['level'] == 'Assembly' and y['constituencyNo'] == no: y['seatType'] = a['type']; y['title'] = tag(y['title'], a['type'])
        x['sourceName'] = 'ECI Vidhan Sabha %d Statistical Report' % src['year']; x['checkedAt'] = CHECKED; x['validationPassed'] = True
        ours = [c for c in x['candidates'] if c['party'] != 'NOTA' and not c.get('isNota')]
        match = pair(ours, real) if ours else {}
        if len(real) == 1:  # elected unopposed: no vote was held
            c = x['candidates'][0]; c['sex'] = real[0][1] or None; win[x['slug']] = (x, c); continue
        total = sum(c[3] or 0 for c in a['c']); order = sorted(range(len(real)), key=lambda j: -(real[j][3] or 0)); out = []
        for rank, j in enumerate(order, 1):
            n, sex, party, v = real[j]; o = match.get(j)
            if o and party != 'IND' and o['party'] != 'IND': party = o['party']
            out.append({'rank': rank, 'name': o['name'] if o else n, 'party': party, 'partyColor': o['partyColor'] if o and o['party'] == party else colours.get(party, '#64748B'),
                        'votes': inr(v), 'votesNum': v, 'share': round(v / total * 100, 2), 'sex': sex or None, 'isWinner': rank == 1})
        for c in nota:
            out.append({'rank': len(out) + 1, 'name': 'NOTA (None of the Above)', 'party': 'NOTA', 'partyColor': '#94A3B8', 'votes': inr(c[3]), 'votesNum': c[3], 'share': round(c[3] / total * 100, 2), 'isWinner': False, 'isNota': True})
        w = out[0]; m = out[0]['votesNum'] - out[1]['votesNum']
        if x['leaderName'] and x['leaderName'] != w['name']: sys.exit('winner differs: %s %s: %s / %s' % (st, no, x['leaderName'], w['name']))
        if x['marginNum'] != m: changed.append((x['state'], x['title'], x['marginNum'], m)); log['margins fixed' if x['marginNum'] is not None else 'margins filled'] += 1
        if x['electors'] in ('—', '', None): log['voter counts filled'] += 1
        if len(out) > len(x['candidates']) + 1: log['full candidate lists added'] += 1
        x.update(leaderName=w['name'], leaderParty=w['party'], leaderPartyColor=w['partyColor'], margin='+%s votes' % inr(m), marginNum=m, marginPct='%s%%' % round(m / total * 100, 2),
                 totalVotes=inr(total), electors=inr(a['electors']), turnout='%s%%' % round(total / a['electors'] * 100, 2), totalCandidates=len(real), candidates=out)
        assert total <= a['electors'], (st, no)
        win[x['slug']] = (x, w)
    save('states/%s.json' % st, S)

# ---- three Lok Sabha seats of Assam that were marked open. Reserved by the ECI delimitation order of 11 Aug 2023:
# Diphu and Kokrajhar (ST): pib.gov.in/PressReleasePage.aspx?PRID=1947865; Silchar (SC): the one SC seat of that order.
LS = {'ls-2024-assam-diphu': 'ST', 'ls-2024-assam-kokrajhar': 'ST', 'ls-2024-assam-silchar': 'SC'}
S = load('states/assam.json')
for x in S['seats']:
    if x['slug'] in LS: x['seatType'] = LS[x['slug']]; x['title'] = tag(x['title'], LS[x['slug']])
save('states/assam.json', S)
N = load('sansad.json')
for m in N['mps']:
    if m['seatSlug'] in LS: m['seat'] = tag(m['seat'], LS[m['seatSlug']])
save('sansad.json', N)

# ---- MLA list
M = load('mlas.json'); have = {m['seatSlug']: m for m in M['mlas']}
types = {(st, int(no)): a['type'] for st, s in SRC.items() for no, a in s['seats'].items()}
for slug, (x, w) in win.items():
    m = have.get(slug)
    if not m:
        if any(y['stateSlug'] == x['stateSlug'] and y['constituencyNo'] == x['constituencyNo'] for y in M['mlas']): continue  # a later by-election has its own row
        m = {'id': 'mla-%s-%d' % (x['stateSlug'], x['constituencyNo']), 'constituencyNo': x['constituencyNo'], 'name': w['name'], 'seat': x['title'], 'state': x['state'], 'stateSlug': x['stateSlug'], 'party': w['party'], 'color': w['partyColor'],
             'margin': '', 'votes': None, 'voteShare': '', 'turnout': '', 'education': '—', 'gender': '—', 'year': x['year'], 'isByElection': False, 'seatSlug': slug, 'status': 'Sitting MLA'}
        i = max(i for i, y in enumerate(M['mlas']) if y['stateSlug'] == x['stateSlug'] and y['constituencyNo'] < x['constituencyNo']); M['mlas'].insert(i + 1, m); log['MLAs added'] += 1
    if m['gender'] not in ('M', 'F') and w.get('sex') in ('M', 'F'): log['MLA gender filled'] += 1
    if w.get('sex') in ('M', 'F'): m['gender'] = w['sex']
    if x['status'] == 'unopposed': continue
    if '%' not in str(m['turnout']): log['MLA turnout filled'] += 1
    m.update(margin=x['margin'], votes=w['votes'], voteShare='%s%%' % w['share'], turnout=x['turnout'])
for m in M['mlas']:
    t = types.get((m['stateSlug'], m['constituencyNo']))
    if t: m['seat'] = tag(m['seat'], t)
M['totalMlas'] = len(M['mlas']); save('mlas.json', M)

# ---- search index, state totals
I = load('seats_index.json'); known = {i['slug']: i for i in I}
for slug, (x, w) in win.items():
    i = known.get(slug)
    if not i:
        i = {'slug': slug, 'title': x['title'], 'state': x['state'], 'stateSlug': x['stateSlug'], 'level': 'Assembly', 'year': x['year'], 'no': x['constituencyNo'], 'leader': w['name'], 'party': w['party'], 'color': w['partyColor'], 'margin': x['margin']}
        I.insert(max(k for k, y in enumerate(I) if y['stateSlug'] == x['stateSlug'] and y['level'] == 'Assembly' and y['no'] < x['constituencyNo']) + 1, i)
    i['margin'] = x['margin']
for i in I:
    t = types.get((i['stateSlug'], i['no'])) if i['level'] == 'Assembly' else None
    if i['slug'] in LS: t = LS[i['slug']]
    if t: i['title'] = tag(i['title'], t)
save('seats_index.json', I)

A = load('assembly_latest.json')
for a in A:
    if a['slug'] not in SRC: continue
    rows = [x for s, (x, w) in win.items() if x['stateSlug'] == a['slug']]
    c = collections.Counter(x['leaderParty'] for x in rows); lead, n = c.most_common(1)[0]
    if a['totalSeats'] != len(rows):
        a['totalSeats'] = len(rows); a['parties'] = [{'party': p, 'seats': k, 'color': next(x['leaderPartyColor'] for x in rows if x['leaderParty'] == p)} for p, k in c.most_common(len(a['parties']))]
        a['headline'] = '%s %s with %d of %d seats' % (lead, 'wins majority' if n > len(rows) / 2 else 'leads coalition', n, len(rows)); a['summary'] = '%s (%s) — %d seats verified. Largest party %s (%d seats).' % (a['state'], a['year'], len(rows), lead, n)
save('assembly_latest.json', A)
Z = load('states_summary.json')
for st in SRC:
    own = [i for i in I if i['stateSlug'] == st]
    Z[st]['vsSeats'] = len({i['no'] for i in own if i['level'] == 'Assembly'}); Z[st]['totalRecords'] = max(Z[st]['totalRecords'], len(own))
save('states_summary.json', Z)
T = load('meta.json'); T['totalMlas'] = len(M['mlas']); T['totalIndexedSeats'] = len(I)
with open(D + 'meta.json', 'w', encoding='utf8') as h: json.dump(T, h, ensure_ascii=False, indent=2)
print(dict(log)); print('wrong margins fixed:', *['\n  %s, %s: %s -> %s' % (a, b, inr(c), inr(d)) for a, b, c, d in changed if c is not None]); print(*notes, sep='\n')
