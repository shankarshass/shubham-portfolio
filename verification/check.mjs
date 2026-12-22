// CDP check for Shubham portfolio: widths 375/768/1440, overflow, interactions, screenshots.
// Usage: node check.mjs  (chrome must run headless with --remote-debugging-port=9223)
import { writeFileSync } from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = process.env.CHROME || (process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome');
const { spawn } = await import('node:child_process');

const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9223', '--user-data-dir=/tmp/shubham-chrome-profile', 'about:blank'], { stdio: 'ignore' });
await sleep(2500);

let list;
for (let i = 0; i < 20; i++) {
  try { list = await (await fetch('http://127.0.0.1:9223/json/list')).json(); break; } catch { await sleep(500); }
}
if (!list) { console.error('chrome did not start'); chrome.kill(); process.exit(1); }
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
function send(method, params = {}) {
  return new Promise((resolve) => { const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); });
}
async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r.result && r.result.result ? r.result.result.value : JSON.stringify(r.result);
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`/home/hatch/workspace/shubham-portfolio/verification/${name}.png`, Buffer.from(r.result.data, 'base64'));
}
await send('Page.enable'); await send('Runtime.enable');

const results = {};
for (const w of [375, 768, 1440]) {
  const h = w === 375 ? 844 : w === 768 ? 1024 : 900;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
  await send('Page.navigate', { url: 'http://127.0.0.1:8130/index.html' });
  await sleep(4500);
  const info = await evalJs(`(() => {
    const W = window.innerWidth, de = document.documentElement;
    const off = [];
    document.querySelectorAll('body *').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0) return;
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed') return;
      if (r.right > W + 1 || r.left < -1) off.push({tag: el.tagName, cls: (typeof el.className === 'string' ? el.className : '').slice(0,50), left: Math.round(r.left), right: Math.round(r.right), text: (el.textContent||'').trim().slice(0,40)});
    });
    const seen = new Set();
    const uniq = off.filter(o => { const k = o.cls+'|'+o.left+'|'+o.right; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a,b)=>b.right-a.right).slice(0,8);
    const h1 = document.querySelector('h1');
    const heroImg = document.querySelector('.hero-photo img');
    return JSON.stringify({
      innerWidth: W, docScrollWidth: de.scrollWidth, hOverflow: de.scrollWidth > W + 1,
      h1: h1 ? h1.textContent.trim() : null,
      heroImgNatural: heroImg ? heroImg.naturalWidth + 'x' + heroImg.naturalHeight : null,
      heroImgShown: heroImg ? Math.round(heroImg.getBoundingClientRect().width) + 'x' + Math.round(heroImg.getBoundingClientRect().height) : null,
      stats: Array.from(document.querySelectorAll('.hero-stats .num')).map(e => e.textContent.trim()),
      sections: Array.from(document.querySelectorAll('main section, #contact')).map(s => s.id),
      offenders: uniq,
      consoleErrors: window.__errs || []
    });
  })()`);
  results[w] = JSON.parse(info);
  await shot(`hero-${w}`);
  // scroll through page to trigger reveals + count-ups
  await evalJs(`(async () => { for (let y = 0; y <= document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 800)); return 'done'; })()`);
  await shot(`full-top-${w}`);
  await evalJs(`window.scrollTo(0, document.querySelector('#results').offsetTop - 80); await new Promise(r => setTimeout(r, 900));`);
  await shot(`results-${w}`);
  await evalJs(`window.scrollTo(0, document.querySelector('#proof').offsetTop - 60); await new Promise(r => setTimeout(r, 900));`);
  await shot(`proof-${w}`);
  await evalJs(`window.scrollTo(0, document.querySelector('#contact').offsetTop - 60); await new Promise(r => setTimeout(r, 900));`);
  await shot(`contact-${w}`);
  console.log(`=== ${w}px ===`, info);
}

// Interaction tests at 1440
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:8130/index.html' });
await sleep(3500);
const interact = await evalJs(`(async () => {
  const out = {};
  // tabs: click Instagram tab
  document.querySelector('#tab-ig').click();
  await new Promise(r => setTimeout(r, 300));
  out.tabIgVisible = !document.querySelector('#panel-ig').hidden;
  out.tabSeoHidden = document.querySelector('#panel-seo').hidden;
  out.tabIgSelected = document.querySelector('#tab-ig').getAttribute('aria-selected');
  // arrow key from IG tab -> YouTube
  document.querySelector('#tab-ig').focus();
  document.querySelector('#tab-ig').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  await new Promise(r => setTimeout(r, 200));
  out.arrowKeyTab = document.activeElement.id;
  out.tabYtVisible = !document.querySelector('#panel-yt').hidden;
  // accordion: click service 7
  document.querySelector('#svc-btn-7').click();
  await new Promise(r => setTimeout(r, 700));
  out.svc7Open = document.querySelector('#svc-btn-7').getAttribute('aria-expanded');
  out.svc1Closed = document.querySelector('#svc-btn-1').getAttribute('aria-expanded');
  out.grihvasVisible = document.querySelector('.grihvas-desktop').getBoundingClientRect().height > 50;
  // lightbox: open 2nd proof card, next, esc
  document.querySelectorAll('.proof-open')[1].click();
  await new Promise(r => setTimeout(r, 400));
  out.lbOpen = !document.querySelector('#lightbox').hidden;
  out.lbTitle = document.querySelector('#lbTitle').textContent;
  document.querySelector('#lbNext').click();
  await new Promise(r => setTimeout(r, 200));
  out.lbNextTitle = document.querySelector('#lbTitle').textContent;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await new Promise(r => setTimeout(r, 200));
  out.lbClosedByEsc = document.querySelector('#lightbox').hidden;
  out.focusReturned = document.activeElement && document.activeElement.classList.contains('proof-open');
  // video: click play on first video
  document.querySelectorAll('.video-frame .play-btn')[0].click();
  await new Promise(r => setTimeout(r, 1500));
  const v = document.querySelectorAll('.video-frame video')[0];
  out.videoSrcSet = !!v.src;
  out.videoPlaying = !v.paused;
  out.videoTime = v.currentTime;
  // copy email
  document.querySelector('#copyEmail').click();
  await new Promise(r => setTimeout(r, 400));
  out.copyText = document.querySelector('#copyEmail').textContent;
  // counts after scrolling to achievements
  window.scrollTo(0, document.querySelector('#achievements').offsetTop);
  await new Promise(r => setTimeout(r, 2200));
  out.achNums = Array.from(document.querySelectorAll('.ach-list .a-num')).map(e => e.textContent.trim());
  return JSON.stringify(out);
})()`);
console.log('=== interactions ===', interact);
await evalJs(`window.scrollTo(0, document.querySelector('#videos').offsetTop - 60); await new Promise(r => setTimeout(r, 1200));`);
await shot('videos-playing-1440');
await evalJs(`window.scrollTo(0, document.querySelector('#services').offsetTop - 60); await new Promise(r => setTimeout(r, 1200));`);
await shot('services-1440');

writeFileSync('/home/hatch/workspace/shubham-portfolio/verification/results.json', JSON.stringify({ widths: results, interactions: JSON.parse(interact) }, null, 2));
ws.close(); chrome.kill();
console.log('DONE');
process.exit(0);
