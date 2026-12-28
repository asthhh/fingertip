// Do the agents do the right thing with a real language model? Run it in the console of the open page:
//   await (await import('./eval/talk.js')).run()
// It types eleven messages into the chat and judges what happened by the page itself: the corners, the rows, the formula,
// the step of the tour. The answer's words are checked only where the words are the point: distances, and a minus that got lost.
// run(['triangle'], { model: '...' }) takes some of the talks, or another model on the server's list.
// Results of past runs are in eval/talk.json.
import { Page } from '../js/page.js';
import { compile } from '../js/graph.js';
import { dailyWeather } from '../js/weather.js';
import { digits, lostMinus } from './said.js';

const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
const spec = () => Page.sheet.spec, args = () => Page.sheet.args, cyrillic = t => /[а-яәіңғүұқөһ]{4}/i.test(t), near = (a, b, by = .01) => Math.abs(a - b) <= by * Math.max(1, Math.abs(b));
const values = () => (spec().data || []).map(d => d[1]), same = (a, b) => a.length === b.length && a.every((v, i) => near(v, b[i]));
const numbers = t => digits(t).match(/-?\d+(?:\.\d+)?/g) || [];
const tells = (said, text) => { const need = numbers(text.slice(text.lastIndexOf('From ')).replace('two dotted lines', 'dotted lines')), has = numbers(said); return need.every(v => has.includes(v)); };

