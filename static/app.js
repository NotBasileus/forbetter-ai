// Filters for the results feed. The page reads fine without this script.
{
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const items = $$('.item'), stops = $$('.stop'), chips = $$('.chip');
  const q = $('#q'), sig = $('#sig'), ev = $('#ev');
  const count = $('#count'), clear = $('#clear'), clear2 = $('#clear2'), empty = $('#empty'), line = $('.line');
  const blank = () => ({ cat: '', m: '', sig: '', ev: '', q: '' });
  let st = blank();

  function apply() {
    const terms = st.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const it of items) {
      const d = it.dataset;
      const ok = (!st.cat || d.cat === st.cat) && (!st.m || d.m === st.m) &&
        (!st.sig || d.sig === st.sig) && (!st.ev || d.ev === st.ev) &&
        terms.every((t) => d.text.includes(t));
      it.hidden = !ok;
      if (ok) shown++;
    }
    for (const s of stops) s.setAttribute('aria-pressed', String(s.dataset.m === st.m));
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.cat === st.cat));
    if (line) line.classList.toggle('filtered', !!st.m);
    if (q.value !== st.q) q.value = st.q;
    sig.value = st.sig;
    ev.value = st.ev;
    const any = st.cat || st.m || st.sig || st.ev || st.q.trim();
    count.textContent = any ? `Showing ${shown} of ${items.length} results` : `Showing all ${items.length} results`;
    clear.hidden = !any;
    empty.hidden = shown > 0;
  }

  for (const s of stops) s.addEventListener('click', () => { st.m = st.m === s.dataset.m ? '' : s.dataset.m; apply(); });
  for (const c of chips) c.addEventListener('click', () => { st.cat = c.dataset.cat; apply(); });
  q.addEventListener('input', () => { st.q = q.value; apply(); });
  sig.addEventListener('change', () => { st.sig = sig.value; apply(); });
  ev.addEventListener('change', () => { st.ev = ev.value; apply(); });
  const reset = () => { st = blank(); apply(); };
  clear.addEventListener('click', reset);
  if (clear2) clear2.addEventListener('click', reset);
  apply();
}
