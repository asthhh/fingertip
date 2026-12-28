// Daily weather from Open-Meteo (open data, CC BY 4.0, no key). A place name goes to them; nothing else does.
export const MEASURES = { temperature_2m_max: ['highest temperature', '°C'], temperature_2m_min: ['lowest temperature', '°C'], precipitation_sum: ['rain and snow', 'mm'], daylight_duration: ['daylight', 'hours'] };
/** The words of a weather sheet in the three braille languages: the days, and what follows the city in the title. */
const WORDS = {
  en: { days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], temperature_2m_max: 'high', temperature_2m_min: 'low', precipitation_sum: 'rain', daylight_duration: 'daylight' },
  ru: { days: ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'], temperature_2m_max: 'днём', temperature_2m_min: 'ночью', precipitation_sum: 'осадки', daylight_duration: 'длина дня' },
  kk: { days: ['жс', 'дс', 'сс', 'ср', 'бс', 'жм', 'сб'], temperature_2m_max: 'күндіз', temperature_2m_min: 'түнде', precipitation_sum: 'жауын', daylight_duration: 'күн ұзақтығы' },
};
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status); return r.json(); }, cyrillic = t => /[а-яёәіңғүұқөһ]/i.test(t);
/** Kazakh letters as Russian maps write them, and four cities whose two names are different words. */
const FOLD = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', һ: 'х', і: 'и', ё: 'е' }, fold = t => t.toLowerCase().replace(/[әғқңөұүһіё]/g, c => FOLD[c]), ALSO = { өскемен: 'Усть-Каменогорск', түркістан: 'Туркестан', екібастұз: 'Экибастуз', уральск: 'Орал' };
/** The place that carries exactly this name, or else the largest one. Their search needs to know the language of the word it gets. */
async function find(place, lang) {
  const own = cyrillic(place), names = own ? [...new Set([place.toLowerCase(), fold(place), ALSO[place.toLowerCase()]])].filter(Boolean) : [place], meant = new Set(names.map(fold));
  const all = await Promise.all(names.flatMap(n => (own ? ['ru', 'kk'] : [lang === 'en' ? 'en' : 'ru']).map(async l => (await get(`https://geocoding-api.open-meteo.com/v1/search?count=8&language=${l}&name=${encodeURIComponent(n)}`)).results || [])));
  const g = all.flat().sort((a, b) => meant.has(fold(b.name)) - meant.has(fold(a.name)) || (b.population || 0) - (a.population || 0))[0]; if (!g) return null;
  return { ...g, title: own && lang !== 'en' ? place[0].toUpperCase() + place.slice(1) : cyrillic(g.name) === (lang !== 'en') ? g.name : '' };
}
export async function dailyWeather({ place, measure = 'temperature_2m_max', days = 7, lang = 'en' }) {
  if (!MEASURES[measure]) return { ok: false, reason: `Unknown measure. Use one of: ${Object.keys(MEASURES).join(', ')}.` };
  const where = String(place || '').trim().slice(0, 80), W = WORDS[lang] || WORDS.en; if (!where) return { ok: false, reason: 'Name a city.' };
  try {
    const g = await find(where, lang); if (!g) return { ok: false, reason: `Open-Meteo has no place called "${where}".` };
    const d = (await get(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&daily=${measure}&timezone=auto&forecast_days=${Math.min(14, Math.max(2, Math.round(days)))}`)).daily, [what, unit] = MEASURES[measure];
    const rows = d.time.map((t, i) => ({ label: `${W.days[new Date(t + 'T12:00').getDay()]} ${+t.slice(8)}`, value: Math.round((measure === 'daylight_duration' ? d[measure][i] / 3600 : d[measure][i]) * 10) / 10 })).filter(r => Number.isFinite(r.value));
    return { ok: true, place: `${g.name}, ${g.country}`, title: `${g.title} ${W[measure]}`.trim(), measure: what, unit, from: d.time[0], to: d.time.at(-1), rows, source: 'Open-Meteo forecast, https://open-meteo.com/' };
  } catch { return { ok: false, reason: 'Open-Meteo did not answer. Try again, or type the numbers.' }; }
}
