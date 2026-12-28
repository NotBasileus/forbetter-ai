# Working notes

A rolling scratchpad for interactive sessions: how the site runs, and the issues being worked through now. The scheduled runs do not need it. `CLAUDE.md` holds every rule and `prompts/` holds each run's steps, so once an issue is settled, put the outcome there and delete it here. This repository is public: write nothing here you would not publish.

## How the site runs

- **Publishing.** Every push to `main` builds and deploys to GitHub Pages at https://forbetter.ai. Check a deploy with the GitHub API (`/repos/NotBasileus/forbetter-ai/actions/runs?per_page=1`); the live site is cached for a few minutes, so a fetch right after a push can show the old page.
- **Nightly collector.** A scheduled task runs `prompts/collector.md` each night in a fresh session and pushes to `main`. It commits as "For Better AI collector". Trackers run every night; every other search runs once a week, on the night `schedule` in `data/search.json` gives it. Sunday and Monday are leads nights: trackers, then leads. Saved leads are limited to 60 on a leads night and 30 on a search night.
- **Twice-monthly check.** A scheduled task runs `prompts/digest.md` on the 14th and 28th: a second check of new entries and a refreshed search report, committed as "For Better AI roundup".
- **Backfill.** `prompts/backfill.md` and `data/backfill.json` exist but no scheduled task runs them.

## Working rules for interactive sessions

- Work only in this repository.
- Commit with `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`, pull with rebase first, never force-push. Run `python3 build.py --check` before every commit.
- Leave personal names out of commits, pull request descriptions and files.
- Open only links that came from a search result or an earlier page.
- No browser use in unattended runs. Never enter credentials or buy anything.
- Ask the owner before changing rules in `CLAUDE.md`, and show the proposal first.

## Open items

- **First runs on the current rules.** Read the next collector report (it should finish the recent window first, then work the `waiting` and then the `blocked` leads in `data/leads.json`) and the December 28 twice-monthly check, the first without a roundup issue. The scheduled task's own prompt for that check may still mention the roundup issue.
- **Lead list size.** Older results now wait as leads. After two weeks on this order, compare the `waiting` count in the nightly reports; if it is still climbing, revisit the order, or the searches kept for each step, since the oldest leads are reached last.
- **Weekly rotation and leads nights.** Started December 29, 2026; the first leads night is Sunday, January 3, 2027. Around January 28, compare recent results per week with December's nightly searches, and watch the `waiting` lead count, to decide whether to keep them.
- **Helpers at medium effort.** Started with the rotation; runs before it used extra-high. After about a week, check a sample of entries from both against their sources, without saying which is which, and compare wrong facts, wrong ratings and wrong skips per item. That way the smaller number of searches does not affect the comparison. If medium is clearly worse, try high before going back to extra-high.
- **Search tracker.** After about six weeks of the weekly rotation, run `python3 tools/search_stats.py` and prune the searches it flags.
- **Backfill.** Not scheduled. If the owner runs a batch later, start with one cell and check its cost.

## Rule gaps

Cases no rule covers yet, each with the call made meanwhile. None open.
