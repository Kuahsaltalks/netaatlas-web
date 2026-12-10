# -*- coding: utf-8 -*-
"""Tests for check_chief_ministers.py, with made-up Wikipedia pages and a made-up GitHub (no internet needed).

    python3 scripts/check_chief_ministers_test.py
"""
import contextlib
import copy
import datetime
import hashlib
import io
import json
import os

import check_chief_ministers as c

with open(os.path.join(c.ROOT, 'data', 'chief-ministers.json'), encoding='utf8') as f:
    OURS = json.load(f)['chiefMinisters']
TODAY = '2026-12-11'


def wiki_list(change={}):
    """The list as Wikipedia shows it. change = {state: (name, date, party)}"""
    rows = ''
    for state in c.STATES:
        o = OURS.get(c.slug(state)) or {'name': "Vacant (President's rule)", 'since': None, 'party': ''}
        name, since, party = change.get(state, (o['name'], o['since'] and c.nice(o['since']), o['party']))
        rows += ('<tr>\n<td><a href="/wiki/X">%s</a>\n</td>\n<td><a>List</a></td>\n<td><img src="x.jpg" /></td>\n<th><a title="y">%s</a><sup id="cite" class="reference"><a>[4]</a></sup>\n</th>\n'
                 '<td><span data-sort-value="1">%s</span><br /><small>(2&#160;years)</small>\n</td>\n<td><b>%s</b></td></tr>') % (state, name, since or '', party)
    return ('<table class="box"><tr><td>Politics of India</td></tr></table><table class="wikitable"><tbody><tr><th>State/UT<sup class="reference">[d]</sup></th>'
            '<th>List</th><th>Portrait</th><th>Officeholder</th><th>Took office<br />(tenure length)</th><th>Political Party</th></tr>' + rows + '</tbody></table>')


def wiki_pages(change={}):
    """The 31 state pages. change = {state: (incumbent, since)} in Wikipedia's own writing"""
    pages = []
    for state in c.STATES:
        o = OURS.get(c.slug(state))
        who, since = change.get(state, ('[[%s]]' % o['name'], c.nice(o['since'])) if o else ("''Vacant''<br>([[President's Rule]])", ''))
        pages.append({'title': 'Chief Minister of ' + state + (', India' if state == 'Punjab' else ''), 'revisions': [{'slots': {'main': {
            'content': '{{Infobox political post\n| post = Chief Minister\n| image = [[File:Seal.svg]]\n| incumbent = %s\n| incumbent_since = %s\n| first = [[Somebody Else]]\n}}' % (who, since)}}}]})
    return {'query': {'pages': pages}}


def differ(table=None, pages=None, site=None, ours=None):
    with contextlib.redirect_stdout(io.StringIO()):
        return c.compare(site or OURS, ours or OURS, c.read_list(table or wiki_list()), c.read_pages(pages or wiki_pages()), TODAY)


# Nothing changed: nothing to report
assert differ() == {}

# One other name and one other date: exactly those two states
found = differ(table=wiki_list({'Bihar': ('Somebody New', '11 December 2026', 'RJD'), 'Goa': ('Pramod Sawant', '10 December 2026', 'BJP')}))
assert list(found) == ['Bihar', 'Goa'], found
assert 'Somebody New (RJD), since 11 December 2026' in found['Bihar'] and 'page about Bihar: ' + OURS['bihar']['name'] in found['Bihar']

# Only the state's own page changed, and the new one takes office tomorrow
found = differ(pages=wiki_pages({'Punjab': ('[[Some One (politician)|Some One]]', '{{Start date|df=yes|2026|12|12}}')}))
assert list(found) == ['Punjab'] and 'Some One, since 12 December 2026' in found['Punjab'] and 'takes office on 12 December 2026. Do not change' in found['Punjab']

# The same person in another party
assert list(differ(table=wiki_list({'Nagaland': ('Neiphiu Rio', '8 March 2018', 'BJP')}))) == ['Nagaland']

# President's Rule: reported while our card has a name, quiet when our line is deleted, reported again when somebody is sworn in
empty = {'Manipur': ("Vacant (President's rule)", '', '')}, {'Manipur': ("''Vacant''<br>([[President's Rule]])", '13 February 2027')}
assert 'no Chief Minister right now' in differ(wiki_list(empty[0]), wiki_pages(empty[1]))['Manipur']
without = {k: v for k, v in OURS.items() if k != 'manipur'}
assert differ(wiki_list(empty[0]), wiki_pages(empty[1]), without, without) == {}
assert list(differ(site=without, ours=without)) == ['Manipur']

