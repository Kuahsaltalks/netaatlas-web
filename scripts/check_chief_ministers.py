# -*- coding: utf-8 -*-
"""Are the Chief Ministers on chunavplus.com still right?

Runs by itself on GitHub several times a day (.github/workflows/check-chief-ministers.yml). It compares what visitors
see (chunavplus.com/data/home.json) and our own file (data/chief-ministers.json) with two places on Wikipedia that
different people keep up to date: the list of all Chief Ministers, and the info box on each state's own page
("Chief Minister of Bihar"). Name, party and the day they took office must agree; small spelling differences are fine.

    python3 scripts/check_chief_ministers.py                 compare and print the result
    python3 scripts/check_chief_ministers.py --send          the same, and write to the owner when something differs (on GitHub)
    python3 scripts/check_chief_ministers.py --send --test   send a test message
    python3 scripts/check_chief_ministers_test.py            run this after every change here (needs no internet)

The message is a GitHub issue that names the owner, so GitHub mails it. A new difference is sent at once, the same one
again once a day, and the issue closes by itself when everything agrees.

IT ONLY WARNS AND NEVER CHANGES A NAME. A wrong name on the home page is the worst mistake this site can make: look in
the news and on the state government's website first, then follow "about" in data/chief-ministers.json.
Is our site right and Wikipedia wrong? Add  "wikipediaSays": "..."  to the state's line, with the text this script
prints for it. That one difference is then not reported any more.
"""
import datetime
import difflib
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://chunavplus.com/data/home.json'
WIKIPEDIA = 'https://en.wikipedia.org/w/api.php?'
LIST = 'List of current Indian chief ministers'  # leads to wherever the list lives; it moved to "Chief minister (India)" in May 2026
HEADERS = {'User-Agent': 'static-site-check/1.0'}

STATES = (
    'Andhra Pradesh, Arunachal Pradesh, Assam, Bihar, Chhattisgarh, Delhi, Goa, Gujarat, Haryana, Himachal Pradesh, '
    'Jammu and Kashmir, Jharkhand, Karnataka, Kerala, Madhya Pradesh, Maharashtra, Manipur, Meghalaya, Mizoram, '
    'Nagaland, Odisha, Puducherry, Punjab, Rajasthan, Sikkim, Tamil Nadu, Telangana, Tripura, Uttar Pradesh, '
    'Uttarakhand, West Bengal'
).split(', ')
ENOUGH = 28       # fewer states than this in one place: its layout changed, or somebody is editing it
TOO_MANY = 8      # so many changes at the same time are a broken page, not new Chief Ministers
LOOK_AGAIN = 600  # seconds; mischief on Wikipedia is usually undone within minutes
REMIND = 20       # hours

MONTHS = 'January February March April May June July August September October November December'.split()
NOBODY = re.compile(r"\bvacan|\bpresident|\bgovernor|\bnone\b", re.I)  # "Vacant", "President's rule"
PARTIES = {'ADMK': 'AIADMK', 'AITC': 'TMC', 'NC': 'JKNC', 'Shiv Sena': 'SHS', 'SS(UBT)': 'SHS(UBT)'}  # other short names


class CannotCheck(Exception):
    pass


# ---------- reading ----------

def get(url):
    """Download, with patience: Wikipedia answers "too many requests" when it is busy."""
    for wait in (10, 30, 60, 120, 0):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as r:
                data = json.load(r)
            if 'error' in data:
                raise ValueError(data['error'])
            return data
        except Exception as e:
            print('  no answer from', url.split('/')[2], '-', e)
            time.sleep(wait)
    raise CannotCheck(url.split('/')[2] + ' did not answer.')


def wikipedia(**question):
    question.update(format='json', formatversion=2, redirects=1)
    return get(WIKIPEDIA + urllib.parse.urlencode(question))


def slug(state):
    s = re.sub(r'\(.*?\)|, India', '', state).lower()
    s = re.sub('[^a-z]+', '-', s).strip('-')
    return {'keralam': 'kerala'}.get(s, s)


def person(text):
    """The name in a text, '' when it says there is nobody, None when it makes no sense."""
    if not text.strip() or NOBODY.search(text):
        return ''
    name = re.sub(r"[^\w .'’-]|_|\d", '', re.split(r'[(\[,]', text)[0])  # only a name: no links, no @, no markup
    return ' '.join(name.split())[:60] or None


