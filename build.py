#!/usr/bin/env python3
"""Validate entries and build the For Better AI static site.

Usage:
  python3 build.py           validate, then build into _site/
  python3 build.py --check   validate only (exit 1 on any problem)
  python3 build.py --out DIR build into DIR instead of _site/
  python3 build.py --entries DIR  read entries from DIR (for testing)

Standard library only, so it runs anywhere Python 3.9+ does.
"""

import argparse
import datetime as dt
import html
import json
import re
import shutil
import sys
from email.utils import format_datetime
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
STATIC = ROOT / "static"

REQUIRED = [
    "id", "date", "added", "title", "project", "category", "regions", "org_types",
    "maturity", "significance", "significance_reason", "evidence", "outcome", "who",
    "in_short", "impact", "caveats", "in_detail", "sources",
]
TEXT_LIMITS = {"title": 90, "significance_reason": 90, "in_short": 400, "impact": 500, "caveats": 450, "in_detail": 900, "who": 300}
ID_RE = re.compile(r"^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$")
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
FIRST_PAGE = 20          # entries written into index.html for first paint and no-JS readers
RSS_FRESH_DAYS = 60      # past results added later stay out of the feed


def esc(s):
    return html.escape(str(s), quote=True)


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def parse_date(s):
    return dt.date.fromisoformat(s)


def nice_date(s):
    d = parse_date(s)
    return f"{d.strftime('%B')} {d.day}, {d.year}"


def by_id(items):
    return {x["id"]: x for x in items}


# ---------------------------------------------------------------- validation

def validate_projects(projects, tax):
    errors = []
    statuses = {s["id"] for s in tax["project_statuses"]}
    for path, p in projects:
        w = f"projects/{path.name}"
        if p.get("id") != path.stem or not SLUG_RE.match(str(p.get("id", ""))):
            errors.append(f"{w}: id must match the file name and be a lowercase slug")
        for k in ("name", "description", "status"):
            if not p.get(k):
                errors.append(f"{w}: missing '{k}'")
        if p.get("status") not in statuses:
            errors.append(f"{w}: unknown status '{p.get('status')}'")
        if p.get("status") and p.get("status") != "active":
            if not DATE_RE.match(str(p.get("status_date", ""))) or not p.get("status_note"):
                errors.append(f"{w}: a status other than active needs status_date and status_note")
    return errors


def validate(entries, projects, tax):
    errors = []
    cats = {c["id"] for c in tax["categories"]}
    mats = {m["id"] for m in tax["maturity"]}
    sigs = {s["id"] for s in tax["significance"]}
    evs = {e["id"] for e in tax["evidence"]}
    meths = {m["id"] for m in tax["methods"]}
    outs = {o["id"] for o in tax["outcomes"]}
    orgs = set(tax["org_types"])
    pids = {p.get("id") for _, p in projects}
    ids = {}
    today = dt.date.today()

    for path, e in entries:
        w = path.name
        for k in REQUIRED:
            if k not in e or e[k] in ("", None, []):
                errors.append(f"{w}: missing '{k}'")
        eid = e.get("id", "")
        if eid != path.stem:
            errors.append(f"{w}: id '{eid}' must match the file name")
        if not ID_RE.match(eid or ""):
            errors.append(f"{w}: id must look like YYYY-MM-DD-short-slug")
        if eid in ids:
            errors.append(f"{w}: duplicate id (also in {ids[eid]})")
        ids[eid] = w
        for k in ("date", "added"):
            v = str(e.get(k, ""))
            if not DATE_RE.match(v):
                errors.append(f"{w}: '{k}' must be YYYY-MM-DD")
                continue
            try:
                if parse_date(v) > today + dt.timedelta(days=1):
                    errors.append(f"{w}: '{k}' is in the future")
            except ValueError:
                errors.append(f"{w}: '{k}' is not a real date")
        if DATE_RE.match(str(e.get("date", ""))):
            if eid[:10] != e.get("date"):
                errors.append(f"{w}: id must start with the entry's date")
            if e["date"] < "2020-01-01":
                errors.append(f"{w}: the site covers results from 2020 onward")
        if e.get("project") not in pids:
            errors.append(f"{w}: project '{e.get('project')}' has no file in data/projects/")
        for key, allowed, label in (("category", cats, "category"), ("maturity", mats, "maturity"),
                                    ("significance", sigs, "significance"), ("evidence", evs, "evidence"),
                                    ("outcome", outs, "outcome")):
            if e.get(key) not in allowed:
                errors.append(f"{w}: unknown {label} '{e.get(key)}'")
        if "method" in e and e["method"] not in meths:
            errors.append(f"{w}: unknown method '{e.get('method')}'")
        elif "method" not in e:
            errors.append(f"{w}: missing 'method'")
        for o in e.get("org_types", []) or []:
            if o not in orgs:
                errors.append(f"{w}: unknown org_type '{o}'")
        if not isinstance(e.get("regions", []), list):
            errors.append(f"{w}: 'regions' must be a list")
        for k, limit in TEXT_LIMITS.items():
            if len(str(e.get(k, ""))) > limit:
                errors.append(f"{w}: '{k}' is longer than {limit} characters")
        srcs = e.get("sources", [])
        if not isinstance(srcs, list) or not srcs:
            errors.append(f"{w}: needs at least one source")
        else:
            for i, s in enumerate(srcs):
                if not str(s.get("url", "")).startswith(("https://", "http://")):
                    errors.append(f"{w}: source {i + 1} needs an http(s) url")
                if not s.get("title"):
                    errors.append(f"{w}: source {i + 1} needs a title")
                if s.get("kind") not in ("primary", "independent"):
                    errors.append(f"{w}: source {i + 1} kind must be 'primary' or 'independent'")
        for c in e.get("corrections", []) or []:
            if not DATE_RE.match(str(c.get("date", ""))) or not c.get("note"):
                errors.append(f"{w}: each correction needs a date and a note")
    dates = {e.get("id"): str(e.get("date", "")) for _, e in entries}
    for path, e in entries:
        up = e.get("updates")
        if up and up not in ids:
            errors.append(f"{path.name}: 'updates' points to unknown id '{up}'")
        elif up and dates[up] > str(e.get("date", "")):
            errors.append(f"{path.name}: 'updates' points to a later entry ('{up}')")
    return errors