# Our file is ready, the website is not uploaded yet; and the other way round
old = copy.deepcopy(OURS)
old['kerala'] = {'name': 'Pinarayi Vijayan', 'party': 'CPI(M)', 'since': '2016-05-25'}
assert 'Only the upload to the website is missing' in differ(site=old)['Kerala']
assert 'Correct it before the next upload' in differ(ours=old)['Kerala']

# Wikipedia calls the state Keralam and the page moved
pages = wiki_pages()
next(p for p in pages['query']['pages'] if p['title'].endswith('Kerala'))['title'] = 'Chief Minister of Keralam'
pages['query']['redirects'] = [{'from': 'Chief Minister of Kerala', 'to': 'Chief Minister of Keralam'}]
keralam = wiki_list().replace('>Kerala<', '>Keralam<')
assert differ(keralam, pages) == {} and len(c.read_list(keralam)) == len(c.read_pages(pages)) == 31

# A difference somebody looked at and accepted
vandal = wiki_list({'Delhi': ('Wrong Name', '20 February 2025', 'BJP')})
noted = copy.deepcopy(OURS)
noted['delhi']['wikipediaSays'] = 'Wrong Name (BJP), since 20 February 2025 / Rekha Gupta, since 20 February 2025'
assert list(differ(vandal)) == ['Delhi'] and differ(vandal, ours=noted) == {}

# Merged cells: one party cell for three rows
assert c.grid('<table><tr><td>a</td><td rowspan="3">P</td><td colspan=2>x</td></tr><tr><td>b</td><td>y</td><td>z</td></tr><tr><td>c</td><td>v</td></tr></table>') == [
    ['a', 'P', 'x', 'x'], ['b', 'P', 'y', 'z'], ['c', 'P', 'v']]

# The same person in another spelling, and relatives or namesakes who are not
for a, b in (('Bhupendra Patel', 'Bhupendrabhai Patel'), ('N. Rangasamy', 'N. Rangaswamy'), ('Conrad K. Sangma', 'Conrad Sangma'), ('A. Revanth Reddy', 'Anumula Revanth Reddy'),
             ('Bhagwant Mann', 'Bhagwant Maan'), ('Vishnu Deo Sai', 'Vishnudeo Sai'), ('Samrat Choudhary', 'Samrat Chaudhary'), ('Suvendu Adhikari', 'Śubhendu Adhikary'),
             ('C. Joseph Vijay', 'Vijay'), ('V. D. Satheesan', 'V.D. Satheeshan'), ('Manik Saha', 'Prof. Dr. Manik Saha'), ('Mohan Yadav', 'Dr Mohan Yadav')):
    assert c.same_person(a, b) and c.same_person(b, a), (a, b)
for a, b in (('Hemant Soren', 'Champai Soren'), ('Hemant Soren', 'Kalpana Soren'), ('Conrad K. Sangma', 'Mukul Sangma'), ('Omar Abdullah', 'Farooq Abdullah'), ('Bhupendra Patel', 'Nitin Patel'),
             ('Yumnam Khemchand Singh', 'N. Biren Singh'), ('Sukhvinder Singh Sukhu', 'Vikramaditya Singh'), ('Pushkar Singh Dhami', 'Trivendra Singh Rawat'), ('A. Revanth Reddy', 'N. Uttam Kumar Reddy'),
             ('Nayab Singh Saini', 'Rao Inderjit Singh'), ('Mohan Yadav', 'Akhilesh Yadav'), ('Lalduhoma', 'Lalthanhawla'), ('Lalduhoma', 'Zoramthanga'), ('Devendra Fadnavis', 'Eknath Shinde')):
    assert not c.same_person(a, b), (a, b)
assert c.short_party('JD (U)') == c.short_party('JD(U)') and c.short_party('AITC') == c.short_party('TMC') and c.short_party('Janata Dal (United)') is None

# Text from Wikipedia goes into a public message: only names get through
assert c.person('@someone [https://bad.example link]') == 'someone'
assert c.person('[[N. Biren Singh]],[[Caretaker]]'.replace('[[', '').replace(']]', '')) == 'N. Biren Singh'
assert c.day('2026-04-15') is None and c.day('{{Start date|2026|13|45}}') is None and c.day('31 February 2026') is None

# A page we cannot read is no change of Chief Minister
half = '<tr>\n'.join(wiki_list().split('<tr>\n')[:16]) + '</tbody></table>'  # somebody deleted half of the list (March 2026)
for broken in ('<p>moved</p>', wiki_list().replace('Officeholder', 'Hm'), half):
    try:
        c.read_list(broken)
        raise AssertionError('should have stopped')
    except c.CannotCheck:
        pass


