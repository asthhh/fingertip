// Fingertip for any page: <script src="https://asthhh.github.io/fingertip/touch.js" defer></script>
// Each table with a column of names and a column of numbers gets a link that opens it as a sheet to feel. MIT licence.
(() => {
  const home = new URL('./', document.currentScript.src).href, num = s => { const m = s.replace(/[\s\u00a0,](?=\d{3}\b)/g, '').replace(/[−–]/g, '-').match(/-?\d+(?:\.\d+)?/); return m ? +m[0] : NaN; };
  for (const t of document.querySelectorAll('table:not([data-touch])')) {
    t.dataset.touch = 'done'; const rows = [...t.rows].filter(r => r.cells.length > 1 && [...r.cells].some(c => c.tagName === 'TD')).map(r => [...r.cells].map(c => c.innerText.trim())); if (rows.length < 2 || rows.length > 60) continue;
    const col = rows[0].map((_, i) => i).slice(1).find(i => rows.every(r => /\d/.test(r[i] || '') && Number.isFinite(num(r[i])))); if (!col) continue;
    const title = (t.caption?.innerText || t.getAttribute('aria-label') || '').trim().slice(0, 40), sheet = { kind: rows.length > 8 ? 'line' : 'bars', title, rows: rows.map(r => ({ label: r[0].slice(0, 40), value: num(r[col]) })) };
    const p = document.createElement('p'), a = document.createElement('a'); a.href = `${home}#s=${encodeURIComponent(JSON.stringify(sheet))}`; a.textContent = title ? `Feel "${title}" with your fingers` : 'Feel this table with your fingers'; p.append(a); t.after(p);
  }
})();
