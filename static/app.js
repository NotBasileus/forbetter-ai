// For Better AI feed. The page works without this script (it lists the latest results);
// this loads every result and adds filters on any field, the timeline and shareable links.
// card(), ratingRow() and laterLines() mirror card(), rating_row() and later_lines() in build.py: keep them in step.
// "One per project" view (view=projects): the feed shows each project once, by its most recent matching result,
// and maturity counts and filters use the furthest stage the project has reached across all its results.
{
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const list = $('#list');
  const PAGE = 30;
  const FIELDS = { cat: 'category', project: 'project', m: 'maturity', sig: 'significance', ev: 'evidence', meth: 'method', outcome: 'outcome', region: 'regions', org: 'org_types' };
  // pq: typed part of a project name, used until a project is picked from the list.
  const KEYS = [...Object.keys(FIELDS), 'pq', 'from', 'to', 'q'];
  const HIDDEN = ['project', 'pq', 'ev', 'region', 'org', 'meth']; // filters under "More filters"
  // Fields that take several values at once: an entry matches when it has any of the picked values.
  // Their state is an array; the URL repeats the key (?sig=major&sig=moderate). The project stays single.
  const MULTI = ['cat', 'm', 'sig', 'ev', 'meth', 'outcome', 'region', 'org'];
  const isMulti = (k) => MULTI.includes(k);
  // The line at the top can show any of these fields; each stop filters by its value. Maturity is the default.
  // tax: the taxonomy list; what: the word for its values in the note under the line.
  const LINE = {
    m: { tax: 'maturity', name: 'maturity', what: 'stages' },
    cat: { tax: 'categories', name: 'category', what: 'categories' },
    sig: { tax: 'significance', name: 'significance', what: 'levels of significance' },
    outcome: { tax: 'outcomes', name: 'outcome', what: 'outcomes' },
    ev: { tax: 'evidence', name: 'evidence', what: 'kinds of evidence' },
    meth: { tax: 'methods', name: 'method', what: 'methods' },
  };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Phones: Impact and Caveats fold behind a control on each card, and the filter fields behind a Filters button.
  const narrowMQ = window.matchMedia ? matchMedia('(max-width: 640px)') : { matches: false, addEventListener() {} };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const niceDate = (d) => { const [y, m, day] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${day}, ${y}`; };
  const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${y}`; };
  const shortDay = (d) => { const [y, m, day] = d.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${day}, ${y}`; };
  const fmtEnd = (v) => (v.length === 7 ? monthLabel(v) : shortDay(v));
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const fold = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const words = (s) => fold(s).split(/\s+/).filter(Boolean);
  const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
  const blank = () => Object.fromEntries(KEYS.map((k) => [k, isMulti(k) ? [] : '']));
  const on = (k) => (isMulti(k) ? st[k].length > 0 : !!(st[k] && st[k].trim()));
  const has = (k, v) => (isMulti(k) ? st[k].includes(v) : st[k] === v);
  const fmt = (n) => n.toLocaleString('en-US');
  // Date filters hold a month (YYYY-MM) or a day (YYYY-MM-DD); entries are compared by day.
  const lo = (v) => (v.length === 7 ? `${v}-01` : v);
  const hi = (v) => (v.length === 7 ? `${v}-31` : v);

  let all = [], tax = null, projects = {}, T = {}, shown = PAGE, months = [], years = [], later = {}, st = blank();
  let moreClosedByUser = false;
  let view = ''; // '' = every result, 'projects' = one per project
  let lineF = 'm'; // the field the line at the top shows (URL: line=cat and so on)
  let top = {}, ptotal = {}; // per project: furthest maturity id, number of results

  const readURL = () => {
    const p = new URLSearchParams(location.search);
    for (const k of KEYS) {
      if (!p.has(k)) continue;
      st[k] = isMulti(k) ? [...new Set(p.getAll(k).filter(Boolean))] : p.get(k);
    }
    view = p.get('view') === 'projects' ? 'projects' : '';
    lineF = LINE[p.get('line')] ? p.get('line') : 'm';
  };
  const writeURL = () => {
    try {
      const p = new URLSearchParams();
      for (const k of KEYS) {
        if (isMulti(k)) for (const v of st[k]) p.append(k, v);
        else if (st[k]) p.set(k, st[k]);
      }
      if (view) p.set('view', view);
      if (lineF !== 'm') p.set('line', lineF);
      const qs = p.toString();
      history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    } catch (e) { /* some framed previews refuse; filters still work */ }
  };

  // An entry matches every active filter except the one named in `skip` (used for counts).
  // skipM leaves out the maturity filter too, for the project view, which applies it per project.
  const match = (e, skip, skipM = false) => {
    for (const f in FIELDS) {
      if (f === skip || (skipM && f === 'm') || !on(f)) continue;
      const v = e[FIELDS[f]];
      if (Array.isArray(v) ? !v.some((x) => has(f, x)) : !has(f, v)) return false;
    }
    if (skip !== 'project' && !st.project && st.pq.trim()) {
      const name = projects[e.project]?._f || e.project;
      for (const w of words(st.pq)) if (!name.includes(w)) return false;
    }
    if (skip !== 'date') {
      if (st.from && e.date < lo(st.from)) return false;
      if (st.to && e.date > hi(st.to)) return false;
    }
    const q = st.q.trim().toLowerCase();
    if (q) for (const t of q.split(/\s+/)) if (!e._t.includes(t)) return false;
    return true;
  };

  // ---- one per project
  const byProject = () => view === 'projects' && !st.project;
  // Projects with a result that matches the filters (all but `skip`), newest result first,
  // in order of their newest matching result. The maturity filter compares the project's furthest stage.
  const grouped = (skip) => {
    const g = new Map();
    for (const e of all) {
      if (!match(e, skip, true)) continue;
      if (skip !== 'm' && st.m.length && !st.m.includes(top[e.project])) continue;
      if (!g.has(e.project)) g.set(e.project, []);
      g.get(e.project).push(e);
    }
    return g;
  };

  // ---- markup
  const flink = (f, v, text, cls = '', title = '') =>
    `<a class="f ${cls}" href="index.html?${f}=${encodeURIComponent(v)}" data-f="${f}" data-v="${esc(v)}"${title ? ` title="${esc(title)}"` : ''}>${text}</a>`;

  const ratingRow = (e) => {
    const mi = tax.maturity.findIndex((m) => m.id === e.maturity);
    const m = tax.maturity[mi];
    const pips = tax.maturity.map((_, i) => `<i class="${i <= mi ? 'on' : ''}"></i>`).join('');
    const s = T.sig[e.significance];
    const ei = tax.evidence.findIndex((x) => x.id === e.evidence);
    const ev = tax.evidence[ei];
    const bars = tax.evidence.map((_, i) => `<i class="${i < tax.evidence.length - ei ? 'on' : ''}"></i>`).join('');
    const o = T.out[e.outcome];
    const out = e.outcome === 'advance' ? '' : flink('outcome', o.id, esc(o.name), `out out-${o.id}`, o.meaning);
    return `<div class="rate">${out}`
      + flink('m', m.id, `<span class="pips" aria-hidden="true">${pips}</span>${esc(m.name)}`, 'mat', `Maturity: ${m.meaning}`)
      + flink('sig', s.id, `${esc(s.name)} significance`, `sig sig-${s.id}`, `Significance: ${s.meaning}`)
      + flink('ev', ev.id, `<span class="bars" aria-hidden="true">${bars}</span>${esc(ev.name)}`, 'ev', `Evidence: ${ev.meaning}`)
      + '</div>';
  };

  const laterLines = (e) => (later[e.id] || []).map((x) =>
    `<p class="later"><span>Later</span> <a href="entry/${esc(x.id)}.html">${esc(x.title.replace(/:\s[^:]+$/, ''))}</a> `
    + `<time datetime="${esc(x.date)}">${niceDate(x.date)}</time></p>`).join('');

  // Project view: the furthest stage the project has reached and a link to all its results.
  const projectLine = (p) => {
    const mi = tax.maturity.findIndex((m) => m.id === top[p.id]);
    const pips = tax.maturity.map((_, i) => `<i class="${i <= mi ? 'on' : ''}"></i>`).join('');
    const n = ptotal[p.id] || 1;
    let s = `<p class="psum">This project's furthest stage: <span class="pips" aria-hidden="true">${pips}</span><b>${esc(tax.maturity[mi].name)}</b>. `;
    s += n > 1 ? `${fmt(n)} results so far. ${flink('project', p.id, `See all ${fmt(n)}`, 'all')}` : 'This is its only result so far.';
    if (p.status && p.status !== 'active') s += ` <b>${esc(T.pst[p.status]?.name || p.status)} ${niceDate(p.status_date)}.</b>`;
    return `${s}</p>`;
  };

  const methodNote = (e) => {
    const m = e.method && T.meth[e.method];
    return m ? `<span class="how">Method: ${flink('meth', m.id, esc(m.name), 'meth', m.meaning)}</span>` : '';
  };

  const card = (e, perProject = false) => {
    const c = T.cat[e.category];
    const p = projects[e.project] || { id: e.project, name: e.project };
    const n = e.n_src;
    return `<li class="item o-${esc(e.outcome)}"><article class="entry">`
      + `<p class="meta">${flink('cat', c.id, esc(c.name), 'cat')}${flink('project', p.id, esc(p.name), 'proj')}<time datetime="${esc(e.date)}">${niceDate(e.date)}</time></p>`
      + `<h2><a href="entry/${esc(e.id)}.html">${esc(e.title)}</a></h2>${ratingRow(e)}${perProject ? projectLine(p) : ''}`
      + `<p class="short">${esc(e.in_short)}</p>`
      + `<details class="fold"${narrowMQ.matches ? '' : ' open'}><summary>Impact and caveats</summary>`
      + `<dl class="facts"><dt>Impact</dt><dd>${esc(e.impact)}</dd><dt>Caveats</dt><dd>${esc(e.caveats)}</dd></dl></details>`
      + laterLines(e)
      + `<p class="foot-row"><a class="more" href="entry/${esc(e.id)}.html">Details and ${n} source${n !== 1 ? 's' : ''}</a>`
      + `${methodNote(e)}<span class="where">${e.regions.map((r) => flink('region', r, esc(r))).join(' ')}</span></p></article></li>`;
  };

  // ---- dates: quick ranges, month and year pickers, and the timeline
  const presets = () => {
    const t = new Date();
    const d30 = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 30);
    const m11 = new Date(t.getFullYear(), t.getMonth() - 11, 1);
    return [
      { label: 'Past 30 days', from: ymd(d30), to: '' },
      { label: 'Past 12 months', from: `${m11.getFullYear()}-${pad(m11.getMonth() + 1)}`, to: '' },
      ...years.map((y) => ({ label: String(y), from: `${y}-01`, to: `${y}-12` })),
    ];
  };
  const datesLabel = () => {
    if (!st.from && !st.to) return 'All dates';
    const p = presets().find((x) => x.from === st.from && x.to === st.to);
    if (p) return p.label;
    if (st.from && st.to) return st.from === st.to ? fmtEnd(st.from) : `${fmtEnd(st.from)} – ${fmtEnd(st.to)}`;
    return st.from ? `Since ${fmtEnd(st.from)}` : `Until ${fmtEnd(st.to)}`;
  };

  const label = (k, v) => ({
    cat: () => T.cat[v]?.name || v,
    project: () => `Project: ${projects[v]?.name || v}`,
    pq: () => `Project name has: ${v}`,
    m: () => `${byProject() ? 'Furthest stage' : 'Maturity'}: ${T.mat[v]?.name || v}`,
    sig: () => `${T.sig[v]?.name || v} significance`,
    ev: () => `Evidence: ${T.ev[v]?.name || v}`,
    meth: () => `Method: ${T.meth[v]?.name || v}`,
    outcome: () => T.out[v]?.name || v,
    region: () => v,
    org: () => cap(v),
    dates: () => `Dates: ${datesLabel()}`,
    q: () => `Search: ${v}`,
  }[k]());

  // ---- parts of the page that follow the filters
  // The button shows what is picked: "All", one or two names, or the first and how many more.
  const pickedText = (box) => {
    const names = st[box.dataset.f].map((v) => {
      const cb = [...box.querySelectorAll('input[type=checkbox]')].find((x) => x.value === v);
      return cb ? cb.closest('.opt').querySelector('.nm').textContent : v;
    });
    if (!names.length) return 'All';
    return names.length <= 2 ? names.join(', ') : `${names[0]} and ${names.length - 1} more`;
  };
  // How many results (or projects, in the project view) have each value of field f, under every other filter.
  const countsFor = (f) => {
    const counts = {};
    const add = (x) => { counts[x] = (counts[x] || 0) + 1; };
    if (byProject()) {
      // count projects, each once per value it has; maturity counts the furthest stage only
      for (const [pid, rows] of grouped(f)) {
        if (f === 'm') { add(top[pid]); continue; }
        const seen = new Set();
        for (const e of rows) { const v = e[FIELDS[f]]; for (const x of Array.isArray(v) ? v : [v]) seen.add(x); }
        seen.forEach(add);
      }
    } else {
      for (const e of all) {
        if (!match(e, f)) continue;
        const v = e[FIELDS[f]];
        for (const x of Array.isArray(v) ? v : [v]) add(x);
      }
    }
    return counts;
  };
  const updateSelects = () => {
    for (const box of $$('.multi[data-f]')) {
      const f = box.dataset.f;
      const counts = countsFor(f);
      for (const cb of box.querySelectorAll('input[type=checkbox]')) {
        const n = counts[cb.value] || 0;
        const opt = cb.closest('.opt');
        cb.checked = st[f].includes(cb.value);
        cb.disabled = n === 0 && !cb.checked;
        opt.querySelector('.c').textContent = fmt(n);
        opt.classList.toggle('zero', cb.disabled);
      }
      box.querySelector(`#${f}-val`).textContent = pickedText(box);
      box.querySelector('.pick').classList.toggle('set', on(f));
      box.querySelector('.opts-clear').hidden = !on(f);
    }
  };

  const updateDates = () => {
    const btn = $('#dates-btn');
    $('#dates-val').textContent = datesLabel();
    btn.classList.toggle('set', !!(st.from || st.to));
    for (const b of $$('#presets .chip')) b.setAttribute('aria-pressed', String(b.dataset.from === st.from && b.dataset.to === st.to));
    $('#from-y').value = st.from ? st.from.slice(0, 4) : '';
    $('#from-m').value = st.from ? st.from.slice(5, 7) : '';
    $('#to-y').value = st.to ? st.to.slice(0, 4) : '';
    $('#to-m').value = st.to ? st.to.slice(5, 7) : '';
  };

  // The line's stops for the field it shows. Rebuilt only when the field changes, so a stop keeps focus after a click.
  // Columns: as even as possible, at most 6 a row on wide screens and 4 on phones (set in style.css).
  let lineShown = 'm';
  const renderLine = () => {
    const line = $('#line');
    if (lineShown !== lineF) {
      let vals = tax[LINE[lineF].tax] || [];
      // Categories have no order of their own: most results first, by the whole collection so stops stay put while filtering.
      if (lineF === 'cat') {
        const n = {};
        for (const e of all) n[e.category] = (n[e.category] || 0) + 1;
        vals = vals.map((v, i) => [v, i]).sort((a, b) => (n[b[0].id] || 0) - (n[a[0].id] || 0) || a[1] - b[1]).map(([v]) => v);
      }
      line.innerHTML = '<span class="bend" aria-hidden="true"></span>' + vals.map((v) =>
        `<button class="stop${lineF === 'outcome' ? ` o-${esc(v.id)}` : ''}" type="button" data-v="${esc(v.id)}" aria-pressed="false" id="stop-${esc(v.id)}">`
        + `<span class="dot" aria-hidden="true"></span><span class="n">0</span>`
        + `<span class="nm">${esc(v.name)}</span><span class="mn">${esc(v.meaning || v.covers || '')}</span></button>`).join('');
      const n = vals.length;
      line.style.setProperty('--cols', String(Math.ceil(n / Math.ceil(n / 6))));
      // phones: categories have long names, so 3 a row keeps them whole
      const narrow = lineF === 'cat' ? 3 : 4;
      line.style.setProperty('--cols-narrow', String(Math.ceil(n / Math.ceil(n / narrow))));
      line.dataset.f = lineF;
      lineShown = lineF;
    }
    line.setAttribute('aria-label', `Filter by ${LINE[lineF].name}`);
    for (const b of $$('#lineby .chip')) b.setAttribute('aria-pressed', String(b.dataset.line === lineF));
  };
  const updateStops = () => {
    renderLine();
    const f = lineF, counts = countsFor(f);
    for (const s of $$('.stop')) {
      const n = counts[s.dataset.v] || 0;
      s.querySelector('.n').textContent = fmt(n);
      s.classList.toggle('zero', n === 0);
      s.setAttribute('aria-pressed', String(st[f].includes(s.dataset.v)));
    }
    $('#line').classList.toggle('filtered', st[f].length > 0);
    const what = LINE[f].what;
    $('#line-note').textContent = !byProject()
      ? `Pick one or more stops on the line to see only results ${f === 'm' ? 'at' : 'with'} those ${what}.`
      : f === 'm'
        ? 'The line counts each project once, at the furthest stage it has reached. Pick one or more stops to see only those projects.'
        : `The line counts each project once for each of its ${what}, so a project can count more than once. Pick one or more stops to see only those projects.`;
  };

  const updateViews = () => {
    for (const b of $$('#views .chip')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
  };

  // Active filters as [key, value] pairs: one pill for each picked value.
  const activeKeys = () => {
    const out = [];
    for (const k of KEYS) {
      if (k === 'from' || k === 'to' || k === 'q' || !on(k) || (k === 'pq' && st.project)) continue;
      if (isMulti(k)) for (const v of st[k]) out.push([k, v]); else out.push([k, st[k]]);
    }
    if (st.from || st.to) out.push(['dates', '']);
    if (on('q')) out.push(['q', st.q]);
    return out;
  };

  const updateActive = () => {
    const act = activeKeys();
    $('#active').innerHTML = act.map(([k, v]) => {
      const t = esc(label(k, v));
      return `<button type="button" class="pill" data-k="${k}" data-v="${esc(v)}" aria-label="Remove filter ${t}">${t}<span aria-hidden="true">×</span></button>`;
    }).join('');
    return act.length;
  };

  const updateMore = () => {
    const n = HIDDEN.filter((k) => on(k) && !(k === 'pq' && st.project)).length;
    const panel = $('#more-filters'), btn = $('#more-toggle');
    if (n && panel.hidden && !moreClosedByUser) { panel.hidden = false; }
    btn.setAttribute('aria-expanded', String(!panel.hidden));
    btn.textContent = n ? `More filters (${n} on)` : 'More filters';
  };

  const updateProject = () => {
    const box = $('#pnote');
    const p = st.project && projects[st.project];
    if (!p) { box.hidden = true; box.innerHTML = ''; return; }
    const mine = all.filter((e) => e.project === p.id);
    const first = mine[mine.length - 1], last = mine[0];
    const sb = mine.filter((e) => e.outcome === 'setback').length;
    let span = '';
    if (mine.length === 1) span = `1 result, ${niceDate(last.date)}`;
    else if (mine.length) span = `${mine.length} results from ${niceDate(first.date)} to ${niceDate(last.date)}`;
    if (sb) span += `, including ${sb} setback${sb !== 1 ? 's' : ''}`;
    const status = p.status !== 'active'
      ? `<p class="pstatus">${esc(T.pst[p.status]?.name || p.status)} ${niceDate(p.status_date)}: ${esc(p.status_note)}</p>` : '';
    box.innerHTML = `<h2>${esc(p.name)}</h2><p>${esc(p.description)}</p>${status}<p class="pspan">${span}.</p>`;
    box.hidden = false;
  };

  // ---- project box: type to narrow the list, pick one to see its whole history
  const pin = $('#f-project'), plist = $('#proj-list'), px = $('#proj-x');
  let popts = [], pactive = -1;
  const closeList = () => { plist.hidden = true; pin.setAttribute('aria-expanded', 'false'); pin.removeAttribute('aria-activedescendant'); pactive = -1; };
  const renderList = () => {
    const ws = words(pin.value);
    const c = {};
    for (const e of all) if (match(e, 'project')) c[e.project] = (c[e.project] || 0) + 1;
    const found = Object.values(projects)
      .filter((p) => c[p.id] && ws.every((w) => p._f.includes(w)))
      .sort((a, b) => (c[b.id] - c[a.id]) || a.name.localeCompare(b.name));
    popts = found.slice(0, 8);
    pactive = -1;
    let h = popts.map((p, i) => `<li role="option" id="po-${i}" data-i="${i}" aria-selected="false"><span>${esc(p.name)}</span><span class="c">${fmt(c[p.id])}</span></li>`).join('');
    if (found.length > popts.length) h += `<li class="hint">${fmt(found.length - popts.length)} more. Keep typing to narrow the list.</li>`;
    if (!found.length) h += `<li class="hint">No project names match${ws.length ? ` “${esc(pin.value.trim())}”` : ''} with the other filters.</li>`;
    plist.innerHTML = h;
    plist.hidden = false;
    pin.setAttribute('aria-expanded', 'true');
    pin.removeAttribute('aria-activedescendant');
  };
  const moveActive = (d) => {
    if (!popts.length) return;
    pactive = (pactive + d + popts.length) % popts.length;
    for (const li of plist.querySelectorAll('[role=option]')) li.setAttribute('aria-selected', String(Number(li.dataset.i) === pactive));
    pin.setAttribute('aria-activedescendant', `po-${pactive}`);
    plist.querySelector(`#po-${pactive}`)?.scrollIntoView({ block: 'nearest' });
  };
  const pickProject = (p) => { st.project = p.id; st.pq = ''; pin.value = p.name; closeList(); apply(); };

  // ---- timeline: results per month, advances above the line and setbacks below
  const svg = $('#chart');
  const monthRange = () => {
    const ms = all.map((e) => e.date.slice(0, 7)).sort();
    if (!ms.length) return [];
    const now = new Date();
    const cur = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    const end = ms[ms.length - 1] > cur ? ms[ms.length - 1] : cur;
    let [y, m] = ms[0].split('-').map(Number);
    const [ey, em] = end.split('-').map(Number);
    const span = (ey - y) * 12 + (em - m) + 1;
    if (span < 12) { m -= 12 - span; while (m < 1) { m += 12; y -= 1; } }
    const out = [];
    while (y < ey || (y === ey && m <= em)) {
      out.push(`${y}-${pad(m)}`);
      m += 1; if (m > 12) { m = 1; y += 1; }
    }
    return out;
  };
  let drag = null;
  const inRange = (mo) => {
    if (drag) { const [a, b] = drag.a <= drag.b ? [drag.a, drag.b] : [drag.b, drag.a]; return mo >= a && mo <= b; }
    return (!st.from || mo >= st.from.slice(0, 7)) && (!st.to || mo <= st.to.slice(0, 7));
  };
  const drawChart = () => {
    if (!svg || !months.length) return;
    const W = svg.clientWidth || 600, H = 150, padTop = 6, bottom = 22;
    // up: advances, mid: mixed results, down: setbacks. Mixed sit just above the line, advances stacked on them.
    const up = {}, mid = {}, down = {};
    const perP = byProject();
    for (const e of all) {
      if (perP ? !match(e, 'date', true) || (st.m.length && !st.m.includes(top[e.project])) : !match(e, 'date')) continue;
      const mo = e.date.slice(0, 7);
      const o = e.outcome === 'setback' ? down : e.outcome === 'mixed' ? mid : up;
      o[mo] = (o[mo] || 0) + 1;
    }
    // One scale for both sides; the line sits where the tallest stack above and setback bar below meet.
    const maxUp = Math.max(0, ...months.map((m) => (up[m] || 0) + (mid[m] || 0)));
    const maxDown = Math.max(0, ...months.map((m) => down[m] || 0));
    // MIN: the least height a mixed band gets, so one result still shows; SEP: the gap between mixed and advances.
    const MIN = 3, SEP = 2;
    const k = (H - padTop - bottom - 4 - MIN - SEP) / Math.max(1, maxUp + maxDown);
    const base = padTop + MIN + SEP + maxUp * k;
    const bw = W / months.length, gap = bw > 6 ? 1.5 : 0.4;
    let s = '';
    months.forEach((mo, i) => {
      const x = i * bw, u = up[mo] || 0, mx = mid[mo] || 0, d = down[mo] || 0;
      const bx = x + gap / 2, w = Math.max(1, bw - gap);
      s += `<g class="mo${inRange(mo) ? '' : ' dim'}" data-mo="${mo}"><rect class="hit" x="${x}" y="0" width="${bw}" height="${H - 18}"/>`;
      const mh = mx ? Math.max(MIN, mx * k) : 0, upBase = base - mh - (mx ? SEP : 0);
      if (mx) s += `<rect class="mid" x="${bx}" y="${base - mh}" width="${w}" height="${mh}"/>`;
      if (u) s += `<rect class="up" x="${bx}" y="${upBase - u * k}" width="${w}" height="${u * k}"/>`;
      if (d) s += `<rect class="down" x="${bx}" y="${base + 2}" width="${w}" height="${d * k}"/>`;
      s += `<title>${monthLabel(mo)}: ${u} advance${u !== 1 ? 's' : ''}, ${mx} mixed, ${d} setback${d !== 1 ? 's' : ''}</title></g>`;
      const mn = Number(mo.slice(5));
      if (mn === 1 || (i === 0 && mn <= 9)) s += `<text x="${x + 2}" y="${H - 3}" class="yr">${mo.slice(0, 4)}</text>`;
    });
    s += `<line x1="0" x2="${W}" y1="${base + 1}" y2="${base + 1}" class="axis"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = s;
    describeChart(up, mid, down);
  };
  // What the timeline shows, in words, for screen readers; and the month picked with the keyboard.
  const describeChart = (up, mid, down) => {
    const n = (m) => (up[m] || 0) + (mid[m] || 0) + (down[m] || 0);
    const total = months.reduce((a, m) => a + n(m), 0);
    const sb = months.reduce((a, m) => a + (down[m] || 0), 0);
    const mx = months.reduce((a, m) => a + (mid[m] || 0), 0);
    const unit = byProject() ? 'project results' : 'results';
    let t = `Results by month, ${monthLabel(months[0])} to ${monthLabel(months[months.length - 1])}. `;
    if (!total) t += `No ${unit} match the other filters.`;
    else {
      const of = [mx ? `${fmt(mx)} mixed` : '', sb ? `${fmt(sb)} setback${sb !== 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ');
      t += `${fmt(total)} ${total === 1 ? unit.replace(/s$/, '') : unit}${of ? `, including ${of}` : ''}. `;
      const busy = months.filter((m) => n(m)).sort((a, b) => n(b) - n(a) || (a < b ? 1 : -1)).slice(0, 3);
      t += `Busiest month${busy.length > 1 ? 's' : ''}: ${busy.map((m) => `${monthLabel(m)} (${fmt(n(m))})`).join(', ')}.`;
    }
    if (st.from || st.to) t += ` Showing ${datesLabel()}.`;
    t += ' Use the left and right arrow keys to pick a month, Shift with an arrow to widen the range, Escape to clear. The Dates filter offers the same choices.';
    $('#chart-sum').textContent = t;
  };
  const dimDuringDrag = () => { for (const g of svg.querySelectorAll('g.mo')) g.classList.toggle('dim', !inRange(g.dataset.mo)); };
  const monthAt = (clientX) => {
    const r = svg.getBoundingClientRect();
    const i = Math.floor(((clientX - r.left) / r.width) * months.length);
    return months[Math.min(months.length - 1, Math.max(0, i))];
  };

  // ---- apply the current filters to everything
  const apply = (resetPage = true) => {
    if (resetPage) shown = PAGE;
    if (st.project) { st.pq = ''; view = ''; } // a picked project shows its whole history
    const perP = byProject();
    const res = perP ? [...grouped().values()].map((rows) => rows[0]) : all.filter((e) => match(e));
    const unit = perP ? 'project' : 'result';
    const total = perP ? Object.keys(top).length : all.length;
    list.innerHTML = res.slice(0, shown).map((e) => card(e, perP)).join('');
    const more = $('#more');
    more.hidden = res.length <= shown;
    more.textContent = `Show more ${unit}s (${fmt(Math.max(0, res.length - shown))} more)`;
    $('#empty').hidden = res.length > 0;
    const nAct = updateActive();
    $('#count').textContent = nAct
      ? `${fmt(res.length)} of ${fmt(total)} ${unit}s match`
      : perP ? `All ${fmt(total)} projects, each shown by its most recent result` : `All ${fmt(total)} results, newest first`;
    $('#clear').hidden = !nAct;
    const q = $('#q');
    if (document.activeElement !== q) q.value = st.q;
    if (document.activeElement !== pin) pin.value = st.project ? (projects[st.project]?.name || st.project) : st.pq;
    pin.classList.toggle('set', !!(st.project || st.pq));
    px.hidden = !pin.value;
    updateViews();
    updateSelects();
    updateDates();
    updateMore();
    updateToggle();
    updateStops();
    updateProject();
    drawChart();
    writeURL();
  };

  const toTools = () => $('#tools').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  // Focus that survives a re-render: an element is focusable only when it is shown.
  const visible = (el) => el && !el.hidden && el.getClientRects().length > 0;
  const focusEl = (el) => { if (visible(el)) { el.focus({ preventScroll: true }); return true; } return false; };
  const focusCount = () => focusEl($('#count'));
  // After a tag on a card: the filter it set, or the Filters button when the fields are folded away.
  const focusFilter = (f) => {
    if (f !== 'project' && focusEl(document.getElementById(`f-${f}`))) return;
    if (focusEl($('#ftoggle'))) return;
    focusCount();
  };

  // ---- phones: the filter fields fold behind a Filters button
  const fToggle = $('#ftoggle'), fBody = $('#fbody');
  const setFilters = (open) => {
    fBody.classList.toggle('closed', !open);
    fToggle.setAttribute('aria-expanded', String(open));
  };
  const updateToggle = () => {
    const n = activeKeys().filter(([k]) => k !== 'q').length;
    fToggle.textContent = n ? `Filters (${n} on)` : 'Filters';
  };

  const bind = () => {
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest('a.f');
      if (a && all.length) {
        ev.preventDefault();
        const f = a.dataset.f, v = a.dataset.v;
        if (f === 'project' && st.project !== v) { st = blank(); st.project = v; } // a project link shows its whole history
        else if (isMulti(f)) st[f] = st[f].length === 1 && st[f][0] === v ? [] : [v]; // a tag on a card narrows to that value
        else st[f] = st[f] === v ? '' : v;
        if (HIDDEN.includes(f)) moreClosedByUser = false;
        apply();
        focusFilter(f);
        toTools();
        return;
      }
      const pill = ev.target.closest('.pill');
      if (pill) {
        const k = pill.dataset.k;
        const at = $$('#active .pill').indexOf(pill);
        if (k === 'dates') { st.from = ''; st.to = ''; } else if (k === 'project' || k === 'pq') { st.project = ''; st.pq = ''; }
        else if (isMulti(k)) st[k] = st[k].filter((x) => x !== pill.dataset.v);
        else st[k] = '';
        apply();
        // the pill that took its place, or the one before it, or the result count when none remain
        const left = $$('#active .pill');
        if (!focusEl(left[Math.min(at, left.length - 1)])) focusCount();
      }
    });
    // The line: a stop adds or removes its value from the filter for the field the line shows.
    $('#line').addEventListener('click', (ev) => {
      const s = ev.target.closest('.stop');
      if (!s || !all.length) return;
      const f = lineF, v = s.dataset.v;
      const order = (tax[LINE[f].tax] || []).map((x) => x.id);
      const next = st[f].includes(v) ? st[f].filter((x) => x !== v) : [...st[f], v];
      st[f] = order.filter((id) => next.includes(id));
      if (HIDDEN.includes(f)) moreClosedByUser = false;
      apply();
    });
    $('#lineby').addEventListener('click', (ev) => {
      const b = ev.target.closest('.chip');
      if (!b || !all.length || b.dataset.line === lineF) return;
      lineF = b.dataset.line;
      apply(false);
    });

    // Multi-select pickers: a button opens a list of checkboxes; one list is open at a time.
    const openPick = (box, open) => {
      for (const b of $$('.multi[data-f]')) {
        const show = open && b === box;
        b.querySelector('.opts').hidden = !show;
        b.querySelector('.pick').setAttribute('aria-expanded', String(show));
        if (show) { // open leftward when the list would run off the right edge
          const o = b.querySelector('.opts');
          o.classList.remove('flip');
          if (o.getBoundingClientRect().right > document.documentElement.clientWidth - 8) o.classList.add('flip');
        }
      }
    };
    for (const box of $$('.multi[data-f]')) {
      const f = box.dataset.f, btn = box.querySelector('.pick'), panel = box.querySelector('.opts');
      btn.addEventListener('click', () => {
        const open = panel.hidden;
        openPick(box, open);
        if (open) (panel.querySelector('input:checked') || panel.querySelector('input:not(:disabled)'))?.focus();
      });
      panel.addEventListener('change', () => {
        if (!all.length) return;
        st[f] = [...panel.querySelectorAll('input:checked')].map((cb) => cb.value);
        apply();
      });
      box.querySelector('.opts-clear').addEventListener('click', () => { st[f] = []; apply(); openPick(box, false); btn.focus(); });
      box.querySelector('.opts-done').addEventListener('click', () => { openPick(box, false); btn.focus(); });
      box.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !panel.hidden) { openPick(box, false); btn.focus(); } });
      box.addEventListener('focusout', (ev) => { if (!panel.hidden && ev.relatedTarget && !box.contains(ev.relatedTarget)) openPick(box, false); });
    }
    document.addEventListener('pointerdown', (ev) => { if (!ev.target.closest('.multi')) openPick(null, false); });
    let timer = 0;
    $('#q').addEventListener('input', (ev) => { clearTimeout(timer); timer = setTimeout(() => { st.q = ev.target.value; apply(); }, 120); });
    const reset = () => { st = blank(); apply(); focusCount(); };
    $('#clear').addEventListener('click', reset);
    $('#clear2').addEventListener('click', reset);
    $('#more').addEventListener('click', () => {
      const before = list.children.length;
      shown += PAGE;
      apply(false);
      if ($('#more').hidden) focusEl(list.children[before]?.querySelector('h2 a')); // the button is gone: go to the first new result
    });

    // Filters button (phones only; on wide screens the fields always show)
    $('#ftoggle-row').hidden = false;
    setFilters(!narrowMQ.matches);
    fToggle.addEventListener('click', () => setFilters(fBody.classList.contains('closed')));
    narrowMQ.addEventListener('change', () => {
      setFilters(!narrowMQ.matches);
      for (const d of $$('#list details.fold')) d.open = !narrowMQ.matches;
    });
    $('#views').addEventListener('click', (ev) => {
      const b = ev.target.closest('.chip');
      if (!b || !all.length || b.dataset.view === view) return;
      view = b.dataset.view;
      if (view && st.project) { st.project = ''; st.pq = ''; } // one per project means across projects
      apply();
    });

    // More filters
    $('#more-toggle').addEventListener('click', () => {
      const panel = $('#more-filters');
      panel.hidden = !panel.hidden;
      moreClosedByUser = panel.hidden;
      updateMore();
    });

    // Project box
    let ptimer = 0;
    pin.addEventListener('input', () => {
      st.project = '';
      renderList();
      px.hidden = !pin.value;
      clearTimeout(ptimer);
      ptimer = setTimeout(() => { st.pq = pin.value; apply(); if (document.activeElement === pin) renderList(); }, 150);
    });
    pin.addEventListener('focus', () => { if (all.length) renderList(); });
    pin.addEventListener('blur', () => setTimeout(closeList, 120));
    pin.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); if (plist.hidden) renderList(); moveActive(1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); moveActive(-1); }
      else if (ev.key === 'Enter') {
        ev.preventDefault();
        if (pactive >= 0) pickProject(popts[pactive]);
        else if (popts.length === 1) pickProject(popts[0]);
        else { clearTimeout(ptimer); st.pq = pin.value; closeList(); apply(); }
      } else if (ev.key === 'Escape') {
        if (!plist.hidden) closeList();
        else if (pin.value) { pin.value = ''; st.project = ''; st.pq = ''; apply(); }
      }
    });
    plist.addEventListener('mousedown', (ev) => ev.preventDefault()); // keep focus in the box while picking
    plist.addEventListener('click', (ev) => {
      const li = ev.target.closest('[role=option]');
      if (li) pickProject(popts[Number(li.dataset.i)]);
    });
    px.addEventListener('click', () => { st.project = ''; st.pq = ''; pin.value = ''; apply(); pin.focus(); });

    // Dates
    const dbtn = $('#dates-btn'), dpanel = $('#dates-panel');
    const setPanel = (open) => { dpanel.hidden = !open; dbtn.setAttribute('aria-expanded', String(open)); };
    dbtn.addEventListener('click', () => setPanel(dpanel.hidden));
    $('#dates-done').addEventListener('click', () => { setPanel(false); dbtn.focus(); });
    dpanel.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { setPanel(false); dbtn.focus(); } });
    $('#presets').addEventListener('click', (ev) => {
      const b = ev.target.closest('.chip');
      if (!b) return;
      if (b.getAttribute('aria-pressed') === 'true') { st.from = ''; st.to = ''; } else { st.from = b.dataset.from; st.to = b.dataset.to; }
      apply();
    });
    const fromSel = () => { const y = $('#from-y').value, m = $('#from-m').value; return y ? `${y}-${m || '01'}` : ''; };
    const toSel = () => { const y = $('#to-y').value, m = $('#to-m').value; return y ? `${y}-${m || '12'}` : ''; };
    for (const id of ['from-y', 'from-m']) $(`#${id}`).addEventListener('change', () => {
      st.from = fromSel();
      if (st.from && st.to && lo(st.from) > hi(st.to)) st.to = st.from;
      apply();
    });
    for (const id of ['to-y', 'to-m']) $(`#${id}`).addEventListener('change', () => {
      st.to = toSel();
      if (st.from && st.to && lo(st.from) > hi(st.to)) st.from = st.to;
      apply();
    });

    // Timeline: drag across months for a range; a single tap selects or clears one month.
    if (svg) {
      svg.addEventListener('pointerdown', (ev) => {
        if (!all.length || ev.button > 0) return;
        const mo = monthAt(ev.clientX);
        drag = { a: mo, b: mo, moved: false };
        try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* not supported */ }
        dimDuringDrag();
      });
      svg.addEventListener('pointermove', (ev) => {
        if (!drag) return;
        const mo = monthAt(ev.clientX);
        if (mo !== drag.b) { drag.b = mo; drag.moved = true; dimDuringDrag(); }
      });
      svg.addEventListener('pointerup', () => {
        if (!drag) return;
        const { a, b, moved } = drag;
        drag = null;
        const [f, t] = a <= b ? [a, b] : [b, a];
        if (!moved && st.from === f && st.to === t) { st.from = ''; st.to = ''; } else { st.from = f; st.to = t; }
        apply();
      });
      svg.addEventListener('pointercancel', () => { drag = null; drawChart(); });
      // Keyboard: arrows move the picked month, Shift+arrows widen the range, Home and End jump, Escape clears.
      svg.setAttribute('tabindex', '0');
      svg.addEventListener('keydown', (ev) => {
        if (!all.length || !months.length) return;
        const last = months.length - 1;
        const idx = (v) => { const i = months.indexOf(v.slice(0, 7)); return i < 0 ? null : i; };
        let a = st.from ? idx(st.from) : null, b = st.to ? idx(st.to) : null;
        const none = a === null && b === null;
        if (a === null) a = none ? last : 0;
        if (b === null) b = last;
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[ev.key];
        if (step) {
          if (ev.shiftKey) { if (step < 0) a = Math.max(0, a - 1); else b = Math.min(last, b + 1); }
          else if (none) { a = b = last; }
          else { const c = Math.max(0, Math.min(last, (step < 0 ? a : b) + step)); a = b = c; }
        } else if (ev.key === 'Home') { a = b = 0; }
        else if (ev.key === 'End') { a = b = last; }
        else if ((ev.key === 'Escape' || ev.key === 'Delete' || ev.key === 'Backspace') && (st.from || st.to)) { st.from = ''; st.to = ''; apply(); ev.preventDefault(); return; }
        else return;
        ev.preventDefault();
        st.from = months[a]; st.to = months[b];
        apply();
      });
      const chartObserver = new ResizeObserver(() => drawChart());
      chartObserver.observe(svg);
    }
  };

  const buildDateControls = () => {
    const now = new Date().getFullYear();
    const first = all.length ? Math.min(...all.map((e) => Number(e.date.slice(0, 4)))) : now;
    years = [];
    for (let y = Math.max(now, ...all.map((e) => Number(e.date.slice(0, 4)))); y >= first; y--) years.push(y);
    const yopts = '<option value="">Year</option>' + years.map((y) => `<option value="${y}">${y}</option>`).join('');
    $('#from-y').innerHTML = yopts;
    $('#to-y').innerHTML = yopts;
    $('#presets').innerHTML = presets().map((p) =>
      `<button type="button" class="chip" data-from="${p.from}" data-to="${p.to}" aria-pressed="false">${esc(p.label)}</button>`).join('');
  };

  const load = async () => {
    const count = $('#count');
    const get = (f) => fetch(`data/${f}`).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
    try {
      const [man, tx, pj] = await Promise.all([get('manifest.json'), get('taxonomy.json'), get('projects.json')]);
      tax = tx;
      projects = pj;
      for (const p of Object.values(projects)) p._f = fold(`${p.name} ${p.id}`);
      T = { cat: byId(tax.categories), mat: byId(tax.maturity), sig: byId(tax.significance), ev: byId(tax.evidence), meth: byId(tax.methods || []), out: byId(tax.outcomes), pst: byId(tax.project_statuses) };
      let done = 0;
      const parts = await Promise.all(man.files.map((f) => get(f.file).then((rows) => {
        done += rows.length;
        count.textContent = `Loading results: ${fmt(done)} of ${fmt(man.total)}`;
        return rows;
      })));
      all = parts.flat();
      later = {};
      for (const e of all) {
        e._t = [e.title, e.in_short, e.impact, T.cat[e.category]?.name, projects[e.project]?.name, e.regions.join(' ')].join(' ').toLowerCase();
        if (e.updates) (later[e.updates] = later[e.updates] || []).push(e);
      }
      for (const k in later) later[k].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      const mIdx = Object.fromEntries(tax.maturity.map((m, i) => [m.id, i]));
      top = {}; ptotal = {};
      for (const e of all) {
        ptotal[e.project] = (ptotal[e.project] || 0) + 1;
        if (!top[e.project] || mIdx[e.maturity] > mIdx[top[e.project]]) top[e.project] = e.maturity;
      }
      $('#views').hidden = false;
      $('#lineby').hidden = false;
      months = monthRange();
      buildDateControls();
      readURL();
      apply();
    } catch (err) {
      count.textContent = 'Showing the latest results. The filters could not load; refresh the page to try again.';
    }
  };

  if (list) { bind(); load(); }
}