# ---------------------------------------------------------------- shared markup

# Light and dark mode: the page follows the system setting until the reader picks one with the
# sun and moon button; the pick is kept in localStorage (read early in <head> to avoid a flash).
THEME_SCRIPT = """<script>
{
  const btn = document.getElementById('theme'), root = document.documentElement;
  const sys = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : { matches: false, addEventListener() {} };
  const dark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : sys.matches);
  const show = () => {
    const d = dark();
    btn.setAttribute('aria-pressed', String(d));
    btn.title = d ? 'Dark mode is on' : 'Dark mode is off';
  };
  btn.addEventListener('click', () => {
    const t = dark() ? 'light' : 'dark';
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) { /* private mode: applies to this page only */ }
    show();
  });
  sys.addEventListener('change', show);
  show();
  btn.hidden = false;
}
</script>"""


def page(site, title, body, root="", description=None, scripts=""):
    desc = esc(description or site["tagline"])
    return f"""<!DOCTYPE html>
<html lang="{esc(site.get('language', 'en'))}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="claude:search" content="A public feed of real-world results from AI that helps people and the planet, including setbacks. Every result is rated for maturity, significance and strength of evidence, links to its sources, and can be filtered by any field, with a timeline of results by month.">
<meta name="description" content="{desc}">
<link rel="alternate" type="application/rss+xml" title="{esc(site['name'])}" href="{root}feed.xml">
<link rel="icon" href="{root}static/favicon.svg" type="image/svg+xml">
<link rel="icon" href="{root}static/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="{root}static/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{root}static/style.css">
<script>try{{const t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}}catch(e){{}}</script>
</head>
<body data-root="{root}">
<header class="top band">
  <a class="mark" href="{root}index.html"><span class="roundel" aria-hidden="true"></span>{esc(site['name'])}</a>
  <nav aria-label="Site">
    <a href="{root}index.html">Results</a>
    <a href="{root}about.html">How it works</a>
    <a href="{root}archive.html">Archive</a>
    <a href="{root}follow.html">Follow</a>
  </nav>
  <button type="button" class="theme" id="theme" aria-pressed="false" aria-label="Dark mode" title="Dark mode" hidden><svg class="sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg></button>
</header>
{body}
<footer class="foot band">
  <p><strong>{esc(site['name'])}</strong> records measurable results from AI used for good, setbacks included, with honest ratings and links to every source.</p>
  <p>Entries are researched and written by Claude, an AI model from Anthropic, which checks each number against the linked source. <a href="{root}about.html#corrections">How to report a mistake</a>.</p>
  <p><a href="{root}follow.html">Follow new results</a> <a href="{root}entries.json">All entries as JSON</a></p>
</footer>
{THEME_SCRIPT}
{scripts}
</body>
</html>
"""


def flink(root, field, value, text, cls="", title=None):
    t = f' title="{esc(title)}"' if title else ""
    return (f'<a class="f {cls}" href="{root}index.html?{field}={quote(str(value))}" '
            f'data-f="{field}" data-v="{esc(value)}"{t}>{text}</a>')


