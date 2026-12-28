// The page: one sheet, a way to ask for it, and a guide that talks while both hands are on the paper.
import { makeSheet, readTyped, fromLink, spoken } from './sheet.js';
import { mirror, PAGE } from './graph.js';
import { Feel } from './feel.js';
import { dailyWeather } from './weather.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), f2 = v => +v.toFixed(2);
const svg = (body, x = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PAGE.w} ${PAGE.h}" ${x}>${body}</svg>`, R = { big: .95, braille: .75, small: .5 }, ink = d => d.map(p => `<circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="${R[p.t]}"/>`).join('');
const relief = d => '<defs><radialGradient id="dome" cx=".3" cy=".26" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e9e6dc"/><stop offset="1" stop-color="#77736a"/></radialGradient></defs>' + d.map(p => { const r = { big: 1.3, braille: 1.05, small: .82 }[p.t]; return `<ellipse cx="${f2(p.x + r * .75)}" cy="${f2(p.y + r * .7)}" rx="${f2(r * 1.25)}" ry="${f2(r * 1.05)}" fill="#3b382f" opacity=".42"/><circle cx="${f2(p.x)}" cy="${f2(p.y)}" r="${r}" fill="url(#dome)"/>`; }).join('');
const EXAMPLES = { parabola: { kind: 'function', title: 'parabola', formula: 'x^2 - 4', xFrom: -5, xTo: 5 }, wave: { kind: 'function', title: 'sine wave', formula: 'sin(x)', xFrom: -6, xTo: 6 }, triangle: { kind: 'shape', title: 'triangle', corners: 'A, 0, 0\nB, 7, 0\nC, 2, 4\nH, 2, 0\nA-B-C-A\nC-H' }, planets: { kind: 'bars', title: 'gravity', rows: [['moon', 1.6], ['mars', 3.7], ['venus', 8.9], ['earth', 9.8], ['saturn', 10.4]].map(([label, value]) => ({ label, value })) } };

export class Page {
  static sheet = null; static version = 0; static step = -1; static aloud = true; static ear = null; static corner = '';

  // ---------- operations: the page's own buttons and the agents call the same ones ----------
  static make(args) {
    const r = makeSheet(args); if (!r.ok) return r; Page.sheet = r.sheet; Page.version++; Page.step = -1; Page.render(); Page.quiet();
    Page.tell(`New sheet: ${r.sheet.spec.title || 'no title'}. ${r.sheet.dots.length} dots, about ${r.sheet.minutes} minutes with a pin.`, false); return { ok: true, version: Page.version, ...r.sheet.facts() };
  }
  static state() { return { version: Page.version, sheet: Page.sheet.facts(), tour: Page.step < 0 ? 'not started' : `step ${Page.step + 1} of ${Page.sheet.steps.length}: ${Page.sheet.steps[Page.step].text}`, howToMakeIt: ['Print the back on thick paper, A4 landscape, at 100% size. The printed ruler must be exactly 100 mm.', 'Lay it on a folded towel, print side up. Push small dots with a pin and large dots with an empty ballpoint pen.', 'Turn the sheet over and read it with your fingers.'] }; }
  static find(place, x) { const r = Page.sheet.find(place, x); if (!r.ok) return r; Page.ring(r.at); const text = Page.corner === Page.sheet.originName ? r.text.replace(Page.corner, 'the corner') : r.text; Page.known(r.text); return { ok: true, name: r.name, text }; }
  /** Which corner the distances start from is explained once, not in every answer. A shape has corners of its own, so there it is always named. */
  static known(text) { const o = Page.sheet.originName; if (Page.sheet.spec.type !== 'shape' && text.includes(o)) Page.corner = o; }
  static tour(move) {
    const S = Page.sheet.steps, i = Page.step; Page.step = move === 'start' ? 0 : move === 'back' ? Math.max(0, i - 1) : move === 'repeat' ? Math.max(0, i) : Math.min(S.length - 1, i + 1);
    const s = S[Page.step]; Page.ring(s.at); $('count').textContent = `Step ${Page.step + 1} of ${S.length}`; $('back').disabled = Page.step === 0; $('next').disabled = Page.step === S.length - 1; Page.known(s.text); return { ok: true, step: Page.step + 1, of: S.length, text: s.text };
  }
  static checkPrint(version) { return version !== undefined && version !== Page.version ? { ok: false, reason: 'The sheet has changed since then. Read it again first.' } : { ok: true, title: Page.sheet.spec.title || 'no title', dots: Page.sheet.dots.length, minutes: Page.sheet.minutes }; }
  static print(version) { const c = Page.checkPrint(version); if (!c.ok) return c; $('paper').innerHTML = svg(Page.backPage()); setTimeout(() => { window.print(); }, 50); return { ok: true, note: 'The print window opened. Whether it was printed is up to the visitor.' }; }

