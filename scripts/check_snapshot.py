"""Safety check after a data refresh. Compares the new files in public/data with the last saved version (git HEAD).

  python3 scripts/check_snapshot.py

Stops with an error when something looks broken, so a bad refresh is never saved. Why these checks: on 10 Dec 2026 the
Parliament site had started to write "Keralam" for Kerala, and a refresh would have turned 20 sitting MPs into vacant seats.
Says whether anything real changed (dates alone do not count) in GITHUB_OUTPUT as changed=true / false.
"""
import collections, json, os, subprocess, sys

DATA = 'public/data/'
new = lambda f: json.load(open(DATA + f, encoding='utf8'))
old = lambda f: json.loads(subprocess.run(['git', 'show', 'HEAD:' + DATA + f], capture_output=True, check=True).stdout)
bad = []
def need(ok, why):
    if not ok: bad.append(why)

m, m0 = new('meta.json'), old('meta.json')
S, S0 = new('sansad.json'), old('sansad.json')
A, A0 = new('mlas.json')['mlas'], old('mlas.json')['mlas']
I, I0 = new('seats_index.json'), old('seats_index.json')

need(len(S['mps']) + len(S['vacantSeats']) == 543, 'MPs + vacant seats is %d, not 543' % (len(S['mps']) + len(S['vacantSeats'])))
need(len(S['vacantSeats']) <= 12, '%d vacant Lok Sabha seats' % len(S['vacantSeats']))
need(abs(len(S['mps']) - len(S0['mps'])) <= 5, 'sitting MPs went from %d to %d in one refresh' % (len(S0['mps']), len(S['mps'])))
by, by0 = (collections.Counter(x['stateSlug'] for x in q['mps']) for q in (S, S0))
for st in by0:
    need(by[st] >= by0[st] - 2, 'MPs of %s went from %d to %d' % (st, by0[st], by[st]))
need(set(by) <= set(by0), 'unknown state name: %s' % sorted(set(by) - set(by0)))
need(len({x['id'] for x in S['mps']}) == len(S['mps']), 'the same MP is listed twice')
for x in S['mps']:
    if '-bye-' in (x['seatSlug'] or '') and x.get('declaredCases') is not None:
        need((x.get('affidavitUrl') or '') and x.get('ownAffidavit'), 'by-election MP %s has court cases that may belong to the MP before them' % x['name'])

need(m['totalMlas'] == len(A) and len(A) >= len(A0) - 5, 'MLAs went from %d to %d' % (len(A0), len(A)))
st, st0 = (collections.Counter(x['stateSlug'] for x in q) for q in (A, A0))
for k in st0:
    need(st[k] >= st0[k] - 2, 'MLAs of %s went from %d to %d' % (k, st0[k], st[k]))
need(set(st) <= set(st0), 'unknown state name among MLAs: %s' % sorted(set(st) - set(st0)))
gone = {x['slug'] for x in I0} - {x['slug'] for x in I}
need(not gone, '%d seat pages would disappear: %s' % (len(gone), sorted(gone)[:3]))
need(m['assemblyStatesCovered'] >= m0['assemblyStatesCovered'], 'fewer assemblies than before')
need(m['validationDiscrepanciesHeld'] == 0, '%d results did not add up' % m['validationDiscrepanciesHeld'])

if bad:
    print('REFRESH REFUSED, nothing will be saved:')
    for b in bad: print(' -', b)
    sys.exit(1)

DATES = {'generatedAt', 'checkedAt', 'checkedLabel'}
def plain(o):
    if isinstance(o, dict): return {k: plain(v) for k, v in o.items() if k not in DATES}
    return [plain(v) for v in o] if isinstance(o, list) else o
files = subprocess.run(['git', 'ls-files', DATA], capture_output=True, text=True, check=True).stdout.split('\n')
changed = [f[len(DATA):] for f in files if f.endswith('.json') and not f.endswith('home.json') and plain(new(f[len(DATA):])) != plain(old(f[len(DATA):]))]
print('Checks passed. MPs %d, vacant %d, MLAs %d.' % (len(S['mps']), len(S['vacantSeats']), len(A)), 'Changed files: ' + (', '.join(changed) if changed else 'none, only dates'))
if os.environ.get('GITHUB_OUTPUT'):
    with open(os.environ['GITHUB_OUTPUT'], 'a') as f: f.write('changed=%s\n' % ('true' if changed else 'false'))
