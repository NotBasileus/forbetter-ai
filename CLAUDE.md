# For Better AI

A public feed of real-world results from AI that helps people and the planet. Each entry says what happened, who did it, what changed, how far along it is, how significant it is, and how strong the evidence is, with links to the sources.

Most coverage of AI focuses on harms. This site exists to record the measurable good, honestly. Credibility is the whole point: an entry that overstates its result does more damage than a missing entry. When in doubt, leave it out or rate it lower.

## Repository layout

| Path | What it is |
| --- | --- |
| `data/entries/*.json` | One file per entry. The site is built from these. |
| `data/projects/*.json` | One small record per project: name, one-line description, status. Every entry belongs to a project. |
| `data/taxonomy.json` | Categories, rating scales, outcomes, project statuses and organization types. The single source of truth for allowed values. |
| `data/backfill.json` | The year-by-category checklist for adding past results (2020 onward). |
| `data/site.json` | Site name, tagline, base URL, custom domain, repo URL. |
| `build.py` | Validates entries and builds the site into `_site/`. Standard library only. |
| `static/` | `style.css` and `app.js`, copied into the built site. |
| `prompts/collector.md` | Instructions for the nightly research run. |
| `prompts/digest.md` | Instructions for the twice-monthly roundup. |
| `prompts/backfill.md` | Instructions for adding past results, one year and category per run. |
| `.github/workflows/deploy.yml` | Builds and publishes to GitHub Pages on every push to `main`. |

## Commands

- `python3 build.py --check` validates every entry and exits non-zero on any problem. Run it before every commit.
- `python3 build.py` validates and builds the site into `_site/`.
- `python3 -m http.server -d _site 8000` previews the built site at http://localhost:8000.

## Entry format

File name: `data/entries/<id>.json`, where `id` is `YYYY-MM-DD-short-slug` using the entry's `date`.

| Field | Rule |
| --- | --- |
| `id` | Same as the file name without `.json`. Lowercase letters, digits and hyphens. Never change it once published. |
| `date` | When the result first became public (`YYYY-MM-DD`): the earliest of preprint, report, announcement or paper. Not when you found it, and not when a later version appeared. |
| `added` | The day the entry was added to the site. |
| `title` | `<Short plain description>: <Project or organization name>`. Under 90 characters. |
| `project` | The slug of a file in `data/projects/` (e.g. `google-flood-hub`). Reuse it for every later result on the same project; create the project file first if it is new. |
| `category` | One id from `taxonomy.json`, chosen by where the benefit lands (see Categories). |
| `regions` | Countries or regions where it happened or applies; `Global` if worldwide. |
| `org_types` | Values from `taxonomy.json` `org_types`. |
| `maturity`, `significance`, `evidence` | Ids from `taxonomy.json` (see Ratings). |
| `outcome` | `advance`, `mixed` or `setback` (see Outcomes). |
| `significance_reason` | Under 12 words: why this significance level. |
| `who` | The organizations involved, one sentence. |
| `in_short` | One or two sentences for a general reader: what changes for people or the planet. No jargon, no acronyms, no numbers beyond one simple comparison. |
| `impact` | The measured result with its numbers and baseline. Every number must appear on a source page you opened. |
| `caveats` | The main limits: sample, setting, who measured it, what is not yet shown. Always present. |
| `in_detail` | Two to four sentences for professionals: method, scale, comparison point. Your own words; never copy the source's sentences. |
| `sources` | List of `{title, url, kind}`; `kind` is `primary` (paper, agency or organization page) or `independent` (coverage or evaluation by someone else). Primary first. |
| `updates` | Optional. The `id` of an earlier entry this one follows up. |
| `corrections` | Optional. List of `{date, note}` when a published entry is fixed. Never silently change a published number. |

## Project records

File name: `data/projects/<id>.json`. Fields: `id` (same as file name), `name` (how people know it, e.g. "Google Flood Hub"), `description` (one plain sentence on what it is), `status` (`active`, `paused`, `ended` or `replaced`). When status is not `active`, also set `status_date` (`YYYY-MM-DD`) and `status_note` (one sentence on what happened, e.g. "Withdrawn after a validation study found it missed most cases."). A project is a specific system, program or deployment, not a company: "Google Flood Hub", not "Google".

There are no project pages: filtering the feed to one project shows its whole history, with the project's description and status above it.

## Outcomes

- `advance`: the result moves the work forward. Most entries.
- `mixed`: some outcomes improved and others did not (for example, better detection but no change in patient outcomes).
- `setback`: a failed or null trial, a rollout reversed or ended, harm or bias found in use, or results that did not hold up when repeated.

A setback gets an entry only when the project is already on the site, or was used or promoted widely enough that readers would reasonably assume it works. This is a record of AI's real-world results, not a list of every failed product. When a setback ends a project, also update the project's `status`.

A setback is not a correction. A correction fixes a mistake on this site; a setback records something that happened in the world.

## What qualifies

An entry needs, inside the search window, one of: a new real-world deployment or expansion, a trial or study result, a regulatory approval, an independent evaluation, or a major release (below), with a reported outcome.