def day(text):
    """2026-04-15 from "15 April 2026" or "{{Start date|2026|04|15|df=y}}", None when there is no date."""
    words = re.search(r'(\d{1,2}) (%s) (\d{4})' % '|'.join(MONTHS), text)
    numbers = re.search(r'\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})', text)
    if not words and not numbers:
        return None
    y, m, d = (words[3], MONTHS.index(words[2]) + 1, words[1]) if words else numbers.groups()
    try:
        return datetime.date(int(y), int(m), int(d)).isoformat()
    except ValueError:
        return None


def grid(table):
    """The rows of an HTML table as plain text, with merged cells repeated in every row and column they cover."""
    rows, below = [], {}  # below: column -> [rows still covered, text]
    for source in re.split(r'<tr\b[^>]*>', table)[1:]:
        row = []

        def merged():
            while len(row) in below:
                cell = below[len(row)]
                cell[0] -= 1
                if not cell[0]:
                    del below[len(row)]
                row.append(cell[1])

        for attributes, cell in re.findall(r'<t[dh]\b([^>]*)>(.*?)(?=<t[dh]\b|</tr>|$)', source, re.S):
            merged()
            across, down = (int((re.search(k + r'="?(\d+)', attributes) or [0, 1])[1]) for k in ('colspan', 'rowspan'))
            cell = re.sub(r'<sup\b[^>]*\breference\b.*?</sup>|<style\b.*?</style>', '', cell, flags=re.S)
            text = ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', cell)).split())
            for _ in range(across):
                if down > 1:
                    below[len(row)] = [down - 1, text]
                row.append(text)
        merged()
        rows.append(row)
    return rows


def read_list(page=None):
    """{state: {name, since, party}} from the table of all current Chief Ministers. Columns are found by their heading."""
    page = page or wikipedia(action='parse', page=LIST, prop='text')['parse']['text']
    known = {slug(s) for s in STATES}
    for table in re.findall(r'<table\b.*?</table>', page, re.S):
        rows = grid(table)
        column = [next((i for i, h in enumerate(rows[0] if rows else []) if re.search(words, h, re.I)), None)
                  for words in (r'^state', r'office ?holder|^name|incumbent', r'took office|assumed|since', r'party')]
        if None in column:
            continue
        found = {}
        for row in rows[1:]:
            if len(row) > max(column):
                state, name, since, party = (row[i] for i in column)
                name = person(name)
                if slug(state) in known and name is not None:
                    found.setdefault(slug(state), {'name': name, 'since': day(since), 'party': party[:40]})
        if len(found) >= ENOUGH:
            return found
    raise CannotCheck("Wikipedia's list of Chief Ministers could not be read: its layout changed.")


def read_pages(answer=None):
    """{state: {name, since}} from the info box on each state's page, "Chief Minister of ..."."""
    titles = {'Chief Minister of ' + s + (', India' if s == 'Punjab' else ''): slug(s) for s in STATES}
    answer = answer or wikipedia(action='query', prop='revisions', rvprop='content', rvslots='main', rvsection=0, titles='|'.join(titles))
    for moved in answer['query'].get('redirects', []):
        titles[moved['to']] = titles.get(moved['from'])
    found = {}
    for page in answer['query']['pages']:
        text = page['revisions'][0]['slots']['main']['content'] if page.get('revisions') else ''
        text = re.sub(r'<!--.*?-->|<ref\b[^>]*/>|<ref\b.*?</ref>', '', text, flags=re.S)
        box = {k.replace('_', ''): v for k, v in re.findall(r'^\s*\|\s*(incumbent(?:_?since)?)\s*=(.*)$', text, re.M)}
        if 'incumbent' not in box:
            continue
        link = re.search(r'\[\[(?!File:|Image:)(?:[^\]|]*\|)?([^\]|]+)\]\]', box['incumbent'])
        name = person(link[1] if link else re.sub(r"\{\{.*?\}\}|<[^>]*>|''+", ' ', box['incumbent']))
        if name is not None and titles.get(page['title']):
            found[titles[page['title']]] = {'name': name, 'since': day(box.get('incumbentsince', ''))}
    if len(found) < ENOUGH:
        raise CannotCheck("Wikipedia's state pages could not be read: their layout changed.")
    return found


def read_site():
    """{state: {name, since, party}}, or None for a state whose card says "No Chief Minister right now"."""
    return {s['slug']: s['cm'] and {'name': s['cm']['n'], 'since': s['cm']['since'], 'party': s['cm']['p']} for s in get(SITE)['states']}


