// Break slot shown between games (when the player taps PLAY AGAIN).
// Today it shows a "house ad": how to install Wolf & Eggs on this device.
// Later, an ad network's interstitial can be called here first, falling back to
// the house ad when no ad is available.
(() => {
  const ua = navigator.userAgent;
  const ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const macSafari = !ios && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR/.test(ua);
  const firefoxDesktop = /Firefox/.test(ua) && !android && !ios;
  const KEY = 'wolfEggsPromo';
  let installEvent = null;
  let next = null;

  const installed = () =>
    matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const store = (k, v) => { try { v === undefined ? 0 : localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } };
  const sessionShown = (set) => { try { if (set) sessionStorage.setItem(KEY, '1'); return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };

  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
  addEventListener('appinstalled', () => { store(KEY, 'installed'); close(); });

  const shareIcon = '<svg class=ic viewBox="0 0 24 24" aria-hidden=true><path d="M8.5 8H6v13h12V8h-2.5M12 15V2.5M8 6.5l4-4 4 4" fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round /></svg>';
  const dotsIcon = '<svg class=ic viewBox="0 0 24 24" aria-hidden=true><circle cx=12 cy=5 r=2 fill=currentColor /><circle cx=12 cy=12 r=2 fill=currentColor /><circle cx=12 cy=19 r=2 fill=currentColor /></svg>';
  const plusIcon = '<svg class=ic viewBox="0 0 24 24" aria-hidden=true><rect x=3.5 y=3.5 width=17 height=17 rx=4 fill=none stroke=currentColor stroke-width=2 /><path d="M12 8v8M8 12h8" stroke=currentColor stroke-width=2 stroke-linecap=round /></svg>';

  function steps() {
    if (installEvent) return { native: true, list: ['Tap <b>Install</b> below — Wolf &amp; Eggs opens like a regular app, full screen and offline.'] };
    if (ios) return { list: [
      `Tap the <b>Share</b> button ${shareIcon} in Safari’s toolbar (on newer iPhones it’s under <b>•••</b>).`,
      `Scroll down and tap <b>Add to Home Screen</b> ${plusIcon}`,
      'Tap <b>Add</b> in the top-right corner.' ] };
    if (android) return { list: [
      `Tap the browser menu ${dotsIcon} in the top-right corner.`,
      'Tap <b>Add to Home screen</b> or <b>Install app</b>.',
      'Confirm with <b>Install</b> or <b>Add</b>.' ] };
    if (macSafari) return { list: [
      'In the menu bar, choose <b>File → Add to Dock</b>.',
      'Click <b>Add</b>. The game appears in your Dock and Launchpad.' ] };
    if (firefoxDesktop) return null; // Firefox desktop can't install web apps
    return { list: [
      'Click the <b>Install</b> icon at the right end of the address bar,',
      `or open the browser menu ${dotsIcon} and choose <b>Install Wolf &amp; Eggs</b> (in Edge: <b>Apps → Install</b>).` ] };
  }

  const el = document.createElement('div');
  el.id = 'promo';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'promo-title');
  document.body.append(el);

  function render(s) {
    el.innerHTML = `<div class=card>
      <button class=x aria-label=Close>✕</button>
      <img src=icon-192.png alt="" width=72 height=72>
      <h2 id=promo-title>Keep Wolf &amp; Eggs one tap away</h2>
      <p class=sub>Add it to your ${ios || android ? 'Home Screen' : 'computer'} — it plays full screen and works offline.</p>
      <ol>${s.list.map((t) => `<li>${t}</li>`).join('')}</ol>
      <div class=row>
        ${s.native ? '<button class="primary install">Install</button><button class="ghost later">Not now</button>'
                   : '<button class="primary later">Got it</button>'}
      </div>
      <button class=never>Don’t show this again</button>
    </div>`;
    el.querySelector('.x').onclick = close;
    el.querySelector('.later').onclick = close;
    el.querySelector('.never').onclick = () => { store(KEY, 'never'); close(); };
    const btn = el.querySelector('.install');
    if (btn) btn.onclick = async () => {
      const e = installEvent; installEvent = null;
      try { e.prompt(); const r = await e.userChoice; if (r.outcome === 'accepted') store(KEY, 'installed'); } catch {}
      close();
    };
  }

  function close() {
    if (el.hidden) return;
    el.hidden = true;
    const n = next; next = null;
    if (n) n();
  }
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !el.hidden) { e.stopPropagation(); close(); } }, true);

  // Shows the house ad if it applies; returns false when nothing was shown.
  function houseAd() {
    if (installed() || sessionShown()) return false;
    const pref = store(KEY);
    if (pref === 'never' || pref === 'installed') return false;
    const s = steps();
    if (!s) return false;
    render(s);
    sessionShown(true);
    el.hidden = false;
    el.querySelector('.primary').focus();
    return true;
  }

  // Called by the game between rounds; `done` starts the next game.
  window.breakSlot = (done) => {
    next = done;
    if (!houseAd()) { next = null; done(); }
  };
})();
