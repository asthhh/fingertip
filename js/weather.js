// Daily weather from Open-Meteo (open data, CC BY 4.0, no key). A place name goes to them; nothing else does.
export const MEASURES = { temperature_2m_max: ['highest temperature', '°C'], temperature_2m_min: ['lowest temperature', '°C'], precipitation_sum: ['rain and snow', 'mm'], daylight_duration: ['daylight', 'hours'] };
export async function dailyWeather({ place, measure = 'temperature_2m_max', days = 7 }) {
  if (!MEASURES[measure]) return { ok: false, reason: `Unknown measure. Use one of: ${Object.keys(MEASURES).join(', ')}.` };
  const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  try {
    const g = (await get(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&name=${encodeURIComponent(String(place).slice(0, 80))}`)).results?.[0]; if (!g) return { ok: false, reason: `Open-Meteo has no place called "${place}".` };
    const d = (await get(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&daily=${measure}&timezone=auto&forecast_days=${Math.min(14, Math.max(2, Math.round(days)))}`)).daily, [what, unit] = MEASURES[measure];
    const rows = d.time.map((t, i) => ({ label: new Date(t + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }), value: Math.round((measure === 'daylight_duration' ? d[measure][i] / 3600 : d[measure][i]) * 10) / 10 })).filter(r => Number.isFinite(r.value));
    return { ok: true, place: `${g.name}, ${g.country}`, measure: what, unit, from: d.time[0], to: d.time.at(-1), rows, source: 'Open-Meteo forecast, https://open-meteo.com/' };
  } catch { return { ok: false, reason: 'Open-Meteo did not answer. Try again, or type the numbers.' }; }
}