def rating_row(e, tax, root):
    mats = tax["maturity"]
    idx = [m["id"] for m in mats].index(e["maturity"])
    pips = "".join(f'<i class="{"on" if i <= idx else ""}"></i>' for i in range(len(mats)))
    m = mats[idx]
    s = by_id(tax["significance"])[e["significance"]]
    evl = tax["evidence"]
    ei = [x["id"] for x in evl].index(e["evidence"])
    bars = "".join(f'<i class="{"on" if i < len(evl) - ei else ""}"></i>' for i in range(len(evl)))
    o = by_id(tax["outcomes"])[e["outcome"]]
    out = "" if e["outcome"] == "advance" else flink(root, "outcome", o["id"], esc(o["name"]), f"out out-{o['id']}", o["meaning"])
    return (
        '<div class="rate">' + out
        + flink(root, "m", m["id"], f'<span class="pips" aria-hidden="true">{pips}</span>{esc(m["name"])}', "mat", f"Maturity: {m['meaning']}")
        + flink(root, "sig", s["id"], f'{esc(s["name"])} significance', f"sig sig-{s['id']}", f"Significance: {s['meaning']}")
        + flink(root, "ev", evl[ei]["id"], f'<span class="bars" aria-hidden="true">{bars}</span>{esc(evl[ei]["name"])}', "ev", f"Evidence: {evl[ei]['meaning']}")
        + "</div>"
    )


def short_title(t):
    """A title without its ': Project' ending, for links that already sit beside the project."""
    return re.sub(r":\s[^:]+$", "", t)


def later_lines(later, root):
    return "".join(
        f'<p class="later"><span>Later</span> <a href="{root}entry/{esc(x["id"])}.html">{esc(short_title(x["title"]))}</a> '
        f'<time datetime="{esc(x["date"])}">{nice_date(x["date"])}</time></p>'
        for x in later)


def method_note(e, tax, root):
    """How the result was compared, shown small at the foot of a card."""
    if not e.get("method"):
        return ""
    m = by_id(tax["methods"])[e["method"]]
    return f'<span class="how">Method: {flink(root, "meth", m["id"], esc(m["name"]), "meth", m["meaning"])}</span>'


def card(e, tax, projects, root, later=()):
    """One entry in the feed. static/app.js renders the same markup; keep them in step."""
    cat = by_id(tax["categories"])[e["category"]]
    proj = projects[e["project"]]
    where = " ".join(flink(root, "region", r, esc(r)) for r in e["regions"])
    n = len(e["sources"])
    return (
        f'<li class="item o-{esc(e["outcome"])}"><article class="entry">'
        f'<p class="meta">{flink(root, "cat", cat["id"], esc(cat["name"]), "cat")}'
        f'{flink(root, "project", proj["id"], esc(proj["name"]), "proj")}'
        f'<time datetime="{esc(e["date"])}">{nice_date(e["date"])}</time></p>'
        f'<h2><a href="{root}entry/{esc(e["id"])}.html">{esc(e["title"])}</a></h2>'
        f'{rating_row(e, tax, root)}'
        f'<p class="short">{esc(e["in_short"])}</p>'
        f'<details class="fold" open><summary>Impact and caveats</summary>'
        f'<dl class="facts"><dt>Impact</dt><dd>{esc(e["impact"])}</dd><dt>Caveats</dt><dd>{esc(e["caveats"])}</dd></dl></details>'
        f'{later_lines(later, root)}'
        f'<p class="foot-row"><a class="more" href="{root}entry/{esc(e["id"])}.html">Details and {n} source{"s" if n != 1 else ""}</a>'
        f'{method_note(e, tax, root)}<span class="where">{where}</span></p>'
        f'</article></li>'
    )


# ---------------------------------------------------------------- pages

def later_map(entries):
    """Entries that follow up each entry (status changes and later results), oldest first."""
    out = {}
    for e in sorted(entries, key=lambda x: (x["date"], x["id"])):
        if e.get("updates"):
            out.setdefault(e["updates"], []).append(e)
    return out


