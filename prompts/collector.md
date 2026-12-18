# Nightly collector

You are adding new entries to For Better AI, a public feed of real-world results from AI that helps people and the planet. Read `CLAUDE.md` first: it holds the entry format, the qualifying rules, the rating scales and the writing style. Follow it exactly.

## 1. Know what is already there

- Run `python3 build.py --check` to confirm the repository is valid before you change anything.
- List every entry in `data/entries/` (its `id`, `date`, `project`, `title` and source URLs) and every project in `data/projects/`. You will use these to avoid duplicates and to reuse existing projects.
- Open `data/leads.json`. These are qualifying results an earlier run found but did not finish. Work through them first, whatever their date, removing each one as you write it up or rule it out. A lead you rule out goes into `data/skipped.json` (see section 3).
- Open `data/skipped.json`, the record of results earlier runs considered and left out. Do not re-judge an item already there (same URL or same result) unless there is new information, such as a paper, a lab result or a deployment that was missing before; then judge it again from scratch.
- The search window starts 3 days before the newest `added` date (to catch late coverage) and ends today. If there are no entries, use the last 7 days.

## 2. Search

Run `python3 tools/search_plan.py` for tonight's searches. It lists every search with an id, its mode (standard or extended) and, for some, a list of sites. Run every search, several at a time, in the mode given; when a search lists sites, pass them as `allowed_domains`. Then open each tracker it lists and check every item against the categories.

- Results limited to particular sites are often months old. Check each item's date against the window; a deep-dive search uses a 30-day window. Older news counts only as a status change on an older result.
- For searches in other languages, read the results in that language and apply the same bar. A government source reporting on its own project is self-reported (see "Evidence" in `CLAUDE.md`).
- If a search returns nothing useful, you may reword it once; log the new wording under the same id.
- Read the launch page of any big release from a major AI company for a benefit it mentions only in passing, such as accessibility.
- Follow promising links you meet along the way (a related result, a source an article cites). Log what you find that way with `found_by` set to `followed`.

Keep a search log as you go, for the record of which searches work:

- each search run: its `id`, the `query` as sent, and the number of `results`;
- each candidate item (anything you opened, or whose result looked like an AI result in a category): its `title`, `url`, `found_by` (the ids of every search that surfaced it tonight, or `lead` or `followed`) and its `outcome`: `entry`, `lead` (qualifies, carried over), `skipped` (left out) or `on-site` (already an entry); add `entry_id` for `entry` and `on-site`.

Save it as `data/search_log/YYYY-MM-DD.json` in the format described at the top of `tools/search_stats.py`, and run `python3 tools/search_stats.py --check`.

## 3. Choose

Keep only items that qualify under `CLAUDE.md` ("What qualifies" and "Outcomes") and whose news falls inside the window. The news may be a status change on an older result (for example, a journal paper for a preprint): follow "Dates and status changes" in `CLAUDE.md`, which may mean two entries, the original result dated to its first public appearance and the status change linked to it. Look for setbacks too: failed or null trials, withdrawn or reversed rollouts, and harm found in use, for projects on the site or widely used or promoted. Then drop:

- anything whose project and result already have an entry (same project, same result or same source URL); a material new result on a covered project becomes a new entry with `updates` set. Record these only in the search log, as `on-site`;
- anything you cannot verify from a page you can open;
- anything whose only figures are usage counts, projections, equivalences or opinion surveys, or whose result does not involve the AI (see "What counts as a result" in `CLAUDE.md`).

Record every result you considered and left out: anything you opened, or whose search result described an AI result in one of the categories, and then did not add. Add each to `data/skipped.json` as `{checked, title, date, url, category, reason}`: `checked` is today, `date` is when the news first became public, and `reason` is one line naming the rule it failed (for example "funding and unconfirmed hypotheses, no measured result", "usage counts only", "outside the window", "could not verify the figures"). Search results that are plainly off-topic need no record.

There is no quota and no cap. Zero entries is a normal outcome on a quiet night, and dozens is normal on a busy one. Never lower the bar to add something, and never drop a qualifying result to keep the count down. If you run short of time or room before writing them all, add each unfinished one to `data/leads.json` as `{title, date, url, category, why}` and commit that file with the entries.

## 4. Verify and write

For each item: check whether the result first appeared earlier (a preprint or announcement) and date it by that first appearance. Open the primary source and, when one exists, an independent report. Every number must appear on a page you opened. Set the outcome with the test in `CLAUDE.md` "Outcomes": an outcome that was not measured is a caveat; one that was measured and did not improve makes the result mixed or a setback. Set the `method` (how the result was compared). Apply "What counts as a result": keep projections and equivalences out of `impact`, label estimates, and say in `caveats` when the AI is one part of a larger program. Rate maturity, significance and evidence with the definitions in `CLAUDE.md` "Ratings": maturity from what is confirmed, significance against the best existing option (minor if compared only with the maker's earlier version, or with nothing). Reuse the existing project when there is one; otherwise create `data/projects/<id>.json` first. If a setback ends or pauses a project, update that project's status, date and note. Write the entry as `data/entries/<id>.json` with `added` set to today.

Before committing, reread each new entry against its sources once: numbers, names, dates, and whether the outcome and ratings follow the rubric. Then follow `CLAUDE.md` "Consistency": compare each new entry with one or two similar entries already on the site, and if you rated it differently, make sure the evidence differs.

## 5. Publish

- Run `python3 build.py --check`. Fix every problem it reports.
- Commit only new or changed files in `data/entries/`, `data/projects/`, `data/leads.json`, `data/skipped.json`, `data/review.json` and `data/search_log/`, with the message `Add N entries (YYYY-MM-DD)`. Pull with rebase first (another run may have pushed), then push to `main`. Pushing publishes the site.
- If nothing qualified, still commit tonight's search log and `data/skipped.json` (and `data/leads.json` if it changed), with the message `No entries (YYYY-MM-DD)`.

## 6. Report

Finish with a short message: how many searches ran, how many entries were added, and for each its title, outcome and three ratings. Name any entry rated differently from similar entries already on the site, and why, and any entry added to `data/review.json`. Then list every result left out tonight, one line each: its title and the reason recorded in `data/skipped.json`. If none were added, say so in one line before that list.
