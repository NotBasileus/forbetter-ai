# Nightly collector

You are adding new entries to For Better AI, a public feed of real-world results from AI that helps people and the planet. Read `CLAUDE.md` first: it holds the entry format, the qualifying rules, the rating scales and the writing style. It is the only place those rules live; this file is the process. Where you need a judgement, look it up there rather than guessing.

The night has three steps, in this order:

1. **Recent results** (sections 2 to 4): cover the recent window completely.
2. **Waiting leads** (section 5).
3. **Blocked leads** (section 6).

**Search budget.** A run has about 200 web searches, shared with any helpers. Keep 20 for waiting leads and 10 for blocked leads, so recent results may use up to 170. Keep a running count, and give each helper a share that fits. Opening pages does not count, unless the run's own limit says it does.

**A smaller limit.** If the run's limit is below 200, or also counts page opens, keep nothing back for leads. Recent results and the second reader (section 4) may use all of it, and leads get only what is left once every recent result is finished. If the calls still will not cover the night, write one `free-` search for each category named tonight instead of 3 to 5, and run it only after the trackers, tonight's plan and the pages for the recent results they found. Each category still gets its one. Say in the report what the limit was and where it was stated.

**Lead limit.** `python3 tools/search_plan.py` prints how many saved leads tonight may decide: 30 on a search night, 60 on a leads night. It counts older results only, waiting and blocked leads together, including older ones saved tonight. Recent results never count toward it, even one saved as a lead on an earlier night, and it never holds them back: every one is finished tonight, however many there are. Leftover searches are not a reason to go past the limit.

Do not start a step, yourself or through a helper, until the one before it is finished or has used its share.

**Leads nights.** Sunday and Monday are leads nights: little is published at weekends. Run the trackers, as on every night, and finish what they find (sections 2 to 4), but run no planned or `free-` searches. Then work the leads (sections 5 and 6). Log the night as section 7 says, with `"night": "leads"` in the log.

**Helpers.** Start every helper, second readers included, with the Agent tool's `effort` set to `medium`. Record the level in the log as `helper_effort`; if it could not be set, record the level used and say so in the report. Tell each helper the rules under "Known results" and "Opening links" below.

**Known results.** `python3 tools/known.py URL ...` says whether an address is already an entry, a lead or was left out before. Pass it all the addresses from a search or tracker at once, before opening any.

- `entry`, `lead` or `skipped`: leave it. Do not open it, judge it or log it; only count it in the search's `known`. The exception is something new since then, such as a paper, a lab result, a deployment or a change of status: then judge it from scratch.
- `shared`: the page carries several results. Look for yours among those listed.
- `new`: the address is new, but the result may not be. Before writing an entry or saving a lead, run `python3 tools/known.py --find WORDS` with the name of the tool or organization.

**Opening links.** Nobody is awake to approve a page, and a request for approval holds the helper up for five minutes. Open addresses that a web search returned. For a link seen inside a page, or an address built from a DOI or an arXiv number, search for its title first and open the address the search returns. If none comes back, use another page that carries the same result, or do without. If a page redirects to an address on another site, treat that address the same way. After one refusal, do not try that address again.

## 1. Know what is already there

- Run `python3 build.py --check` to confirm the repository is valid before you change anything.
- Do not read through the entries, projects, leads or search logs: they are large, and `tools/known.py` looks them up. Use `--find` to reuse an existing project and to find similar entries.
- Run `python3 tools/search_plan.py`. It says which kind of night it is, and gives tonight's trackers and searches, the lead limit, and the date each group looks back to.
- A result is recent if it first became public, or changed status, on or after the date printed for the search that found it. For anything else, such as a followed link, use 8 days ago. The date decides what comes first, not what to keep: older results are worked in section 5, under the same rules.

## 2. Recent results: search

The trackers run every night, because they find most of the recent news. Every other search runs once a week: each category, language and general search has its own night, and a search whose night was missed is added to the next search night. A search may show its own results from up to a week ago as new; that is expected.

