# For Better AI

A public feed of real-world results from AI that helps people and the planet. Each entry says what happened, who did it, what changed, how far along it is, how significant it is, and how strong the evidence is, with links to the sources.

Most coverage of AI focuses on harms. This site exists to record the measurable good, honestly. Credibility is the whole point: an entry that overstates its result does more damage than a missing entry. When in doubt, leave it out or rate it lower.

## Repository layout

| Path | What it is |
| --- | --- |
| `data/entries/*.json` | One file per entry. The site is built from these. |
| `data/taxonomy.json` | Categories, rating scales and organization types. The single source of truth for allowed values. |
| `data/site.json` | Site name, tagline, base URL, custom domain, repo URL. |
| `build.py` | Validates entries and builds the site into `_site/`. Standard library only. |
| `static/` | `style.css` and `app.js`, copied into the built site. |
| `prompts/collector.md` | Instructions for the nightly research run. |
| `prompts/digest.md` | Instructions for the twice-monthly roundup. |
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
| `date` | When the result was published or announced (`YYYY-MM-DD`), not when you found it. |
| `added` | The day the entry was added to the site. |
| `title` | `<Short plain description>: <Project or organization name>`. Under 90 characters. |
| `project` | A stable slug for the project or program (e.g. `google-flood-hub`). Reuse it for later updates on the same project. |
| `category` | One id from `taxonomy.json`, chosen by where the benefit lands (see Categories). |
| `regions` | Countries or regions where it happened or applies; `Global` if worldwide. |
| `org_types` | Values from `taxonomy.json` `org_types`. |
| `maturity`, `significance`, `evidence` | Ids from `taxonomy.json` (see Ratings). |
| `significance_reason` | Under 12 words: why this significance level. |
| `who` | The organizations involved, one sentence. |
| `in_short` | One or two sentences for a general reader: what changes for people or the planet. No jargon, no acronyms, no numbers beyond one simple comparison. |
| `impact` | The measured result with its numbers and baseline. Every number must appear on a source page you opened. |
| `caveats` | The main limits: sample, setting, who measured it, what is not yet shown. Always present. |
| `in_detail` | Two to four sentences for professionals: method, scale, comparison point. Your own words; never copy the source's sentences. |
| `sources` | List of `{title, url, kind}`; `kind` is `primary` (paper, agency or organization page) or `independent` (coverage or evaluation by someone else). Primary first. |
| `updates` | Optional. The `id` of an earlier entry this one follows up. |
| `corrections` | Optional. List of `{date, note}` when a published entry is fixed. Never silently change a published number. |

## What qualifies

An entry needs, inside the search window, one of: a new real-world deployment or expansion, a trial or study result, a regulatory approval, or an independent evaluation, with a reported outcome.

Leave out: funding rounds, partnerships and deals, product launches without results, opinion pieces, predictions, market reports, and articles that only re-report an older result.

A project already on the site gets a new entry only for a material new result. Set `updates` to the earlier entry and say what changed in `in_short`.

Null or negative results on a project already covered are worth an entry too (for example, a promising tool that failed a larger trial). Reporting them is what makes the rest credible.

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

**Significance** (size of the step in its field, compared with the best existing approach, not with doing nothing):
- `major`: a step change, or something newly possible. Example: AlphaFold Kinome, a free multi-species map that narrows candidates far better than lab screens.
- `moderate`: a clear, measured improvement in a specific setting. Example: ECMWF's AI sub-seasonal model matching its physics model at about 1/200 of the energy.
- `minor`: a small or local gain, or confirmation of an earlier result.

Most entries are `moderate`. Use `major` rarely, and never for a result that only matches existing methods.

**Evidence**:
- `peer-reviewed`: published in a peer-reviewed journal.
- `independent`: measured or checked by someone other than the builder or operator (a regulator, auditor, outside evaluator).
- `self-reported`: only the organization that built or runs it reports the figures. Preprints count as self-reported.

## Categories

One category per entry, by where the benefit lands. Drug discovery goes to Health even at the lab stage; a general research tool with no single downstream area goes to Science & discovery. See `data/taxonomy.json` for the list and boundary rules.

## Don'ts

- Never invent or round a number away from its source. Never fill a gap from memory.
- Never change an entry's `id`, or delete a published entry; add a correction instead.
- Never pad: a night with no qualifying results adds nothing.
- No more than two new entries about the same organization per run.
