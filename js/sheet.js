// A sheet: one graph or shape, where everything on it is, and how to lead a finger there. No DOM, so the page, the
// bridge and the tests share it. Distances are measured in centimetres from the bottom left corner that a hand finds first.
import { layout, describe, compile, readShape, trace, label, PAGE } from './graph.js';
import { W, say } from './words-en.js';

/** How a sentence should sound: a minus is a word, and Wed 30 is a Wednesday. The text on the page stays short. */
const DAY = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
export const spoken = t => String(t).replace(/(^|[\s(=:,])[-−](?=\d)/g, '$1minus ').replace(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?= \d)/g, d => DAY[d]).replace(/ = /g, ' is ').replace(/ ?°C/g, ' degrees');

const n = v => label(Math.abs(v) < 5e-3 ? 0 : +(+v).toFixed(2)), cm = mm => (Math.round(mm / 5) / 2).toFixed(1).replace('.0', ''), LANGS = ['en', 'ru', 'kk'];
export const KINDS = ['function', 'line', 'points', 'bars', 'shape'];

/** Turns plain arguments into a sheet, or {ok: false, reason}. The same rules hold for people, agents and other sites. */
export function makeSheet(a) {
  try {
    const kind = a.kind, lang = LANGS.includes(a.braille) ? a.braille : 'en', title = String(a.title || '').replace(/\s+/g, ' ').trim().slice(0, 60); let spec;
    if (!KINDS.includes(kind)) return { ok: false, reason: `Unknown kind. Use one of: ${KINDS.join(', ')}.` };
    if (kind === 'function') {
      const fns = [a.formula, a.formula2].map(f => String(f || '').trim()).filter(Boolean), lo = Number(a.xFrom ?? -5), hi = Number(a.xTo ?? 5);
      if (!fns.length) return { ok: false, reason: say('eEmpty') }; if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { ok: false, reason: 'The x range needs two numbers.' };
      spec = { type: 'function', fns, x: [lo, hi], y: null };
    } else if (kind === 'shape') spec = { type: 'shape', shape: readShape(String(a.corners || '')) };
    else {
      const rows = (a.rows || []).map(r => [r.label ?? r.x, Number(r.value)]).filter(r => String(r[0] ?? '').trim() !== '');
      if (rows.some(r => !Number.isFinite(r[1]))) return { ok: false, reason: 'Every row needs a number as its value.' };
      if (kind === 'bars') spec = { type: 'bars', data: rows.map(([l, v]) => [String(l).trim(), v]) };
      else {
        // A line of days or months keeps its names in words, and the paper numbers them 1, 2, 3.
        const numeric = rows.every(r => Number.isFinite(Number(r[0]))); if (rows.length > 60) return { ok: false, reason: 'A sheet holds up to 60 points. Use fewer, such as one a week.' };
        spec = { type: 'points', join: kind === 'line', data: rows.map(([l, v], i) => [numeric ? Number(l) : i + 1, v]), names: numeric ? null : rows.map(r => String(r[0]).trim()) };
      }
    }
    spec.title = title; spec.lang = lang; const L = layout(spec);
    return { ok: true, sheet: new Sheet({ ...a, kind, braille: lang, title }, spec, L) };
  } catch (e) { return { ok: false, reason: W[e.message] ? say(e.message, e.arg) : 'This could not be drawn.' }; }
}

