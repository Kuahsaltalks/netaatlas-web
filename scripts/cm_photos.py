# -*- coding: utf-8 -*-
"""Chief Minister photos for the home page state cards (phase 3, HP15).

Only for a state whose Chief Minister changed. The 31 photos of 11 Dec 2026 were cut by hand (phase 4b), with every face the
same size: this script would cut them differently. A photo from a government website (field "site") is cut by hand too.

Reads data/chief-ministers.json, downloads each photo from its Wikimedia Commons page, checks that the licence
there is the one we credit, cuts the square around the face and saves our own copy:

    public/img/cm/<state>.webp      160 x 160 px, about 5 KB (the site never loads pictures from Wikimedia)

    python3 scripts/cm_photos.py                 only the photos we do not have yet
    python3 scripts/cm_photos.py bihar kerala    make these again (after a change of Chief Minister)

Needs Pillow (pip install pillow).
"""
import html
import io
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'img', 'cm')
HEADERS = {'User-Agent': 'static-site-image-fetch/1.0'}
SIZE = 160


def get(url):
    for i in range(6):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=90).read()
        except Exception as e:  # Wikimedia answers 429 when asked too fast: wait and ask again
            print('  trying again:', e)
            time.sleep(5 * (i + 1))
    raise SystemExit('Could not download ' + url)


def commons(page):
    """The picture's address and licence, as Wikimedia Commons states them."""
    title = 'File:' + urllib.parse.unquote(page.split('/File:', 1)[1]).replace('_', ' ')
    q = urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'formatversion': '2', 'titles': title,
        'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata', 'iiurlwidth': 900,
    })
    found = json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))['query']['pages'][0]
    if 'imageinfo' not in found:
        raise SystemExit('No such picture on Wikimedia Commons: ' + page)
    info = found['imageinfo'][0]
    licence = info['extmetadata'].get('LicenseShortName', {}).get('value', '')
    big = info['width'] > 900 and info.get('thumburl')
    return (info['thumburl'] if big else info['url']), html.unescape(re.sub(r'<[^>]+>', '', licence)).strip()


def make(slug, cm):
    if cm.get('site'):
        raise SystemExit(f'{slug}: this photo is from {cm["site"]}, not from Wikimedia Commons. Cut it by hand: 160 x 160 px, public/img/cm/{slug}.webp')
    url, licence = commons(cm['photo'])
    if licence != cm['licence']:
        raise SystemExit(f'{slug}: Wikimedia Commons says the licence is "{licence}", our file says "{cm["licence"]}". Fix data/chief-ministers.json first.')
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(get(url)))).convert('RGB')
    w, h = im.size
    # No crop yet? A square from the top middle; look at the result and set "crop" if the face is not in the middle.
    x, y, size = cm.get('crop') or [max(0, (w - min(w, h)) / 2 / w), 0, min(w, h) / w]
    side = round(size * w)
    left, top = min(round(x * w), w - side), min(round(y * h), h - side)
    out = os.path.join(OUT, slug + '.webp')
    im.crop((left, top, left + side, top + side)).resize((SIZE, SIZE), Image.LANCZOS).save(out, quality=88, method=6)
    print(f'{slug}: {cm["name"]}, {os.path.getsize(out)} bytes, {licence}')


def main():
    with open(os.path.join(ROOT, 'data', 'chief-ministers.json'), encoding='utf8') as f:
        cms = json.load(f)['chiefMinisters']
    wanted = sys.argv[1:] or [s for s in cms if not os.path.exists(os.path.join(OUT, s + '.webp'))]
    unknown = [s for s in wanted if s not in cms]
    if unknown:
        raise SystemExit('Not in data/chief-ministers.json: ' + ', '.join(unknown))
    os.makedirs(OUT, exist_ok=True)
    for slug in wanted:
        make(slug, cms[slug])
        time.sleep(1.5)
    print(f'{len(wanted)} made, {len(cms)} Chief Ministers in the file')


if __name__ == '__main__':
    main()
