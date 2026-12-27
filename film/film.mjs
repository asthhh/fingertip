// Films a site: a real Chrome on a virtual screen, ffmpeg looking at that screen, a drawn mouse pointer, and a list of
// what the page said and which dots clicked, so that the sound can be made afterwards.
//   SITE=http://127.0.0.1:8101/ xvfb-run -a -s "-screen 0 1920x1080x24" node film.mjs [take ...]
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const SITE = process.env.SITE || 'https://asthhh.github.io/fingertip/', FAIR = process.env.FAIR || 'https://asthhh.github.io/fairturn/', PIN = process.env.PIN || 'https://asthhh.github.io/pingraph/', only = process.argv.slice(2), sleep = ms => new Promise(r => setTimeout(r, ms));
const LONG = existsSync('says.json') ? JSON.parse(readFileSync('says.json')) : {}; // how long the guide's voice takes for each sentence
mkdirSync('takes', { recursive: true });
const POINTER = LONG => {
  const add = () => {
    if (document.getElementById('film-pointer')) return;
    document.head?.append(Object.assign(document.createElement('style'), { textContent: '::-webkit-scrollbar{display:none}' }));
    const p = document.createElement('div'); p.id = 'film-pointer'; p.style.cssText = 'position:fixed;left:-60px;top:-60px;z-index:2147483647;pointer-events:none;width:0;height:0';
    p.innerHTML = '<svg width="30" height="36" viewBox="0 0 30 36" style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 2px 3px #0006)"><path d="M4 3 L4 27 L10 21.5 L14 31 L18.5 29 L14.6 19.8 L23 19.4 Z" fill="#fff" stroke="#1c110a" stroke-width="2" stroke-linejoin="round"/></svg><i style="position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:4px solid #ffffffe0;box-shadow:0 0 0 2px #1c110a70;opacity:0;transform:scale(.3)"></i>';
    const tip = document.createElement('b'); tip.style.cssText = 'position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;background:radial-gradient(circle,#fff9 0,#fff5 45%,#fff2 70%,#fff0 100%);display:none'; p.append(tip); const arrow = p.querySelector('svg');
    window.__finger = on => { tip.style.display = on ? 'block' : 'none'; arrow.style.display = on ? 'none' : 'block'; };
    window.__ring = big => { const n = document.createElement('u'), d = big ? 46 : 22; n.style.cssText = `position:absolute;left:${-d}px;top:${-d}px;width:${2 * d}px;height:${2 * d}px;border-radius:50%;border:${big ? 3 : 2}px solid ${big ? '#ffd400' : '#ffffff'};pointer-events:none`; p.append(n); n.animate([{ opacity: big ? .85 : .5, transform: 'scale(.55)' }, { opacity: 0, transform: `scale(${big ? 1.9 : 1.5})` }], { duration: big ? 620 : 380, easing: 'ease-out' }).onfinish = () => n.remove(); };
    const home = () => { const d = [...document.querySelectorAll('dialog[open]')].at(-1) || document.documentElement; if (p.parentNode !== d) d.append(p); };
    home(); new MutationObserver(home).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['open'], childList: true });
    addEventListener('mousemove', e => { p.style.left = `${e.clientX}px`; p.style.top = `${e.clientY}px`; }, true);
    addEventListener('mousedown', () => p.querySelector('i').animate([{ opacity: 1, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(1.1)' }], { duration: 450, easing: 'ease-out' }), true);
  };
  if (document.documentElement) add(); else document.addEventListener('DOMContentLoaded', add);
  window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { window.__ear = this; this.onstart?.(); } stop() { this.onend?.(); } abort() { this.onend?.(); } };
  window.__speak = text => window.__ear?.onresult?.({ results: [Object.assign([{ transcript: text, confidence: 1 }], { isFinal: true })], resultIndex: 0 });
  // The page speaks through the browser. This Chrome has no voices, so note the words and stay busy as long as they take.
  window.__heard = []; let until = 0, waiting; const S = window.speechSynthesis; if (!S) return;
  const long = t => LONG[t] ?? .25 + t.length * .056;
  S.speak = u => { __heard.push({ at: Date.now(), say: u.text, long: long(u.text) }); until = Date.now() + long(u.text) * 1000; clearTimeout(waiting); waiting = setTimeout(() => u.onend?.(new Event('end')), long(u.text) * 1000); u.onstart?.(new Event('start')); };
  S.cancel = () => { if (Date.now() < until) __heard.push({ at: Date.now(), hush: true }); until = 0; clearTimeout(waiting); }; Object.defineProperty(S, 'speaking', { get: () => Date.now() < until });
};

rmSync('profile', { recursive: true, force: true });
const context = await chromium.launchPersistentContext('profile', { headless: false, viewport: null, executablePath: process.env.CHROME || '/usr/bin/google-chrome', ignoreDefaultArgs: ['--enable-automation', '--hide-scrollbars'],
  args: ['--no-sandbox', '--kiosk', '--window-position=0,0', '--window-size=1440,810', '--force-device-scale-factor=1.33333', '--disable-infobars', '--no-first-run', '--disable-features=Translate', '--test-type', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
await context.addInitScript(POINTER, LONG);
if (process.env.LOCAL) await (await import('./local.mjs')).default(context); // the same addresses, served from this folder, with a scripted model: for trying the camera only
let page = context.pages()[0] || await context.newPage(), at = [720, 405];
const errors = []; page.on('pageerror', e => errors.push(e.message));

const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, soft = t => t * t * (3 - 2 * t);
async function glide(x, y, ms = 650) {
  const [a, b] = at, t0 = performance.now(), bend = Math.min(60, Math.hypot(x - a, y - b) / 8);
  for (;;) { const t = Math.min((performance.now() - t0) / ms, 1), e = ease(t); await page.mouse.move(a + (x - a) * e, b + (y - b) * e - Math.sin(Math.PI * e) * bend); if (t === 1) break; await sleep(12); }
  at = [x, y];
}
const box = async sel => { const l = typeof sel === 'string' ? page.locator(sel).first() : sel; await l.waitFor({ state: 'visible', timeout: 60000 }); return l.boundingBox(); };
async function over(sel, ms, dx = 0, dy = 0) { const b = await box(sel); await glide(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, ms); }
async function click(sel, ms) { await over(sel, ms); await sleep(180); await page.mouse.down(); await sleep(90); await page.mouse.up(); }
async function type(sel, text, pace = 45) { await click(sel); await page.locator(sel).fill(''); for (const c of text) { await page.keyboard.type(c); await sleep(pace * (.6 + Math.random() * .8)); } }
const scroll = async (sel, end, up = 14, ms = 1400) => { await page.evaluate(([s, e, up, ms]) => new Promise(done => { const n = document.querySelector(s), r = n.getBoundingClientRect(), from = scrollY, to = from + (e ? r.bottom - innerHeight + up : r.top - up), t0 = performance.now(); const step = () => { const t = Math.min((performance.now() - t0) / ms, 1), k = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; scrollTo(0, from + (to - from) * k); t < 1 ? requestAnimationFrame(step) : done(); }; step(); }), [sel, end, up, ms]); };
const answered = () => page.waitForFunction(() => document.querySelector('.ns-inputbar').dataset.turnActive === 'false', null, { timeout: 120000 });
/** A soft line through a few points, the way a hand would go. */
const smooth = P => { const out = [], at = i => P[Math.max(0, Math.min(P.length - 1, i))]; for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 14; k++) { const t = k / 14, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } out.push(P.at(-1)); return out; };
/** Follow points given in millimetres on the dark sheet, at a speed in mm a second, with a hand's small wobble. */
async function finger(points, speed = 42, rest = .0) {
  const b = await box('#feelBox .dark, dialog .dark'), px = p => [b.x + p[0] / 297 * b.width, b.y + p[1] / 210 * b.height]; const P = points.map(p => p.slice()), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const T = L.at(-1) / speed * 1000, t0 = performance.now(), phase = Math.random() * 6;
  for (;;) { const t = Math.min((performance.now() - t0) / T, 1), d = (T > 500 ? soft(t) * .5 + t * .5 : soft(t)) * L.at(-1); let i = L.findIndex(v => v >= d); i = Math.max(1, i); const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k, w = Math.sin(d / 9 + phase) * .55; const q = px([x + w * .6, y + w]); await page.mouse.move(...q); at = q; if (t === 1) break; await sleep(10); }
  if (rest) await sleep(rest * 1000);
}

async function take(name, play) {
  if (only.length && !only.includes(name)) return;
  const marks = [], mark = what => marks.push([what, Math.round(Date.now() - t0) / 1000]);
  const cam = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'x11grab', '-framerate', '30', '-video_size', '1920x1080', '-draw_mouse', '0', '-i', process.env.DISPLAY, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '12', '-pix_fmt', 'yuv420p', `takes/${name}.mkv`], { stdio: ['pipe', 'inherit', 'inherit'] }); const t0 = Date.now();
  await sleep(700); mark('start');
  try { await play(mark); mark('end'); } catch (e) { mark(`error ${e.message.slice(0, 300)}`); console.log(name, e.message); }
  const heard = await page.evaluate(() => ({ heard: window.__heard, touch: window.__touch || [] })).catch(() => ({}));
  cam.stdin.write('q'); await new Promise(r => cam.on('close', r));
  const s = v => (v || []).map(h => ({ ...h, at: Math.round(h.at - t0) / 1000 })); writeFileSync(`takes/${name}.json`, JSON.stringify({ marks, errors, heard: s(heard.heard), touch: s(heard.touch) }, null, 1)); console.log(name, JSON.stringify(marks)); for (const h of s(heard.heard)) console.log('  ', h.at, h.hush ? '(hush)' : h.say);
}
const open = async (url, wait = 2500) => { await page.goto(url, { waitUntil: 'load' }); await page.mouse.move(...at); await sleep(wait); };
const listen = file => page.evaluate(async f => { window.__touch = []; const { Feel } = await import(f), was = Feel.prototype.touch; Feel.prototype.touch = function (d) { __touch.push({ at: Date.now(), t: d.t, x: d.x, y: d.y }); if (d.t !== 'braille') __ring(d.t === 'big'); return was.call(this, d); }; }, file);

// ---------- Fingertip ----------
if (!only.length || only.includes('dark')) await open(SITE);
await take('dark', async mark => {
  await listen(new URL('js/feel.js', SITE).href);
  const spots = await page.evaluate(async f => { const { goals } = await import(f), { Page } = await import(f.replace('feel.js', 'page.js')); return { goals: goals(Page.sheet).map(g => [g.x, g.y, g.kind]), line: Page.sheet.dots.filter(d => d.t === 'big').map(d => [d.x, d.y]), box: Page.sheet.L.box }; }, new URL('js/feel.js', SITE).href);
  console.log(JSON.stringify(spots.goals), JSON.stringify(spots.box));
  await click('#feel', 700); await page.evaluate('__finger(true)'); mark('dark'); await sleep(300);
  const line = spots.line.sort((a, b) => a[0] - b[0]), G = spots.goals, part = (a, b) => line.filter(p => p[0] >= a[0] - .5 && p[0] <= b[0] + .5);
  await finger(smooth([[300, 128], [262, 118], [226, 104], [200, 88], [188, 64], [206, 44], [234, 52], [240, 78], [220, 96], [192, 104], [176, 122], [186, 138], [208, 132], [212, 112]]), 27, .3);                              // the page says hello while the hand comes in
  mark('go'); await finger(smooth([[212, 112], [160, 100], [108, 82], [64, 58], G[0]]), 80, .3);           // to the start of the line
  for (let i = 1; i < G.length; i++) { mark(`to ${i}`); await finger([G[i - 1], ...part(G[i - 1], G[i]).filter((_, k) => k % 2 === 0), G[i]], 62, i < G.length - 1 ? .35 : 0); }
  mark('lit'); await page.evaluate('__finger(false)'); await glide(1290, 760, 900); await sleep(7000);
});
if (!only.length || only.includes('top')) await open(SITE);
await take('top', async mark => { // the page itself, then "Speak" over the box
  await sleep(1200); mark('look'); await over('#front', 1500, -160, 60); await sleep(500); await over('#front', 1800, 170, -120); await sleep(900); mark('ask'); await over('#ask', 900); await sleep(1500);
});
const week = n => ({ agent: async mark => { // the real model: a question in the visitor's own words
  await page.waitForFunction(() => window.fingertipAssistant?.ready && !document.querySelector('#ns-input').disabled, null, { timeout: 40000 }); await sleep(400); await scroll('#agent-app'); await sleep(700);
  const v = await page.evaluate("import('./js/page.js').then(m => { window.__Page = m.Page; return m.Page.version; })"); mark('type'); await type('#ns-input', process.env.ASK || 'What will next week in Almaty feel like?', 42); await sleep(350); mark('send'); await click('#ns-send', 400); await sleep(250); await glide(690, 560, 700);
  await page.waitForFunction(v => window.__Page.version > v, v, { timeout: 110000, polling: 100 }); mark('sheet'); await answered(); mark('answer'); await sleep(6000);
  console.log('ARGS', await page.evaluate("import('./js/page.js').then(m => JSON.stringify(m.Page.sheet.args))")); console.log('SAID', await page.evaluate("[...document.querySelectorAll('#ns-msgs .ns-msg.bot')].at(-1).innerText"));
}, guide: async mark => { // the same sheet: talk to the guide, both hands on the paper
  await page.evaluate(async () => { document.activeElement?.blur(); document.documentElement.style.zoom = .84; const { Page } = await import('./js/page.js'); Page.tour('start'); Page.tour('next'); Page.ring(null); }); await sleep(400); await page.evaluate(() => { document.querySelector('#talk').click(); scrollTo(0, scrollY + document.querySelector('#front').getBoundingClientRect().top - 12); }); await glide(1180, 330, 900); mark('talk'); await sleep(1600);
  mark('asked'); await page.evaluate(() => window.__speak('Where is the highest point?')); await sleep(9500); mark('low'); await page.evaluate(() => window.__speak('Where is the lowest point?')); await sleep(9500);
} });
for (let n = 1; n <= (only.length && !only.includes('week') ? 0 : +(process.env.RUNS || 1)); n++) { const w = week(n), name = process.env.RUNS > 1 ? n : ''; await open(`${SITE}?week${n}`); only.push(`agent${name}`, `guide${name}`); await take(`agent${name}`, w.agent); await take(`guide${name}`, w.guide); }

if (!only.length || only.includes('fair')) await open(FAIR);
await take('fair', async mark => { // another site: a table, one link, and the table is a sheet
  const link = page.locator('a', { hasText: 'with your fingers' }).first(); await link.waitFor({ timeout: 20000 }); await sleep(500); await page.evaluate(() => { const a = [...document.querySelectorAll('a')].find(a => /with your fingers/.test(a.textContent)), t = a.closest('p').previousElementSibling; t.id ||= 'film-table'; window.__t = '#' + t.id; }); await scroll(await page.evaluate('__t'), false, 60); await sleep(900);
  mark('table'); await over(link, 1200); await sleep(1600); mark('click'); const [p2] = await Promise.all([context.waitForEvent('page', { timeout: 1500 }).catch(() => null), click(link, 200)]); if (p2) { page = p2; await page.bringToFront(); } await page.waitForSelector('#front svg', { timeout: 30000 }); mark('sheet'); await sleep(1200); await over('#front', 1200, -60, 40); await sleep(4500);
});
// ---------- Pingraph ----------
const pin = async (hash, zoom = .8) => { await open(`${PIN}#${new URLSearchParams(hash)}`, 700); await page.reload(); await page.evaluate(z => { document.documentElement.style.zoom = z; }, zoom); await sleep(900); }, CURVE = { type: 'function', ui: 'en', f1: 'sin(x)', x0: '-5', x1: '5', title: 'exercise 4', blang: 'en' };
if (only.includes('pform')) await pin(CURVE);
if (only.includes('pform')) await take('pform', async mark => { // the formula from the book, typed over another one
  await sleep(700); mark('look'); await over('#front', 1300, -120, -40); await sleep(900); mark('type'); await over('#f1', 800, 40); await sleep(150); await page.mouse.click(...at, { clickCount: 3 }); await sleep(350); await page.keyboard.press('Backspace');
  for (const c of 'x^2 - 4') { await page.keyboard.type(c); await sleep(110); } await sleep(300); mark('drawn'); await over('#front', 1200, -200, -60); await sleep(700); mark('numbers'); await over('#front', 1100, -380, 40); await sleep(2500);
  mark('turn'); await click('#turn', 900); mark('turned'); await sleep(3200);
});
if (only.includes('pdark')) await pin({ ...CURVE, f1: 'x^2 - 4' }, 1);
if (only.includes('pdark')) await take('pdark', async mark => {
  await listen(new URL('js/feel.js', PIN).href); const b0 = await page.evaluate(async base => { const g = await import(base + 'graph.js'), p = await import(base + 'places.js'), f = await import(base + 'feel.js'), spec = { type: 'function', fns: ['x^2 - 4'], x: [-5, 5], y: null, title: 'exercise 4', lang: 'en' }, L = g.layout(spec); return { goals: f.goals({ marks: p.places(spec, L) }).map(m => [m.x, m.y, m.kind]), line: L.dots.filter(d => d.t === 'big').map(d => [d.x, d.y]), page: g.PAGE }; }, new URL('js/', PIN).href);
  await click('#feel', 700); await page.evaluate('__finger(true)'); mark('dark'); await sleep(300); const G = b0.goals, line = b0.line.sort((a, b) => a[0] - b[0]), part = (a, b) => line.filter(p => p[0] >= a[0] - .5 && p[0] <= b[0] + .5); console.log(JSON.stringify(b0.goals));
  await finger(smooth([[300, 128], [262, 118], [226, 104], [200, 88], [188, 64], [206, 44], [234, 52], [240, 78], [220, 96], [192, 104], [176, 122], [186, 138], [208, 132], [212, 112]]), 27, .3);
  mark('go'); await finger(smooth([[212, 112], [160, 100], [108, 82], [64, 58], G[0]]), 80, .3);
  for (let i = 1; i < G.length; i++) { mark(`to ${i}`); await finger([G[i - 1], ...part(G[i - 1], G[i]).filter((_, k) => k % 2 === 0), G[i]], 62, i < G.length - 1 ? .35 : 0); }
  mark('lit'); await page.evaluate('__finger(false)'); await glide(1290, 760, 900); await sleep(9000);
});
if (only.includes('pshapes')) await pin({ ...CURVE, f1: 'x^2 - 4', title: 'parabola' });
if (only.includes('pshapes')) await take('pshapes', async mark => { // curves, points, bars, shapes; three languages
  const pick = async k => { await over('#example', 350, 60); await page.selectOption('#example', k); mark(k); await sleep(1700); };
  await pick('exTwo'); await pick('exDay'); await pick('exTriangle'); await pick('exCircle'); await pick('exGravity'); await click('[data-lang=ru]', 600); mark('ru'); await sleep(1900); await click('[data-lang=kk]', 500); mark('kk'); await sleep(3200);
});
if (only.includes('check')) for (let n = 1; n <= +(process.env.CHECKS || 1); n++) { // the ten talks of eval/talk.js, with the real model
  await open(`${SITE}?check${n}`, 6000); const result = await page.evaluate(() => import('./eval/talk.js').then(m => m.run())).catch(e => ({ error: e.message })); writeFileSync(`takes/talk-${n}.json`, JSON.stringify(result, null, 1));
  console.log('talks', result.passed, 'of', result.of, result.neurons, 'neurons', result.error || ''); for (const q of result.rows || []) console.log(q.ok ? 'ok  ' : 'FAIL', q.id, '|', q.wrong, '|', q.steps?.join(' > ').slice(0, 260), '|', (q.said || '').slice(0, 300));
}
if (process.env.MORE) await import(process.env.MORE);
console.log('page errors', errors.length, errors.slice(0, 5)); await context.close();
