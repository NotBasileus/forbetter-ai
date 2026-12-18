# Working notes

For interactive sessions working on the site with its owner. The scheduled runs do not need this file: `CLAUDE.md` holds every rule they follow, and `prompts/` holds each run's steps. Keep this file short and current; record decisions here, not discussion.

## How the site runs

- **Publishing.** Every push to `main` builds and deploys to GitHub Pages at https://forbetter.ai. Check a deploy with the GitHub API (`/repos/NotBasileus/forbetter-ai/actions/runs?per_page=1`); the live site is cached for a few minutes, so a fetch right after a push can show the old page.
- **Nightly collector.** A scheduled task runs `prompts/collector.md` at 3:45 a.m. US Central, in a fresh session with this repository cloned. It commits as "For Better AI collector".
- **Roundup.** A scheduled task runs `prompts/digest.md` at 5:44 a.m. Central on the 14th and 28th. It writes a new issue into the owner's roundup doc (the task's own prompt names the doc) and commits fixes as "For Better AI roundup".
- **Backfill.** `prompts/backfill.md` and `data/backfill.json` exist but no scheduled task runs them. Off until the owner has looked at usage.

## Working rules for interactive sessions

- Work only in this repository. Never touch any other repository on the account.
- Commit with `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`, pull with rebase first, never force-push. Run `python3 build.py --check` before every commit.
- Open only links that came from a search result or an earlier page; a link built by hand triggers a site-approval prompt for the owner.
- No browser use in unattended runs. Never enter credentials or buy anything.
- Ask before changing rules in `CLAUDE.md`: the owner wants principles that apply across every field and country, not narrow special cases, and prefers to see the proposal first.

## Decisions so far (2026-12-18)

- **Significance measures size only.** Take the figures as reported; compare with what the same people had before (business as usual is valid); fixed thresholds in `CLAUDE.md`. How sure we are lives in `method` and `evidence`, never in significance.
- **The search window guides searching, not inclusion.** A qualifying result found outside it is still added; results more than 60 days old meet the past-results bar and stay out of the feed and roundup.
- **The nightly search log is the only record of what was left out**, with a one-line reason on each skipped item. `tools/search_stats.py` builds the search report from these logs.
- **Corrections start at launch.** All correction notes from building the site were dropped on 2026-12-18; from now on every change to a published entry gets one.
- **Outcomes:** an outcome that was not measured is a caveat; one that was measured and did not improve makes the result mixed or a setback.
- **Method is required on every entry** and shown small on cards and in full on entry pages.
- **Filters are multi-select** (2026-12-18): category, maturity, significance, outcome, evidence, region, organization type and method each take several values, matched as "any of" within a field and "all" across fields; links repeat the key (`?sig=major&sig=moderate`). Project, dates and search stay single.
- **Projects:** the feed can show one card per project ("One per project" view); filtering to a project shows its history.
- **Model switches in runs.** On 2026-12-18 a long interactive session was switched from Opus 5.5 to Opus 5 by a safety filter, most likely from the volume of biology design material it read. Adopted 2026-12-18: every run names its model in its final report and in the search log's `model` field; for biology and chemistry design results, figures come from the abstract, results summary or press release, never the methods, and entries never record sequences, structures, synthesis steps or protocols (`CLAUDE.md`, "Verification and sourcing").

## Open items

- **Search tracker:** after about 10 nightly logs, run `python3 tools/search_stats.py` and prune searches it flags (finds nothing, only duplicates, or only what other searches find).
- **Backfill:** not scheduled (owner, 2026-12-18). The owner may run a large batch later, once the open fixes are done; decide its exclusion record (below) then.
- **Leads:** `data/leads.json` holds results found but not yet written; the nightly run works through them first.

### Handed over from the 2026-12-18 build chat

Judgement calls to revisit if anyone questions them:
- **Rentosertib** (both entries): compared with placebo. Not confirmed whether placebo patients stayed on their usual lung-fibrosis drugs, which decides whether placebo counts as business as usual. Left `moderate`.
- **Flood Hub urban flash floods**: left `moderate` (matches US warnings on recall, more false alarms). It might be `major` as newly possible for cities with no flash-flood warnings at all, but no opened source says such places had none.
- **RhoAgent and Profluent**: kept `moderate` because their largest gains are best cases; their typical gains are smaller. **LLM trial error detection**: kept `moderate`; models range from about 2 to 3.5 times human reviewers. **Watch Duty**: `minor` because the source never names its 38% error baseline. **DeepMind SL2T**: `moderate` under the practical-first rule rather than `major` as newly possible.

Records and process:
- **Backfill has no exclusion record.** `prompts/backfill.md` writes no search log, so if it is scheduled, its left-out results go unrecorded. Decide when backfill is revisited.
- **First runs on the new rules:** read tonight's collector report (it now names its model and should work through all 8 leads), and check the December 28 roundup, the first with the checks-only second pass.

Questions for automating (raised 2026-12-18 while clearing the items above):
- **Changing an id.** `CLAUDE.md` says never change an id, but `build.py` requires the id to start with the date, so a wrong date cannot be fixed without one. Mollie Chopper's id was changed the day it was added. A rule is needed for later cases, for example: ids may change only before the entry reaches the feed or roundup, and otherwise the date stays with a correction note.
- **Maker-cited outside benchmarks.** Gemini Transcribe's figures were measured by Artificial Analysis, a separate firm, and cited by Google. It was rated `independent` after opening the firm's own pages. The rules do not say whether a run must open the outside party's page, or whether the maker's citation is enough; this one required opening it.
- **Unnamed comparison points.** For Seattle Green Light, no opened source names the baseline, so the caveat says so rather than repeating Boston's wording. Runs should state only the baseline a source names.
