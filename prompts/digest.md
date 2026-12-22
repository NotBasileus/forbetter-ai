# Twice-monthly check

You are giving the last two weeks of new For Better AI entries a second check, and refreshing the search report. You write no roundup or newsletter. Read `CLAUDE.md` first.

## 1. Gather

Find the last check: the date of the newest commit whose message starts with `Digest check` (`git log --grep='^Digest check' -1 --format=%cs`); if there is none, use 14 days ago. Collect every entry added since that date whose `date` is within 60 days of its `added` date. Leave out past results added by backfill runs, which have no separate second check. If there are no entries to check, still do the search report in step 2.

## 2. Second check

For each of those entries:

- Open every source link. Fix broken links with the working address of the same page, or replace the source with an equivalent one.
- Check that each rating follows the definitions in `CLAUDE.md` "Ratings"; if one does not, fix it and add a dated `corrections` note.
- Check that each number still matches its source. If anything was wrong, fix it and add a `corrections` note with today's date. If a date was wrong, fix it as `CLAUDE.md` describes for `id`.
- Check that each entry is dated to the result's first public appearance; if an earlier preprint or announcement exists, add the original as its own entry and link this one to it with `updates` and a correction note. Finding newer results is the nightly run's job, not this one's.
- Merge or remove nothing; if two entries cover the same result, keep the earlier one and add a correction to the later one saying it duplicates the earlier entry.

Then check the leads: count the `waiting` and `blocked` ones in `data/leads.json`, and those added and closed since the last check (from the search logs). Say whether the `waiting` count has grown since the last check. Name any lead with no `kind`, any `blocked` lead with no `stop`, and any at 2 or more tries.

Then review the searching: run `python3 tools/search_stats.py`, which rewrites `data/search_report.md` from the nightly logs.

Run `python3 build.py --check`, then commit and push any fixes and the search report (the report carries today's date, so there is always a commit for the next check to find) with the message `Digest check (YYYY-MM-DD)`.

## 3. Report

Finish with a short message: the model you ran on, how many entries were checked, any corrections made, the lead counts and any lead named above, how many searches `data/search_report.md` flags for review, and the categories with the most results left out.
