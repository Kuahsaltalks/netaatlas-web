// Tells Bing (and the other engines that share IndexNow: Yandex, Naver, Seznam) which pages are new or changed.
// Google does not use it: for Google there is Search Console. Run it only AFTER the new build is live:
//   node scripts/indexnow.mjs            shows what would be sent
//   node scripts/indexnow.mjs --send     sends it
// The key is public by design: the file public/<key>.txt proves that the site is ours.
import fs from 'node:fs';
import path from 'node:path';

const HOST = 'chunavplus.com';
const KEY = '05691e5788dfe0e61c61f70a54fef9c2';
const DIST = process.env.DIST_DIR || 'dist';
const FILES = (process.argv.find((a) => a.startsWith('--files='))?.slice(8) || 'sitemap-2027-en.xml,sitemap-2027-hi.xml,sitemap-main-en.xml,sitemap-main-hi.xml').split(',');

const urls = FILES.flatMap((f) => [...fs.readFileSync(path.join(DIST, f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&')));
console.log(`${urls.length} addresses from ${FILES.join(', ')}`);
if (!process.argv.includes('--send')) {
  console.log(urls.slice(0, 8).join('\n') + '\n… add --send to send them');
  process.exit(0);
}
const live = await fetch(`https://${HOST}/${KEY}.txt`).then((r) => (r.ok ? r.text() : ''));
if (live.trim() !== KEY) throw new Error(`https://${HOST}/${KEY}.txt is not live yet: upload the build first`);
for (let i = 0; i < urls.length; i += 10000) {
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(i, i + 10000) }),
  });
  console.log(`${Math.min(i + 10000, urls.length)} of ${urls.length}: answer ${r.status} ${r.statusText}`); // 200 or 202 = accepted
  if (!r.ok && r.status !== 202) throw new Error(await r.text());
}