  // ---------- drawing ----------
  static backPage() { const t = (x, y, s, a = 'start') => `<text x="${x}" y="${y}" font-size="3.1" text-anchor="${a}" font-family="Atkinson,sans-serif">${esc(s)}</text>`, y = PAGE.h - 5.2; return ink(mirror(Page.sheet.dots)) + t(14, 9, 'BACK. Prick this side.') + t(110, 9, Page.sheet.spec.title) + `<path d="M14 ${y - 1.5}v3M14 ${y}h100M114 ${y - 1.5}v3" stroke="#000" stroke-width=".3" fill="none"/>` + t(117, y + 1, 'This line must measure 100 mm') + t(PAGE.w - 14, y + 1, 'small dot: pin, large dot: empty ballpoint pen', 'end'); }
  static render() {
    const s = Page.sheet; $('front').innerHTML = $('mini').innerHTML = svg(relief(s.dots) + '<g class="ring" opacity="0"><circle r="8" fill="none" stroke="#000" stroke-width="2.6"/><circle r="8" fill="none" stroke="#ffd400" stroke-width="1.5"/></g>', 'aria-hidden="true"');
    $('caption').textContent = s.spec.title ? s.spec.title[0].toUpperCase() + s.spec.title.slice(1) : 'Your sheet'; $('facts').textContent = `${s.dots.length} dots, about ${s.minutes} minutes with a pin. ${s.notes.join(' ')}`; $('words').innerHTML = s.words.map(w => `<p>${esc(w)}</p>`).join('');
    $('count').textContent = `${s.steps.length} steps`; $('say').textContent = 'Put the sheet in front of you, then start.'; $('back').disabled = true; $('next').disabled = false; $('next').textContent = 'Start the tour';
  }
  static ring(at) { for (const g of document.querySelectorAll('.ring')) { g.setAttribute('opacity', at ? 1 : 0); if (at) g.setAttribute('transform', `translate(${f2(at[0])} ${f2(at[1])})`); } }

  static feel() { Page.quiet(); new Feel(Page.sheet, $('feelBox'), { draw: x => svg(relief(Page.sheet.dots) + x), voice: t => Page.tell(t), hush: Page.quiet }).open(); }

