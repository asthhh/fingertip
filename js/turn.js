/** Once for each message of the visitor: one new sheet, one step of the tour. A model that goes on by itself would leave the hands behind.
    what: the kind of thing, last: gives the visitor's last message, act: does it, no: the answer to a second call. A call that failed may be tried again. */
const done = new Map();
export const once = (what, last, act, no) => async a => { const m = last(); if (m && done.get(what) === m) return no(); const r = await act(a); if (r.ok) done.set(what, m); return r; };