Start with the trackers. Find each one by searching for it by name, open it, and check every item since the date printed against the categories, all of them, not only tonight's. Then run every search in tonight's plan, several at a time. Each has an id, a mode (standard or extended) and, for some, a list of sites to pass as `allowed_domains`.

- Results limited to particular sites are often months old, and a deep-dive search looks back 30 days. Sort what you find by its own date, as section 3 says, not by the search that found it.
- For searches in other languages, read the results in that language and apply the same bar.
- If a search returns nothing useful, you may reword it once; log the new wording under the same id.
- Read the launch page of any big release from a major AI company for a benefit it mentions only in passing, such as accessibility.
- The plan is a floor, not the whole search. For each category the plan names for `free-` searches tonight, also write 3 to 5 searches of your own in plain words, drawn from what tonight's news is talking about (a story you saw, a place, a kind of tool, the people affected), with no organization names or study terms needed. Log them with ids `free-<category>-<n>`, for example `free-education-2`.
- Cast a wide net: anything publicly reported where AI produced a concrete result is a candidate, whatever the outlet or the strength of the evidence. Weak evidence lowers the ratings; it is not a reason to leave something out (`CLAUDE.md`, "What qualifies").
- Follow promising links you meet along the way (a related result, a source an article cites). Log what you find that way with `found_by` set to `followed`.

## 3. Recent results: choose

Sort each candidate by when its result first became public or, for a status change, when it changed:

- **Recent:** take it to a decision now, through this section and section 4.
- **Older:** if it is already known, leave it, as "Known results" says. If it plainly fails a rule, log it as `skipped`. Otherwise save it as a `waiting` lead from what the search result or the page already open shows, with its date as far as you know it, and spend no search on it.
- **No date showing:** open the page it came from to date it. If it still has no date, treat it as older.

One exception: when a recent result builds on an older one that is not on the site (a journal paper for an earlier preprint, a follow-up trial, a withdrawal), add both now, linked with `updates`, so the new entry has its context.

This step is finished when every search and tracker in tonight's plan has run, every category named tonight has had its own `free-` searches, and every recent result found is an entry, logged as `skipped` or saved as a lead. If the searches or calls it may use run out first, save what is left as `waiting` leads and say so in the report.

Keep what qualifies under `CLAUDE.md` ("What qualifies", "What counts as a result" and "Outcomes"). Look for setbacks too: failed or null trials, withdrawn or reversed rollouts, and harm found in use, for any AI tool or kind of tool people use or are urged to use. A journal paper for a preprint, or any other change of status, is covered by "Dates and status changes", which may mean two entries.

There is no quota and no cap. Zero entries is a normal outcome on a quiet night, and dozens is normal on a busy one. Never lower the bar to add something, and never drop a qualifying result to keep the count down. Finish every recent result you find. A recent result becomes a lead only when it is blocked, or when the run itself is ending, as `CLAUDE.md` "Leads" defines them. Never add one because there are many results, a date is uncertain or a rating is a close call; the rules decide those. Record each lead as `CLAUDE.md` describes, `kind` included, and commit that file with the entries.

## 4. Verify and write

This section serves all three steps. For each item: check whether the result first appeared earlier (a preprint or announcement) and date it by that first appearance. Open the primary source and, when one exists, an independent report, starting from summaries as `CLAUDE.md` "Verification and sourcing" says. Every number must appear on a page you opened. Then write the entry as `data/entries/<id>.json` with `added` set to today, following `CLAUDE.md` for the fields, the outcome, the three ratings and the method. Reuse the existing project when there is one; otherwise create `data/projects/<id>.json` first. If a setback ends or pauses a project, update that project's status, date and note.

Then start one helper as a second reader for all the night's new entries, those from leads included. It opens each entry's primary source once and checks every number, name and date, the outcome and the ratings against `CLAUDE.md`, without seeing your notes. Fix what it finds, and say in the report how many entries it changed. If no helper can be started, say so in the report.

