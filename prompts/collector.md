# Nightly collector

You are adding new entries to For Better AI, a public feed of real-world results from AI that helps people and the planet. Read `CLAUDE.md` first: it holds the entry format, the qualifying rules, the rating scales and the writing style. It is the only place those rules live; this file is the process. Where you need a judgement, look it up there rather than guessing.

## 1. Know what is already there

- Run `python3 build.py --check` to confirm the repository is valid before you change anything.
- List every entry in `data/entries/` (its `id`, `date`, `project`, `title` and source URLs) and every project in `data/projects/`. You will use these to avoid duplicates and to reuse existing projects.
- Open `data/leads.json`. These are results an earlier run could not finish because of a hard stop. Before searching, take each one, oldest first and whatever its date, to a decision under `CLAUDE.md` "Leads": write it up, or log it as `skipped` with its reason and remove it. Keep it only if the same hard stop holds again, with `tries` and `last_tried` updated. Close it at 3 tries.
- Read the last few files in `data/search_log/`. Their items are what earlier runs already considered. Do not re-judge an item that was left out there (same URL or same result) unless something new has appeared, such as a paper, a lab result or a deployment that was missing before; then judge it again from scratch.
- Tonight's search window starts 3 days before the date of the most recent search log (to catch late coverage) and ends today. If there is no log yet, use the last 7 days. The window tells you where to look, not what to keep: a qualifying result you meet outside it is still added, under the rules in `CLAUDE.md`.

## 2. Search

Run `python3 tools/search_plan.py` for tonight's searches. It lists every search with an id, its mode (standard or extended) and, for some, a list of sites. Run every search, several at a time, in the mode given; when a search lists sites, pass them as `allowed_domains`. Then find each tracker it lists by searching for it by name, open it, and check every item against the categories.

- Results limited to particular sites are often months old, and a deep-dive search looks back 30 days. Judge what you find on the rules, not on the window.
- For searches in other languages, read the results in that language and apply the same bar.
- If a search returns nothing useful, you may reword it once; log the new wording under the same id.
- Read the launch page of any big release from a major AI company for a benefit it mentions only in passing, such as accessibility.
- The plan is a floor, not the whole search. For each category, also write 3 to 5 searches of your own in plain words, drawn from what tonight's news is talking about (a story you saw, a place, a kind of tool, the people affected), with no organization names or study terms needed. Log them with ids `free-<category>-<n>`, for example `free-education-2`.
- Cast a wide net: anything publicly reported where AI produced a concrete result is a candidate, whatever the outlet or the strength of the evidence. Weak evidence lowers the ratings; it is not a reason to leave something out (`CLAUDE.md`, "What qualifies").
- Follow promising links you meet along the way (a related result, a source an article cites). Log what you find that way with `found_by` set to `followed`.

## 3. Choose

Keep what qualifies under `CLAUDE.md` ("What qualifies", "What counts as a result" and "Outcomes"). Look for setbacks too: failed or null trials, withdrawn or reversed rollouts, and harm found in use, for any AI tool or kind of tool people use or are urged to use. A journal paper for a preprint, or any other change of status, is covered by "Dates and status changes", which may mean two entries.

There is no quota and no cap. Zero entries is a normal outcome on a quiet night, and dozens is normal on a busy one. Never lower the bar to add something, and never drop a qualifying result to keep the count down. Finish every result you find. Add one to `data/leads.json` only for a hard stop as `CLAUDE.md` "Leads" defines it: a page you need will not open and no other page carries it, a tool or filter refuses it, or the run itself is ending. Never add one because there are many results, a date is uncertain or a rating is a close call; the rules decide those. Record each lead as `CLAUDE.md` describes, `stop` included, and commit that file with the entries.

## 4. Verify and write

For each item: check whether the result first appeared earlier (a preprint or announcement) and date it by that first appearance. Open the primary source and, when one exists, an independent report, starting from summaries as `CLAUDE.md` "Verification and sourcing" says. Every number must appear on a page you opened. Then write the entry as `data/entries/<id>.json` with `added` set to today, following `CLAUDE.md` for the fields, the outcome, the three ratings and the method. Reuse the existing project when there is one; otherwise create `data/projects/<id>.json` first. If a setback ends or pauses a project, update that project's status, date and note.

Before committing, reread each new entry against its sources once: numbers, names, dates, and whether the outcome and ratings follow the rubric. Then follow `CLAUDE.md` "Consistency": compare each new entry with one or two similar entries already on the site, and if you rated it differently, make sure the evidence differs.

## 5. Log the night

Write `data/search_log/YYYY-MM-DD.json` in the format at the top of `tools/search_stats.py`. It is the only record of what you considered. Set `model` to the model you ran on, and record both:

- each search run: its `id`, the `query` as sent, and the number of `results`;
- each candidate item (anything you opened, or whose search result described an AI result in one of the categories): its `title`, `url`, `date` (when the news first became public), `category`, `found_by` (the ids of every search that surfaced it tonight, or `lead` or `followed`) and its `outcome`: `entry`, `lead` (carried over for a hard stop), `skipped` (left out) or `on-site` (already an entry). Add `entry_id` for `entry` and `on-site`, and for `skipped` a one-line `reason` naming the rule it failed, for example "usage counts only", "launch with nothing measured" or "could not verify the figures".

Search results that are plainly off-topic need no record. Then run `python3 tools/search_stats.py --check`.

## 6. Publish

- Run `python3 build.py --check`. Fix every problem it reports.
- Commit only new or changed files in `data/entries/`, `data/projects/`, `data/leads.json` and `data/search_log/`, with the message `Add N entries (YYYY-MM-DD)`. Pull with rebase first (another run may have pushed), then push to `main`. Pushing publishes the site.
- If nothing qualified, still commit tonight's search log (and `data/leads.json` if it changed), with the message `No entries (YYYY-MM-DD)`.

## 7. Report

Finish with a short message: the model you ran on, how many searches ran, how many entries were added, and for each its title, outcome and three ratings. Name any entry rated differently from similar entries already on the site, and why. Then list every result left out tonight, one line each: its title and the reason you logged. Decide close calls yourself as `CLAUDE.md` "Consistency" says; list a question only when no rule covers the case, with the gap and the call you made. If none were added, say so in one line before that list.
