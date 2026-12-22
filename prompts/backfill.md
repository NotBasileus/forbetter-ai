# Backfill: past results from June 12, 2017 onward

You are adding past results to For Better AI, one year in one category per run. Read `CLAUDE.md` first, especially "What qualifies", "Past results (backfill)", "Outcomes" and "Ratings". Past results meet the same wide bar as new ones.

## 1. Pick the cell

- Run `python3 build.py --check` to confirm the repository is valid.
- Open `data/backfill.json`. Take the first cell whose `status` is `partial`, or else the first `todo` cell. Cells are listed newest year first.
- List the existing entries and projects so you can reuse projects and skip results already on the site. Read the cell's backfill log if it exists (`data/search_log/backfill/<year>-<category>.json`): its items were already considered.
- Run one backfill at a time. If another backfill run's commit for a cell appears while you work, pull before you write.

## 2. Search that year and category

Search at least 10 times for results published in that year in that category, several searches at a time. When a run covers a shorter window (such as one month of a year across all categories), search at least 3 times per category for that window, plus a decision on each lead in `data/leads.json` that falls in it and is `waiting`, or `blocked` and due (`CLAUDE.md` "Leads"). Cast a wide net over what was publicly reported that year: news stories, blog posts, trials and studies (including preprints and working papers), deployments, pilots, case studies, approvals and evaluations with a reported result, releases with a reported result for the people they serve, and setbacks (failed trials, withdrawn systems, harm found in use) for any AI tool or kind of tool people used or were urged to use. Write at least half of the searches yourself in plain words about what people experienced (for example "AI helped farmers 2024", "court using AI backlog 2024"), with no organization names or study terms; log them as `bf-<year>-<category>-<n>`. Review articles and systematic reviews from later years are good starting points, but each entry must be sourced to the result itself.

Leave out what `CLAUDE.md` leaves out: funding, deals, announcements and launches with no reported result, items with only expectations or projections, opinion pieces, predictions and market reports.

## 3. Write the entries

For each result, first check it is not already covered: search `data/entries/` and every file under `data/search_log/` for its source URLs, its project and its title. A result already on the site, even under another category or year, is `on-site`; reuse an existing project rather than creating a second one. Then open the primary source and, where one exists, an independent report, starting from summaries as `CLAUDE.md` "Verification and sourcing" says. Every number must appear on a page you opened; drop figures you cannot confirm. Skip results whose sources no longer open. Date each result by its first public appearance (often a preprint) and rate it as things stood on that date. A result that falls outside the cell or window is written all the same, once it passes every rule on its own sources; do not hold it as a lead for its date alone. Write the entry by `CLAUDE.md` for the fields, the outcome, the three ratings and the method, run its "Consistency" check, reuse or create its project, and set `added` to today. A later status change, such as journal publication of a preprint, is its own entry linked with `updates`, as `CLAUDE.md` describes.

When a project has several results in the period, add them as separate entries linked with `updates`, oldest first, so the project's history reads in order. Keep project statuses current.

There is no fixed number. Finish every result the cell's searches find, writing it up or logging it as `skipped` with its reason. Leave a lead only when it is `blocked` as `CLAUDE.md` "Leads" defines it, never because the cell has many results or to publish sooner. If the run itself is ending, stop at a finished entry, set the cell to `partial`, and list what remains in its `notes` so the next run continues there.

## 4. Log the run

Write or extend `data/search_log/backfill/<year>-<category>.json` in the same format as the nightly log (`prompts/collector.md`, section 7): `date` (today), `model` (the model you ran on), each search with an id of your choosing (such as `bf-2024-health-1`), and every candidate item with its outcome and, for `skipped`, a one-line reason naming the rule it failed. When extending a log from an earlier run on the cell, append to its searches and items. Then run `python3 tools/search_stats.py --check`.

## 5. Record progress and publish

- Update the cell in `data/backfill.json`: `added` (running total for the cell), `last_run` (today), a short `notes` line on what remains, and `status`: `done` when the cell's reported results are covered, otherwise `partial`.
- Run `python3 build.py --check` and fix every problem.
- Commit the new and changed files in `data/entries/`, `data/projects/`, `data/search_log/backfill/`, `data/leads.json` and `data/backfill.json` with the message `Backfill <year> <category>: N entries`. Pull with rebase first, then push to `main`.

## 6. Report

Finish with a short message: the model you ran on, the cell worked on, how many searches ran, how many entries were added, how many setbacks among them, any entry rated differently from similar entries already on the site and why, and the cell's new status. Decide close calls yourself as `CLAUDE.md` "Consistency" says; list a question only when no rule covers the case, with the gap and the call you made. If every cell is `done`, say that the backfill is complete and change nothing.
