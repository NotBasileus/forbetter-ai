# Working notes

For interactive sessions working on the site with its owner. The scheduled runs do not need this file: `CLAUDE.md` holds every rule they follow, and `prompts/` holds each run's steps. Keep this file short and current; record decisions here, not discussion.

## How the site runs

- **Publishing.** Every push to `main` builds and deploys to GitHub Pages at https://forbetter.ai. Check a deploy with the GitHub API (`/repos/NotBasileus/forbetter-ai/actions/runs?per_page=1`); the live site is cached for a few minutes, so a fetch right after a push can show the old page.
- **Nightly collector.** A scheduled task runs `prompts/collector.md` at 3:45 a.m. US Central, in a fresh session with this repository cloned. It commits as "For Better AI collector".
- **Twice-monthly check.** A scheduled task runs `prompts/digest.md` at 5:44 a.m. Central on the 14th and 28th: a second check of new entries and a refreshed search report, committed as "For Better AI roundup". Since 2026-12-18 it writes no roundup issue (the digest was a relic of the site's first idea); the scheduled task's own prompt must be updated to match.
- **Backfill.** `prompts/backfill.md` and `data/backfill.json` exist but no scheduled task runs them. Each run logs to `data/search_log/backfill/<year>-<category>.json`, checks for duplicates against all entries and logs, and runs one at a time. Backfilled entries get no separate second check.

## Working rules for interactive sessions

- Work only in this repository. Never touch any other repository on the account.
- Commit with `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`, pull with rebase first, never force-push. Run `python3 build.py --check` before every commit.
- Open only links that came from a search result or an earlier page; a link built by hand triggers a site-approval prompt for the owner.
- No browser use in unattended runs. Never enter credentials or buy anything.
- Ask before changing rules in `CLAUDE.md`: the owner wants principles that apply across every field and country, not narrow special cases, and prefers to see the proposal first.

## Decisions so far (2026-12-18)

- **Significance measures size and what changed** (revised 2026-12-18). Take the figures as reported; compare with what the same people had before. Wellbeing outcomes (health, safety, learning, livelihoods, the planet) can be major; efficiency outcomes (time, cost, staff, throughput) need three times better for moderate and are never major; effects in SD: 0.1 moderate, 0.5 major. How sure we are lives in `method` and `evidence`, never in significance.
- **The search window guides searching, not inclusion.** A qualifying result found outside it is still added; results more than 60 days old meet the past-results bar and stay out of the feed and the twice-monthly check.
- **The nightly search log is the only record of what was left out**, with a one-line reason on each skipped item. `tools/search_stats.py` builds the search report from these logs.
- **Corrections start at launch.** All correction notes from building the site were dropped on 2026-12-18; from now on every change to a published entry gets one.
- **Outcomes:** an outcome that was not measured is a caveat; one that was measured and did not improve makes the result mixed or a setback.
- **Method is required on every entry** and shown small on cards and in full on entry pages.
- **Filters are multi-select** (2026-12-18): category, maturity, significance, outcome, evidence, region, organization type and method each take several values, matched as "any of" within a field and "all" across fields; links repeat the key (`?sig=major&sig=moderate`). Project, dates and search stay single.
- **Projects:** the feed can show one card per project ("One per project" view); filtering to a project shows its history.
- **Wide net for inclusion** (owner, 2026-12-18). Anything publicly reported or discussed where AI produced a concrete result is in: news, blogs, preprints, working papers, vendor and agency pages. No notability or evidence bar; weak evidence shows in `method`, `evidence` and `significance`. Still out: funding, deals, announcements or launches with no reported result, expectation-only items, opinion, predictions, market reports, re-reports, and machine-written coverage as a source. Setbacks count for any tool or kind of tool people use or are urged to use. Outside researchers' preprints are `independent`. Past results meet the same bar. Searches add plain-language `open-` queries per category and 3 to 5 run-written `free-` queries.
- **Model switches in runs.** On 2026-12-18 a long interactive session was switched from Opus 5.5 to Opus 5 by a safety filter, most likely from the volume of biology design material it read. Adopted 2026-12-18: every run names its model in its final report and in the search log's `model` field; for biology and chemistry design results, figures come from the abstract, results summary or press release, never the methods, and entries never record sequences, structures, synthesis steps or protocols (`CLAUDE.md`, "Verification and sourcing").

## Open items

- **Search tracker:** after about 10 nightly logs, run `python3 tools/search_stats.py` and prune searches it flags (finds nothing, only duplicates, or only what other searches find).
- **Backfill:** not scheduled (owner, 2026-12-18). The owner may run a large batch later, once the open fixes are done; start with one cell and check its cost.
- **Leads:** `data/leads.json` holds results found but not yet written; the nightly run works through them first.

### Handed over from the 2026-12-18 build chat

Judgement calls to revisit if anyone questions them:
- **Rentosertib** (both entries): compared with placebo. Not confirmed whether placebo patients stayed on their usual lung-fibrosis drugs, which decides whether placebo counts as business as usual. Left `moderate`.
- **Flood Hub urban flash floods**: left `moderate` (matches US warnings on recall, more false alarms). It might be `major` as newly possible for cities with no flash-flood warnings at all, but no opened source says such places had none.
- **RhoAgent and Profluent**: kept `moderate` because their largest gains are best cases; their typical gains are smaller. **LLM trial error detection**: kept `moderate`; models range from about 2 to 3.5 times human reviewers. **Watch Duty**: `minor` because the source never names its 38% error baseline. **DeepMind SL2T**: `moderate` (better benchmark score on a wellbeing outcome), not `major` as newly possible.

Records and process:
- **First runs on the new rules:** read tonight's collector report (it now names its model and should work through all 8 leads), and check the December 28 twice-monthly check, the first without a roundup issue.

Backfill windows run so far: the 2026 backfill in nine windows (PRs 8 to 16, January to October 2026) and Q4 2025 (PR 21). Their per-window review questions were all answered, and the answers are in `CLAUDE.md` and the prompts. The calls behind each entry are in its `caveats` and the search logs.

Decided 2026-12-18 after the 2026 backfill (now in `CLAUDE.md` and `prompts/backfill.md`):
- Results found outside a run's window are written when they pass every rule on their own sources, never held for their date alone.
- Month-only dates: earliest exact date found elsewhere, else the reporting page's publication date, else the 1st of the month, noted in `caveats`.
- A claimed solution to a long-open problem rates no higher than `moderate` until someone other than its authors checks it; the check is its own `major` entry. Existing math entries are not yet re-rated.
- No bare assertions or rumours: a result needs a figure, outcome, count or user account, and the source must say what the AI did.
- When a primary page will not open, figures may come from coverage that cites it, labelled in `impact`.
- Month windows: at least 3 searches per category plus lead rechecks.
- Independence: any author from the builder or operator makes a result `self-reported`; the ALEKS entry was corrected to match.
- Program credit: the AI must be central to the work measured; a small piece of a much larger result does not qualify (reworded "Credit the AI only with what the comparison isolates").
- The four significance calls (Sanford cap, seagrass map, Xaira typical target, Ontario audit) stand. Biology design results stayed as leads until 2026-12-19 (see below).
- Applied to existing entries: DeepMind Lean proofs, OpenAI Astra and OpenAI's October math release re-rated `major` to `moderate` with corrections. Entries that no longer qualify (WildObs, IRC SignpostChat, Vision Zero South West, Midland fleet, Oracle Opower) were deleted on the owner's instruction (the site is still being built; the never-delete rule applies once it is live). Their log items now read `skipped` with the reason.

Decided 2026-12-19 after the Q4 2025 window (now in `CLAUDE.md` and the run prompts):
- Runs decide close calls themselves by the rules, taking the lower reading when two fit, and record the call in the entry's `caveats` or the search log item's `reason`. A question is raised only when no rule covers the case. Interactive sessions follow the same rule and add to "Rule gaps" below instead of writing a question section per window.
- Journal peer review counts as the outside check for a claimed solution to a long-open problem.
- When the outcomes that count point to different significance levels, rate the lower. PaddyMitra was corrected from `moderate` to `minor` on this basis.
- When an earlier result is added after a later entry on the same project, the later entry's empty `updates` is set to it, with no correction note. Applied to UNEP MARS, DeepMind's cyclone Nature entry and Eedi's 2026 trial.
- Sourcing is uniform across fields: start from abstracts, conclusions, summaries and articles, and open full papers or reports only for necessary missing data. The biology-specific rule was dropped; entries still never record sequences, structures, synthesis steps or protocols. Held biology leads (Anthropic's enzyme system, StriMap, SynthID Bio; Pinal and Helmholtz were already there) are in `data/leads.json` for normal handling.

Rule gaps (cases no rule covers yet; each with the call made meanwhile):
- None open.

To revisit if safety filters trigger again:
- **Biology and chemistry design material.** The model switch on 2026-12-18 most likely came from reading a lot of biology design material. If it happens again, consider a field-specific limit, such as abstracts and press releases only for protein, RNA, drug and enzyme design, or a separate run for those results.

Questions for automating (raised 2026-12-18 while clearing the items above):
- **Changing an id.** `CLAUDE.md` says never change an id, but `build.py` requires the id to start with the date, so a wrong date cannot be fixed without one. The owner decided (2026-12-18) that the id follows the corrected date, as it would in an automated run; Mollie Chopper's id was changed this way. `CLAUDE.md` now says so: when a correction changes `date`, the `id` changes with it and the correction names the old id.