# ---------- comparing ----------

def same_person(a, b):
    """"Bhagwant Mann" = "Bhagwant Maan", "A. Revanth Reddy" = "Anumula Revanth Reddy", but not "Hemant Soren" = "Champai Soren"."""
    words = [[w for w in re.findall('[a-z]+', unicodedata.normalize('NFKD', n).encode('ascii', 'ignore').decode().lower()) if len(w) > 2] for n in (a, b)]
    short, long = sorted(words, key=len)
    return bool(short) and all(any(difflib.SequenceMatcher(None, x, y).ratio() >= .65 for y in long) for x in short)


def short_party(p):
    """"JD (U)" = "JD(U)". None for anything that is not a short name: then the party is not compared."""
    p = PARTIES.get(p, p or '')
    return None if re.search('[a-z]{3}', p) else re.sub('[^A-Z]', '', p) or None


def agree(ours, said):
    if not ours or not said['name']:
        return not ours and not said['name']
    return (same_person(ours['name'], said['name'])
            and said['since'] in (None, ours['since'])
            and short_party(said.get('party')) in (None, short_party(ours['party'])))


def nice(date):
    y, m, d = date.split('-')
    return '%d %s %s' % (int(d), MONTHS[int(m) - 1], y)


def describe(cm):
    if not cm or not cm['name']:
        return 'no Chief Minister right now'
    party = re.sub(r'[^\w() &-]', '', cm.get('party') or '')
    return cm['name'] + (' (%s)' % party if party else '') + (', since ' + nice(cm['since']) if cm.get('since') else '')


def compare(site, ours, table, pages, today):
    """{state: what differs, in plain words}. `site` is what visitors see (None: it could not be read), `ours` is
    data/chief-ministers.json, `table` and `pages` are Wikipedia."""
    found = {}
    shown, site = ('chunavplus.com shows: ', site) if site else ('The website did not answer. Our file says: ', ours)
    for state in STATES:
        key = slug(state)
        said = [(place, cm[key]) for place, cm in (("Wikipedia's list of Chief Ministers", table), ("Wikipedia's page about " + state, pages)) if key in cm]
        site_ok, ours_ok = (all(agree(cm.get(key), x) for _, x in said) for cm in (site, ours))
        if said and site_ok and ours_ok:
            continue
        accepted = ' / '.join(describe(x) for _, x in said)
        if said and (ours.get(key) or {}).get('wikipediaSays') == accepted:
            continue
        lines = ['- ' + shown + describe(site.get(key))]
        lines += ['- %s: %s' % (place, describe(x)) for place, x in said] or ['- Wikipedia shows nothing for this state any more.']
        if said and ours_ok:
            lines.append('- Our own file is already right. Only the upload to the website is missing.')
        elif said and site_ok:
            lines.append('- The website is right, but our file data/chief-ministers.json says: %s. Correct it before the next upload.' % describe(ours.get(key)))
        coming = max((x['since'] or '' for _, x in said), default='')
        if coming > today:
            lines.append('- The new Chief Minister takes office on %s. Do not change the website before that day.' % nice(coming))
        lines.append('- [News about the Chief Minister of %s](https://news.google.com/search?hl=en-IN&gl=IN&ceid=IN%%3Aen&q=%s)' % (state, urllib.parse.quote_plus(state + ' Chief Minister')))
        found[state] = '\n'.join(lines)
        print('%s: differs. To accept it, add to its line in data/chief-ministers.json: "wikipediaSays": %s' % (state, json.dumps(accepted, ensure_ascii=False)))
    return found


def look(test=False):
    """One look at everything: ({state: what differs}, [what could not be read])."""
    with open(os.path.join(ROOT, 'data', 'chief-ministers.json'), encoding='utf8') as f:
        ours = json.load(f)['chiefMinisters']
    try:
        site = read_site()
    except (CannotCheck, KeyError, TypeError) as e:
        print('The website could not be read, so only our own file is compared:', repr(e))
        site = None
    broken, sources = [], []
    for read in (read_list, read_pages):
        try:
            sources.append(read())
        except CannotCheck as e:
            broken.append(str(e))
            sources.append({})
    if not any(sources):
        return {}, broken
    if test:
        for source in filter(None, sources):
            source['goa'] = {'name': 'Test Name', 'since': '2026-01-01', 'party': 'BJP'}
    india = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30)))
    found = compare(site, ours, sources[0], sources[1], india.strftime('%Y-%m-%d'))
    print('Read: website %d states, our file %d, Wikipedia list %d, Wikipedia state pages %d. Different: %s' % (len(site or {}), len(ours), len(sources[0]), len(sources[1]), ', '.join(found) or 'none'))
    if len(found) >= TOO_MANY:
        broken.append('%d states differ at the same time (%s). That is more likely a broken page than %d new Chief Ministers.' % (len(found), ', '.join(found), len(found)))
        found = {}
    return found, broken


