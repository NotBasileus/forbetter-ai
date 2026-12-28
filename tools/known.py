#!/usr/bin/env python3
"""Say which results the site already knows, so no run judges or logs one twice.

Usage:
  python3 tools/known.py URL [URL ...]      check addresses (or one per line on stdin, with -)
  python3 tools/known.py --find WORDS       list entries, projects, leads and logged items
                                            that contain all the words, in any order
  python3 tools/known.py --leads N          print the next N waiting leads, then up to N blocked
                                            leads that are due, in the order CLAUDE.md gives

An address is looked up in the sources of every entry, in data/leads.json and in every
search log. One line per address:
  new      never seen
  entry    a source of a published entry
  lead     saved in data/leads.json
  skipped  left out on an earlier night, with the reason logged then
  shared   the page carries several results, so look for yours among those listed
Standard library only.
"""
import argparse
import datetime as dt
import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
TRACKING = re.compile(r"^(utm_.*|fbclid|gclid|mc_[a-z]+|cmpid|ref|ref_src|source|smid|amp)$", re.I)
REPEAT = re.compile(r"\((older item |as on |considered )?(already|logged|previously|earlier|\d{4})", re.I)
SHOWN = 12
RETRY_DAYS = 7


def norm(url):
    """The same page under one address: no scheme, www, tracking tags, fragment or final slash."""
    u = urlsplit(url.strip() if "://" in url else "https://" + url.strip())
    host = re.sub(r"^(www|m|amp)\.", "", (u.hostname or "").lower())
    path = re.sub(r"/+$", "", u.path)
    if host == "arxiv.org":
        path = re.sub(r"^/(abs|pdf|html)/(.+?)(v\d+)?(\.pdf)?$", r"/abs/\2", path)
    query = urlencode(sorted((k, v) for k, v in parse_qsl(u.query, keep_blank_values=True) if not TRACKING.match(k)))
    return host + path + ("?" + query if query else "")


def fold(text):
    text = unicodedata.normalize("NFKD", text or "")
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def records():
    """Every known result as (kind, label, detail, urls), search logs oldest first."""
    titles = {}
    for p in sorted((DATA / "entries").glob("*.json")):
        e = load(p)
        titles[e["id"]] = e["title"]
        yield "entry", e["id"], e["title"], [s["url"] for s in e["sources"]]
    for x in load(DATA / "leads.json"):
        yield "lead", f"{x['kind']}, {x['date'] or 'no date'}", x["title"], [x["url"]]
    for p in sorted((DATA / "search_log").glob("*.json")) + sorted((DATA / "search_log" / "backfill").glob("*.json")):
        for x in load(p).get("items", []):
            if not x.get("url"):
                continue
            if x["outcome"] in ("entry", "on-site") and x.get("entry_id") in titles:
                yield "entry", x["entry_id"], titles[x["entry_id"]], [x["url"]]
            elif x["outcome"] == "skipped":
                yield "skipped", p.stem, f"{x['title']} ({x.get('reason', 'no reason logged')})", [x["url"]]


def check(urls):
    index = {}
    for kind, label, detail, links in records():
        for u in {norm(u) for u in links}:
            index.setdefault(u, {})[(kind, fold(detail.split(" (")[0]) if kind == "skipped" else label + detail)] = (kind, label, detail)
    for url in urls:
        hits = list(index.get(norm(url), {}).values())
        live = [h for h in hits if h[0] != "skipped"]
        # An old skip matters only if nothing came of the page since. Show its reason, not a repeat of it.
        hits = live or [h for h in hits if not REPEAT.search(h[2])][-1:] or hits[-1:]
        if not hits:
            print(f"new      {url}")
        elif len(hits) == 1:
            print(f"{hits[0][0]:<8} {url}  {hits[0][1]}: {hits[0][2]}")
        else:
            print(f"shared   {url}  {len(hits)} results:")
            for h in hits[:SHOWN]:
                print(f"           {h[0]} {h[1]}: {h[2]}")
            if len(hits) > SHOWN:
                print(f"           and {len(hits) - SHOWN} more; use --find")


def find(words):
    terms = fold(words).split()
    rows = []
    for p in sorted((DATA / "projects").glob("*.json")):
        x = load(p)
        rows.append(("project", x["id"], f"{x['name']}: {x['description']}"))
    rows += [(k, label, detail) for k, label, detail, _ in records()]
    hits = list(dict.fromkeys(r for r in rows if all(t in fold(" ".join(r[1:])) for t in terms)))
    order = ["project", "entry", "lead", "skipped"]
    hits.sort(key=lambda r: order.index(r[0]))
    for r in hits[:40]:
        print(f"{r[0]:<8} {r[1]}: {r[2]}")
    if len(hits) > 40:
        print(f"and {len(hits) - 40} more; add a word")
    if not hits:
        print("nothing found")


def next_leads(n):
    """Most recent first; a month or a year counts as its first day, and no date comes last."""
    def first_day(x):
        d = x["date"] or "0000"
        return d + "-01-01"[len(d) - 4:] if len(d) < 10 else d

    leads = sorted(load(DATA / "leads.json"), key=first_day, reverse=True)
    due_by = (dt.date.today() - dt.timedelta(days=RETRY_DAYS)).isoformat()
    waiting = [x for x in leads if x["kind"] == "waiting"]
    due = [x for x in leads if x["kind"] == "blocked" and (x["last_tried"] or "") <= due_by]
    print(f"{len(waiting)} waiting, {len(due)} blocked and due")
    for x in waiting[:n] + due[:n]:
        print(json.dumps(x, ensure_ascii=False))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("urls", nargs="*", help="addresses to check, or - to read them from stdin")
    ap.add_argument("--find", metavar="WORDS", help="words to look for in titles, projects and reasons")
    ap.add_argument("--leads", metavar="N", type=int, help="print the next N leads of each kind")
    args = ap.parse_args()
    if args.leads:
        next_leads(args.leads)
        return
    if args.find:
        find(args.find)
        return
    urls = [x.strip() for x in sys.stdin if x.strip()] if args.urls == ["-"] else args.urls
    if not urls:
        ap.error("give at least one address, --find WORDS or --leads N")
    check(urls)


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:  # output cut short, e.g. piped into head
        sys.exit(0)
