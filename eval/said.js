// What a spoken answer says in numbers: "eleven point five" is 11.5, "10.2 degrees below zero" is -10.2.
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const DIGIT = ONES.slice(0, 10).join('|'), NUMBER = new RegExp(`\\b((?:${TENS.join('|')})(?:[ -](?:${DIGIT}))?|${[...ONES].reverse().join('|')})\\b(?: point((?: (?:${DIGIT}))+)| (and a half))?`, 'g');
const value = w => { const [a, b] = w.split(/[ -]/), t = TENS.indexOf(a); return t < 0 ? ONES.indexOf(a) : 20 + 10 * t + (b ? ONES.indexOf(b) : 0); };
export const digits = t => String(t).toLowerCase().replace(/\bhalf an? (?=centimet)/g, '0.5 ')
  .replace(NUMBER, (_, whole, part, half) => value(whole) + (part ? '.' + part.trim().split(' ').map(d => ONES.indexOf(d)).join('') : half ? '.5' : ''))
  .replace(/(^|[^\d\p{L}])(?:minus|минус|[-−])\s*(?=\d)/gu, '$1-').replace(/(^|[^-\d.])(\d+(?:\.\d+)?)(?: degrees?)?(?: celsius)? below 0/g, '$1-$2');
/** The first value below zero that the answer gives without its minus. A date, such as "Sunday 3" or "3 January", is no value. */
export const lostMinus = (said, values) => {
  const t = digits(said).replace(/\b(?:mon|tues?|wednes|thurs?|fri|satur|sun)(?:day)?,? (?:the )?\d+\b|\b\d+(?:st|nd|rd|th)?(?: of)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*/gu, ' '), heard = (t.match(/(?<![\d.])-?\d+(?:\.\d+)?/g) || []).map(Number);
  return values.find(v => v < 0 && heard.includes(-v) && !values.includes(-v));
};