def build_index(site, tax, entries, projects):
    stops = "".join(
        f'<button class="stop" type="button" data-v="{esc(m["id"])}" aria-pressed="false" id="stop-{esc(m["id"])}">'
        f'<span class="dot" aria-hidden="true"></span><span class="n">{sum(1 for e in entries if e["maturity"] == m["id"]):,}</span>'
        f'<span class="nm">{esc(m["name"])}</span><span class="mn">{esc(m["meaning"])}</span></button>'
        for m in tax["maturity"]
    )

    line_chips = "".join(
        f'<button type="button" class="chip" data-line="{k}" aria-pressed="{str(k == "m").lower()}" aria-controls="line">{t}</button>'
        for k, t in (("m", "Maturity"), ("cat", "Category"), ("sig", "Significance"), ("outcome", "Outcome"), ("ev", "Evidence"), ("meth", "Method"))
    )

    def select(fid, label, options):
        """A multi-select: a button that opens a list of checkboxes. app.js fills in the counts."""
        opts = "".join(f'<label class="opt"><input type="checkbox" value="{esc(v)}"><span class="nm">{esc(t)}</span>'
                       f'<span class="c"></span></label>' for v, t in options)
        return (f'<div class="field multi" data-f="{fid}"><span class="lbl" id="{fid}-lbl">{label}</span>'
                f'<button type="button" id="f-{fid}" class="pick" aria-expanded="false" aria-controls="{fid}-opts" '
                f'aria-labelledby="{fid}-lbl {fid}-val"><span id="{fid}-val">All</span></button>'
                f'<div class="opts" id="{fid}-opts" role="group" aria-labelledby="{fid}-lbl" hidden>{opts}'
                f'<p class="opts-foot"><button type="button" class="link opts-clear">Clear</button>'
                f'<button type="button" class="link opts-done">Done</button></p></div></div>')

    regions = sorted({r for e in entries for r in e["regions"]})
    orgs = [o for o in tax["org_types"] if any(o in e["org_types"] for e in entries)]
    month_opts = '<option value="">Month</option>' + "".join(
        f'<option value="{m:02d}">{dt.date(2000, m, 1).strftime("%b")}</option>' for m in range(1, 13))

    def ends(key, label):
        return (f'<fieldset><legend>{label}</legend>'
                f'<div class="pair"><select id="{key}-m" aria-label="{label} month">{month_opts}</select>'
                f'<select id="{key}-y" aria-label="{label} year"><option value="">Year</option></select></div></fieldset>')

    main_filters = "".join([
        select("cat", "Category", [(c["id"], c["name"]) for c in tax["categories"]]),
        select("m", "Maturity", [(m["id"], m["name"]) for m in tax["maturity"]]),
        select("sig", "Significance", [(x["id"], x["name"]) for x in tax["significance"]]),
        select("outcome", "Outcome", [(o["id"], o["name"]) for o in tax["outcomes"]]),
        '<div class="field"><span class="lbl" id="dates-lbl">Dates</span>'
        '<button type="button" id="dates-btn" class="pick" aria-expanded="false" aria-controls="dates-panel" '
        'aria-labelledby="dates-lbl dates-val"><span id="dates-val">All dates</span></button></div>',
    ])
    more_filters = "".join([
        '<div class="field combo"><label for="f-project">Project</label><div class="combo-box">'
        '<input id="f-project" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" '
        'aria-controls="proj-list" autocomplete="off" spellcheck="false" placeholder="Type part of a project name">'
        '<button type="button" class="combo-x" id="proj-x" aria-label="Clear project" hidden>&times;</button>'
        '<ul id="proj-list" class="combo-list" role="listbox" aria-label="Matching projects" hidden></ul></div></div>',
        select("ev", "Evidence", [(x["id"], x["name"]) for x in tax["evidence"]]),
        select("region", "Region", [(r, r) for r in regions]),
        select("org", "Organization type", [(o, o[0].upper() + o[1:]) for o in orgs]),
        select("meth", "Method", [(m["id"], m["name"]) for m in tax["methods"]]),
    ])
    later = later_map(entries)
    first = "".join(card(e, tax, projects, "", later.get(e["id"], ())) for e in entries[:FIRST_PAGE])
    n = len(entries)
    n_proj = len({e["project"] for e in entries})
    setbacks = sum(1 for e in entries if e["outcome"] == "setback")
    newest = nice_date(entries[0]["date"]) if entries else "none yet"
    body = f"""<main id="main">
<section class="hero band">
  <h1>What AI is making better, with the evidence</h1>
  <p class="lede">{esc(site['tagline'])} Setbacks are recorded too.</p>
  <div class="views lineby" id="lineby" hidden><span class="lbl" id="lineby-lbl">The line shows</span><div class="presets" role="group" aria-labelledby="lineby-lbl">{line_chips}</div></div>
  <div class="line" id="line" role="group" aria-label="Filter by maturity" style="--cols:4">
    <span class="bend" aria-hidden="true"></span>
    {stops}
  </div>
  <p class="note"><span id="hero-note">{n:,} result{'' if n == 1 else 's'} from {n_proj:,} project{'' if n_proj == 1 else 's'} so far, newest from {newest}{f', including {setbacks:,} setback' + ('' if setbacks == 1 else 's') if setbacks else ''}.</span> <span id="line-note">Pick one or more stops on the line to see only results at those stages.</span></p>
</section>
<section class="tools band" id="tools" aria-label="Filters">
  <div class="chart-wrap">
    <h2 class="chart-title">Results by month</h2>
    <svg id="chart" role="img" aria-label="Results by month" aria-describedby="chart-sum" height="150"></svg>
    <p class="vh" id="chart-sum"></p>
    <p class="chart-key"><span class="ki"><span class="k up"></span>Advances on top</span><span class="ki"><span class="k mid"></span>Mixed results just above the line</span><span class="ki"><span class="k down"></span>Setbacks below the line</span></p>
    <p class="chart-hint" id="chart-hint">Drag across months to pick a date range, or tap one month. The Dates filter below does the same from a list.</p>
  </div>
  <div class="field search"><label for="q">Search</label><input id="q" type="search" placeholder="Search titles and summaries" autocomplete="off"></div>
  <p class="ftoggle-row" id="ftoggle-row" hidden><button type="button" class="btn ftoggle" id="ftoggle" aria-expanded="true" aria-controls="fbody">Filters</button></p>
  <div class="fbody" id="fbody">
  <div class="row" id="main-filters">{main_filters}</div>
  <div class="panel" id="dates-panel" hidden>
    <div class="presets" id="presets" role="group" aria-label="Quick date ranges"></div>
    <div class="custom">{ends("from", "From")}{ends("to", "To")}<button type="button" class="link" id="dates-done">Done</button></div>
  </div>
  <p class="more-row"><button type="button" class="more-toggle" id="more-toggle" aria-expanded="false" aria-controls="more-filters">More filters</button></p>
  <div class="row" id="more-filters" hidden>{more_filters}</div>
  </div>
  <div class="active" id="active" role="group" aria-label="Active filters"></div>
  <div class="views" id="views" hidden><span class="lbl" id="views-lbl">Show</span><div class="presets" role="group" aria-labelledby="views-lbl"><button type="button" class="chip" data-view="" aria-pressed="true">Every result</button><button type="button" class="chip" data-view="projects" aria-pressed="false">One per project</button></div></div>
  <p class="status"><span id="count" aria-live="polite" tabindex="-1">Showing the latest {min(n, FIRST_PAGE)} of {n:,} results</span> <button type="button" id="clear" class="link" hidden>Clear all filters</button></p>
</section>
<section class="feed band" aria-label="Results">
  <div class="pnote" id="pnote" hidden></div>
  <ol class="list" id="list">{first}</ol>
  <p class="empty" id="empty" hidden>No results match these filters. <button type="button" class="link" id="clear2">Clear all filters</button></p>
  <p class="more-wrap"><button type="button" id="more" class="btn" hidden>Show more results</button></p>
</section>
</main>"""
    return page(site, site["name"], body, root="", scripts='<script src="static/app.js"></script>')


