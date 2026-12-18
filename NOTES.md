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

## Open items

- **Search tracker:** after about 10 nightly logs, run `python3 tools/search_stats.py` and prune searches it flags (finds nothing, only duplicates, or only what other searches find).
- **Backfill:** decide whether to schedule it, once usage is clear.
- **Claude Conjectures** (Anthropic, 2026-12-17): the owner asked to hold off judging it; revisit.
- **Cards:** an idea, not adopted: put evidence right beside significance so a "Major" from a company preprint reads as such at a glance.
- **Leads:** `data/leads.json` holds results found but not yet written; the nightly run works through them first.
- **Model switches in runs (proposed, not adopted).** On 2026-12-18 a long interactive session tripped a safety filter for biology content and was switched from Opus 5.5 to Opus 5 mid-task, most likely from the volume of biology and medical design material read in one conversation (protein, antibody and RNA design, AI-generated antibiotics, mRNA delivery, gene-editing enzymes). Scheduled runs start fresh and read far less, so the risk per run is lower, but nothing in a run's report would show a switch. Two proposals to discuss:
  1. Each run names the model it ran on in its final report, so a switch shows up.
  2. For biology and chemistry design results, check figures against the abstract, results summary or press release rather than the full methods, and record only what was achieved and measured, never sequences, structures, synthesis steps or protocols. Entries already stay at that level; this makes it explicit and cuts what runs need to read. It does not change what qualifies.
