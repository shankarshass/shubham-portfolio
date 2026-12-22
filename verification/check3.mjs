// Focused video-click debug.
import { writeFileSync } from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const { spawn } = await import('node:child_process');
const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9226', '--user-data-dir=/tmp/shubham-chrome-profile4', 'about:blank'], { stdio: 'ignore' });
await sleep(2500);
let list;
for (let i = 0; i < 20; i++) { try { list = await (await fetch('http://127.0.0.1:9226/json/list')).json(); break; } catch { await sleep(500); } }
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
function send(method, params = {}) { return new Promise((resolve) => { const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); }); }
async function evalJs(expr) { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) return 'ERROR: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r.result); }
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:8130/index.html' });
await sleep(3500);
await evalJs(`(async () => { document.querySelectorAll('.video-frame .play-btn')[0].scrollIntoView({behavior:'instant', block:'center'}); await new Promise(r => setTimeout(r, 1000)); return 'ok'; })()`);
const probe = await evalJs(`(() => {
  const btn = document.querySelectorAll('.video-frame .play-btn')[0];
  const r = btn.getBoundingClientRect();
  const cx = r.x + r.width/2, cy = r.y + r.height/2;
  const el = document.elementFromPoint(cx, cy);
  const cs = getComputedStyle(btn);
  return JSON.stringify({cx: Math.round(cx), cy: Math.round(cy), btnRect: {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}, hitTag: el ? el.tagName + '.' + (typeof el.className === 'string' ? el.className : '') : null, btnDisplay: cs.display, btnPointerEvents: cs.pointerEvents, scrollY: Math.round(window.scrollY)});
})()`);
console.log('probe:', probe);
const pt = JSON.parse(probe);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.cx, y: pt.cy, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.cx, y: pt.cy, button: 'left', clickCount: 1 });
await sleep(3000);
const vinfo = await evalJs(`(() => { const v = document.querySelectorAll('.video-frame video')[0]; return JSON.stringify({src: !!v.getAttribute('src'), paused: v.paused, time: +v.currentTime.toFixed(2), duration: v.duration ? +v.duration.toFixed(2) : null, readyState: v.readyState, playingClass: v.closest('.video-frame').classList.contains('playing'), videoVisible: !v.hidden}); })()`);
console.log('after real click:', vinfo);
// also try direct programmatic play() to prove the file decodes
const direct = await evalJs(`(async () => { const v = document.querySelectorAll('.video-frame video')[0]; v.muted = true; try { await v.play(); return JSON.stringify({played: true, time: +v.currentTime.toFixed(2), paused: v.paused}); } catch(e) { return JSON.stringify({played: false, err: String(e)}); } })()`);
console.log('direct muted play:', direct);
const r = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync('/home/hatch/workspace/shubham-portfolio/verification/video-debug.png', Buffer.from(r.result.data, 'base64'));
ws.close(); chrome.kill();
console.log('DONE3');
process.exit(0);