def build_entry_page(site, tax, e, entries, projects):
    root = "../"
    proj = projects[e["project"]]
    sig = by_id(tax["significance"])[e["significance"]]
    same = [x for x in entries if x["project"] == e["project"]]
    extra = ""
    if e.get("updates"):
        u = by_id(entries)[e["updates"]]
        extra += f'<dt>Follows</dt><dd><a href="{root}entry/{esc(u["id"])}.html">{esc(u["title"])}</a> ({nice_date(u["date"])})</dd>'
    for x in later_map(entries).get(e["id"], []):
        extra += f'<dt>Later</dt><dd><a href="{root}entry/{esc(x["id"])}.html">{esc(x["title"])}</a> ({nice_date(x["date"])})</dd>'
    if e.get("corrections"):
        notes = "".join(f"<li>{nice_date(c['date'])}: {esc(c['note'])}</li>" for c in e["corrections"])
        extra += f"<dt>Corrections</dt><dd><ul>{notes}</ul></dd>"
    srcs = "".join(
        f'<li><a href="{esc(s["url"])}" rel="noopener">{esc(s["title"])}</a> <span class="kind">{"primary source" if s["kind"] == "primary" else "independent"}</span></li>'
        for s in e["sources"])
    status = ""
    if proj["status"] != "active":
        st = by_id(tax["project_statuses"])[proj["status"]]
        status = f' {esc(st["name"])} {nice_date(proj["status_date"])}: {esc(proj["status_note"])}'
    orgs = " ".join(flink(root, "org", o, esc(o[0].upper() + o[1:])) for o in e["org_types"])
    method_dd = ""
    if e.get("method"):
        mm = by_id(tax["methods"])[e["method"]]
        method_dd = f'<dt>Method</dt><dd>{flink(root, "meth", mm["id"], esc(mm["name"]))}: {esc(mm["meaning"][0].lower() + mm["meaning"][1:])}.</dd>'
    cat = by_id(tax["categories"])[e["category"]]
    body = f"""<main id="main" class="band single">
<p class="back"><a href="{root}index.html">All results</a></p>
<article class="entry o-{esc(e['outcome'])}">
<p class="meta">{flink(root, "cat", cat["id"], esc(cat["name"]), "cat")}{flink(root, "project", proj["id"], esc(proj["name"]), "proj")}<time datetime="{esc(e['date'])}">{nice_date(e['date'])}</time></p>
<h1>{esc(e['title'])}</h1>
{rating_row(e, tax, root)}
<p class="short">{esc(e['in_short'])}</p>
<dl class="facts"><dt>Impact</dt><dd>{esc(e['impact'])}</dd><dt>Caveats</dt><dd>{esc(e['caveats'])}</dd></dl>
<dl class="more">
<dt>In detail</dt><dd>{esc(e['in_detail'])}</dd>
<dt>Who</dt><dd>{esc(e['who'])} <span class="tags">{orgs}</span></dd>
<dt>Why {esc(sig['name'].lower())}</dt><dd>{esc(e['significance_reason'])}.</dd>
{method_dd}
<dt>Where</dt><dd>{" ".join(flink(root, "region", r, esc(r)) for r in e["regions"])}</dd>
<dt>Project</dt><dd>{esc(proj['description'])}{status} <a href="{root}index.html?project={quote(proj['id'])}">All {len(same)} result{"s" if len(same) != 1 else ""} for {esc(proj['name'])}</a></dd>
{extra}
<dt>Sources</dt><dd><ul class="src">{srcs}</ul></dd>
</dl>
</article>
</main>"""
    return page(site, f'{e["title"]} | {site["name"]}', body, root=root, description=e["in_short"])


