#!/usr/bin/env python3
"""Validate entries and build the For Better AI static site.

Usage:
  python3 build.py           validate, then build into _site/
  python3 build.py --check   validate only (exit 1 on any problem)
  python3 build.py --out DIR build into DIR instead of _site/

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

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
ENTRIES_DIR = DATA / "entries"
STATIC = ROOT / "static"

REQUIRED = [
    "id", "date", "added", "title", "project", "category", "regions", "org_types",
    "maturity", "significance", "significance_reason", "evidence", "who",
    "in_short", "impact", "caveats", "in_detail", "sources",
]
TEXT_LIMITS = {"title": 90, "significance_reason": 90, "in_short": 400, "impact": 500, "caveats": 450, "in_detail": 900, "who": 300}
ID_RE = re.compile(r"^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$")
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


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


# ---------------------------------------------------------------- validation

def validate(entries, tax):
    errors = []
    cats = {c["id"] for c in tax["categories"]}
    mats = {m["id"] for m in tax["maturity"]}
    sigs = {s["id"] for s in tax["significance"]}
    evs = {e["id"] for e in tax["evidence"]}
    orgs = set(tax["org_types"])
    ids = {}
    today = dt.date.today()

    for path, e in entries:
        where = path.name
        for k in REQUIRED:
            if k not in e or e[k] in ("", None, []):
                errors.append(f"{where}: missing '{k}'")
        eid = e.get("id", "")
        if eid != path.stem:
            errors.append(f"{where}: id '{eid}' must match the file name")
        if not ID_RE.match(eid or ""):
            errors.append(f"{where}: id must look like YYYY-MM-DD-short-slug")
        if eid in ids:
            errors.append(f"{where}: duplicate id (also in {ids[eid]})")
        ids[eid] = where
        for k in ("date", "added"):
            v = e.get(k, "")
            if not DATE_RE.match(str(v)):
                errors.append(f"{where}: '{k}' must be YYYY-MM-DD")
                continue
            try:
                d = parse_date(v)
                if d > today + dt.timedelta(days=1):
                    errors.append(f"{where}: '{k}' is in the future")
            except ValueError:
                errors.append(f"{where}: '{k}' is not a real date")
        if DATE_RE.match(str(e.get("date", ""))) and eid[:10] != e.get("date"):
            errors.append(f"{where}: id must start with the entry's date")
        if not SLUG_RE.match(str(e.get("project", ""))):
            errors.append(f"{where}: 'project' must be a lowercase slug")
        if e.get("category") not in cats:
            errors.append(f"{where}: unknown category '{e.get('category')}'")
        if e.get("maturity") not in mats:
            errors.append(f"{where}: unknown maturity '{e.get('maturity')}'")
        if e.get("significance") not in sigs:
            errors.append(f"{where}: unknown significance '{e.get('significance')}'")
        if e.get("evidence") not in evs:
            errors.append(f"{where}: unknown evidence '{e.get('evidence')}'")
        for o in e.get("org_types", []):
            if o not in orgs:
                errors.append(f"{where}: unknown org_type '{o}'")
        if not isinstance(e.get("regions", []), list):
            errors.append(f"{where}: 'regions' must be a list")
        for k, limit in TEXT_LIMITS.items():
            if len(str(e.get(k, ""))) > limit:
                errors.append(f"{where}: '{k}' is longer than {limit} characters")
        srcs = e.get("sources", [])
        if not isinstance(srcs, list) or not srcs:
            errors.append(f"{where}: needs at least one source")
        else:
            for i, s in enumerate(srcs):
                if not str(s.get("url", "")).startswith(("https://", "http://")):
                    errors.append(f"{where}: source {i + 1} needs an http(s) url")
                if not s.get("title"):
                    errors.append(f"{where}: source {i + 1} needs a title")
                if s.get("kind") not in ("primary", "independent"):
                    errors.append(f"{where}: source {i + 1} kind must be 'primary' or 'independent'")
        for c in e.get("corrections", []) or []:
            if not DATE_RE.match(str(c.get("date", ""))) or not c.get("note"):
                errors.append(f"{where}: each correction needs a date and a note")

    for path, e in entries:
        up = e.get("updates")
        if up and up not in ids:
            errors.append(f"{path.name}: 'updates' points to unknown id '{up}'")
    return errors


# ---------------------------------------------------------------- rendering

def page(site, title, body, root="", description=None, scripts=""):
    desc = esc(description or site["tagline"])
    return f"""<!DOCTYPE html>