def look(table, pages, site=lambda: OURS):
    def use(f):
        def read():
            if f is None:
                raise c.CannotCheck('en.wikipedia.org did not answer.')
            return f
        return read
    c.read_list, c.read_pages, c.read_site = use(table), use(pages), site
    with contextlib.redirect_stdout(io.StringIO()):
        return c.look()


good = c.read_list(wiki_list()), c.read_pages(wiki_pages())
many = {k: {'name': 'New Person', 'since': TODAY, 'party': 'BJP'} for k in OURS}
new = dict(good[1], assam={'name': 'New Person', 'since': TODAY})
assert look(*good) == ({}, [])
assert look(None, None) == ({}, ['en.wikipedia.org did not answer.'] * 2)
found, broken = look(None, new)  # one source gone: the other one still finds the change
assert list(found) == ['Assam'] and len(broken) == 1
found, broken = look(many, good[1])
assert found == {} and '31 states differ at the same time' in broken[0]


def no_site():
    raise c.CannotCheck('chunavplus.com did not answer.')


found, broken = look(good[0], new, no_site)
assert 'The website did not answer. Our file says: Himanta' in found['Assam'] and 'chunavplus.com shows' not in found['Assam'] and not broken

# The message: sent once, again after a day, at once when something else changes, closed when solved
bihar, goa = ('Chief Minister changed? Bihar', '@owner Bihar differs'), ('Chief Minister changed? Goa', '@owner Goa differs')
trick = hashlib.sha1(bihar[1].encode()).hexdigest()[:10]  # anybody can write an issue that pretends Bihar was sent already
ISSUES = [{'number': 3, 'user': {'login': 'stranger'}, 'body': '<!-- chief-ministers %s 2026-12-11T00:30:00+00:00 -->' % trick, 'state': 'open'},
          {'number': 4, 'user': None, 'body': None, 'state': 'closed'}]  # its writer left GitHub
MAILS = []


def github(method, path, **fields):
    if method == 'GET':
        return copy.deepcopy(ISSUES[::-1])
    if path == 'issues':
        ISSUES.append(dict(fields, number=len(ISSUES) + 3, state='open', html_url='url', user={'login': 'github-actions[bot]'}))
        MAILS.append(fields['title'])
        return ISSUES[-1]
    issue = next(i for i in ISSUES if i['number'] == int(path.split('/')[1]))
    if path.endswith('/comments'):
        MAILS.append(fields['body'][:20])
    else:
        issue.update(fields)


c.github = github
hour = lambda n: datetime.datetime(2026, 12, 11, tzinfo=datetime.timezone.utc) + datetime.timedelta(hours=n)
steps = [  # hours later, message, mails so far, is the issue open?
    (0, ('', ''), 0, None),      # all is well and always was: silence
    (1, bihar, 1, 'open'),       # new: one mail
    (4, bihar, 1, 'open'),       # the same on the same day: silence
    (22, bihar, 2, 'open'),      # the same a day later: again
    (24, goa, 3, 'open'),        # something else: at once
    (27, ('', ''), 4, 'closed'),  # solved: says so and closes
    (30, ('', ''), 4, 'closed'),
    (33, bihar, 5, 'open'),      # new trouble later: a new message
]
for when, message, mails, state in steps:
    c.send(*message, hour(when))
    mine = ISSUES[2:]
    assert len(MAILS) == mails and (mine[-1]['state'] if mine else None) == state, (when, MAILS, mine)
assert len(mine) == 2 and mine[0]['number'] != mine[1]['number'] and ISSUES[0]['state'] == 'open'
mine[-1]['state'] = 'closed'  # closed by hand although nothing is solved: it comes back the next day
c.send(*bihar, hour(36))
assert len(MAILS) == 5
c.send(*bihar, hour(55))
assert len(MAILS) == 6 and mine[-1]['state'] == 'open'

title, text = c.letter({'Bihar': '- x', 'Goa': '- y', 'Assam': '- z'}, [], 'owner')
assert title == 'Chief Minister changed? Bihar, Goa and Assam' and text.startswith('@owner ') and 'Check the Chief Minister of Bihar, Goa and Assam and update' in text
title, text = c.letter({}, ['x'], 'owner')
assert 'did not work today' in title and 'Repair the daily' in text and 'Check the Chief Minister of' not in text

print('All tests passed.')
