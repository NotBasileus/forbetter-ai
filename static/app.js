// For Better AI feed. The page works without this script (it lists the latest results);
// this loads every result and adds filters on any field, the timeline and shareable links.
// card() and ratingRow() mirror card() and rating_row() in build.py: keep them in step.
{
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const list = $('#list');
  const PAGE = 30;
  const FIELDS = { cat: 'category', project: 'project', m: 'maturity', sig: 'significance', ev: 'evidence', outcome: 'outcome', region: 'regions', org: 'org_types' };
  const KEYS = [...Object.keys(FIELDS), 'from', 'to', 'q'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const niceDate = (d) => { const [y, m, day] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${day}, ${y}`; };
  const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${y}`; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const byId = (arr) => Object.fromEntries(arr.map((x) => [x.id, x]));
  const blank = () => Object.fromEntries(KEYS.map((k) => [k, '']));

  let all = [], tax = null, projects = {}, T = {}, shown = PAGE, months = [], st = blank();

  const readURL = () => {
    const p = new URLSearchParams(location.search);
    for (const k of KEYS) if (p.has(k)) st[k] = p.get(k);
  };
  const writeURL = () => {
    try {
      const p = new URLSearchParams();
      for (const k of KEYS) if (st[k]) p.set(k, st[k]);
      const qs = p.toString();
      history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    } catch (e) { /* some framed previews refuse; filters still work */ }
  };

  // An entry matches every active filter except the one named in `skip` (used for counts).
  const match = (e, skip) => {
    for (const f in FIELDS) {
      if (f === skip || !st[f]) continue;
      const v = e[FIELDS[f]];
      if (Array.isArray(v) ? !v.includes(st[f]) : v !== st[f]) return false;
    }
    if (skip !== 'date') {
      const mo = e.date.slice(0, 7);
      if (st.from && mo < st.from) return false;
      if (st.to && mo > st.to) return false;
    }
    const q = st.q.trim().toLowerCase();
    if (q) for (const t of q.split(/\s+/)) if (!e._t.includes(t)) return false;
    return true;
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

  const card = (e) => {
    const c = T.cat[e.category];
    const p = projects[e.project] || { id: e.project, name: e.project };
    const n = e.n_src;
    return `<li class="item o-${esc(e.outcome)}"><article class="entry">`
      + `<p class="meta">${flink('cat', c.id, esc(c.name), 'cat')}${flink('project', p.id, esc(p.name), 'proj')}<time datetime="${esc(e.date)}">${niceDate(e.date)}</time></p>`
      + `<h2><a href="entry/${esc(e.id)}.html">${esc(e.title)}</a></h2>${ratingRow(e)}`
      + `<p class="short">${esc(e.in_short)}</p>`
      + `<dl class="facts"><dt>Impact</dt><dd>${esc(e.impact)}</dd><dt>Caveats</dt><dd>${esc(e.caveats)}</dd></dl>`
      + `<p class="foot-row"><a class="more" href="entry/${esc(e.id)}.html">Details and ${n} source${n !== 1 ? 's' : ''}</a>`
      + `<span class="where">${e.regions.map((r) => flink('region', r, esc(r))).join(' ')}</span></p></article></li>`;
  };

  const label = (k, v) => ({
    cat: () => T.cat[v]?.name || v,
    project: () => `Project: ${projects[v]?.name || v}`,
    m: () => `Maturity: ${T.mat[v]?.name || v}`,
    sig: () => `${T.sig[v]?.name || v} significance`,
    ev: () => `Evidence: ${T.ev[v]?.name || v}`,
    outcome: () => T.out[v]?.name || v,
    region: () => v,
    org: () => cap(v),
    from: () => `From ${monthLabel(v)}`,
    to: () => `To ${monthLabel(v)}`,
    q: () => `Search: ${v}`,
  }[k]());

  // ---- parts of the page that follow the filters
  const updateSelects = () => {
    for (const sel of $$('select[data-f]')) {
      const f = sel.dataset.f;
      if (f !== 'from' && f !== 'to') {
        const counts = {};
        for (const e of all) {
          if (!match(e, f)) continue;
          const v = e[FIELDS[f]];
          for (const x of Array.isArray(v) ? v : [v]) counts[x] = (counts[x] || 0) + 1;
        }
        for (const opt of sel.options) {
          if (!opt.value) continue;
          if (!opt.dataset.name) opt.dataset.name = opt.textContent;
          const n = counts[opt.value] || 0;
          opt.textContent = `${opt.dataset.name} (${n})`;
          opt.disabled = n === 0 && opt.value !== st[f];
        }
      }
      sel.value = st[f];
      sel.classList.toggle('set', !!st[f]);
    }
  };

  const updateStops = () => {
    const counts = {};
    for (const e of all) if (match(e, 'm')) counts[e.maturity] = (counts[e.maturity] || 0) + 1;
    for (const s of $$('.stop')) {
      const n = counts[s.dataset.m] || 0;
      s.querySelector('.n').textContent = n.toLocaleString('en-US');
      s.classList.toggle('zero', n === 0);
      s.setAttribute('aria-pressed', String(st.m === s.dataset.m));
    }
    $('.line').classList.toggle('filtered', !!st.m);
  };

  const updateActive = () => {
    const act = KEYS.filter((k) => st[k] && st[k].trim());
    $('#active').innerHTML = act.map((k) => {
      const t = esc(label(k, st[k]));
      return `<button type="button" class="pill" data-k="${k}" aria-label="Remove filter ${t}">${t}<span aria-hidden="true">×</span></button>`;
    }).join('');
    return act.length;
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

  // ---- timeline: results per month, advances above the line and setbacks below
  const svg = $('#chart');
  const monthRange = () => {
    const ms = all.map((e) => e.date.slice(0, 7)).sort();
    if (!ms.length) return [];
    const now = new Date();
    const cur = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const end = ms[ms.length - 1] > cur ? ms[ms.length - 1] : cur;
    let [y, m] = ms[0].split('-').map(Number);
    const [ey, em] = end.split('-').map(Number);
    const span = (ey - y) * 12 + (em - m) + 1;
    if (span < 12) { m -= 12 - span; while (m < 1) { m += 12; y -= 1; } }
    const out = [];
    while (y < ey || (y === ey && m <= em)) {
      out.push(`${y}-${String(m).padStart(2, '0')}`);
      m += 1; if (m > 12) { m = 1; y += 1; }
    }
    return out;
  };
  const drawChart = () => {
    if (!svg || !months.length) return;
    const W = svg.clientWidth || 600, H = 150, top = 6, bottom = 22;
    const up = {}, down = {};
    for (const e of all) {
      if (!match(e, 'date')) continue;
      const mo = e.date.slice(0, 7);
      if (e.outcome === 'setback') down[mo] = (down[mo] || 0) + 1; else up[mo] = (up[mo] || 0) + 1;
    }
    // One scale for both sides; the line sits where the tallest advance and setback bars meet.
    const maxUp = Math.max(0, ...months.map((m) => up[m] || 0));
    const maxDown = Math.max(0, ...months.map((m) => down[m] || 0));
    const k = (H - top - bottom - 4) / Math.max(1, maxUp + maxDown);
    const base = top + maxUp * k;
    const bw = W / months.length, gap = bw > 6 ? 1.5 : 0.4;
    const inRange = (mo) => (!st.from || mo >= st.from) && (!st.to || mo <= st.to);
    let s = '';
    months.forEach((mo, i) => {
      const x = i * bw, u = up[mo] || 0, d = down[mo] || 0;
      s += `<g class="mo${inRange(mo) ? '' : ' dim'}" data-mo="${mo}" data-n="${u + d}"><rect class="hit" x="${x}" y="0" width="${bw}" height="${H - 18}"/>`;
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

  // ---- apply the current filters to everything
  const apply = (resetPage = true) => {
    if (resetPage) shown = PAGE;
    const res = all.filter((e) => match(e));
    list.innerHTML = res.slice(0, shown).map(card).join('');
    const more = $('#more');
    more.hidden = res.length <= shown;
    more.textContent = `Show more results (${Math.max(0, res.length - shown).toLocaleString('en-US')} more)`;
    $('#empty').hidden = res.length > 0;
    const nAct = updateActive();
    const fmt = (n) => n.toLocaleString('en-US');
    $('#count').textContent = nAct ? `${fmt(res.length)} of ${fmt(all.length)} results match` : `All ${fmt(all.length)} results, newest first`;
    $('#clear').hidden = !nAct;
    const q = $('#q');
    if (document.activeElement !== q) q.value = st.q;
    updateSelects();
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
        apply();
        toTools();
        return;
      }
      const pill = ev.target.closest('.pill');
      if (pill) { st[pill.dataset.k] = ''; apply(); }
    });
    for (const s of $$('.stop')) s.addEventListener('click', () => { if (!all.length) return; st.m = st.m === s.dataset.m ? '' : s.dataset.m; apply(); });
    for (const sel of $$('select[data-f]')) sel.addEventListener('change', () => { st[sel.dataset.f] = sel.value; apply(); });
    let timer = 0;
    $('#q').addEventListener('input', (ev) => { clearTimeout(timer); timer = setTimeout(() => { st.q = ev.target.value; apply(); }, 120); });
    const reset = () => { st = blank(); apply(); };
    $('#clear').addEventListener('click', reset);
    $('#clear2').addEventListener('click', reset);
    $('#more').addEventListener('click', () => { shown += PAGE; apply(false); });
    if (svg) {
      svg.addEventListener('click', (ev) => {
        const g = ev.target.closest('g.mo');
        if (!g || g.dataset.n === '0') return;
        const mo = g.dataset.mo;
        if (st.from === mo && st.to === mo) { st.from = ''; st.to = ''; } else { st.from = mo; st.to = mo; }
        apply();
      });
      const chartObserver = new ResizeObserver(() => drawChart());
      chartObserver.observe(svg);
    }
  };

  const load = async () => {
    const count = $('#count');
    const get = (f) => fetch(`data/${f}`).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
    try {
      const [man, tx, pj] = await Promise.all([get('manifest.json'), get('taxonomy.json'), get('projects.json')]);
      tax = tx;
      projects = pj;
      T = { cat: byId(tax.categories), mat: byId(tax.maturity), sig: byId(tax.significance), ev: byId(tax.evidence), out: byId(tax.outcomes), pst: byId(tax.project_statuses) };
      let done = 0;
      const parts = await Promise.all(man.files.map((f) => get(f.file).then((rows) => {
        done += rows.length;
        count.textContent = `Loading results: ${done} of ${man.total}`;
        return rows;
      })));
      all = parts.flat();
      for (const e of all) {
        e._t = [e.title, e.in_short, e.impact, T.cat[e.category]?.name, projects[e.project]?.name, e.regions.join(' ')].join(' ').toLowerCase();
      }
      months = monthRange();
      readURL();
      apply();
    } catch (err) {
      count.textContent = 'Showing the latest results. The filters could not load; refresh the page to try again.';
    }
  };

  if (list) { bind(); load(); }
}
