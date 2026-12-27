// Fingertip for any page: <script src="https://asthhh.github.io/fingertip/touch.js" defer></script>
// Each table with a column of names and a column of numbers gets a link that opens it as a sheet to feel.
// The link follows the table when the page redraws it. Add data-touch="off" to a table to leave it alone. MIT licence.
(() => {
  const home = new URL('./', document.currentScript.src).href, links = new WeakMap(), num = s => { const m = s.replace(/[\s\u00a0,](?=\d{3}\b)/g, '').replace(/[−–]/g, '-').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : NaN; };
  const words = { en: t => t ? `Feel "${t}" with your fingers` : 'Feel this table with your fingers', ru: t => t ? `Потрогать «${t}» пальцами` : 'Потрогать эту таблицу пальцами', kk: t => t ? `«${t}» саусақпен сезу` : 'Бұл кестені саусақпен сезу' };
  const read = t => {
    const rows = [...t.rows].filter(r => r.cells.length > 1 && [...r.cells].some(c => c.tagName === 'TD')).map(r => [...r.cells].map(c => c.innerText.trim())); if (rows.length < 2 || rows.length > 60) return null;
    const ok = rows[0].map((_, i) => i).slice(1).filter(i => rows.every(r => /\d/.test(r[i] || '') && Number.isFinite(num(r[i])))), col = ok.find(i => new Set(rows.map(r => num(r[i]))).size > 1) ?? ok[0]; if (!col) return null; // a column where something changes says more
    const title = (t.caption?.innerText || t.getAttribute('aria-label') || t.tHead?.rows[0]?.cells[col]?.innerText || '').trim().slice(0, 40), lang = document.documentElement.lang.slice(0, 2);
    return { kind: rows.length > 8 ? 'line' : 'bars', title, ...(lang === 'ru' || lang === 'kk' ? { braille: lang } : {}), rows: rows.map(r => ({ label: r[0].slice(0, 40), value: num(r[col]) })) };
  };
  const look = () => { for (const t of document.querySelectorAll('table:not([data-touch=off])')) {
    const s = read(t), old = links.get(t); if (!s) { old?.remove(); links.delete(t); continue; } const p = old || document.createElement('p'), a = p.firstChild || p.appendChild(document.createElement('a')), href = `${home}#s=${encodeURIComponent(JSON.stringify(s))}`;
    if (a.getAttribute('href') !== href) { a.href = href; a.textContent = (words[document.documentElement.lang.slice(0, 2)] || words.en)(s.title); } if (!old || !old.isConnected) { t.after(p); links.set(t, p); }
  } };
  look(); let wait; new MutationObserver(() => { clearTimeout(wait); wait = setTimeout(look, 300); }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