Before committing, reread each new entry against its sources once: numbers, names, dates, and whether the outcome and ratings follow the rubric. Then follow `CLAUDE.md` "Consistency": compare each new entry with one or two similar entries already on the site, and if you rated it differently, make sure the evidence differs.

## 5. Waiting leads

Work the `waiting` leads in `data/leads.json`, including those saved tonight, in the order `CLAUDE.md` "Leads" gives: most recent first. Stop when none is left, when tonight's lead limit is reached, or when only the 10 searches kept for blocked leads remain. Within the limit, leave room for the blocked leads that are due, up to 10. If fewer are due, use the rest here.

`python3 tools/known.py --leads N` prints the next N waiting leads in that order, then the blocked leads that are due. Use it instead of opening the whole file, and change the file with a short script.

For each lead, find its page as "Opening a lead" there says, then take it to a decision by the rules in sections 3 and 4: write it up, or log it as `skipped` with its reason. Remove it from the file either way. Keep it only if it is blocked, or if the budget runs out before you finish, and update it by the rules on tries.

Once this step's searches run out, you can still finish leads whose pages came up in tonight's searches, within the limit. Leads you did not reach stay unchanged.

## 6. Blocked leads

Work the `blocked` leads last tried 7 or more days ago, most recent first, in the same way (`--leads` lists them last). Leave the others alone. Stop when none is due, or when the lead limit or the budget is used up; due leads you did not reach stay due. If searches and room under the limit are left at the end, go back to section 5.

## 7. Log the night

Write `data/search_log/YYYY-MM-DD.json` in the format at the top of `tools/search_stats.py`. It is the only record of what you considered. Set `model` to the model you ran on, `helper_effort` to the effort level of the helpers, and record both:

- each search run: its `id`, the `query` as sent, the number of `results`, and how many of them were `known`. Log each tracker here too, under its own id: the plan reads these ids to see what has run;
- each new candidate item (anything you opened, or whose search result described an AI result in one of the categories): its `title`, `url`, `date` (when the news first became public), `category`, `found_by` (the ids of every search that surfaced it tonight, or `lead` or `followed`) and its `outcome`: `entry`, `lead` (still waiting or blocked when the run ended), `skipped` (left out) or `on-site` (already an entry). Add `entry_id` for `entry` and `on-site`, and for `skipped` a one-line `reason` naming the rule it failed, for example "usage counts only", "launch with nothing measured" or "could not verify the figures".

A result saved as a lead and then decided on the same night is one item: its final outcome, with the searches that found it in `found_by`. Leads from earlier nights that you did not reach need no record. Neither do known results, unless something new made you judge one again.

Search results that are plainly off-topic need no record. Then run `python3 tools/search_stats.py --check`.

## 8. Publish

- Run `python3 build.py --check`. Fix every problem it reports.
- Commit only new or changed files in `data/entries/`, `data/projects/`, `data/leads.json` and `data/search_log/`, with the message `Add N entries (YYYY-MM-DD)`. Pull with rebase first (another run may have pushed), then push to `main`. Pushing publishes the site.
- If nothing qualified, still commit tonight's search log (and `data/leads.json` if it changed), with the message `No entries (YYYY-MM-DD)`.

## 9. Report

Finish with a short message: the model you ran on, the helpers' effort level, how many searches ran, how many results were already known, how many entries were added, and for each its title, outcome and three ratings. Name any entry rated differently from similar entries already on the site, and why. Say whether recent results were finished, how many searches each step used, how many `waiting` and `blocked` leads were decided and tonight's limit, and how many `waiting` and `blocked` leads were open at the start and are open now. Then list every result left out tonight, one line each: its title and the reason you logged. Decide close calls yourself as `CLAUDE.md` "Consistency" says; list a question only when no rule covers the case, with the gap and the call you made. If none were added, say so in one line before that list.
