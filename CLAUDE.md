# For Better AI

A public feed of real-world results from AI that helps people and the planet. Each entry says what happened, who did it, what changed, how far along it is, how significant it is, and how strong the evidence is, with links to the sources.

Most coverage of AI focuses on harms. This site exists to record the measurable good, honestly. The net is wide: anything publicly reported or discussed where AI produced a concrete result belongs here, and the ratings say how far to trust it. Credibility is the whole point: an entry that overstates its result does more damage than a missing entry. When in doubt about a figure, leave the figure out; when the figures fit two ratings, choose the lower one.

## Repository layout

| Path | What it is |
| --- | --- |
| `data/entries/*.json` | One file per entry. The site is built from these. |
| `data/projects/*.json` | One small record per project: name, one-line description, status. Every entry belongs to a project. |
| `data/taxonomy.json` | Categories, rating scales, outcomes, project statuses and organization types. The single source of truth for allowed values. |
| `data/backfill.json` | The year-by-category checklist for adding past results (June 12, 2017 onward). |
| `data/leads.json` | Results found but not yet decided, either waiting their turn or blocked (see Leads). The nightly run works them after the recent results. Not published. |
| `data/search.json` | The nightly search plan: queries by category, the sites to search, the weekly schedule (trackers run every night, everything else once a week) and the nightly lead limits. Each search has a stable id. Not published. |
| `data/search_log/` | One file per night: which searches ran, and every new result considered with what became of it. The only record of what was left out. Not published. |
| `data/search_report.md` | Which searches are finding results and which are flagged for review, from `tools/search_stats.py`. Not published. |
| `tools/` | `search_plan.py` prints tonight's searches; `known.py` says whether a result is already on the site, a lead or left out before; `search_stats.py` summarizes the search logs. Standard library only. |
| `data/site.json` | Site name, tagline, base URL, custom domain, repo URL. |
| `NOTES.md` | Rolling scratchpad for interactive sessions: how the site runs and issues being worked through. The scheduled runs do not need it. |
| `build.py` | Validates entries and builds the site into `_site/`. Standard library only. |
| `static/` | `style.css` and `app.js`, copied into the built site. |
| `prompts/collector.md` | Instructions for the nightly research run. |
| `prompts/digest.md` | Instructions for the twice-monthly check: a second check of new entries and the search report. |
| `prompts/backfill.md` | Instructions for adding past results, one year and category per run. |
| `.github/workflows/deploy.yml` | Builds and publishes to GitHub Pages on every push to `main`. |

## Commands

- `python3 build.py --check` validates every entry and exits non-zero on any problem. Run it before every commit.
- `python3 build.py` validates and builds the site into `_site/`.
- `python3 -m http.server -d _site 8000` previews the built site at http://localhost:8000.
- `python3 tools/known.py URL ...` checks addresses against everything already recorded, and `--find WORDS` searches titles; use it instead of reading the data files.
- `python3 tools/search_plan.py` lists tonight's searches; `python3 tools/search_stats.py` writes the search report (`--check` only validates the logs).

## Entry format

File name: `data/entries/<id>.json`, where `id` is `YYYY-MM-DD-short-slug` using the entry's `date`.