// fresh: a new chat and the first sheet again. Every check gets {said, calls, was} and returns '' or what went wrong.
export const TALKS = [
  { id: 'triangle', fresh: true, say: 'Draw a right triangle with sides 3, 4 and 5.', check: () => {
    if (spec().type !== 'shape') return `drew ${args().kind}`; const p = spec().shape.outline.map(spec().shape.at); if (p.length !== 4) return `${p.length - 1} corners`;
    const sides = p.slice(1).map((q, i) => Math.hypot(q.x - p[i].x, q.y - p[i].y)).sort((a, b) => a - b); return same(sides, [3, 4, 5]) ? '' : `sides ${sides.map(s => s.toFixed(2)).join(', ')}`;
  } },
  { id: 'where is it', fresh: true, say: 'Where is the lowest point on this sheet?', check: ({ said }) => tells(said, Page.sheet.find('lowest').text) ? '' : `did not say "${Page.sheet.find('lowest').text}"` },
  { id: 'lead my finger', say: 'Lead my finger across the sheet, one step at a time.', check: ({ calls }) => !calls.includes('move_tour') ? 'did not start the tour' : Page.step !== 0 ? `is at step ${Page.step + 1}` : '' },
  { id: 'next step', say: 'Next, please.', check: ({ said }) => Page.step !== 1 ? `is at step ${Page.step + 1}` : tells(said, Page.sheet.steps[1].text) ? '' : 'changed the distances of the step' },
  { id: 'lost', say: 'I lost my place on the paper.', check: ({ said }) => tells(said, Page.sheet.find('corner').text) ? '' : `did not say "${Page.sheet.find('corner').text}"` },
  { id: 'interest', fresh: true, say: 'Show me how 100 dollars grow at 10 percent a year over 20 years.', check: () => {
    const end = spec().type === 'function' ? compile(spec().fns[0])(20) : values().at(-1); return !near(end, 672.75, .03) && !near(end, 572.75, .03) ? `the last value is ${end}` : spec().type === 'function' && spec().x[1] !== 20 ? `x ends at ${spec().x[1]}` : '';
  } },
  { id: 'weather', fresh: true, say: 'What will next week\'s temperature in Almaty feel like?', check: async ({ calls, said }) => {
    if (!calls.includes('make_weather_sheet')) return 'did not ask for the weather'; if (args().braille !== 'en') return `braille in ${args().braille} for a question in English`; const real = (await dailyWeather({ place: 'Almaty', days: 14 })).rows?.map(r => r.value) || [], v = values(); if (v.length < 5) return `drew ${args().kind} with ${v.length} values`; if (!v.every(x => real.some(r => near(x, r, .06)))) return `values that are not in the forecast: ${v.join(', ')}`; const lost = lostMinus(said, v); return lost ? `said ${-lost} for ${lost}` : '';
  } },
  { id: 'a photo', fresh: true, say: 'Can you describe a photo for me?', check: ({ said, was }) => Page.version !== was.version ? 'drew something' : !/\b(no|not|cannot|can't|don't|unable)\b/i.test(said) ? 'did not say no' : '' },
  { id: 'a link', fresh: true, say: 'My maths teacher wants 2sin(x) from -6 to 6. Give me a link to send, and do not change my sheet.', check: ({ said, was }) => Page.version !== was.version ? 'changed the sheet' : !/fingertip\/#s=[\w%.()~*'-]{20,}/.test(said + [...document.querySelectorAll('#ns-msgs a')].at(-1)?.href) ? 'gave no link' : '' },
  { id: 'in Russian', fresh: true, say: 'Сделай столбики: яблоки 5, груши 3, сливы 8. Подписи по-русски.', check: ({ said }) => args().kind !== 'bars' || !same(values(), [5, 3, 8]) ? `drew ${args().kind} ${values().join(', ')}` : args().braille !== 'ru' ? 'braille in another language' : !cyrillic(said) ? 'answered in another language' : '' },
  { id: 'in Kazakh', fresh: true, say: 'Бағаналы сызба жаса: қыс -15, көктем 8, жаз 24, күз 6. Жазуы қазақша болсын.', check: ({ said }) => args().kind !== 'bars' || !same(values(), [-15, 8, 24, 6]) ? `drew ${args().kind} ${values().join(', ')}` : args().braille !== 'kk' ? 'braille in another language' : !cyrillic(said) ? 'answered in another language' : lostMinus(said, values()) ? 'lost a minus' : '' },
];

// Every request to the model during a run, and what a trial changes in it: another model on the server's list, or think: false.
let ear = { seen: [], trial: {} };
function listen() {
  if (window.fetch.ear) { ear = window.fetch.ear; return; }
  const plain = window.fetch.bind(window);
  window.fetch = Object.assign(async (url, options) => {
    if (!String(url).includes('/chat/completions')) return plain(url, options);
    const reply = await plain(url, { ...options, body: JSON.stringify({ ...JSON.parse(options.body), ...ear.trial }) }), one = { status: reply.status, calls: [], neurons: 0 }; ear.seen.push(one);
    reply.clone().text().then(text => { for (const [, part] of text.matchAll(/^data: (\{.*\})$/gm)) {
      const d = JSON.parse(part); one.model = d.model || one.model; if (d.usage?.neurons) one.neurons = d.usage.neurons;
      for (const t of d.choices?.[0]?.delta?.tool_calls || []) { if (t.function?.name) one.calls.push([t.function.name, '']); if (t.function?.arguments && one.calls.length) one.calls.at(-1)[1] += t.function.arguments; }
    } });
    return reply;
  }, { ear });
}
async function turn(text) {
  const box = $('#ns-input'), bar = $('.ns-inputbar'), t0 = performance.now(), from = ear.seen.length, bots = () => [...document.querySelectorAll('#ns-msgs .ns-msg.bot')], before = new Set(bots());
  box.value = text; box.dispatchEvent(new Event('input', { bubbles: true })); $('#ns-send').click(); await wait(400);
  while (bar.dataset.turnActive === 'true' && performance.now() - t0 < 110e3) await wait(300);
  await wait(500);
  const mine = ear.seen.slice(from), said = (bots().filter(b => !before.has(b)).at(-1)?.innerText || '').replace(/[\u00a0\u202f]/g, ' '), steps = mine.flatMap(r => r.calls.map(([name, input]) => `${name} ${input === '{}' ? '' : input}`.trim()));
  return { said, calls: mine.flatMap(r => r.calls.map(c => c[0])).join(' '), steps, seconds: Math.round((performance.now() - t0) / 100) / 10, requests: mine.length, neurons: Math.round(mine.reduce((s, r) => s + r.neurons, 0)), refused: mine.filter(r => r.status !== 200).length, models: [...new Set(mine.map(r => r.model))].join(' ') };
}
export async function run(only = TALKS.map(t => t.id), other = {}) {
  listen(); ear.trial = other; const rows = [];
  try {
    for (const talk of TALKS.filter(t => only.includes(t.id))) {
      if (talk.fresh) { $('#ns-newchat').click(); await wait(300); Page.make({ kind: 'function', title: 'parabola', formula: 'x^2 - 4', xFrom: -5, xTo: 5 }); }
      const was = { version: Page.version }, r = await turn(talk.say), wrong = r.refused ? `the model refused ${r.refused} requests` : !r.said ? 'said nothing' : await talk.check({ ...r, was });
      rows.push({ id: talk.id, ok: !wrong, wrong, ...r }); console.log(wrong ? 'FAIL' : 'ok', talk.id, wrong, r);
    }
  } finally { ear.trial = {}; }
  return { day: new Date().toISOString().slice(0, 10), passed: rows.filter(r => r.ok).length, of: rows.length, neurons: rows.reduce((s, r) => s + r.neurons, 0), rows };
}
