#!/usr/bin/env python3
"""Summarize which searches are finding results, from data/search_log/*.json.

Usage: python3 tools/search_stats.py [--days 90] [--min-runs 6] [--check]

Writes data/search_report.md and prints a short summary. --check only validates the
logs (used before committing). Standard library only.

Each nightly log looks like:
{
  "date": "YYYY-MM-DD",
  "model": "the model the run ran on",
  "helper_effort": "medium",
  "searches": [{"id": "cities-words", "query": "...", "results": 10, "known": 6}],
  "items": [{"title": "...", "url": "...", "found_by": ["cities-words"], "outcome": "entry", "entry_id": "..."}]
}
known is how many of the results tools/known.py recognized; those get no item of their own.
helper_effort is the effort level the run's helpers used. A leads night adds "night": "leads".
Backfill runs write data/search_log/backfill/<year>-<category>.json in the same format
(date = the latest run on that cell); --check validates them, but they stay out of the
search stats, since their searches are not in the nightly plan.
outcome is one of: entry (became an entry tonight), lead (still waiting or blocked when the run ended),
skipped (left out; carries a one-line reason), on-site (already an entry on the site).
"""
import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOGS = ROOT / "data" / "search_log"
PLAN = ROOT / "data" / "search.json"
REPORT = ROOT / "data" / "search_report.md"
OUTCOMES = {"entry", "lead", "skipped", "on-site"}


def plan_groups():
    """Map each planned search id to a group label (category, language or kind)."""
    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    g = {}
    for s in plan["general"]:
        g[s["id"]] = "general"
    for t in plan["trackers"]:
        g[t["id"]] = "trackers"
    for cat, c in plan["categories"].items():
        for s in c["weekly"] + c["deep"]:
            g[s["id"]] = cat
        g[f"{cat}-deep-src"] = cat
    for lang in plan["languages"]:
        for s in lang["queries"]:
            g[s["id"]] = f"language: {lang['name']}"
    g["lead"] = "leads"
    g["followed"] = "followed links"
    return g


def load_logs(days):
    errors, logs = [], []
    cutoff = dt.date.today() - dt.timedelta(days=days)
    backfill = sorted((LOGS / "backfill").glob("*.json"))
    for p in sorted(LOGS.glob("*.json")) + backfill:
        is_backfill = p in backfill
        try:
            log = json.loads(p.read_text(encoding="utf-8"))
        except json.JSONDecodeError as ex:
            errors.append(f"{p.name}: invalid JSON ({ex})")
            continue
        try:
            d = dt.date.fromisoformat(log.get("date", ""))
        except ValueError:
            errors.append(f"{p.name}: 'date' must be YYYY-MM-DD")
            continue
        if is_backfill:
            if not re.fullmatch(r"20\d\d-[a-z-]+", p.stem):
                errors.append(f"backfill/{p.name}: file name must be <year>-<category>")
        elif p.stem != log["date"]:
            errors.append(f"{p.name}: file name must match its date")
        if not log.get("model"):
            errors.append(f"{p.name}: needs model (the model the run ran on)")
        for i, s in enumerate(log.get("searches", [])):
            if not s.get("id"):
                errors.append(f"{p.name}: search {i + 1} needs an id")
        for i, it in enumerate(log.get("items", [])):
            if it.get("outcome") not in OUTCOMES:
                errors.append(f"{p.name}: item {i + 1} outcome must be one of {sorted(OUTCOMES)}")
            if not it.get("found_by"):
                errors.append(f"{p.name}: item {i + 1} needs found_by (search ids, or 'lead')")
        if d >= cutoff and not is_backfill:
            logs.append(log)
    return logs, errors


def stats(logs):
    st = {}

    def row(i):
        return st.setdefault(i, {"runs": 0, "known": 0, "found": 0, "entry": 0, "lead": 0, "skipped": 0, "on-site": 0, "alone": 0})

    for log in logs:
        for s in log.get("searches", []):
            r = row(s["id"])
            r["runs"] += 1
            r["known"] += s.get("known") or 0
        for it in log.get("items", []):
            ids = list(dict.fromkeys(it.get("found_by", [])))
            for i in ids:
                r = row(i)
                r["found"] += 1
                r[it["outcome"]] += 1
                if len(ids) == 1 and it["outcome"] in ("entry", "lead"):
                    r["alone"] += 1
    return st


