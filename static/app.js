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
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  const blank = () => Object.fromEntries(KEYS.map((k) => [k, '']));
  const fmt = (n) => n.toLocaleString('en-US');
  // Date filters hold a month (YYYY-MM) or a day (YYYY-MM-DD); entries are compared by day.
  const lo = (v) => (v.length === 7 ? `${v}-01` : v);
  const hi = (v) => (v.length === 7 ? `${v}-31` : v);

  let all = [], tax = null, projects = {}, T = {}, shown = PAGE, months = [], years = [], later = {}, st = blank();
  let moreClosedByUser = false;
  let view = ''; // '' = every result, 'projects' = one per project
  let top = {}, ptotal = {}; // per project: furthest maturity id, number of results

  const readURL = () => {
    const p = new URLSearchParams(location.search);
    for (const k of KEYS) if (p.has(k)) st[k] = p.get(k);
    view = p.get('view') === 'projects' ? 'projects' : '';
  };
  const writeURL = () => {
    try {
      const p = new URLSearchParams();
      for (const k of KEYS) if (st[k]) p.set(k, st[k]);
      if (view) p.set('view', view);
      const qs = p.toString();
      history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    } catch (e) { /* some framed previews refuse; filters still work */ }
  };

  // An entry matches every active filter except the one named in `skip` (used for counts).
  // skipM leaves out the maturity filter too, for the project view, which applies it per project.
  const match = (e, skip, skipM = false) => {
    for (const f in FIELDS) {
      if (f === skip || (skipM && f === 'm') || !st[f]) continue;
      const v = e[FIELDS[f]];
      if (Array.isArray(v) ? !v.includes(st[f]) : v !== st[f]) return false;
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
      if (skip !== 'm' && st.m && top[e.project] !== st.m) continue;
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
      + `<dl class="facts"><dt>Impact</dt><dd>${esc(e.impact)}</dd><dt>Caveats</dt><dd>${esc(e.caveats)}</dd></dl>`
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
  const updateSelects = () => {
    for (const sel of $$('select[data-f]')) {
      const f = sel.dataset.f;
      const counts = {};
      const add = (x) => { counts[x] = (counts[x] || 0) + 1; };
      if (byProject()) {
        // count projects, each once per value it has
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
      for (const opt of sel.options) {
        if (!opt.value) continue;
        if (!opt.dataset.name) opt.dataset.name = opt.textContent;
        const n = counts[opt.value] || 0;
        opt.textContent = `${opt.dataset.name} (${fmt(n)})`;
        opt.disabled = n === 0 && opt.value !== st[f];
      }
      sel.value = st[f];
      sel.classList.toggle('set', !!st[f]);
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

  const updateStops = () => {
    const counts = {};
    if (byProject()) for (const pid of grouped('m').keys()) counts[top[pid]] = (counts[top[pid]] || 0) + 1;
    else for (const e of all) if (match(e, 'm')) counts[e.maturity] = (counts[e.maturity] || 0) + 1;
    for (const s of $$('.stop')) {
      const n = counts[s.dataset.m] || 0;
      s.querySelector('.n').textContent = fmt(n);
      s.classList.toggle('zero', n === 0);
      s.setAttribute('aria-pressed', String(st.m === s.dataset.m));
    }
    $('.line').classList.toggle('filtered', !!st.m);
    $('#line-note').textContent = byProject()
      ? 'The line counts each project once, at the furthest stage it has reached. Pick a stop to see only those projects.'
      : 'Pick a stop on the line to see only results at that stage.';
  };

  const updateViews = () => {
    for (const b of $$('#views .chip')) b.setAttribute('aria-pressed', String(b.dataset.view === view));
  };

  const activeKeys = () => {
    const keys = KEYS.filter((k) => k !== 'from' && k !== 'to' && st[k] && st[k].trim() && !(k === 'pq' && st.project));
    if (st.from || st.to) keys.splice(keys.indexOf('q') >= 0 ? keys.indexOf('q') : keys.length, 0, 'dates');
    return keys;
  };

  const updateActive = () => {
    const act = activeKeys();
    $('#active').innerHTML = act.map((k) => {
      const t = esc(label(k, st[k]));
      return `<button type="button" class="pill" data-k="${k}" aria-label="Remove filter ${t}">${t}<span aria-hidden="true">×</span></button>`;
    }).join('');
    return act.length;
  };

  const updateMore = () => {
    const n = HIDDEN.filter((k) => st[k] && st[k].trim() && !(k === 'pq' && st.project)).length;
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
    const W = svg.clientWidth || 600, H = 150, top = 6, bottom = 22;
    const up = {}, down = {};
    const perP = byProject();
    for (const e of all) {
      if (perP ? !match(e, 'date', true) || (st.m && top[e.project] !== st.m) : !match(e, 'date')) continue;
      const mo = e.date.slice(0, 7);
      if (e.outcome === 'setback') down[mo] = (down[mo] || 0) + 1; else up[mo] = (up[mo] || 0) + 1;
    }
    // One scale for both sides; the line sits where the tallest advance and setback bars meet.
    const maxUp = Math.max(0, ...months.map((m) => up[m] || 0));
    const maxDown = Math.max(0, ...months.map((m) => down[m] || 0));
    const k = (H - top - bottom - 4) / Math.max(1, maxUp + maxDown);
    const base = top + maxUp * k;
    const bw = W / months.length, gap = bw > 6 ? 1.5 : 0.4;
    let s = '';
    months.forEach((mo, i) => {
      const x = i * bw, u = up[mo] || 0, d = down[mo] || 0;
      s += `<g class="mo${inRange(mo) ? '' : ' dim'}" data-mo="${mo}"><rect class="hit" x="${x}" y="0" width="${bw}" height="${H - 18}"/>`;
      if (u) s += `<rect class="up" x="${x + gap / 2}" y="${base - u * k}" width="${Math.max(1, bw - gap)}" height="${u * k}"/>`;
      if (d) s += `<rect class="down" x="${x + gap / 2}" y="${base + 2}" width="${Math.max(1, bw - gap)}" height="${d * k}"/>`;
      s += `<title>${monthLabel(mo)}: ${u} advance${u !== 1 ? 's' : ''} or mixed, ${d} setback${d !== 1 ? 's' : ''}</title></g>`;
      const mn = Number(mo.slice(5));
      if (mn === 1 || (i === 0 && mn <= 9)) s += `<text x="${x + 2}" y="${H - 3}" class="yr">${mo.slice(0, 4)}</text>`;
    });
    s += `<line x1="0" x2="${W}" y1="${base + 1}" y2="${base + 1}" class="axis"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = s;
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
    updateStops();
    updateProject();
    drawChart();
    writeURL();
  };

  const toTools = () => $('#tools').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });

  const bind = () => {
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest('a.f');
      if (a && all.length) {
        ev.preventDefault();
        const f = a.dataset.f, v = a.dataset.v;
        if (f === 'project' && st.project !== v) { st = blank(); st.project = v; } // a project link shows its whole history
        else st[f] = st[f] === v ? '' : v;
        if (HIDDEN.includes(f)) moreClosedByUser = false;
        apply();
        toTools();
        return;
      }
      const pill = ev.target.closest('.pill');
      if (pill) {
        const k = pill.dataset.k;
        if (k === 'dates') { st.from = ''; st.to = ''; } else if (k === 'project' || k === 'pq') { st.project = ''; st.pq = ''; } else st[k] = '';
        apply();
      }
    });
    for (const s of $$('.stop')) s.addEventListener('click', () => { if (!all.length) return; st.m = st.m === s.dataset.m ? '' : s.dataset.m; apply(); });
    for (const sel of $$('select[data-f]')) sel.addEventListener('change', () => { st[sel.dataset.f] = sel.value; apply(); });
    let timer = 0;
    $('#q').addEventListener('input', (ev) => { clearTimeout(timer); timer = setTimeout(() => { st.q = ev.target.value; apply(); }, 120); });
    const reset = () => { st = blank(); apply(); };
    $('#clear').addEventListener('click', reset);
    $('#clear2').addEventListener('click', reset);
    $('#more').addEventListener('click', () => { shown += PAGE; apply(false); });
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