<html lang="{esc(site.get('language', 'en'))}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="claude:search" content="A public feed of real-world results from AI that helps people and the planet. Each result is rated for maturity, significance and strength of evidence, with links to its sources. Filter by category, stage or evidence, or follow by RSS.">
<meta name="description" content="{desc}">
<link rel="alternate" type="application/rss+xml" title="{esc(site['name'])}" href="{root}feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{root}static/style.css">
</head>
<body>
<header class="top band">
  <a class="mark" href="{root}index.html"><span class="roundel" aria-hidden="true"></span>{esc(site['name'])}</a>
  <nav aria-label="Site">
    <a href="{root}index.html">Results</a>
    <a href="{root}about.html">How it works</a>
    <a href="{root}feed.xml">RSS</a>
  </nav>
</header>
{body}
<footer class="foot band">
  <p><strong>{esc(site['name'])}</strong> records measurable good done with AI, with honest ratings and links to every source.</p>
  <p>Entries are researched and written by Claude, an AI model from Anthropic, which checks each number against the linked source. <a href="{root}about.html#corrections">How to report a mistake</a>.</p>
  <p><a href="{root}feed.xml">RSS feed</a> <a href="{root}entries.json">All entries as JSON</a></p>
</footer>
{scripts}
</body>
</html>
"""


def lookup(tax, key):
    return {x["id"]: x for x in tax[key]}


def rating_row(e, tax):
    mats = tax["maturity"]
    idx = [m["id"] for m in mats].index(e["maturity"])
    pips = "".join(f'<i class="{"on" if i <= idx else ""}"></i>' for i in range(len(mats)))
    m = mats[idx]
    s = lookup(tax, "significance")[e["significance"]]
    ev_list = tax["evidence"]
    ev_idx = [x["id"] for x in ev_list].index(e["evidence"])
    ev = ev_list[ev_idx]
    bars = "".join(f'<i class="{"on" if i < len(ev_list) - ev_idx else ""}"></i>' for i in range(len(ev_list)))
    return (
        f'<div class="rate">'
        f'<span class="mat" title="Maturity: {esc(m["meaning"])}"><span class="pips" aria-hidden="true">{pips}</span>{esc(m["name"])}</span>'
        f'<span class="sig sig-{esc(s["id"])}" title="Significance: {esc(s["meaning"])}">{esc(s["name"])} significance</span>'
        f'<span class="ev" title="Evidence: {esc(ev["meaning"])}"><span class="bars" aria-hidden="true">{bars}</span>{esc(ev["name"])}</span>'
        f'</div>'
    )


def sources_list(e):
    items = []
    for s in e["sources"]:
        kind = "primary source" if s["kind"] == "primary" else "independent"
        items.append(f'<li><a href="{esc(s["url"])}" rel="noopener">{esc(s["title"])}</a> <span class="kind">{kind}</span></li>')
    return '<ul class="src">' + "".join(items) + "</ul>"


def detail_block(e, tax, by_id, root):
    sig = lookup(tax, "significance")[e["significance"]]
    extra = ""
    if e.get("updates") and e["updates"] in by_id:
        u = by_id[e["updates"]]
        extra += f'<dt>Follows</dt><dd><a href="{root}entry/{esc(u["id"])}.html">{esc(u["title"])}</a> ({nice_date(u["date"])})</dd>'
    if e.get("corrections"):
        notes = "".join(f"<li>{nice_date(c['date'])}: {esc(c['note'])}</li>" for c in e["corrections"])
        extra += f"<dt>Corrections</dt><dd><ul>{notes}</ul></dd>"
    return (
        f'<dl class="more">'
        f'<dt>In detail</dt><dd>{esc(e["in_detail"])}</dd>'
        f'<dt>Who</dt><dd>{esc(e["who"])}</dd>'
        f'<dt>Why {esc(sig["name"].lower())}</dt><dd>{esc(e["significance_reason"])}.</dd>'
        f'<dt>Where</dt><dd>{esc(", ".join(e["regions"]))}</dd>'
        f'{extra}'
        f'<dt>Sources</dt><dd>{sources_list(e)}</dd>'
        f'</dl>'
    )


def entry_article(e, tax, by_id, root, full=False, heading="h2"):
    cat = lookup(tax, "categories")[e["category"]]
    link = f'{root}entry/{esc(e["id"])}.html'
    title = esc(e["title"]) if full else f'<a href="{link}">{esc(e["title"])}</a>'
    more = detail_block(e, tax, by_id, root)
    more = more if full else f"<details><summary>More detail and sources</summary>{more}</details>"
    return (
        f'<article class="entry">'
        f'<p class="meta"><span class="cat">{esc(cat["name"])}</span> <time datetime="{esc(e["date"])}">{nice_date(e["date"])}</time></p>'
        f'<{heading}>{title}</{heading}>'
        f'{rating_row(e, tax)}'
        f'<p class="short">{esc(e["in_short"])}</p>'
        f'<dl class="facts"><dt>Impact</dt><dd>{esc(e["impact"])}</dd><dt>Caveats</dt><dd>{esc(e["caveats"])}</dd></dl>'
        f'{more}'
        f'</article>'
    )


def search_text(e, tax):
    cat = lookup(tax, "categories")[e["category"]]["name"]
    parts = [e["title"], e["who"], e["in_short"], e["impact"], cat, " ".join(e["regions"])]
    return " ".join(parts).lower()


def build_index(site, tax, entries, by_id):
    counts = {m["id"]: 0 for m in tax["maturity"]}
    cat_counts = {c["id"]: 0 for c in tax["categories"]}
    for e in entries:
        counts[e["maturity"]] += 1
        cat_counts[e["category"]] += 1

    stops = "".join(
        f'<button class="stop{" zero" if counts[m["id"]] == 0 else ""}" type="button" data-m="{esc(m["id"])}" aria-pressed="false" id="stop-{esc(m["id"])}">'
        f'<span class="dot" aria-hidden="true"></span><span class="n">{counts[m["id"]]}</span>'
        f'<span class="nm">{esc(m["name"])}</span><span class="mn">{esc(m["meaning"])}</span></button>'
        for m in tax["maturity"]
    )
    chips = [f'<button class="chip" type="button" data-cat="" aria-pressed="true" id="cat-all">All <span>{len(entries)}</span></button>']
    for c in tax["categories"]:
        if cat_counts[c["id"]]:
            chips.append(
                f'<button class="chip" type="button" data-cat="{esc(c["id"])}" aria-pressed="false" id="cat-{esc(c["id"])}">'
                f'{esc(c["name"])} <span>{cat_counts[c["id"]]}</span></button>'
            )
    sig_opts = "".join(f'<option value="{esc(s["id"])}">{esc(s["name"])}</option>' for s in tax["significance"])
    ev_opts = "".join(f'<option value="{esc(x["id"])}">{esc(x["name"])}</option>' for x in tax["evidence"])

    items = "".join(
        f'<li class="item" data-cat="{esc(e["category"])}" data-m="{esc(e["maturity"])}" data-sig="{esc(e["significance"])}" '
        f'data-ev="{esc(e["evidence"])}" data-text="{esc(search_text(e, tax))}">{entry_article(e, tax, by_id, "")}</li>'
        for e in entries
    )
    newest = nice_date(entries[0]["date"]) if entries else "none yet"
    n = len(entries)
    body = f"""<main id="main">
