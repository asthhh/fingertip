// Does a finger that follows the guide's words land on the dots? The guide's sentence is read back as text, turned into
// millimetres, and compared with the dots that are printed. Usage: node eval/touch.mjs [sheets per kind] > eval/touch.json
import { makeSheet } from '../js/sheet.js'; import { PAGE } from '../js/graph.js';
const N = +process.argv[2] || 500; let seed = 20261227; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[int(0, a.length - 1)], nz = (a, b) => int(a, b) || 1;
const KINDS = {
  'quadratic': () => { const a = pick([-2, -1, 1, 2]), b = int(-4, 4), c = int(-6, 6); return { args: { kind: 'function', title: 'curve', formula: `${a}*x^2 + ${b}*x + ${c}`, xFrom: -5, xTo: 5 }, f: x => a * x * x + b * x + c }; },
  'cubic': () => { const a = nz(-2, 2), b = int(-3, 3), c = int(-9, 9); return { args: { kind: 'function', title: 'curve', formula: `${a}*x^3 + ${b}*x^2 + ${c}*x`, xFrom: -4, xTo: 4 }, f: x => a * x ** 3 + b * x * x + c * x }; },
  'wave': () => { const a = int(1, 9), b = pick([.5, 1, 1.5, 2]), c = int(-3, 3); return { args: { kind: 'function', title: 'wave', formula: `${a}*sin(${b}*x) + ${c}`, xFrom: -6, xTo: 6 }, f: x => a * Math.sin(b * x) + c }; },
  'line of days': () => { const v = Array.from({ length: int(5, 14) }, () => int(-20, 35)); return { args: { kind: 'line', title: 'days', rows: v.map((value, i) => ({ label: `day ${i + 1}`, value })) }, v }; },
  'bars': () => { const v = Array.from({ length: int(3, 6) }, () => int(1, 90)); return { args: { kind: 'bars', title: 'bars', rows: v.map((value, i) => ({ label: 'abcdef'[i], value })) }, v }; },
};
const read = (text, o) => { const t = text.slice(text.lastIndexOf('lines meet')); if (/right at that corner/.test(t)) return [o.x, o.y]; const g = (w, s) => { const m = t.match(new RegExp(`(\\d+(?:\\.\\d+)?)(?: centimetres)? ${w}`)); return m ? s * 10 * +m[1] : 0; }; return [o.x + g('right', 1) + g('left', -1), o.y - g('up', 1) - g('down', -1)]; };
const out = [], q = (a, p) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1); };
for (const [kind, make] of Object.entries(KINDS)) {
  const off = []; let asked = 0, right = 0, refused = 0; const wrong = [];
  for (let k = 0; k < N; k++) {
    const { args, f, v } = make(), r = makeSheet(args); if (!r.ok) { refused++; continue; } const s = r.sheet, big = s.dots.filter(d => d.t === 'big');
    for (const [word, sign] of [['highest', 1], ['lowest', -1]]) {
      const a = s.find(word), told = +(a.text.match(/(?:y is|Value) (-?\d+(?:\.\d+)?)/) || [])[1]; asked++;
      let truth; if (v) truth = Math.max(...v.map(x => sign * x)) * sign; else { const [lo, hi] = [args.xFrom, args.xTo], [y0, y1] = s.L.Y; truth = -Infinity; for (let i = 0; i <= 4000; i++) { const y = f(lo + (hi - lo) * i / 4000); if (y >= y0 - 1e-9 && y <= y1 + 1e-9) truth = Math.max(truth, sign * y); } truth *= sign; }
      if (Math.abs(told - truth) <= Math.max(.02, Math.abs(truth) * .005)) right++; else wrong.push({ args, word, told, truth });
      const [x, y] = read(a.text, s.origin); off.push(Math.min(...big.map(d => Math.hypot(d.x - x, d.y - y))));
    }
  }
  out.push({ kind, sheets: N - refused, refused, questions: asked, valueRight: right, offMedian: q(off, .5), off95: q(off, .95), offMax: q(off, 1) }); if (wrong.length) console.error(kind, wrong.length, JSON.stringify(wrong.slice(0, 2)));
}
console.log(JSON.stringify({ made: 'node eval/touch.mjs', unit: 'mm from the place the words lead to, to the nearest large dot', rows: out }, null, 1));
if (out.some(r => r.valueRight < r.questions || r.offMax > 6)) process.exitCode = 1; // the README promises every value right and 6 mm at most