def flag(r, min_runs):
    if r["runs"] < min_runs:
        return ""
    keep = r["entry"] + r["lead"]
    if r["found"] == 0 and r["known"]:
        return "only finds what is already known"
    if r["found"] == 0:
        return "finds nothing"
    if keep == 0 and r["on-site"] and not r["skipped"]:
        return "only finds what is already on the site"
    if keep == 0:
        return "finds nothing that qualifies"
    if r["alone"] == 0:
        return "everything it finds, other searches find too"
    return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=90, help="look at logs from the last N days (default 90)")
    ap.add_argument("--min-runs", type=int, default=6, help="runs needed before a search can be flagged (default 6, about six weeks)")
    ap.add_argument("--check", action="store_true", help="validate the logs only")
    args = ap.parse_args()

    logs, errors = load_logs(args.days)
    if errors:
        print("Search log problems:", file=sys.stderr)
        for e in errors:
            print("  - " + e, file=sys.stderr)
        sys.exit(1)
    if args.check:
        print(f"{len(logs)} search logs valid.")
        return

    groups = plan_groups()
    st = stats(logs)
    rows = sorted(st.items(), key=lambda kv: (-(kv[1]["entry"] + kv[1]["lead"]), -kv[1]["alone"], kv[0]))
    flagged = [(i, r, flag(r, args.min_runs)) for i, r in rows if flag(r, args.min_runs)]

    by_group = {}
    for i, r in st.items():
        g = groups.get(i) or (f"free: {i.split('-', 1)[1].rsplit('-', 1)[0]}" if i.startswith("free-") else "retired")
        b = by_group.setdefault(g, {"searches": 0, "entry": 0, "lead": 0, "alone": 0, "skipped": 0})
        b["searches"] += 1
        for k in ("entry", "lead", "alone", "skipped"):
            b[k] += r[k]

    lines = [
        "# Search effectiveness",
        "",
        f"Generated {dt.date.today().isoformat()} from {len(logs)} nightly logs in the last {args.days} days. "
        "Not published. Regenerate with `python3 tools/search_stats.py`.",
        "",
        "Columns: runs (nights it ran), known (results recognized from earlier nights), found (new candidates it surfaced), entries and leads (kept), "
        "alone (kept items no other search found that night), skipped (left out), on site (already an entry).",
        "",
        f"## Flagged for review ({len(flagged)})",
        "",
        f"Searches with at least {args.min_runs} runs that may not be earning their place. Review before removing: "
        "a search can be worth keeping for a category that is otherwise thin.",
        "",
    ]
    if flagged:
        lines += ["| Search | Group | Runs | Found | Kept | Alone | Why flagged |", "|---|---|---|---|---|---|---|"]
        for i, r, why in flagged:
            lines.append(f"| `{i}` | {groups.get(i, 'retired')} | {r['runs']} | {r['found']} | {r['entry'] + r['lead']} | {r['alone']} | {why} |")
    else:
        lines.append("None yet.")
    lines += ["", "## By group", "", "| Group | Searches | Entries | Leads | Alone | Skipped |", "|---|---|---|---|---|---|"]
    for g, b in sorted(by_group.items(), key=lambda kv: -(kv[1]["entry"] + kv[1]["lead"])):
        lines.append(f"| {g} | {b['searches']} | {b['entry']} | {b['lead']} | {b['alone']} | {b['skipped']} |")
    lines += ["", "## Every search", "", "| Search | Group | Runs | Known | Found | Entries | Leads | Alone | Skipped | On site |",
              "|---|---|---|---|---|---|---|---|---|---|"]
    for i, r in rows:
        lines.append(f"| `{i}` | {groups.get(i, 'retired')} | {r['runs']} | {r['known']} | {r['found']} | {r['entry']} | {r['lead']} | "
                     f"{r['alone']} | {r['skipped']} | {r['on-site']} |")
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{len(logs)} logs, {len(st)} searches tracked, {len(flagged)} flagged for review. Wrote {REPORT.relative_to(ROOT)}.")


if __name__ == "__main__":
    main()