<section class="hero band">
  <h1>What AI is making better, with the evidence</h1>
  <p class="lede">{esc(site['tagline'])}</p>
  <div class="line" role="group" aria-label="Filter by how far along a result is">
    <span class="bend" aria-hidden="true"></span>
    {stops}
  </div>
  <p class="note">{n} result{'s' if n != 1 else ''} so far, newest from {newest}. Pick a stop on the line to see only results at that stage.</p>
</section>
<section class="tools band" aria-label="Filters">
  <div class="cats scroll" role="group" aria-label="Category">{''.join(chips)}</div>
  <div class="row">
    <label for="q">Search<input id="q" type="search" placeholder="Search results" autocomplete="off"></label>
    <label for="sig">Significance<select id="sig"><option value="">Any</option>{sig_opts}</select></label>
    <label for="ev">Evidence<select id="ev"><option value="">Any</option>{ev_opts}</select></label>
  </div>
  <p class="status"><span id="count" aria-live="polite">Showing all {n} results</span> <button type="button" id="clear" class="link" hidden>Clear filters</button></p>
</section>
<section class="feed band" aria-label="Results">
  <ol class="list">{items}</ol>
  <p class="empty" id="empty" hidden>No results match these filters. <button type="button" class="link" id="clear2">Clear filters</button></p>