export class Sheet {
  constructor(args, spec, L) {
    this.args = args; this.spec = spec; this.L = L; this.dots = L.dots; this.notes = L.notes.map(([k, v]) => say(k, v)); this.marks = this.#marks(); this.steps = this.#tour();
    this.words = spec.names ? [`${spec.data.length} points. ${this.#extreme('Highest', 1)} ${this.#extreme('Lowest', -1)}`, spec.data.map((d, i) => `${spec.names[i]}: ${n(d[1])}`).join('; ') + '.'] : describe(spec, L, W);
  }
  get minutes() { return Math.max(1, Math.round(this.dots.length / 60)); }
  sound() { return trace(this.spec, this.L); }
  /** Where a place is for a hand that rests on the corner, for example "11 centimetres right and 4 up". */
  from(x, y) {
    const o = this.origin, r = x - o.x, u = o.y - y, a = Math.abs(r) < 2.5 ? '' : `${cm(Math.abs(r))} centimetres ${r > 0 ? 'right' : 'left'}`, b = Math.abs(u) < 2.5 ? '' : `${cm(Math.abs(u))} ${a ? '' : 'centimetres '}${u > 0 ? 'up' : 'down'}`;
    return a || b ? [a, b].filter(Boolean).join(' and ') : 'right at that corner';
  }
  get origin() { return this.spec.type === 'shape' ? { x: 0, y: PAGE.h } : { x: this.L.box.left, y: this.L.box.bottom }; }
  get originName() { return this.spec.type === 'shape' ? 'the bottom left corner of the paper' : 'the corner where the two dotted lines meet'; }
  #name(i) { const { spec } = this; return spec.names ? spec.names[i] : spec.type === 'bars' ? spec.data[i][0] : `x = ${n(spec.data[i][0])}`; }
  #extreme(word, sign) { const d = this.spec.data, i = d.reduce((b, r, k) => sign * r[1] > sign * d[b][1] ? k : b, 0); return `${word}: ${this.#name(i)}, value ${n(d[i][1])}.`; }
  #marks() {
    const { spec, L } = this, out = [], add = (kind, name, x, y, X, Y) => out.push({ kind, name, x, y, X, Y });
    if (spec.type === 'function') spec.fns.forEach((src, c) => {
      const f = compile(src), N = 2000, who = spec.fns.length > 1 ? `curve ${c + 1}: ` : '', put = (k, t, X) => add(k, who + t, L.sx(X), L.sy(f(X)), X, f(X)); let on = false, dir = 0, px = 0;
      const zero = (a, b) => { for (let i = 0; i < 40; i++) { const m = (a + b) / 2; Math.sign(f(m)) === Math.sign(f(a)) ? a = m : b = m; } return (a + b) / 2; };
      for (let k = 0; k <= N; k++) {
        const x = L.X[0] + (L.X[1] - L.X[0]) * k / N, y = f(x), ok = Number.isFinite(y) && y >= L.Y[0] - 1e-9 && y <= L.Y[1] + 1e-9;
        if (ok && !on) { put('start', out.some(m => m.kind === 'end' && m.name.startsWith(who)) ? 'start of the next part' : 'start', x); on = true; dir = 0; }
        else if (ok) { const s = Math.sign(Math.round((y - f(px)) * 1e9)); if (s && dir && s !== dir) put(dir > 0 ? 'high' : 'low', dir > 0 ? 'top of a hill' : 'bottom of a valley', px); if (s) dir = s; if (y === 0 && f(px) !== 0) put('zero', 'crosses zero', x); else if (f(px) * y < 0) put('zero', 'crosses zero', zero(px, x)); }
        if (on && (!ok || k === N)) { put('end', 'end', ok ? x : px); on = false; } px = x;
      }
    });
    else if (spec.type === 'shape') { const S = spec.shape; [...S.pts, ...S.circles].forEach(p => add(p.r ? 'centre' : 'corner', p.r ? `centre ${p.n}` : `corner ${p.n}`, L.sx(p.x), L.sy(p.y), p.x, p.y)); }
    else spec.data.forEach((d, i) => { const w = (L.box.right - L.box.left - 6.4) / spec.data.length; add('value', this.#name(i), spec.type === 'bars' ? L.box.left + 6.4 + w * i + (w - 6.4) / 2 : L.sx(d[0]), L.sy(d[1]), d[0], d[1]); });
    return out;
  }
  #place(m, lead = '', far = false) { const v = this.spec.type === 'function' ? `Here x is ${n(m.X)} and y is ${n(m.Y)}` : this.spec.type === 'shape' ? '' : `Value ${n(m.Y)}`; return { text: `${lead}${v ? v + '. ' : ''}From ${far || this.spec.type === 'shape' ? this.originName : 'the corner'}: ${this.from(m.x, m.y)}.`, at: [m.x, m.y] }; }
  #tour() {
    const { spec, L } = this, s = [], go = (text, x, y) => s.push({ text, at: [x, y] }), step = t => t.length > 1 ? n(t[1] - t[0]) : '';
    go(`Turn the sheet so that its long side faces you. ${spec.title ? `The title is in braille at the top left: ${spec.title}.` : 'This sheet has no title.'}`, 30, 18);
    if (spec.type === 'shape') {
      const S = spec.shape, P = S.outline.map(S.at), names = P.map(p => p.n);
      if (P.length) { go(`The heavy dots make ${names.length > 3 && names[0] === names.at(-1) ? `a closed shape with ${names.length - 1} corners: ${names.slice(0, -1).join(', ')}` : `a line through ${names.join(', ')}`}. Each corner has its letter just outside it.`, L.sx(P[0].x), L.sy(P[0].y)); P.slice(0, names[0] === names.at(-1) && P.length > 2 ? -1 : undefined).forEach((p, i) => { const q = P[i + 1]; s.push(this.#place(this.marks.find(m => m.name === `corner ${p.n}`) || this.marks[0], `Corner ${p.n}. ${q ? `The side to ${q.n} is ${n(Math.hypot(p.x - q.x, p.y - q.y))} long. ` : ''}`)); }); }
      for (const c of S.circles) go(`A circle of heavy dots. Its centre ${c.n} is one large dot, and its radius is ${n(c.r)}. From ${this.originName}, the centre is ${this.from(L.sx(c.x), L.sy(c.y))}.`, L.sx(c.x), L.sy(c.y));
      for (const p of S.light) { const [a, b] = [p[0], p.at(-1)].map(S.at); go(`Light, small dots join ${p.join(' and ')}. That line is ${n(p.slice(1).reduce((t, q, i) => t + Math.hypot(S.at(q).x - S.at(p[i]).x, S.at(q).y - S.at(p[i]).y), 0))} long.`, (L.sx(a.x) + L.sx(b.x)) / 2, (L.sy(a.y) + L.sy(b.y)) / 2); }
    } else {
      const { left, right, bottom, top } = L.box;
      go(`Find ${this.originName}, near the bottom left. It is ${cm(left)} centimetres from the left edge and ${cm(PAGE.h - bottom)} from the bottom edge. Keep one finger there.`, left, bottom);
      if (spec.type === 'bars') go(`Slide right along the bottom line. ${L.notes.some(q => q[0] === 'nNumbered') ? `Under it are the numbers of ${spec.data.length} bars: ${spec.data.map((d, i) => `${i + 1} is ${d[0]}`).join(', ')}` : `Under it are the names of ${spec.data.length} bars: ${spec.data.map(d => d[0]).join(', ')}`}.`, right, bottom);
      else go(`Slide right along the bottom line. The numbers under it go from ${n(L.xt[0])} to ${n(L.xt.at(-1))}${L.xt.length > 1 ? `, in steps of ${step(L.xt)}` : ''}.${spec.names ? ` 1 is ${spec.names[0]} and ${spec.names.length} is ${spec.names.at(-1)}.` : ''}`, right, bottom);
      go(`Go back to the corner and slide up. The numbers on the left go from ${n(L.yt[0])} to ${n(L.yt.at(-1))}, in steps of ${step(L.yt)}.${L.Y[0] > 0 ? ' They do not start at zero.' : ''}`, left, top);
      if (spec.type === 'function') { if (L.Y[0] < 0 && L.Y[1] > 0) go(`A row of small, spaced dots goes across the sheet where y is zero, ${cm(bottom - L.sy(0))} centimetres above the bottom line.`, right, L.sy(0)); for (const m of this.marks.slice(0, 16)) s.push(this.#place(m, `${m.name[0].toUpperCase()}${m.name.slice(1)}. ${{ start: 'The heavy dots begin here. ', high: '', low: '', zero: '', end: '' }[m.kind]}`)); }
      else { if (spec.type === 'points' && spec.join) go('Small dots lead from each point to the next one. Each point is a cross of five large dots.', this.marks[0].x, this.marks[0].y); for (const m of this.marks.slice(0, 31)) s.push(this.#place(m, `${m.name[0].toUpperCase()}${m.name.slice(1)}. `)); }
    }
    s.push({ text: 'That is the whole sheet. Ask for the highest point, the lowest point, or any place by name.', at: null }); return s;
  }
  /** For a hand that has lost its place. An edge of the paper is always easy to find, so the way back starts there. */
  back() { const o = this.origin; return { text: this.spec.type === 'shape' ? 'Go to the bottom left corner of the paper. Every distance on this sheet starts there.' : `Go to the bottom left corner of the paper. From there: ${cm(o.x)} centimetres right and ${cm(PAGE.h - o.y)} up. The two dotted lines meet there.`, at: [o.x, o.y] }; }
  /** Finds a place: "corner" or "lost", "highest", "lowest", "start", "end", "zero", an x value or a name. */
  find(what, x) {
    const q = String(what || '').toLowerCase().trim(), M = this.marks, val = m => this.spec.type === 'shape' ? -m.y : m.Y, nice = (m, w) => ({ ok: true, name: m.name, ...this.#place(m, `${w}. `, true) }), cap = t => t[0].toUpperCase() + t.slice(1);
    const tie = m => { const t = M.filter(o => o !== m && Math.abs(val(o) - val(m)) < 1e-9).map(o => o.name); return t.length ? `, level with ${t.slice(0, 3).join(' and ')}` : ''; };
    if (/\b(lost|dotted lines)\b/.test(q) || /^(where('s| is) )?((the|first|starting) )*corner\??$/.test(q)) return { ok: true, name: 'the corner', ...this.back() };
    if (/\b(high(est)?|top|max(imum)?|peak|most|biggest|largest)\b/.test(q)) { const m = M.reduce((a, b) => val(b) > val(a) + 1e-9 ? b : a); return nice(m, `The highest place is ${m.name}${tie(m)}`); }
    if (/\b(low(est)?|bottom|min(imum)?|least|smallest|valley)\b/.test(q)) { const m = M.reduce((a, b) => val(b) < val(a) - 1e-9 ? b : a); return nice(m, `The lowest place is ${m.name}${tie(m)}`); }
    if (/zero|cross/.test(q) && x === undefined && this.spec.type === 'function') { const z = M.filter(m => m.kind === 'zero'); return z.length ? { ok: true, name: 'crosses zero', text: `It crosses zero ${z.length === 1 ? 'once' : z.length + ' times'}: ${z.map(m => `x is ${n(m.X)}, ${this.from(m.x, m.y)}`).join('; ')}, from ${this.originName}.`, at: [z[0].x, z[0].y] } : { ok: true, name: 'crosses zero', text: 'It never crosses zero on this sheet.', at: null }; }
    if (this.spec.type === 'function' && (x !== undefined || /-?\d/.test(q))) {
      const X = x !== undefined ? Number(x) : Number(q.replace(/minus\s*/, '-').match(/-?\d+(?:\.\d+)?/)[0]), { L } = this; if (!(X >= L.X[0] && X <= L.X[1])) return { ok: false, reason: `This sheet shows x from ${n(L.X[0])} to ${n(L.X[1])}.` };
      const P = this.spec.fns.map(f => compile(f)(X)), out = P.map((y, i) => Number.isFinite(y) && y >= L.Y[0] - 1e-9 && y <= L.Y[1] + 1e-9 ? `${P.length > 1 ? `Curve ${i + 1}: ` : ''}y is ${n(y)}, ${this.from(L.sx(X), L.sy(y))}` : `${P.length > 1 ? `Curve ${i + 1}` : 'The curve'} is not on the sheet there`), k = P.findIndex(y => y >= L.Y[0] && y <= L.Y[1]);
      return { ok: true, name: `x = ${n(X)}`, text: `Where x is ${n(X)}: ${out.join('. ')}. Measured from ${this.originName}.`, at: k < 0 ? null : [L.sx(X), L.sy(P[k])] };
    }
    if (/start|begin|first/.test(q)) return nice(M[0], cap(M[0].name)); if (/\bend|last|finish/.test(q)) return nice(M.at(-1), cap(M.at(-1).name));
    const words = q.replace(/[?.!]/g, '').replace(/^(where('s| is| are)?|find|show me|go to|what('s| is)( at)?)\s+/, '').replace(/^(the|corner|centre|center|bar|x\s*(=|is|equals))\s+/, '').trim();
    const hit = words && (M.find(m => m.name.toLowerCase().replace(/^(corner|centre) |^x = /, '') === words) || (words.length > 2 && M.find(m => m.name.toLowerCase().includes(words) || words.includes(m.name.toLowerCase()))));
    return hit ? nice(hit, cap(hit.name)) : { ok: false, reason: `Nothing on this sheet is called "${String(what).slice(0, 60)}". It has: ${M.slice(0, 14).map(m => m.name).join(', ')}.` };
  }
  /** Plain data for an agent. */
  facts() { return { kind: this.args.kind, title: this.spec.title, braille: this.spec.lang, description: spoken(this.words.join(' ')), notes: this.notes, dots: this.dots.length, minutesToPrick: this.minutes, places: this.marks.slice(0, 40).map(m => m.name), tourSteps: this.steps.length }; }
  link(base) { return `${base}#s=${encodeURIComponent(JSON.stringify(this.args))}`; }
}
export function fromLink(hash) { try { const a = JSON.parse(decodeURIComponent(hash.replace(/^#s=/, ''))); return a && typeof a === 'object' ? a : null; } catch { return null; } }

/** Reads what a person types with no AI: a formula, or lines and pairs such as "Mon 12, Tue 15". Returns arguments or null. */
export function readTyped(text) {
  const t = String(text || '').trim(); if (!t) return null; let rows = [];
  if (/^\s*(\p{L}\d?)\s*[,; ]\s*-?\d+(\.\d+)?\s*[,; ]\s*-?\d/mu.test(t) && t.includes('\n')) return { kind: 'shape', title: 'shape', corners: t };
  const parts = (t.includes('\n') ? t.split('\n') : t.split(/[,;]\s*(?=\S+[\s:=]+-?\d)/)).map(p => p.trim()).filter(Boolean), pair = parts.map(p => p.match(/^(.+?)\s*[\s:=,\t]\s*(-?\d+(?:\.\d+)?)\s*\S{0,3}$/u));
  if (parts.length > 1 && pair.every(Boolean)) { rows = pair.map(m => ({ label: m[1].replace(/[:=,]$/, '').trim(), value: +m[2] })); const num = rows.every(r => Number.isFinite(+r.label)); return { kind: num || rows.length > 8 ? 'line' : 'bars', title: '', rows }; }
  const f = t.replace(/^(draw|plot|graph|feel|show me|make)\s+/i, '').match(/^(.*?)(?:\s+(?:from|between)\s+(-?[\d.]+)\s+(?:to|and)\s+(-?[\d.]+))?$/i), src = f[1].replace(/^y\s*=\s*/i, '').trim();
  try { compile(src); } catch { return null; } return /x|\d/.test(src) && !/^\d+$/.test(src) ? { kind: 'function', title: 'graph', formula: src, xFrom: f[2] === undefined ? -5 : +f[2], xTo: f[3] === undefined ? 5 : +f[3] } : null;
}