| Field | Rule |
| --- | --- |
| `id` | Same as the file name without `.json`. Lowercase letters, digits and hyphens. Never change it once published, except that when a correction changes `date`, the `id` changes with it; note the old id in the correction, and update every reference to it in the repository (other entries' `updates`, `entry_id` in search logs, leads). |
| `date` | When the result first became public (`YYYY-MM-DD`): the earliest of preprint, report, announcement or paper. Not when you found it, and not when a later version appeared. |
| `added` | The day the entry was added to the site. |
| `title` | `<Short plain description>: <Project or organization name>`. Under 90 characters. |
| `project` | The slug of a file in `data/projects/` (e.g. `google-flood-hub`). Reuse it for every later result on the same project; create the project file first if it is new. |
| `category` | One id from `taxonomy.json`, chosen by where the benefit lands (see Categories). |
| `regions` | Countries or regions where it happened or applies; `Global` if worldwide. |
| `org_types` | Values from `taxonomy.json` `org_types`. |
| `maturity`, `significance`, `evidence` | Ids from `taxonomy.json` (see Ratings). |
| `method` | One id from `taxonomy.json` `methods`: how the result was compared (see Ratings). Required on every entry. |
| `outcome` | `advance`, `mixed` or `setback` (see Outcomes). |
| `significance_reason` | Under 12 words: what the result was compared with and how much it changed, or that there was no usable comparison. |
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

The outcome says which way the result went. `caveats` say what it did not cover and how far to trust it. Nearly every entry has caveats; they never decide the outcome on their own.

First decide which outcomes count: the ones the study or deployment set out to measure (its primary or pre-specified outcomes), and the one closest to the benefit the source claims. Exploratory findings, subgroup differences and minor secondary measures go in `caveats`.

- `advance`: every outcome that counts improved, or held steady where that was the goal (for example, matching doctors' accuracy at lower cost). A trade-off that leaves overall performance about level, such as catching more cases with more false alarms, also counts as holding steady; describe it in `in_short` or `caveats`. Most entries.
- `mixed`: at least one outcome that counts improved, and another that counts was measured and did not improve or got worse (for example, better clinician notes but no change in patient recovery). Also use it when the result held up in some of the main tasks, sites, tools or groups tested and failed in others, or when a measured harm rose enough to cancel part of the benefit (for example, many more false alarms for few extra cases caught).
- `setback`: no outcome that counts improved (a failed or null trial); a rollout reversed or ended; harm or bias found in use; or results that did not hold up when repeated.

The test: an outcome that was not measured is a caveat. An outcome that was measured and did not improve makes the result `mixed` or a `setback`.

A follow-up entry (peer review, replication, a later version) takes the outcome of the result it reports. If the confirmed figures no longer show the gain, it is a `setback`.

For `mixed` and `setback` entries, the `title` and `in_short` say what did not work, not only what did.

A setback gets an entry whenever a published result shows an AI tool, or a kind of AI tool that people use or are being urged to use (AI tutors, AI scribes, chatbots for public services), failing to help or causing harm. When a setback ends a project, also update the project's `status`.

A setback is not a correction. A correction fixes a mistake on this site; a setback records something that happened in the world.

## What qualifies

The site casts a wide net over what is publicly reported or discussed. Every entry, at any maturity, needs only:

- AI playing a named part in the work: the source says what the AI did;
- a concrete reported result in one of the categories, checkable on a page you opened: a figure, an outcome, a count of things done, or the account of the people it is for. A bare assertion ("10 times faster" with nothing behind it, "outperforms" with no figure) or a rumour is not a result;
- publication anywhere public: a news article, blog post, paper, preprint, working paper, report, an organization's or agency's own page, or a release people can use.

There is no notability or evidence bar for inclusion. Who reported a result goes in `evidence`, how it was compared in `method`, how big it was in `significance` and how far it has got in `maturity`. Lab and benchmark results, preprints, working papers, vendor case studies, local pilots, open models, previews and betas all qualify; weak evidence gives low ratings, not a missing entry. The one exception is coverage that is itself machine-written (automated paper summaries, AI-generated news): it never counts as a source, so open the result it describes.

An entry records one of: a trial or study result, a new deployment or expansion, a release, a regulatory approval, or an independent evaluation. An outside evaluation of a tool or program already in use is an entry in its own right, even if its launch never had one; create the project if needed. When the project is already on the site, set `updates` to its latest entry.

A release (a product, feature, model or tool) counts when it clears the bar. An announcement of something people cannot yet use never qualifies; the release counts once it is available and there is a reported result. The strongest results for any release come from the people it is for: how it performs on their own use (their speech, photos, fields or cases), or a test with them. Its maturity follows what is confirmed (see Ratings): a preview, beta or model for developers is `early`; a general release that people are confirmed to use is `in-use` or `at-scale`. Say in `caveats` what has not been measured for the people it is meant to help. Big launches often carry their public benefit as a secondary angle (accessibility in a productivity tool), so read the launch page for it. General-purpose models and coding or business tools qualify only when the source itself describes a benefit in a category.

Leave out: funding rounds, partnerships and deals, announcements and launches with no reported result, items whose only figures are expectations or projections, opinion pieces, predictions, market reports, and articles that only re-report an older result. Popularity or excitement is a reason to look closely, never a reason to rate something higher.

Date never excludes a qualifying result. The search window tells a run where to look, not what to keep: a result found outside it is still added, after it is checked on its own sources against every rule here. The nightly run finishes recent results first and saves older ones as leads to work next (see Leads); that changes when they are decided, never whether they qualify. A result that first became public more than 60 days ago is added the same way, and the feed leaves it out, so subscribers only get recent news.

A project already on the site gets a new entry only for a material new result. Set `updates` to the earlier entry and say what changed in `in_short`.

Null or negative results on a project already covered are worth an entry too (for example, a promising tool that failed a larger trial). Reporting them is what makes the rest credible.

## What counts as a result

A result is a measured change for people or the planet, or a measured comparison of how well the AI does its job (accuracy, speed, cost). Outside academic papers, other kinds of figures often stand in its place. Judge them by these principles; the examples illustrate and are not a complete list.

- **Use is not benefit.** Counts of users, downloads, queries answered or images processed show that something is used. They support `maturity`. When a published article reports nothing more than use or coverage (every notice now checked, a million questions answered), it still gets an entry, with `method` `none` and `significance` `minor`, and `caveats` say no benefit was measured. Counts of things done because of the AI (leaks fixed, alerts acted on, cases cleared) are a result; with nothing to compare them against, the `method` is `none`.
- **Measured, not projected.** Projections, targets and expected savings are never results and never qualify an item on their own. In an entry that qualifies for another reason, they may appear in `in_short` or `impact` only when plainly labeled as expected, beside what was measured. A figure worked out with a model from measured data (fuel saved estimated from fewer stops) may appear in `impact` only when labeled as an estimate and given beside the measured figure it comes from; rate on the measured figure. If the source gives only estimates and never says what was measured, the `method` is `not-stated`. Leave out equivalences such as "the same as taking X cars off the road".
- **Credit the AI only with what the comparison isolates.** When the AI is one part of a program (new staff, funding, rules and an AI tool together), say what the AI did and whether the source separates its effect. If it does not, the entry still goes in when the AI is central to the work measured (what the program is built around, or the main new element where the result was measured); the `title` and `in_short` credit the program and `caveats` say the AI's share is unknown. When the AI is a small piece of a much larger result (one camera in a region-wide casualty fall, one tool among many in a company-wide figure), the result is not the AI's and does not qualify. This does not change significance, which measures the size of the result either way. Results from before the AI was in use never count.
- **Whose word it is.** The people a tool is for are the best judges of whether it works for them. Their reports on their own lives (farmers on their harvests, patients on their symptoms) and their tests of a tool (what worked and what did not on real tasks) are measured results; say who reported them in `caveats`. The same holds for organizations that represent them, such as disability organizations, language communities, farmer groups and patient groups. Their findings of what did not work count too, and can make a result `mixed` or a `setback`. Surveys of managers, executives or an industry about what AI did for them are opinions, not results.
- **Time saved.** Staff or processing time saved is a result when measured. Say in `caveats` whether it changed the service people received, or only freed staff time, because saved time does not always reach the public.

## Dates and status changes

Date every result by when it first became public. Many results appear first as a preprint, a report or a press release, and only later in a journal. Before writing an entry from a journal paper or news story, check for an earlier preprint or announcement of the same result.

When a result already recorded changes status on a rated field, the change is a separate entry, never an edit to the earlier one. Examples: a preprint passes peer review; an outside group checks it; a pilot moves into routine or real-time use; a regulator approves it; it is withdrawn. The new entry is dated to the change, sets `updates` to the earlier entry, and says in `in_short` what changed. Rate it for the change itself: a peer-reviewed confirmation with unchanged figures is `minor` significance; a withdrawal or failed check is a `setback`. If the published figures differ from the preprint's, give the new figures and say how they changed.

If you find the status change first and the original result is not on the site, add both: the original dated to its first public appearance and rated as things stood then, and the status change linked to it with `updates`. The original may fall before the search window; the later status change is what qualifies it. When an earlier result is added after a later entry on the same project, set the later entry's empty `updates` to it; this changes no rating and needs no correction note.

## Verification and sourcing

- Open (fetch) the primary source and, when one exists, an independent report. A search snippet is not a source.
- Start from the summary: the abstract, conclusions, results summary, press release or news article. Open the full paper or report only to find a figure, date or detail the entry needs and the summary lacks. This holds in every field.
- Every number in `impact`, `in_detail` and `caveats` must appear on a page you opened. Drop any figure you cannot confirm.
- If the only source for a figure is the organization that built or runs the project, `evidence` is `self-reported`.
- When a result is published in more than one place, cite the earliest public date you can confirm to the day. If a source gives only a month, use the earliest exact date you confirmed elsewhere; failing that, the publication date of the article or page that reports it; only if no date at all can be found, the 1st of the month. Say in `caveats` and in the run's report that the result may be earlier.
- A result needs a public date of at least a month and year, from the source or from another page that reports the same result. If no page you can open dates it (an undated case study or PDF, with no dated report of the same figures), it is not checkable: log it as `skipped` with the reason "no dated source". Never date a result from a measurement period, a cited paper or a related event.
- If the primary page will not open (some journals block automated reading), figures may come from coverage that cites it. Say so in `impact` ("on the Nature Medicine paper") and date the result from the earliest dated report.
- Sources in any language are fine. Translate carefully, keep every number exactly as published, and add the language to the source title, for example "(in Portuguese)".
- Write everything in your own words. No quotations longer than a short phrase, and at most one per entry.
- Do not copy images, charts or long passages from sources.
- Existing entries are revisited only when a run finds a source that conflicts with what an entry records, or to add an `updates` link as described under Dates and status changes. For a conflict, fix the entry and add a dated correction note.
- Record only what was achieved and measured, never sequences, structures, synthesis steps or protocols.

## Writing style

Plain words for a general reader. Sentences under 25 words. No hype: avoid "revolutionary", "breakthrough", "game-changing", "transformative" and similar. No emoji. State results as measured ("cut overloads 31% in simulation"), never as potential ("could transform grids"). For anything not yet in real use, say the stage in plain words in `in_short`: "in lab tests", "in simulation", "on past records", "in benchmark tests". `impact` always says where its numbers come from.

## Ratings

The three ratings are independent. Rate the result in this entry from what the sources confirm, not from plans or reactions.

**Maturity: how far has this got into real life?**

| Stage | To be here | Not enough |
| --- | --- | --- |
| `early` | Shown in the lab, in simulation, on benchmarks or on past records; or released as an open model, preview or beta with no confirmed use by the people it is for. | |
| `tested` | Used by the intended people or in the intended setting, in a time-limited trial, pilot or field test, with a measured outcome. Studies where real clinicians, teachers or other intended users work with it on real cases count. | A demo; a preview or beta with nothing measured from its use |
| `in-use` | Confirmed routine use outside a trial, by at least one real operator or by the public. | Announced, waitlisted or "rolling out soon" |
| `at-scale` | Routine use across many sites, in a national program, or reaching millions of people. | One city's or one hospital's rollout |

Stages can be skipped: a public release can go straight to `in-use`. Examples: DeepMind's CANOS grid models, tested only in simulation (`early`); RaDaR's randomized trial with doctors on past cases (`tested`); Seattle's retimed traffic signals (`in-use`); YouTube's automatic captions (`at-scale`).

**Significance: how big is the change?** Significance says how much better things are for the people or place affected. Take the reported figures as true. Method, evidence, maturity, reach, popularity and the standing of whoever reported it never move it.

- `major` is **transformative**: people or the planet can do something they could not do before, or are several times better off on health, safety, learning, livelihoods or the environment.
- `moderate` is **meaningful**: a clear improvement on what they had. Savings of time or cost alone reach it only when large, a third or less of what it took before.
- `minor` is **marginal**: a small gain, a modest saving, a confirmation of a result already on the site, or a figure with nothing to compare it to.

The four steps below are the test that decides each case.

1. **Compare with what they had.** The baseline is what the same people actually had before: business as usual, the standard method, the tool already in use, or how well people do the task. Never compare against doing nothing; a maker's earlier version counts only if people use it. Rate the overall or typical figure, never a best case ("up to"), the best site or the best subgroup. Rate measured figures only: estimates and projections never count. When the outcomes that count point to different levels, rate the lower.
2. **Name what changed.** A *wellbeing* outcome is health or life, safety, learning, income or harvests, food and water, emissions or ecosystems, access someone lacked, or a lab or research result aimed at one of these. An *efficiency* outcome is time, waiting, delay, cost, staff, energy or throughput for the same result, including speed that makes a task practical for the first time.
3. **Size the gap on one scale.** Compare the result with the baseline as a ratio; a reduction counts by what remains (cut to a third is three times better). Effects reported in standard deviations (SD) use the SD column.

| Level | Wellbeing outcome | Efficiency outcome |
| --- | --- | --- |
| `major` | Three times better or more, something these people could not do at all, or 0.5 SD or more | Never |
| `moderate` | At least a tenth better, or 0.1 SD or more | Three times better or more |
| `minor` | Anything smaller | Anything smaller |

4. **No usable comparison is `minor`.** A comparison is usable when the source names what it compared against and gives enough to size the gap. A change reported since the AI started, without starting figures or a period, is usable but rates no higher than `moderate`. An unnamed comparison ("comparable models") is not usable. A confirmation, status change or local expansion of a result already on the site is `minor`. A setback is rated by what it overturns: `major` when that was widely relied on. A claimed solution to a long-open problem (a proof, a counterexample) counts as something that could not be done at all only once someone other than its authors has checked it (journal peer review counts); until then it rates no higher than `moderate`, and the outside check is its own entry, rated `major`.

Rate the outcome that was measured, even when it is a step from the benefit (sign-ups rather than tests), and say so in `caveats`, as you do when the comparison is not the standard non-AI way of doing the job. Most entries are `moderate` or `minor`. Examples: UNEP's methane alerts got super-emitter leaks fixed that no one was acting on (`major`); ECMWF's AI sub-seasonal model matched its physics model at about 1/200 of the energy (`moderate`, efficiency); a city phone line cut missed calls to a sixth (`moderate`, efficiency).

**Method: how was the result compared?** The same scale applies in every field and every country, whatever each field calls its studies.

| Method | When |
| --- | --- |
| `randomized` | People, places or cases were randomly assigned to the AI or to a comparison (a randomized trial, an A/B test, a cluster trial). |
| `controlled` | The AI and a comparison were measured side by side: on the same cases (a reader study, a benchmark), or on similar sites or groups over the same period (matched groups, difference-in-differences, a before-and-after with comparison sites). |
| `before-after` | The same place or group measured before and after, with no comparison group. |
| `none` | A result with nothing to compare it against (for example, 42 of 50 designs folded as planned). |
| `not-stated` | The source does not say how the figures were obtained. Such results still qualify when the bar is otherwise met. |

- In `in_detail`, use the field's own term for the design: a quasi-experiment, a measured baseline under an energy-savings protocol, a validated water audit, an empirical Bayes crash study.
- A `before-after` result built on small counts (a handful of crashes or deaths) or less than a year of data says in `caveats` that chance alone could explain it.
- Method and maturity are separate: a randomized trial on past cases is `randomized` and `tested`; a benchmark comparison is `controlled` and `early`.

**Evidence: who checked it?**
- `peer-reviewed`: published in a peer-reviewed journal, in any field (medicine, ecology, transport, development economics and so on).
- `independent`: measured or checked by someone separate from both the builder and the operator. Any such checker counts; the test is the separation, not the type of body. Common ones include:
  - regulators: decisions, approvals and accepted filings;
  - national audit offices and inspectors general (most countries have a supreme audit institution);
  - third-party validation under a field standard, such as a validated water audit under the IWA water balance, or energy savings verified under ISO 50015 or IPMVP by an outside verifier;
  - evaluation offices and firms, such as UN and development-bank evaluation offices, J-PAL and 3ie;
  - the people a tool is for, or organizations that represent them, when they test or evaluate it themselves;
  - evidence clearinghouses that rate study design, such as Conservation Evidence, the What Works Clearinghouse, the Education Endowment Foundation, the US crash modification factors clearinghouse and the European Road Safety Decision Support System.
- `self-reported`: only the organization that built or runs it reports the figures, including in its own preprint. A preprint or working paper by researchers separate from the builder and operator is `independent`. A city, utility, ministry or agency reporting on its own use of a tool, including a vendor's tool, is self-reported.
- Independence means organizational separation, judged the same way in every country. A body under the same company, ministry or agency as the operator is not independent, whatever its name. News coverage that repeats an organization's own figures is not an independent check.

## Consistency

Same evidence, same outcome and ratings. Judge only what the sources show, never the country, the organization, or how the result fits a story about AI, good or bad. Before finishing an entry, compare its outcome and ratings with one or two similar entries already on the site (same category and kind of result). If you rate it differently, the difference must come from the evidence, and the run's report names the case.

Decide every close call yourself by these rules, taking the lower reading when two fit. Record the call in one line: in the entry's `caveats` when it matters to readers, otherwise in the search log item's `reason`. Raise a question in the run's report only when no rule covers the case, and name the gap and the call you made meanwhile.

## Categories

One category per entry, by where the benefit lands. Drug discovery goes to Health even at the lab stage; a general research tool with no single downstream area goes to Science & discovery. See `data/taxonomy.json` for the list and boundary rules.

## Past results (backfill)

The site covers results from June 12, 2017 onward, the day "Attention Is All You Need" was posted, introducing the transformer design behind most of today's AI. Past results are added by the backfill run (`prompts/backfill.md`), working through `data/backfill.json` newest year first. Past results meet the same bar as new ones (see What qualifies). A regulatory clearance qualifies only with a reported result, like anything else. Rate each past entry as things stood on its `date`; later progress goes in later entries on the same project (see Dates and status changes).

The RSS feed only carries entries whose `date` is within 60 days of their `added` date, so past results never flood subscribers.

## Leads

A lead in `data/leads.json` is a result that has been found but not yet decided. Every lead ends as an entry or as a logged `skipped` with its reason. There are two kinds:

- `waiting`: nothing is known to be wrong with it; the work is not finished. Either the nightly run met an older result while covering the recent window and saved it for later, or the run's search budget, time or working memory ran out first, or the night's lead limit was reached.
- `blocked`: the page that holds a figure or date the entry needs will not open (refused, paywalled, timing out) and no other page you can open carries it, or a tool or safety filter refuses to read the source or write the entry. If the run ends before you have looked for another page, the lead is still `waiting`; say in `why` which page would not open.

These are never reasons for a lead: the number of results, wanting to publish sooner, a missing exact date (an undated result is skipped; see Verification and sourcing), or a close call on a rating, outcome or whether it qualifies. Those have rules: date by the earliest confirmed date or, failing that, the reporting article's date; take the lower reading; leave out a figure you cannot confirm. An older result that plainly fails a rule is logged as `skipped` when it is met, never saved as a lead.

Each lead is `{title, date, url, category, kind, why, stop, tries, last_tried}`.

- `date` is the result's first public date as far as it is known: a full date, a month (`2026-12`), a year (`2026`), or `null`.
- `why` says what is left to do, and what has already been checked.
- `stop` names in a few words what blocked it, `tries` counts the runs in which it was blocked, and `last_tried` is the date of the latest. A `waiting` lead has `stop` and `last_tried` set to `null` and `tries` at 0.

**Order.** Work `waiting` leads first, then `blocked` leads that are due. The nightly run keeps some searches back for each kind and decides a limited number of saved leads a night (`prompts/collector.md`). The limit covers the backlog only, never recent results. Within each kind, go by `date`, most recent first. A month or a year counts as its first day. Leads with no date at all come last.

**Tries.** Running out of budget, time or memory, or reaching the lead limit, is not a try: leave the lead as it was, adding anything learned to `why`. A `waiting` lead that turns out to be blocked becomes `blocked`, with `tries` at 1. A `blocked` lead is due once 7 days have passed since `last_tried`; if it is blocked again, add 1 to `tries` and update `last_tried`. At 3 tries it is closed: log it as `skipped` with the reason "could not be checked after 3 tries", naming the stop, and remove it.

**Opening a lead.** Search for the lead's exact title before opening its saved address, so that the address comes from a search result. A lead whose address already came up in this run's own searches needs no second search. If the search does not return the address, use another page it returns that carries the same result; if there is none, try the saved address once.

## Don'ts

- Never invent or round a number away from its source. Never fill a gap from memory.
- Never change an entry's `id` (except with a corrected `date`, as above), or delete a published entry; add a correction instead.
- Never pad: a night with no qualifying results adds nothing.
- Never cap the results a run adds. Add every result that qualifies, however many or few. The one limit is on how many saved leads a night works through (see Leads); it never holds back a recent result. Leave a lead in `data/leads.json` only as Leads describes, never to finish sooner.
