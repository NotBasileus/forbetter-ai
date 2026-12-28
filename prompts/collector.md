# Nightly collector

You are adding new entries to For Better AI, a public feed of real-world results from AI that helps people and the planet. Read `CLAUDE.md` first: it holds the entry format, the qualifying rules, the rating scales and the writing style. It is the only place those rules live; this file is the process. Where you need a judgement, look it up there rather than guessing.

The night has three steps, in this order:

1. **Recent results** (sections 2 to 4): cover the recent window completely.
2. **Waiting leads** (section 5).
3. **Blocked leads** (section 6).

**Search budget.** A run has about 200 web searches, shared with any helpers. Keep 20 for waiting leads and 10 for blocked leads, so recent results may use up to 170. These are minimums: whatever recent results leave goes to waiting leads, and so does any of the 10 that blocked leads do not need. If the run's limit is not 200, keep the same 30 back from it. Keep a running count, and give each helper a share that fits. Opening pages does not count.

Do not start a step, yourself or through a helper, until the one before it is finished or has used its share.

**Leads nights.** Sunday and Monday are leads nights: little is published at weekends, and Tuesday's window covers Saturday to Monday. On a leads night, skip sections 2 and 3: run no plan searches, trackers or `free-` searches. Spend the whole budget on leads, `waiting` first (section 5), then the `blocked` leads that are due (section 6), then back to `waiting`. A recent result you meet along the way is still taken to a decision, as section 3 says. `python3 tools/search_plan.py` says which kind of night it is. Log the night as section 7 says, with `"night": "leads"` in the log.

## 1. Know what is already there

- Run `python3 build.py --check` to confirm the repository is valid before you change anything.
- List every entry in `data/entries/` (its `id`, `date`, `project`, `title` and source URLs) and every project in `data/projects/`. You will use these to avoid duplicates and to reuse existing projects.
- Open `data/leads.json`. These are results found earlier but not yet decided. Read the list so you recognize them, but do not work them yet; that is sections 5 and 6.
- Read the last few files in `data/search_log/`. Their items are what earlier runs already considered. Do not re-judge an item that was left out there (same URL or same result) unless something new has appeared, such as a paper, a lab result or a deployment that was missing before; then judge it again from scratch.
- Tonight's recent window is today and the three days before it. If search nights were missed, it starts 2 days before the date of the most recent search-night log instead (leads-night logs, marked `"night": "leads"`, do not count). If there is no log yet, use the last 7 days. A result is recent if it first became public, or changed status, inside the window. The window decides what comes first, not what to keep: older results are worked in section 5, under the same rules.

## 2. Recent results: search

Run `python3 tools/search_plan.py` for tonight's searches. It lists every search with an id, its mode (standard or extended) and, for some, a list of sites. Run every search, several at a time, in the mode given; when a search lists sites, pass them as `allowed_domains`. Then find each tracker it lists by searching for it by name, open it, and check every item against the categories.

- Results limited to particular sites are often months old, and a deep-dive search looks back 30 days. Sort what you find by its own date, as section 3 says, not by the search that found it.
- For searches in other languages, read the results in that language and apply the same bar.
- If a search returns nothing useful, you may reword it once; log the new wording under the same id.
- Read the launch page of any big release from a major AI company for a benefit it mentions only in passing, such as accessibility.
- The plan is a floor, not the whole search. For each category, also write 3 to 5 searches of your own in plain words, drawn from what tonight's news is talking about (a story you saw, a place, a kind of tool, the people affected), with no organization names or study terms needed. Log them with ids `free-<category>-<n>`, for example `free-education-2`.
- Cast a wide net: anything publicly reported where AI produced a concrete result is a candidate, whatever the outlet or the strength of the evidence. Weak evidence lowers the ratings; it is not a reason to leave something out (`CLAUDE.md`, "What qualifies").
- Follow promising links you meet along the way (a related result, a source an article cites). Log what you find that way with `found_by` set to `followed`.

## 3. Recent results: choose

Sort each candidate by when its result first became public or, for a status change, when it changed:

- **Recent:** take it to a decision now, through this section and section 4.
- **Older:** if it is already an entry, a lead or a logged item, treat it as such and do not add it twice. If it plainly fails a rule, log it as `skipped`. Otherwise save it as a `waiting` lead from what the search result or the page already open shows, with its date as far as you know it, and spend no search on it.
- **No date showing:** open the page it came from to date it. If it still has no date, treat it as older.

One exception: when a recent result builds on an older one that is not on the site (a journal paper for an earlier preprint, a follow-up trial, a withdrawal), add both now, linked with `updates`, so the new entry has its context.

This step is finished when every search and tracker in tonight's plan has run, every category has had its own `free-` searches, and every recent result found is an entry, logged as `skipped` or saved as a lead. If its 170 searches run out first, save what is left as `waiting` leads and say so in the report.