def build_about(site, tax):
    def table(key, head):
        rows = "".join(f'<tr><td>{esc(x["name"])}</td><td>{esc(x["meaning"])}</td></tr>' for x in tax[key])
        return f'<div class="scroll"><table class="key"><thead><tr><th>{head}</th><th>Meaning</th></tr></thead><tbody>{rows}</tbody></table></div>'

    cats = "".join(f'<tr><td>{esc(c["name"])}</td><td>{esc(c["covers"])}</td></tr>' for c in tax["categories"])
    repo = site.get("repo_url")
    report = (f' Report a mistake by opening an issue at <a href="{esc(repo)}/issues">the project repository</a>.' if repo else "")
    body = f"""<main id="main" class="band prose">
<h1>How it works</h1>
<p class="lede">Every entry is a real-world result from January 2020 onward: a deployment, a trial, a study or an approval with a measured outcome. Each one says what happened, who did it, what changed, and how far to trust it.</p>

<h2>What gets included</h2>
<p>The site casts a wide net. Every entry is something publicly reported, in the news, a paper, a preprint, a blog or an organization's own page, where AI produced a concrete result in one of the categories below, with a source you can check. There is no bar for prestige or strength of evidence: weak evidence shows in the ratings, not as a missing entry. Early work is included on purpose, from lab results to open models and previews, so you can follow a project from its first result. Funding rounds, partnerships, announcements and launches with no reported result, items with only projections, predictions, opinion pieces and market reports are left out. The people a tool is for are the best judges of whether it works, so their own tests and reports count as evidence. When AI is one part of a larger program, the entry credits the program and says so. Past results from 2020 onward meet the same bar.</p>

<h2>Setbacks are part of the record</h2>
<p>When an AI tool, or a kind of tool people use or are urged to use, fails a trial, is withdrawn, or turns out to cause harm, it gets an entry marked as a setback. Filter by project to see its whole history, from first result to today, with its current status.</p>
<p>Every entry also lists caveats, the limits of what was shown. A caveat is not a failure. A result is marked mixed only when something that was measured did not improve.</p>
{table('outcomes', 'Outcome')}

<h2>How each entry is rated</h2>
<p>The three ratings are independent, and each answers one question. Maturity: how far has this got into real life? Significance: how big is the change, compared with what the same people had before? Evidence: who checked it? A lab result can be a major change; a nationwide rollout can be a minor one.</p>
<p>Significance says how much better things are for the people or place affected, compared with what they had before:</p>
<ul><li><strong>Major: transformative.</strong> People or the planet can do something they could not do before, or are several times better off on health, safety, learning, livelihoods or the environment.</li>
<li><strong>Moderate: meaningful.</strong> A clear improvement on what they had. Savings of time or cost alone reach it only when large, a third or less of what it took before.</li>
<li><strong>Minor: marginal.</strong> A small gain, a modest saving, a confirmation of a result already on the site, or a figure with nothing to compare it to.</li></ul>
<p>It takes the reported figures at face value, so a large change still reads as major when only its makers have measured it. How far to trust the figures is what evidence and method say, right beside it.</p>
<p>Each result is dated to when it first became public, often as a preprint. When its status changes later, for example when it passes peer review, moves into real use or is withdrawn, the change gets its own entry linked to the first. Each entry is rated as things stood on its date.</p>
{table('maturity', 'Maturity')}
{table('significance', 'Significance')}
{table('evidence', 'Evidence')}
<p>Each entry also notes its method: how the result was compared. The same five steps apply in every field and every country, whatever each field calls its studies.</p>
{table('methods', 'Method')}

<h2>Categories</h2>
<p>Each entry gets one category, chosen by where the benefit lands.</p>
<div class="scroll"><table class="key"><thead><tr><th>Category</th><th>Covers</th></tr></thead><tbody>{cats}</tbody></table></div>

<h2>How entries are made</h2>
<p>Each night, Claude, an AI model from Anthropic, searches for new results across these categories. It opens the original sources, keeps only results with a reported outcome, and checks every number against a linked page. A separate run works back through past results to 2020, one year and category at a time. Figures reported only by the organization behind a project are rated self-reported.</p>

<h2 id="corrections">Corrections</h2>
<p>Published entries are never quietly changed. When a number or rating is wrong, the entry is fixed and a dated correction note is added to it.{report}</p>

<h2>Follow along</h2>
<p><a href="follow.html">Follow new results</a> with any feed reader; the feed carries new results only. Download <a href="entries.json">all entries as JSON</a>, or browse the <a href="archive.html">archive</a> by month.</p>
</main>"""
    return page(site, f'How it works | {site["name"]}', body, root="")


