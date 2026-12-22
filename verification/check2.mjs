// Round 2: proper section screenshots (async IIFE evals), real mouse-click video test, lightbox focus re-check.
import { writeFileSync } from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = process.env.HOME + '/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome';
const { spawn } = await import('node:child_process');
const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=9224', '--user-data-dir=/tmp/shubham-chrome-profile2', 'about:blank'], { stdio: 'ignore' });
await sleep(2500);
let list;
for (let i = 0; i < 20; i++) { try { list = await (await fetch('http://127.0.0.1:9224/json/list')).json(); break; } catch { await sleep(500); } }
const page = list.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const pending = new Map();
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
function send(method, params = {}) { return new Promise((resolve) => { const mid = ++id; pending.set(mid, resolve); ws.send(JSON.stringify({ id: mid, method, params })); }); }
async function evalJs(expr) { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) return 'ERROR: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300); return r.result && r.result.result ? r.result.result.value : JSON.stringify(r.result); }
async function shot(name) { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`/home/hatch/workspace/shubham-portfolio/verification/${name}.png`, Buffer.from(r.result.data, 'base64')); }
async function goToSection(sel, name, w = 1440, h = 900) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 768 });
  await evalJs(`(async () => { document.querySelector('${sel}').scrollIntoView({behavior:'instant', block:'start'}); window.scrollBy(0, -70); await new Promise(r => setTimeout(r, 1400)); return 'ok'; })()`);
  await shot(name);
}
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://127.0.0.1:8130/index.html' });
await sleep(4000);
// trigger all reveals by scrolling through once
await evalJs(`(async () => { for (let y = 0; y <= document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 100)); } return 'done'; })()`);
await goToSection('#about', 'sec-about-1440');
await goToSection('#achievements', 'sec-achievements-1440');
await goToSection('#results', 'sec-results-1440');
await goToSection('#proof', 'sec-proof-1440');
await goToSection('#ai-systems', 'sec-ai-1440');
await goToSection('#videos', 'sec-videos-1440');
await goToSection('#services', 'sec-services-1440');
await goToSection('#experience', 'sec-experience-1440');
await goToSection('#skills', 'sec-skills-1440');
await goToSection('#contact', 'sec-contact-1440');
await goToSection('#results', 'sec-results-375', 375, 844);
await goToSection('#proof', 'sec-proof-375', 375, 844);
await goToSection('#contact', 'sec-contact-375', 375, 844);
await goToSection('#services', 'sec-services-768', 768, 1024);

// Real mouse click on first video play button at 1440
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await evalJs(`(async () => { document.querySelector('#videos').scrollIntoView({behavior:'instant'}); window.scrollBy(0,-70); await new Promise(r => setTimeout(r, 1200)); return 'ok'; })()`);
const btnBox = await evalJs(`(() => { const r = document.querySelectorAll('.video-frame .play-btn')[0].getBoundingClientRect(); return JSON.stringify({x: r.x + r.width/2, y: r.y + r.height/2}); })()`);
const pt = JSON.parse(btnBox);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
await sleep(2500);
const vinfo = await evalJs(`(() => { const v = document.querySelectorAll('.video-frame video')[0]; return JSON.stringify({src: !!v.src, paused: v.paused, time: +v.currentTime.toFixed(2), duration: +v.duration.toFixed(2), readyState: v.readyState, playingClass: v.closest('.video-frame').classList.contains('playing')}); })()`);
console.log('video real-click:', vinfo);
await shot('videos-playing-1440');

// Lightbox focus return re-check (real mouse click this time)
await evalJs(`(async () => { document.querySelector('#proof').scrollIntoView({behavior:'instant'}); window.scrollBy(0,-70); await new Promise(r => setTimeout(r, 1200)); return 'ok'; })()`);
const cardBox = await evalJs(`(() => { const r = document.querySelectorAll('.proof-open')[1].getBoundingClientRect(); return JSON.stringify({x: r.x + r.width/2, y: r.y + 40}); })()`);
const cp = JSON.parse(cardBox);
await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cp.x, y: cp.y, button: 'left', clickCount: 1 });
await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cp.x, y: cp.y, button: 'left', clickCount: 1 });
await sleep(600);
const lbOpen = await evalJs(`JSON.stringify({open: !document.querySelector('#lightbox').hidden, title: document.querySelector('#lbTitle').textContent, active: document.activeElement.id})`);
console.log('lightbox open:', lbOpen);
await shot('lightbox-1440');
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
await sleep(400);
const lbClosed = await evalJs(`JSON.stringify({closed: document.querySelector('#lightbox').hidden, activeTag: document.activeElement.tagName, activeIsProofOpen: document.activeElement.classList.contains('proof-open')})`);
console.log('lightbox closed:', lbClosed);

// No-JS check: disable JS, reload, verify content visible
await send('Emulation.setScriptExecutionDisabled', { value: true });
await send('Page.navigate', { url: 'http://127.0.0.1:8130/index.html' });
await sleep(3000);
const nojs = await evalJs(`(() => { const h1 = document.querySelector('h1').textContent.trim(); const vis = getComputedStyle(document.querySelector('.reveal')).opacity; const panels = Array.from(document.querySelectorAll('.tab-panel')).filter(p => !p.hidden).length; const svcPanels = document.querySelectorAll('.svc-panel').length; return JSON.stringify({h1, revealOpacityNoJs: vis, visibleTabPanels: panels, svcPanels}); })()`);
console.log('no-js:', nojs);
await shot('nojs-1440');
await send('Emulation.setScriptExecutionDisabled', { value: false });
ws.close(); chrome.kill();
console.log('DONE2');
process.exit(0);