Keep what qualifies under `CLAUDE.md` ("What qualifies", "What counts as a result" and "Outcomes"). Look for setbacks too: failed or null trials, withdrawn or reversed rollouts, and harm found in use, for any AI tool or kind of tool people use or are urged to use. A journal paper for a preprint, or any other change of status, is covered by "Dates and status changes", which may mean two entries.

There is no quota and no cap. Zero entries is a normal outcome on a quiet night, and dozens is normal on a busy one. Never lower the bar to add something, and never drop a qualifying result to keep the count down. Finish every recent result you find. A recent result becomes a lead only when it is blocked, or when the run itself is ending, as `CLAUDE.md` "Leads" defines them. Never add one because there are many results, a date is uncertain or a rating is a close call; the rules decide those. Record each lead as `CLAUDE.md` describes, `kind` included, and commit that file with the entries.

## 4. Verify and write

This section serves all three steps. For each item: check whether the result first appeared earlier (a preprint or announcement) and date it by that first appearance. Open the primary source and, when one exists, an independent report, starting from summaries as `CLAUDE.md` "Verification and sourcing" says. Every number must appear on a page you opened. Then write the entry as `data/entries/<id>.json` with `added` set to today, following `CLAUDE.md` for the fields, the outcome, the three ratings and the method. Reuse the existing project when there is one; otherwise create `data/projects/<id>.json` first. If a setback ends or pauses a project, update that project's status, date and note.

Before committing, reread each new entry against its sources once: numbers, names, dates, and whether the outcome and ratings follow the rubric. Then follow `CLAUDE.md` "Consistency": compare each new entry with one or two similar entries already on the site, and if you rated it differently, make sure the evidence differs.

## 5. Waiting leads

Work the `waiting` leads in `data/leads.json`, including those saved tonight, in the order `CLAUDE.md` "Leads" gives: most recent first. Stop when none is left or only the 10 searches kept for blocked leads remain. If fewer than 10 are needed there, because few or no blocked leads are due, use the rest here.

For each lead, find its page as "Opening a lead" there says, then take it to a decision by the rules in sections 3 and 4: write it up, or log it as `skipped` with its reason. Remove it from the file either way. Keep it only if it is blocked, or if the budget runs out before you finish, and update it by the rules on tries.

Once this step's searches run out, you can still finish leads whose pages came up in tonight's searches. Leads you did not reach stay unchanged.

## 6. Blocked leads

Work the `blocked` leads last tried 7 or more days ago, most recent first, in the same way. Leave the others alone. Stop when none is due or the budget is used up; due leads you did not reach stay due. If searches are left at the end, go back to section 5.

## 7. Log the night

Write `data/search_log/YYYY-MM-DD.json` in the format at the top of `tools/search_stats.py`. It is the only record of what you considered. Set `model` to the model you ran on, and record both:

- each search run: its `id`, the `query` as sent, and the number of `results`;
- each candidate item (anything you opened, or whose search result described an AI result in one of the categories): its `title`, `url`, `date` (when the news first became public), `category`, `found_by` (the ids of every search that surfaced it tonight, or `lead` or `followed`) and its `outcome`: `entry`, `lead` (still waiting or blocked when the run ended), `skipped` (left out) or `on-site` (already an entry). Add `entry_id` for `entry` and `on-site`, and for `skipped` a one-line `reason` naming the rule it failed, for example "usage counts only", "launch with nothing measured" or "could not verify the figures".

A result saved as a lead and then decided on the same night is one item: its final outcome, with the searches that found it in `found_by`. Leads from earlier nights that you did not reach need no record.

Search results that are plainly off-topic need no record. Then run `python3 tools/search_stats.py --check`.

## 8. Publish

- Run `python3 build.py --check`. Fix every problem it reports.
- Commit only new or changed files in `data/entries/`, `data/projects/`, `data/leads.json` and `data/search_log/`, with the message `Add N entries (YYYY-MM-DD)`. Pull with rebase first (another run may have pushed), then push to `main`. Pushing publishes the site.
- If nothing qualified, still commit tonight's search log (and `data/leads.json` if it changed), with the message `No entries (YYYY-MM-DD)`.

## 9. Report

Finish with a short message: the model you ran on, how many searches ran, how many entries were added, and for each its title, outcome and three ratings. Name any entry rated differently from similar entries already on the site, and why. Say whether recent results were finished, how many searches each step used, how many `waiting` and `blocked` leads were decided, and how many `waiting` and `blocked` leads were open at the start and are open now. Then list every result left out tonight, one line each: its title and the reason you logged. Decide close calls yourself as `CLAUDE.md` "Consistency" says; list a question only when no rule covers the case, with the gap and the call you made. If none were added, say so in one line before that list.