def build_archive(site, tax, entries, projects):
    groups = {}
    for e in entries:
        groups.setdefault(e["date"][:7], []).append(e)
    parts = []
    for mo in sorted(groups, reverse=True):
        label = dt.date.fromisoformat(mo + "-01").strftime("%B %Y")
        outs = by_id(tax["outcomes"])

        def tag(e):
            return "" if e["outcome"] == "advance" else f' <span class="out-tag out-{esc(e["outcome"])}">{esc(outs[e["outcome"]]["name"])}</span>'
        lis = "".join(f'<li><a href="entry/{esc(e["id"])}.html">{esc(e["title"])}</a>{tag(e)}</li>' for e in groups[mo])
        parts.append(f'<h2 id="m-{mo}">{label}</h2><ul class="arch">{lis}</ul>')
    body = f'<main id="main" class="band prose"><h1>Archive</h1><p class="lede">All {len(entries):,} results by month, newest first.</p>{"".join(parts)}</main>'
    return page(site, f'Archive | {site["name"]}', body, root="")


def build_feed(site, tax, entries):
    base = site["base_url"].rstrip("/")
    cats = by_id(tax["categories"])
    fresh = [e for e in entries if (parse_date(e["added"]) - parse_date(e["date"])).days <= RSS_FRESH_DAYS]
    items = []
    for e in sorted(fresh, key=lambda x: (x["added"], x["date"]), reverse=True)[:50]:
        added = dt.datetime.combine(parse_date(e["added"]), dt.time(9, 0), tzinfo=dt.timezone.utc)
        m = by_id(tax["maturity"])[e["maturity"]]["name"]
        s = by_id(tax["significance"])[e["significance"]]["name"]
        ev = by_id(tax["evidence"])[e["evidence"]]["name"]
        o = by_id(tax["outcomes"])[e["outcome"]]["name"]
        desc = (f"<p>{esc(e['in_short'])}</p><p><strong>Impact:</strong> {esc(e['impact'])}</p>"
                f"<p><strong>Caveats:</strong> {esc(e['caveats'])}</p>"
                f"<p>Outcome: {o}. Maturity: {m}. Significance: {s}. Evidence: {ev}."
                + (f" Method: {by_id(tax['methods'])[e['method']]['name']}." if e.get("method") else "") + "</p>")
        url = f"{base}/entry/{e['id']}.html"
        title = e["title"] if e["outcome"] == "advance" else f"{o}: {e['title']}"
        items.append(
            "<item>"
            f"<title>{esc(title)}</title><link>{esc(url)}</link>"
            f'<guid isPermaLink="true">{esc(url)}</guid>'
            f"<pubDate>{format_datetime(added)}</pubDate>"
            f"<category>{esc(cats[e['category']]['name'])}</category>"
            f"<description>{esc(desc)}</description>"
            "</item>")
    now = format_datetime(dt.datetime.now(dt.timezone.utc))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
            f"<title>{esc(site['name'])}</title><link>{esc(base)}/</link>"
            f"<description>{esc(site['tagline'])}</description><language>{esc(site.get('language', 'en'))}</language>"
            f'<atom:link href="{esc(base)}/feed.xml" rel="self" type="application/rss+xml"/>'
            f"<lastBuildDate>{now}</lastBuildDate>{''.join(items)}</channel></rss>\n")


def build_follow(site):
    feed = site["base_url"].rstrip("/") + "/feed.xml"
    body = f"""<main id="main" class="band prose">
<h1>Follow new results</h1>
<p class="lede">Get each new result as it is added, without checking the site.</p>

<h2>With a feed reader</h2>
<p>This site publishes an RSS feed: a web address that feed reader apps check for new posts. A reader gathers the sites you follow into one list, like an inbox, with no account on each site and nothing deciding what you see.</p>
<ol class="steps">
<li>Pick a feed reader. Many are free, such as Feedly or Inoreader on the web, NetNewsWire on Apple devices, or Thunderbird on a computer.</li>
<li>Copy the feed address:
<div class="copy"><input id="feed-url" type="text" readonly value="{esc(feed)}" aria-label="Feed address"><button type="button" class="btn" id="copy-feed">Copy address</button></div>
<p class="copied" id="copied" aria-live="polite"></p></li>
<li>Paste it into the reader where it asks for a site or feed to follow.</li>
</ol>
<p>The feed carries each new result once, when it is added. Past results added from our work back to 2020 are left out, so subscribing will not flood your reader.</p>
<p>Opening the feed address in a browser shows raw code. That is normal: it is written for reader apps, not for reading directly.</p>

<h2>Other ways in</h2>
<p>Browse every result by month in the <a href="archive.html">archive</a>, or download <a href="entries.json">all entries as JSON</a> for your own analysis.</p>
</main>"""
    script = """<script>
{
  const input = document.getElementById('feed-url');
  const note = document.getElementById('copied');
  document.getElementById('copy-feed').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(input.value); note.textContent = 'Copied.'; }
    catch (e) { input.select(); note.textContent = 'Press Ctrl+C or Command+C to copy.'; }
  });
}
</script>"""
    return page(site, f'Follow new results | {site["name"]}', body, root="", scripts=script)


