#!/usr/bin/env python3
"""Print tonight's searches from data/search.json.

Usage: python3 tools/search_plan.py [--date YYYY-MM-DD] [--json]

The trackers run every night. Every other search runs once a week, on the night the
plan's "schedule" gives it. If that night was missed, the search is added to the next
search night. The nights already run are read from data/search_log/. Each group comes
with the date to look back to, so nothing falls between two runs.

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
LOGS = ROOT / "data" / "search_log"
WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
WEEK = 7
# A night with no place in the schedule is a leads night: trackers, then leads.


def fill(q, d):
    prev = (d.replace(day=1) - dt.timedelta(days=1))
    return (q.replace("{month}", d.strftime("%B"))
             .replace("{prev_month}", prev.strftime("%B"))
             .replace("{year}", str(d.year)))


def last_runs(d):
    """The latest night before d on which each search id ran, from the nightly logs."""
    runs = {}
    for p in sorted(LOGS.glob("*.json")):
        try:
            day = dt.date.fromisoformat(p.stem)
        except ValueError:
            continue
        if day < d:
            for s in json.loads(p.read_text(encoding="utf-8")).get("searches", []):
                runs[s.get("id")] = day
    return runs


def groups(plan):
    """Every weekly group of searches: its label, its night and its searches."""
    night = {(kind, name): day for day, kinds in plan["schedule"].items()
             for kind, names in kinds.items() for name in names}
    out = []
    for s in plan["general"]:
        out.append({"label": f"general: {s['id']}", "night": night.get(("general", s["id"])), "category": None,
                    "searches": [{"id": s["id"], "q": s["q"], "mode": "standard", "sources": []}]})
    dd = plan["deep_dive"]
    for cat, c in plan["categories"].items():
        found = [{"id": s["id"], "q": s["q"], "mode": "standard", "sources": c["sources"] if s.get("sources") else []}
                 for s in c["weekly"]]
        if cat in dd["categories"]:
            deep = [{"id": s["id"], "q": s["q"], "mode": "extended", "sources": []} for s in c["deep"]]
            deep.append({"id": f"{cat}-deep-src", "q": "AI results {prev_month} {month} {year}", "mode": "extended",
                         "sources": c["sources"]})
            found += [{**s, "lookback_days": dd["lookback_days"]} for s in deep]
        out.append({"label": f"category: {cat}", "night": night.get(("categories", cat)), "category": cat,
                    "searches": found})
    for lang in plan["languages"]:
        out.append({"label": f"language: {lang['name']}", "night": night.get(("languages", lang["name"])),
                    "category": None,
                    "searches": [{"id": s["id"], "q": s["q"], "mode": "standard", "sources": []}
                                 for s in lang["queries"]]})
    return out


def tonight(plan, d, runs):
    """What to run on date d, as a dict ready to print as JSON."""
    today = WEEKDAYS[d.weekday()]
    leads = today not in plan["schedule"]
    week_ago = d - dt.timedelta(days=WEEK + 1)
    start = dt.date.fromisoformat(plan["schedule_start"])
    out = []
    for g in groups(plan) if not leads else []:
        last = [runs[s["id"]] for s in g["searches"] if s["id"] in runs]
        due = g["night"] == today
        back = (d.weekday() - WEEKDAYS.index(g["night"])) % WEEK or WEEK
        latest = d - dt.timedelta(days=back)  # its most recent night before tonight
        overdue = [s for s in g["searches"] if latest >= start and runs.get(s["id"], dt.date.min) < latest]
        if not due and not overdue:
            continue
        since = min([week_ago] + [x - dt.timedelta(days=1) for x in last])
        out.append({"label": g["label"], "category": g["category"], "missed": not due, "since": since.isoformat(),
                    "searches": [{**s, "q": fill(s["q"], d)} for s in (g["searches"] if due else overdue)]})
    tracked = [runs[t["id"]] for t in plan["trackers"] if t["id"] in runs]
    since = min([d - dt.timedelta(days=3)] + [x - dt.timedelta(days=1) for x in tracked])
    return {"date": d.isoformat(), "night": "leads" if leads else "search",
            "lead_limit": plan["lead_limit"]["leads_night" if leads else "search_night"],
            "groups": out, "free_categories": [g["category"] for g in out if g["category"]],
            "trackers_since": since.isoformat(), "trackers": plan["trackers"]}


def check(plan):
    """Problems in the plan: repeated ids, or a search with no single night of its own."""
    ids = [t["id"] for t in plan["trackers"]] + [s["id"] for g in groups(plan) for s in g["searches"]]
    errors = [f"search id used twice: {i}" for i in sorted({i for i in ids if ids.count(i) > 1})]
    known = {"categories": list(plan["categories"]), "general": [s["id"] for s in plan["general"]],
             "languages": [x["name"] for x in plan["languages"]]}
    for day in plan["schedule"]:
        if day not in WEEKDAYS:
            errors.append(f"schedule has an unknown night: {day}")
    for kind, names in known.items():
        placed = [n for kinds in plan["schedule"].values() for n in kinds.get(kind, [])]
        errors += [f"{kind}: '{n}' needs exactly one night in the schedule" for n in names if placed.count(n) != 1]
        errors += [f"{kind}: '{n}' is in the schedule but not in the plan" for n in sorted(set(placed) - set(names))]
    return errors


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", help="YYYY-MM-DD (default: today)")
    ap.add_argument("--json", action="store_true", help="print machine-readable JSON")
    args = ap.parse_args()
    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    errors = check(plan)
    if errors:
        print("Problems in data/search.json:\n  - " + "\n  - ".join(errors), file=sys.stderr)
        sys.exit(1)
    d = dt.date.fromisoformat(args.date) if args.date else dt.date.today()
    t = tonight(plan, d, last_runs(d))
    if args.json:
        print(json.dumps(t, ensure_ascii=False, indent=2))
        return
    n = sum(len(g["searches"]) for g in t["groups"])
    kind = "a leads night: trackers, then leads" if t["night"] == "leads" else "a search night"
    print(f"{t['date']} is {kind}.")
    print(f"{n} planned searches, plus {len(t['trackers'])} trackers to open.")
    if t["free_categories"]:
        print(f"Write your own free- searches for: {', '.join(t['free_categories'])}.")
    print(f"Saved leads to decide tonight: at most {t['lead_limit']}.")
    print(f"\ntrackers  (results since {t['trackers_since']})")
    for x in t["trackers"]:
        print(f"  {x['id']}  {x['what']}: {x['find']}")
    for g in t["groups"]:
        print(f"\n{g['label']}  (results since {g['since']}{'; its night was missed' if g['missed'] else ''})")
        for s in g["searches"]:
            src = f"  [limit to: {', '.join(s['sources'])}]" if s["sources"] else ""
            deep = f", look back {s['lookback_days']} days" if s.get("lookback_days") else ""
            print(f"  {s['id']}  ({s['mode']}{deep})  {s['q']}{src}")


if __name__ == "__main__":
    try:
        main()
    except BrokenPipeError:  # output cut short, e.g. piped into head
        sys.exit(0)
