// The input of a sheet, and the two reads that need no page: the page's agents and other sites share them.
import { makeSheet } from './js/sheet.js';
const HOME = new URL('./', import.meta.url).href;
export const SHEET_SCHEMA = { type: 'object', additionalProperties: false, required: ['kind', 'title'], properties: {
  kind: { type: 'string', enum: ['function', 'line', 'points', 'bars', 'shape'], description: 'function: one or two formulas. line: values in order, such as days. points: separate x, y points. bars: a few named amounts. shape: corners and circles.' },
  title: { type: 'string', maxLength: 40, description: 'Two or three plain words for the braille title.' }, braille: { type: 'string', enum: ['en', 'ru', 'kk'], description: 'The braille language. Titles and bar names must be written in it. Default en.' },
  formula: { type: 'string', maxLength: 120, description: 'For function. In x, such as x^2 - 4 or 2sin(x). Allowed: + - * / ^ ( ) sin cos tan sqrt abs ln log exp pi e.' }, formula2: { type: 'string', maxLength: 120, description: 'A second formula on the same axes.' }, xFrom: { type: 'number' }, xTo: { type: 'number' },
  rows: { type: 'array', maxItems: 60, description: 'For line, points and bars.', items: { type: 'object', additionalProperties: false, required: ['label', 'value'], properties: { label: { type: 'string', maxLength: 40, description: 'The x value for points, or a short name such as Mon.' }, value: { type: 'number' } } } },
  corners: { type: 'string', maxLength: 600, description: 'For shape. One entry per line. A corner: "A, 0, 0". A circle with its radius: "O, 0, 0, 3". Then the outline: "A-B-C-A". Each further path, such as "C-H", is a light line.' } } };
export const SHARED = [
  { name: 'make_touch_link', effect: 'read', inputSchema: SHEET_SCHEMA, description: 'Turn numbers, a formula or a shape into a sheet a blind person can print and feel, without changing any page. Returns a link that opens it on Fingertip, a description in words and the names of its places, or ok false with the reason. Nothing is stored.', execute: a => { const r = makeSheet(a); return r.ok ? { ok: true, link: r.sheet.link(HOME), ...r.sheet.facts() } : r; } },
  { name: 'read_tour', effect: 'read', inputSchema: SHEET_SCHEMA, description: 'The same input as make_touch_link. Returns the whole spoken tour that leads a finger across that sheet, step by step, in centimetres.', execute: a => { const r = makeSheet(a); return r.ok ? { ok: true, steps: r.sheet.steps.map(s => s.text) } : r; } },
];
