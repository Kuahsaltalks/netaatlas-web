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

let started = false;
let timer = 0;

/** Called on every page change. Test copies on other addresses are not counted. */
export function countPage(path: string): void {
  if (!COUNTING || window.location.hostname !== 'chunavplus.com') return;
  const send = () => gtag('event', 'page_view', { page_location: window.location.origin + path, page_title: document.title });
  if (!started) {
    started = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    send(); // the first page already has its own title
    return;
  }
  window.clearTimeout(timer);
  timer = window.setTimeout(send, 1000); // the next page sets its title once its data is there
}