</section>
</main>"""
    return page(site, site["name"], body, root="", scripts='<script src="static/app.js"></script>')


def build_entry_page(site, tax, e, entries, by_id):
    root = "../"
    related = [x for x in entries if x["project"] == e["project"] and x["id"] != e["id"]]
    rel = ""
    if related:
        lis = "".join(f'<li><a href="{root}entry/{esc(x["id"])}.html">{esc(x["title"])}</a> ({nice_date(x["date"])})</li>' for x in related)
        rel = f'<section class="related"><h2>More on this project</h2><ul>{lis}</ul></section>'
    body = f"""<main id="main" class="band single">
<p class="back"><a href="{root}index.html">All results</a></p>
{entry_article(e, tax, by_id, root, full=True, heading="h1")}
{rel}
</main>"""
    return page(site, f'{e["title"]} | {site["name"]}', body, root=root, description=e["in_short"])


def build_about(site, tax):
    def table(key, head):
        rows = "".join(f'<tr><td>{esc(x["name"])}</td><td>{esc(x["meaning"])}</td></tr>' for x in tax[key])
        return f'<table class="key"><thead><tr><th>{head}</th><th>Meaning</th></tr></thead><tbody>{rows}</tbody></table>'

    cats = "".join(f'<tr><td>{esc(c["name"])}</td><td>{esc(c["covers"])}</td></tr>' for c in tax["categories"])
    body = f"""<main id="main" class="band prose">
<h1>How it works</h1>
<p class="lede">Every entry is a real-world result: a deployment, a trial, a study or an approval with a measured outcome. Each one says what happened, who did it, what changed, and how far to trust it.</p>

<h2>What gets included</h2>
<p>An entry needs a reported outcome: a new deployment or expansion, a trial or study result, a regulatory approval, or an independent evaluation. Funding rounds, partnerships, launches without results, predictions and market reports are left out. When a project already listed has a new result, it gets a new entry linked to the earlier one, and that includes results that disappoint.</p>

<h2>How each entry is rated</h2>
<p>The three ratings are independent. A lab result can be a major step; a nationwide rollout can be a minor one. Significance assumes the reported result holds. Evidence says how far to trust it.</p>
<div class="scroll">{table('maturity', 'Maturity')}</div>
<div class="scroll">{table('significance', 'Significance')}</div>
<div class="scroll">{table('evidence', 'Evidence')}</div>

<h2>Categories</h2>
<p>Each entry gets one category, chosen by where the benefit lands.</p>
<div class="scroll"><table class="key"><thead><tr><th>Category</th><th>Covers</th></tr></thead><tbody>{cats}</tbody></table></div>

<h2>How entries are made</h2>
<p>Each night, Claude, an AI model from Anthropic, searches for new results across these categories. It opens the original sources, keeps only results with a reported outcome, and checks every number against a linked page. Summaries are written in plain words for general readers, with a more detailed note for professionals. Figures reported only by the organization behind a project are rated self-reported.</p>

<h2 id="corrections">Corrections</h2>
<p>Published entries are never quietly changed. When a number or rating is wrong, the entry is fixed and a dated correction note is added to it.{(' Report a mistake by opening an issue at <a href="' + esc(site['repo_url']) + '/issues">the project repository</a>.') if site.get('repo_url') else ''}</p>

