// Visitor counter (Google Analytics 4). Off until src/data/analytics.json has a Measurement ID: then no outside script loads
// and the server's security rules allow none (scripts/make-pages.mjs opens them only when the ID is there).
// Advertising features stay off, and nothing a visitor types is ever sent.
import config from '../data/analytics.json';

const ID: string = config.ga4;
/** True when visits are counted; the Privacy page says so. */
export const COUNTING = Boolean(ID);

type Layer = { dataLayer?: unknown[] };
function gtag(..._args: unknown[]) {
  // Google's script reads the arguments object itself, not an array
  ((window as Layer).dataLayer ||= []).push(arguments);
}

/** Search words stand after the "?" of our own addresses (/villages?q=...). They stay here. */
const clean = (url: string) => (url.startsWith(window.location.origin) ? url.split('?')[0] : url);

let state: 'off' | 'loading' | 'on' = 'off';
let here = { page_location: '', page_referrer: '' }; // the page that is open now
let timer = 0;

const send = () => {
  gtag('set', here); // also for the events Google's script sends by itself
  gtag('event', 'page_view', { ...here, page_title: document.title });
};

/** Called on every page change. Test copies on other addresses are not counted. */
export function countPage(path: string): void {
  if (!COUNTING || window.location.hostname !== 'chunavplus.com') return;
  here = { page_location: window.location.origin + path, page_referrer: clean(document.referrer) };
  if (state === 'on') {
    window.clearTimeout(timer);
    timer = window.setTimeout(send, 1000); // the next page sets its title once its data is there
  }
  if (state !== 'off') return; // still loading: the page that is open by then is counted below
  state = 'loading';
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
  s.onload = () => {
    // Order matters: the settings must stand before "js", the start signal. Otherwise Google counts one visit by itself,
    // with the full address, and the first page is counted twice (tested 11 Dec 2026).
    const settings = { ...here, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false };
    gtag('set', settings);
    gtag('js', new Date());
    gtag('config', ID, settings);
    state = 'on';
    send();
  };
  document.head.appendChild(s);
}