# ---------- writing to the owner ----------

def letter(found, broken, owner, test=False):
    """(title, text) of the message."""
    states = ' and '.join(filter(None, [', '.join(list(found)[:-1]), ''.join(list(found)[-1:])]))
    title = 'Chief Minister changed? ' + states if found else 'The daily Chief Minister check did not work today'
    text = ['@%s %s' % (owner, 'This is only a test. Nothing is wrong and there is nothing to do. A real warning looks like this:' if test
                        else 'The daily check found something. The website was not changed.')]
    text += ['### %s\n%s' % (state, lines) for state, lines in found.items()]
    if broken:
        text.append('### The check itself\n' + '\n'.join('- ' + b for b in broken))
    text.append('### What to do')
    if found:
        text.append('Open Claude in the Chunav Plus project and write: **Check the Chief Minister of %s and update the website.**\n'
                    'Claude looks in the news first. If our website is right after all, Claude notes that and these messages stop.' % states)
    if broken:
        text.append('The check often recovers by itself within a day. If this message comes again tomorrow, open Claude in the Chunav Plus '
                    'project and write: **Repair the daily Chief Minister check.**')
    text.append('This message comes once a day until it is solved. Then it closes by itself.')
    return ('TEST, nothing to do: ' if test else '') + title, '\n\n'.join(text)


def github(method, path, **fields):
    call = ['gh', 'api', '--method', method, 'repos/%s/%s' % (os.environ['GITHUB_REPOSITORY'], path)]
    p = subprocess.run(call + (['--input', '-'] if fields else []), input=json.dumps(fields) if fields else None, capture_output=True, text=True)
    if p.returncode:
        raise SystemExit('GitHub did not accept the message: ' + p.stderr.strip())
    return json.loads(p.stdout)


def send(title, text, now):
    """One open issue at a time. Its text ends with a hidden note: what was sent last, and when. Empty text = all is well."""
    note = re.compile(r'<!-- chief-ministers (\w+) (\S+) -->')
    issue = next((i for i in github('GET', 'issues?state=all&per_page=50')
                  if (i['user'] or {}).get('login') == 'github-actions[bot]' and note.search(i['body'] or '')), None)
    last, when = note.search(issue['body']).groups() if issue else ('solved', '')
    key = hashlib.sha1(text.encode()).hexdigest()[:10] if text else 'solved'
    if key == last and (key == 'solved' or now - datetime.datetime.fromisoformat(when) < datetime.timedelta(hours=REMIND)):
        return 'nothing new to send'
    body = text + '\n\n<!-- chief-ministers %s %s -->' % (key, now.isoformat(timespec='seconds'))
    if last == 'solved':
        return 'sent: ' + github('POST', 'issues', title=title, body=body)['html_url']
    path = 'issues/%d' % issue['number']
    if key == 'solved':
        github('POST', path + '/comments', body='Solved: all Chief Ministers on the website agree with Wikipedia again. Nothing to do.')
        github('PATCH', path, state='closed', body=note.sub('', issue['body']).strip() + body)
        return 'solved and closed: ' + issue['html_url']
    github('POST', path + '/comments', body=text)
    github('PATCH', path, state='open', title=title, body=body)
    return 'sent again: ' + issue['html_url']


def main():
    sending, test = '--send' in sys.argv, '--test' in sys.argv
    found, broken = look(test)
    if sending and not test and (found or broken):
        print('Looking again in %d minutes, in case somebody is editing Wikipedia right now.' % (LOOK_AGAIN // 60))
        time.sleep(LOOK_AGAIN)
        found, broken = look()
    title, text = letter(found, broken, os.environ.get('GITHUB_REPOSITORY_OWNER', 'owner'), test) if found or broken else ('', '')
    print('\n' + (title + '\n\n' + text if text else 'All Chief Ministers on the website and in our file agree with Wikipedia.') + '\n')
    if sending:
        print(send(title, text, datetime.datetime.now(datetime.timezone.utc)))
    elif text:
        sys.exit(1)


if __name__ == '__main__':
    main()