<h2>Follow along</h2>
<p>Subscribe with any feed reader using the <a href="feed.xml">RSS feed</a>, or download <a href="entries.json">all entries as JSON</a>.</p>
</main>"""
    return page(site, f'How it works | {site["name"]}', body, root="")


def build_feed(site, tax, entries):
    base = site["base_url"].rstrip("/")
    cats = lookup(tax, "categories")
    items = []
    for e in sorted(entries, key=lambda x: (x["added"], x["date"]), reverse=True)[:50]:
        added = dt.datetime.combine(parse_date(e["added"]), dt.time(9, 0), tzinfo=dt.timezone.utc)
        m = lookup(tax, "maturity")[e["maturity"]]["name"]
        s = lookup(tax, "significance")[e["significance"]]["name"]
        ev = lookup(tax, "evidence")[e["evidence"]]["name"]
        desc = (f"<p>{esc(e['in_short'])}</p><p><strong>Impact:</strong> {esc(e['impact'])}</p>"
                f"<p><strong>Caveats:</strong> {esc(e['caveats'])}</p>"
                f"<p>Maturity: {m}. Significance: {s}. Evidence: {ev}.</p>")
        url = f"{base}/entry/{e['id']}.html"
        items.append(
            "<item>"
            f"<title>{esc(e['title'])}</title>"
            f"<link>{esc(url)}</link>"
            f'<guid isPermaLink="true">{esc(url)}</guid>'
            f"<pubDate>{format_datetime(added)}</pubDate>"
            f"<category>{esc(cats[e['category']]['name'])}</category>"
            f"<description>{esc(desc)}</description>"
            "</item>"
        )
    now = format_datetime(dt.datetime.now(dt.timezone.utc))
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
            f"<title>{esc(site['name'])}</title><link>{esc(base)}/</link>"
            f"<description>{esc(site['tagline'])}</description><language>{esc(site.get('language', 'en'))}</language>"
            f'<atom:link href="{esc(base)}/feed.xml" rel="self" type="application/rss+xml"/>'
            f"<lastBuildDate>{now}</lastBuildDate>{''.join(items)}</channel></rss>\n")


def build_404(site):
    body = '<main id="main" class="band prose"><h1>Page not found</h1><p>This page does not exist. <a href="/index.html">Go to all results</a>.</p></main>'
    return page(site, f'Not found | {site["name"]}', body, root="/")


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="validate only")
    ap.add_argument("--out", default="_site")
    args = ap.parse_args()

    site = load_json(DATA / "site.json")
    tax = load_json(DATA / "taxonomy.json")
    raw = []
    for p in sorted(ENTRIES_DIR.glob("*.json")):
        try:
            raw.append((p, load_json(p)))
        except json.JSONDecodeError as ex:
            print(f"{p.name}: invalid JSON ({ex})", file=sys.stderr)
            sys.exit(1)

    errors = validate(raw, tax)
    if errors:
        print("Validation failed:", file=sys.stderr)
        for err in errors:
            print("  - " + err, file=sys.stderr)
        sys.exit(1)
    entries = sorted((e for _, e in raw), key=lambda e: (e["date"], e["added"], e["id"]), reverse=True)
    print(f"{len(entries)} entries valid.")
    if args.check:
        return

    out = ROOT / args.out
    if out.exists():
        shutil.rmtree(out)
    (out / "entry").mkdir(parents=True)
    shutil.copytree(STATIC, out / "static")
    by_id = {e["id"]: e for e in entries}

    (out / "index.html").write_text(build_index(site, tax, entries, by_id), encoding="utf-8")
    (out / "about.html").write_text(build_about(site, tax), encoding="utf-8")
    (out / "404.html").write_text(build_404(site), encoding="utf-8")
    for e in entries:
        (out / "entry" / f"{e['id']}.html").write_text(build_entry_page(site, tax, e, entries, by_id), encoding="utf-8")
    (out / "feed.xml").write_text(build_feed(site, tax, entries), encoding="utf-8")
    (out / "entries.json").write_text(json.dumps(entries, ensure_ascii=False, indent=1), encoding="utf-8")
    if site.get("domain"):
        (out / "CNAME").write_text(site["domain"].strip() + "\n", encoding="utf-8")
    (out / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Built {len(entries)} entry pages into {out}")


if __name__ == "__main__":
    main()