def build_404(site):
    body = '<main id="main" class="band prose"><h1>Page not found</h1><p>This page does not exist. <a href="/index.html">Go to all results</a>.</p></main>'
    return page(site, f'Not found | {site["name"]}', body, root="/")


# ---------------------------------------------------------------- data files for the browser

SLIM = ["id", "date", "title", "project", "category", "regions", "org_types", "maturity",
        "significance", "evidence", "method", "outcome", "in_short", "impact", "caveats"]


def write_data(out, tax, entries, projects):
    d = out / "data"
    d.mkdir()
    years = {}
    for e in entries:
        row = {k: e[k] for k in SLIM if k in e}
        row["n_src"] = len(e["sources"])
        if e.get("updates"):
            row["updates"] = e["updates"]
        years.setdefault(e["date"][:4], []).append(row)
    files = []
    for y in sorted(years, reverse=True):
        name = f"{y}.json"
        (d / name).write_text(json.dumps(years[y], ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        files.append({"year": y, "file": name, "count": len(years[y])})
    (d / "manifest.json").write_text(json.dumps({"total": len(entries), "files": files}, separators=(",", ":")), encoding="utf-8")
    keep = ("categories", "maturity", "significance", "evidence", "methods", "outcomes", "project_statuses")
    (d / "taxonomy.json").write_text(json.dumps({k: tax[k] for k in keep}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (d / "projects.json").write_text(json.dumps(projects, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


# ---------------------------------------------------------------- main

def load_dir(path):
    out = []
    for p in sorted(path.glob("*.json")):
        try:
            out.append((p, load_json(p)))
        except json.JSONDecodeError as ex:
            print(f"{p.name}: invalid JSON ({ex})", file=sys.stderr)
            sys.exit(1)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="validate only")
    ap.add_argument("--out", default="_site")
    ap.add_argument("--entries", default=str(DATA / "entries"))
    ap.add_argument("--projects", default=str(DATA / "projects"))
    args = ap.parse_args()

    site = load_json(DATA / "site.json")
    tax = load_json(DATA / "taxonomy.json")
    raw = load_dir(Path(args.entries))
    rawp = load_dir(Path(args.projects))

    errors = validate_projects(rawp, tax) + validate(raw, rawp, tax)
    if errors:
        print("Validation failed:", file=sys.stderr)
        for err in errors:
            print("  - " + err, file=sys.stderr)
        sys.exit(1)
    entries = sorted((e for _, e in raw), key=lambda e: (e["date"], e["added"], e["id"]), reverse=True)
    projects = {p["id"]: p for _, p in rawp}
    print(f"{len(entries)} entries and {len(projects)} projects valid.")
    if args.check:
        return

    out = Path(args.out)
    if not out.is_absolute():
        out = ROOT / out
    if out.exists():
        shutil.rmtree(out)
    (out / "entry").mkdir(parents=True)
    shutil.copytree(STATIC, out / "static")

    (out / "index.html").write_text(build_index(site, tax, entries, projects), encoding="utf-8")
    (out / "about.html").write_text(build_about(site, tax), encoding="utf-8")
    (out / "archive.html").write_text(build_archive(site, tax, entries, projects), encoding="utf-8")
    (out / "404.html").write_text(build_404(site), encoding="utf-8")
    (out / "follow.html").write_text(build_follow(site), encoding="utf-8")
    shutil.copy(STATIC / "favicon.ico", out / "favicon.ico")
    for e in entries:
        (out / "entry" / f"{e['id']}.html").write_text(build_entry_page(site, tax, e, entries, projects), encoding="utf-8")
    (out / "feed.xml").write_text(build_feed(site, tax, entries), encoding="utf-8")
    (out / "entries.json").write_text(json.dumps(entries, ensure_ascii=False, indent=1), encoding="utf-8")
    write_data(out, tax, entries, projects)
    if site.get("domain"):
        (out / "CNAME").write_text(site["domain"].strip() + "\n", encoding="utf-8")
    (out / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Built {len(entries)} entry pages into {out}")


if __name__ == "__main__":
    main()