  // ---------- voice and sound ----------
  static tell(text, voice = true) { $('say').textContent = text; if (voice && Page.aloud && 'speechSynthesis' in window) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(spoken(text)); u.lang = 'en-US'; u.rate = 1; speechSynthesis.speak(u); } }
  static quiet() { if ('speechSynthesis' in window) speechSynthesis.cancel(); if (Page.playing) { cancelAnimationFrame(Page.playing.id); Page.playing.ctx.close(); Page.playing = null; $('hum').textContent = 'Hear its shape'; } }
  static hum() {
    if (Page.playing) return Page.quiet(); Page.quiet(); const T = Page.sheet.sound(), ctx = new (window.AudioContext || window.webkitAudioContext)(), o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(), t0 = ctx.currentTime + .1; let on = false; o.type = 'triangle'; g.gain.value = 0; o.connect(g).connect(p).connect(ctx.destination);
    T.forEach((q, i) => { const t = t0 + q.t, how = !on || !T[i - 1].on ? 'setValueAtTime' : 'linearRampToValueAtTime'; if (q.on) { o.frequency[how](q.hz, t); p.pan[how](q.pan, t); } if (q.on !== on) { g.gain.setTargetAtTime(q.on ? .22 : 0, t, .015); on = q.on; } });
    o.start(); $('hum').textContent = 'Stop the sound'; Page.playing = { ctx, id: 0 }; const run = () => { const t = ctx.currentTime - t0, k = T.findIndex(q => q.t > t); if (t > T.at(-1).t + .2) { Page.ring(null); return Page.quiet(); } const q = T[Math.max(0, (k < 0 ? T.length : k) - 1)]; Page.ring(q.on ? [q.x, q.y] : null); Page.playing.id = requestAnimationFrame(run); }; run();
  }
  /** What a person says or types while reading. Simple requests need no AI; the rest goes to the guide's agents. */
  static async heard(text) {
    const q = String(text).toLowerCase().replace(/[.?!]+$/, '').trim(), M = [[/^(next|go on|continue|okay|ok)$/, 'next'], [/^(back|go back|previous)$/, 'back'], [/^(repeat|again|say (that|it) again|what)$/, 'repeat'], [/^(start|begin|start (over|again|the tour)|tour)$/, 'start']].find(m => m[0].test(q)); if (!q) return;
    $('heard').textContent = `You said: ${text}`; if (M) { $('next').textContent = 'Next'; return Page.tell(Page.tour(M[1]).text); } if (/^(stop|quiet|silence)$/.test(q)) return Page.quiet();
    const r = Page.find(q); if (r.ok) return Page.tell(r.text); if (await Page.askAgents(text)) return Page.tell('I am asking the guide.'); Page.tell(r.reason);
  }
  static async askAgents(text) { const i = document.querySelector('#ns-input'), a = window.fingertipAssistant; if (!i || i.disabled || !a?.ready) return false; const old = document.querySelectorAll('#ns-msgs .ns-msg.bot').length; i.value = text; i.dispatchEvent(new Event('input', { bubbles: true })); (document.querySelector('#ns-send') || i.form?.querySelector('button'))?.click(); Page.readReply(old); return true; }
  static readReply(old) { const box = document.querySelector('#ns-msgs'); let t; const done = () => { const m = [...box.querySelectorAll('.ns-msg.bot')]; if (m.length > old && m.at(-1).textContent.trim()) { w.disconnect(); Page.tell(m.at(-1).textContent.trim()); } }, w = new MutationObserver(() => { clearTimeout(t); t = setTimeout(done, 1800); }); w.observe(box, { childList: true, subtree: true, characterData: true }); setTimeout(() => w.disconnect(), 120000); }
  static listen(target) {
    const C = window.SpeechRecognition || window.webkitSpeechRecognition; if (!C) return false; if (Page.ear) { const e = Page.ear; Page.ear = null; e.stop(); Page.ears(); return true; }
    const e = new C(); e.lang = 'en-US'; e.continuous = target === 'guide'; e.interimResults = false; e.onresult = v => { const t = v.results[v.results.length - 1][0].transcript.trim(); if ('speechSynthesis' in window && speechSynthesis.speaking && !/^(stop|next|back|quiet)/i.test(t)) return; if (target === 'guide') Page.heard(t); else { $('ask').value = t; Page.ask(); } };
    e.onend = () => { if (Page.ear === e && target === 'guide') { try { e.start(); } catch {} } else { if (Page.ear === e) Page.ear = null; Page.ears(); } }; e.onerror = v => { if (/not-allowed|service/.test(v.error)) { Page.ear = null; $('heard').textContent = 'The microphone is off. Allow it in the browser, or type your question.'; Page.ears(); } }; Page.ear = e; Page.earFor = target; e.start(); Page.ears(); return true;
  }
  static ears() { const g = Page.ear && Page.earFor === 'guide', m = Page.ear && Page.earFor === 'ask'; $('talk').setAttribute('aria-pressed', !!g); $('talk').textContent = g ? 'Listening. Say "next" or ask where something is' : 'Talk to the guide'; $('mic').setAttribute('aria-pressed', !!m); $('mic').textContent = m ? 'Listening' : 'Speak'; }

  static async ask() {
    const t = $('ask').value.trim(), a = readTyped(t); $('error').textContent = ''; if (!t) return $('ask').focus();
    if (a) { const r = Page.make(a); if (!r.ok) $('error').textContent = r.reason; else Page.reveal(); return; }
    const w = t.match(/^(?:the |this week'?s? )?(temperature|weather|rain|daylight|day length)\b.*?\b(?:in|for|at)\s+([\p{L} .'-]+?)(?:\s+(?:this|next) week)?[.?!]?$/iu); if (w) return Page.weather(w[2], { rain: 'precipitation_sum', daylight: 'daylight_duration', 'day length': 'daylight_duration' }[w[1].toLowerCase()] || 'temperature_2m_max');
    if (await Page.askAgents(t)) { $('error').textContent = 'The guide is working on it. Its answer appears under "Ask the guide".'; return; }
    $('error').textContent = 'Without the guide this box reads a formula, such as x^2 - 4, a list, such as Mon 12, Tue 15, or "temperature in Astana". For anything else, open "Ask the guide" below.';
  }
  /** A city's forecast as a sheet. The numbers go from Open-Meteo to the paper; no model reads or retypes them. */
  static async forecast({ place, measure, days, kind = 'line', braille = 'en' }) { const d = await dailyWeather({ place, measure, days, lang: braille }); if (!d.ok) return d; const r = Page.make({ kind, title: d.title, braille, rows: d.rows }), { rows, title, ...about } = d; return r.ok ? { ...r, ...about } : r; }
  static async weather(place, measure) { $('error').textContent = `Asking Open-Meteo about ${place}…`; const r = await Page.forecast({ place, measure }); $('error').textContent = r.ok ? `${r.place}, ${r.measure} in ${r.unit}. Source: Open-Meteo.` : r.reason; if (r.ok) Page.reveal(); return r; }
  /** What the visitor has written in this chat, and the last of these messages itself. */
  static said() { return [...document.querySelectorAll('#ns-msgs .ns-msg.user')].map(m => m.textContent); }
  static lastMessage() { return [...document.querySelectorAll('#ns-msgs .ns-msg.user')].at(-1); }
  static reveal() { $('caption').focus({ preventScroll: true }); $('stage').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); }

  static start() {
    $('askForm').addEventListener('submit', e => { e.preventDefault(); Page.ask(); }); $('ask').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !$('ask').value.includes('\n')) { e.preventDefault(); Page.ask(); } });
    document.querySelectorAll('[data-example]').forEach(b => b.addEventListener('click', () => { $('error').textContent = ''; Page.make(EXAMPLES[b.dataset.example]); Page.reveal(); })); document.querySelectorAll('[data-weather]').forEach(b => b.addEventListener('click', () => Page.weather(b.dataset.weather, 'temperature_2m_max')));
    $('print').addEventListener('click', () => Page.print()); $('hum').addEventListener('click', () => Page.hum()); $('feel').addEventListener('click', () => Page.feel()); $('next').addEventListener('click', () => { const r = Page.tour(Page.step < 0 ? 'start' : 'next'); $('next').textContent = 'Next'; Page.tell(r.text); }); $('back').addEventListener('click', () => Page.tell(Page.tour('back').text)); $('again').addEventListener('click', () => { $('next').textContent = 'Next'; Page.tell(Page.tour('repeat').text); });
    $('findForm').addEventListener('submit', e => { e.preventDefault(); Page.heard($('where').value); $('where').select(); });
    $('aloud').addEventListener('change', () => { Page.aloud = $('aloud').checked; $('say').setAttribute('aria-live', Page.aloud ? 'off' : 'polite'); if (!Page.aloud) Page.quiet(); }); $('talk').addEventListener('click', () => Page.listen('guide')); $('mic').addEventListener('click', () => Page.listen('ask'));
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition)) { $('talk').hidden = $('mic').hidden = true; } addEventListener('afterprint', () => { $('paper').innerHTML = ''; }); addEventListener('beforeprint', () => { if (!$('paper').innerHTML) $('paper').innerHTML = svg(Page.backPage()); });
    const load = () => { const a = location.hash.startsWith('#s=') && fromLink(location.hash); return a && Page.make(a).ok; }; if (!load()) Page.make(EXAMPLES.parabola); $('say').textContent = 'Put the sheet in front of you, then start.'; addEventListener('hashchange', load); Page.ears();
  }
}
if (typeof document !== 'undefined' && document.getElementById('askForm')) Page.start();
