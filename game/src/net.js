// net.js: one retry for loads that fail once (a hosting hiccup such as a 503
// shouldn't cost a sprite page or an effect for the whole session).
export function fetchRetry(url, opts) {
  return fetch(url, opts).then((r) => (r.ok || r.status === 404 ? r : wait(700).then(() => fetch(url, opts))),
    () => wait(700).then(() => fetch(url, opts)));
}
const wait = (ms) => new Promise((res) => setTimeout(res, ms));
// Set an image's src with one retry; `fail` runs only if the retry fails too.
export function setSrc(im, src, fail) {
  let tries = 0;
  im.onerror = () => {
    if (tries++ === 0) { setTimeout(() => { im.src = src + (src.includes('?') ? '&' : '?') + 'r=1'; }, 700); return; }
    if (fail) fail();
  };
  im.src = src;
}
