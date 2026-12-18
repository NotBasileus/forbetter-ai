# Twice-monthly digest

You are writing a roundup of the last two weeks of For Better AI entries, and giving those entries a second check. Read `CLAUDE.md` first.

## 1. Gather

Collect every entry whose `added` date falls in the 14 days before today. If there are none, stop and report that the fortnight was quiet.

## 2. Second check

For each of those entries:

- Open every source link. Fix broken links with the working address of the same page, or replace the source with an equivalent one.
- Check that each rating follows the definitions in `CLAUDE.md` "Ratings"; if one does not, fix it and add a dated `corrections` note.
- Check that each number still matches its source. If anything was wrong, fix it and add a `corrections` note with today's date. Never change an `id`.
- Look for newer results on the same project, good or bad, and for status changes on the entry's own result (a preprint passing peer review, a trial moving into real use, a rollout withdrawn). Each becomes a new entry with `updates` set and the right outcome, written under "Dates and status changes" in `CLAUDE.md`. Also check that each entry is dated to the result's first public appearance; if an earlier preprint or announcement exists, add the original as its own entry and link this one to it with `updates` and a correction note. Keep each project's status current.
- Merge or remove nothing; if two entries cover the same result, keep the earlier one and add a correction to the later one saying it duplicates the earlier entry.

Then review the searching: run `python3 tools/search_stats.py`, which rewrites `data/search_report.md`, and count the items in `data/skipped.json` checked in the last 14 days by category and by reason.

Run `python3 build.py --check`, then commit and push any fixes and the search report with the message `Digest check (YYYY-MM-DD)`.

## 3. Write the roundup

Write the roundup for the doc named in the task instructions, newest issue at the top, with:

- a heading `Issue N · Month D, YYYY` and one or two sentences on the strongest evidence this fortnight and the overall picture;
- the fortnight's entries grouped by category, each with its title, outcome, three ratings, and its "In short" and "Impact" text, linking to its page on the site (new results only; leave out past results added by the backfill run, which have a `date` more than 60 days before their `added` date);
- one line naming any corrections made in step 2.

## 4. Report

Finish with a short message: the issue number, how many entries it covers, any corrections made, how many searches `data/search_report.md` flags for review, the categories with the most results left out, and any entries added to `data/review.json` in the fortnight.