A major release puts a new capability directly in the hands of the people it helps, in one of the categories: for example, an accessibility feature in a widely used product, or a free tool for clinicians or farmers. It qualifies when it is generally available (not a waitlist, beta, preview or demo), widely used or promoted, and backed by at least one measured result: a benchmark or evaluation against the previous best tool, or documented use by the people it serves. File it under the category where the benefit lands, and only when the release itself describes that benefit. Rate maturity `in-use` or `at-scale`, and say in `caveats` what has not been measured for the people it is meant to help. Big launches often carry their public benefit as a secondary angle (accessibility in a productivity tool), so read the launch page for it. General-purpose model launches, models for developers, and coding or business tools do not qualify on their own.

Leave out: funding rounds, partnerships and deals, launches with no measured result or no direct benefit, betas and previews, opinion pieces, predictions, market reports, and articles that only re-report an older result.

A project already on the site gets a new entry only for a material new result. Set `updates` to the earlier entry and say what changed in `in_short`.

Null or negative results on a project already covered are worth an entry too (for example, a promising tool that failed a larger trial). Reporting them is what makes the rest credible.

## Dates and status changes

Date every result by when it first became public. Many results appear first as a preprint, a report or a press release, and only later in a journal. Before writing an entry from a journal paper or news story, check for an earlier preprint or announcement of the same result.

When a result already recorded changes status on a rated field, the change is a separate entry, never an edit to the earlier one. Examples: a preprint passes peer review; an outside group checks it; a pilot moves into routine or real-time use; a regulator approves it; it is withdrawn. The new entry is dated to the change, sets `updates` to the earlier entry, and says in `in_short` what changed. Rate it for the change itself: a peer-reviewed confirmation with unchanged figures is `minor` significance; a withdrawal or failed check is a `setback`. If the published figures differ from the preprint's, give the new figures and say how they changed.

If you find the status change first and the original result is not on the site, add both: the original dated to its first public appearance and rated as things stood then, and the status change linked to it with `updates`. The original may fall before the search window; the later status change is what qualifies it.

## Verification and sourcing

- Open (fetch) the primary source and, when one exists, an independent report. A search snippet is not a source.
- Every number in `impact`, `in_detail` and `caveats` must appear on a page you opened. Drop any figure you cannot confirm.
- If the only source for a figure is the organization that built or runs the project, `evidence` is `self-reported`.
- Write everything in your own words. No quotations longer than a short phrase, and at most one per entry.
- Do not copy images, charts or long passages from sources.

## Writing style

Plain words for a general reader. Sentences under 25 words. No hype: avoid "revolutionary", "breakthrough", "game-changing", "transformative" and similar. No emoji. State results as measured ("cut overloads 31% in simulation"), never as potential ("could transform grids").

## Ratings

The three ratings are independent. A lab result can be Major; a nationwide rollout can be Minor. Significance assumes the reported result holds; Evidence says how far to trust it.

**Maturity** (where this result stands, not the parent project):
- `early`: lab, simulation or benchmark only. Example: DeepMind's CANOS grid models, tested only on simulated networks.
- `tested`: a trial or pilot with real people or places. Example: RaDaR's randomized trial with doctors on past cases.
- `in-use`: routine use by at least one real operator.
- `at-scale`: many sites, a national program, or millions of people.

**Significance** (how much the result changes what is known or done in its field, in either direction, compared with the best existing approach, not with doing nothing):
- `major`: a step change, or something newly possible. Example: AlphaFold Kinome, a free multi-species map that narrows candidates far better than lab screens. A setback is major when it overturns something widely relied on.
- `moderate`: a clear, measured change in a specific setting. Example: ECMWF's AI sub-seasonal model matching its physics model at about 1/200 of the energy.
- `minor`: a small or local change, or confirmation of an earlier result.

Most entries are `moderate`. Use `major` rarely, and never for a result that only matches existing methods.

**Evidence**:
- `peer-reviewed`: published in a peer-reviewed journal.
- `independent`: measured or checked by someone other than the builder or operator (a regulator, auditor, outside evaluator).
- `self-reported`: only the organization that built or runs it reports the figures. Preprints count as self-reported.

## Categories

One category per entry, by where the benefit lands. Drug discovery goes to Health even at the lab stage; a general research tool with no single downstream area goes to Science & discovery. See `data/taxonomy.json` for the list and boundary rules.

## Past results (backfill)

The site covers results from January 2020 onward. Past results are added by the backfill run (`prompts/backfill.md`), working through `data/backfill.json` newest year first. The bar for past results is higher than for new ones: a peer-reviewed or independent result, a deployment with measured outcomes, an approval that was the first of its kind, or a major release (see What qualifies) that was the first of its kind for the people it serves. Routine regulatory clearances are left out. Rate each past entry as things stood on its `date`; later progress goes in later entries on the same project (see Dates and status changes). A past preprint that later passed peer review or an independent check meets the bar, entered together with that later status change.

The RSS feed only carries entries whose `date` is within 60 days of their `added` date, so past results never flood subscribers.

## Don'ts

- Never invent or round a number away from its source. Never fill a gap from memory.
- Never change an entry's `id`, or delete a published entry; add a correction instead.
- Never pad: a night with no qualifying results adds nothing.
- No more than two new entries about the same organization per run.
