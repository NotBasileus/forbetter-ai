#!/usr/bin/env python3
"""Print tonight's searches from data/search.json.

Usage: python3 tools/search_plan.py [--date YYYY-MM-DD] [--json]

Every search has a stable id. The nightly run uses these ids in data/search_log/
so tools/search_stats.py can tell which searches find results. Standard library only.
"""
import argparse
import datetime as dt
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAN = ROOT / "data" / "search.json"


def fill(q, d):
    prev = (d.replace(day=1) - dt.timedelta(days=1))
    return (q.replace("{month}", d.strftime("%B"))
             .replace("{prev_month}", prev.strftime("%B"))
             .replace("{year}", str(d.year)))


# Sunday and Monday nights (date.weekday() 6 and 0) work leads only: little is
# published on weekends, and Tuesday's four-day window covers Saturday to Monday.
LEADS_NIGHTS = {6, 0}


def is_leads_night(d):
    return d.weekday() in LEADS_NIGHTS


def search_night_number(d):
    """Count of search nights up to d, so the rotations advance only on search nights.
    Ordinal 1 is a Monday, so Sundays have ordinal % 7 == 0 and Mondays % 7 == 1."""
    o = d.toordinal()
    return o - o // 7 - (o + 6) // 7


def tonight(plan, d):
    """Return the list of searches for date d: dicts with id, q, mode, sources, group.
    A leads night has none."""
    out = []
    if is_leads_night(d):
        return out, []
    n = search_night_number(d)
    for s in plan["every_night"]:
        out.append({"id": s["id"], "q": fill(s["q"], d), "mode": "standard", "sources": [], "group": "every night"})
    for cat, c in plan["categories"].items():
        for s in c["nightly"]:
            out.append({"id": s["id"], "q": fill(s["q"], d), "mode": "standard",
                        "sources": c["sources"] if s.get("sources") else [], "group": f"category: {cat}"})
    dd = plan["deep_dive"]
    rot = dd["rotation"]
    picks = [rot[(n * dd["per_night"] + i) % len(rot)] for i in range(dd["per_night"])]
    for cat in picks:
        c = plan["categories"][cat]
        for s in c["deep"]:
            out.append({"id": s["id"], "q": fill(s["q"], d), "mode": "extended", "sources": [],
                        "group": f"deep dive: {cat} (look back {dd['lookback_days']} days)"})
        out.append({"id": f"{cat}-deep-src", "q": fill("AI results {prev_month} {month} {year}", d), "mode": "extended",
                    "sources": c["sources"], "group": f"deep dive: {cat} (look back {dd['lookback_days']} days)"})
    langs = plan["languages"]
    lrot = langs["rotation"]
    for i in range(langs["per_night"]):
        lang = lrot[(n * langs["per_night"] + i) % len(lrot)]
        for s in lang["queries"]:
            out.append({"id": s["id"], "q": fill(s["q"], d), "mode": "standard", "sources": [],
                        "group": f"language: {lang['name']}"})
    return out, picks


def check_ids(plan):
    ids = [s["id"] for s in plan["every_night"]] + [t["id"] for t in plan["trackers"]]
    for cat, c in plan["categories"].items():
        ids += [s["id"] for s in c["nightly"] + c["deep"]] + [f"{cat}-deep-src"]
    for lang in plan["languages"]["rotation"]:
        ids += [s["id"] for s in lang["queries"]]
    dupes = sorted({i for i in ids if ids.count(i) > 1})
    return ids, dupes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", help="YYYY-MM-DD (default: today)")
    ap.add_argument("--json", action="store_true", help="print machine-readable JSON")
    args = ap.parse_args()
    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    _, dupes = check_ids(plan)
    if dupes:
        print("Duplicate search ids in data/search.json: " + ", ".join(dupes), file=sys.stderr)
        sys.exit(1)
    d = dt.date.fromisoformat(args.date) if args.date else dt.date.today()
    searches, picks = tonight(plan, d)
    leads = is_leads_night(d)
    if args.json:
        print(json.dumps({"date": d.isoformat(), "night": "leads" if leads else "search",
                          "deep_dive": picks, "searches": searches,
                          "trackers": [] if leads else plan["trackers"]}, ensure_ascii=False, indent=2))
        return
    if leads:
        print(f"{d.isoformat()} is a {d.strftime('%A')}: a leads night. No recent-results searches "
              "or trackers tonight; spend the whole budget on leads (prompts/collector.md).")
        return
    print(f"Search plan for {d.isoformat()}: {len(searches)} searches, plus {len(plan['trackers'])} trackers to open.")
    print(f"Deep dive tonight: {', '.join(picks)}.")
    group = None
    for s in searches:
        if s["group"] != group:
            group = s["group"]
            print(f"\n{group}")
        src = f"  [limit to: {', '.join(s['sources'])}]" if s["sources"] else ""
        print(f"  {s['id']}  ({s['mode']})  {s['q']}{src}")
    print("\ntrackers")
    for t in plan["trackers"]:
        print(f"  {t['id']}  {t['what']}: {t['find']}")


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:  # output cut short, e.g. piped into head
        sys.exit(0)
