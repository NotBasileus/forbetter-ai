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

Questions from the first backfill window (Sep 28 to Oct 27, 2026; PR 8; about 9% of the credit):
- **Pure math and science results on the significance scale.** OpenAI's math release was rated `major` as newly possible (problems open for decades), though outside checks were pending and pure math has no wellbeing outcome. Decide whether such results can be major, and whether unverified claims should wait for verification.
- **Mixed targets in one result.** Xaira's antibodies were rated `moderate`: one target was newly possible, the other only faster. Confirm that a result with several targets is rated on the typical one.
- **Results found outside the window.** CLAUDE.md says date never excludes a result, but the run logged out-of-window finds as `lead` to keep to one window. Decide whether windowed backfill runs should write them or carry them over.
- **Biology design results.** SynthID Bio (2026-09-30) was held back as a lead, given the model-switch risk with biology design material. Decide how backfill runs should handle these (for example, summary pages only, or a separate run).
- **Search minimum.** `prompts/backfill.md` asks for 10 searches per cell, written for a whole year; seven categories got 6 to 8 for one month. Set a minimum for month windows.
- **Figures from press coverage.** Two entries (MAI-DxO in Science, the Stanford methane test) take figures from coverage because the journal pages would not open. Decide whether that is enough, or whether such entries should wait as leads.

Questions from the second backfill window (Aug 28 to Sep 27, 2026; 11 entries):
- **The cap on changes with no period.** Sanford Health's kidney screening says diagnoses roughly tripled, which would be `major`, but gives no period or starting figures and comes from an executive in Newsweek. It was capped at `moderate` under step 4. Confirm the cap applies even when the stated gain is that large.
- **Unverified math again.** OpenAI's Navier-Stokes blow-up result was rated `major` (newly possible), as with the first window's math release. It hangs on the same open question about pure math.
- **Preprint dating from arXiv.** Google's MAPL-EMIT methane result was added as two entries: the arXiv preprint (2026-04-11, outside the window, added because the PNAS paper's status change qualifies it) and the PNAS release. Confirm this pattern is wanted when the preprint falls far outside the window.
- **Biology design leads, held consistently.** Anthropic's enzyme work, StriMap and Helmholtz's RNA carriers stay as leads under the rule from the first window. They need the decision asked for above.
- **Season verification shared by a former official.** DeepMind's hurricane model verification came from a former hurricane center branch chief, reported by a TV station. It was rated `independent`, `mixed` (track beat official forecasts; strength only kept pace), and `minor` because the only figure was a best case. Confirm that a former official counts as independent.
- **Investigations of aid programs.** The New Humanitarian's report on GiveDirectly's flood cash in Nigeria was rated a `setback` with `independent` evidence. The program design, not only the AI forecasts, caused the exclusions. Confirm that a setback can rest on journalists' interviews when the AI's share is not separated.
- **Month-only dates.** The American Foundation for the Blind's AI assistive technology report is dated only "August 2026". It qualifies but was held as a lead because it may fall before the window. Decide whether a month-only source should take the first of the month or wait.
- **Low search counts again.** Most categories got 2 to 5 searches for this month, and several turned up only out-of-window results. This is the same question as the search minimum above.

Questions from the third backfill window (Aug 1 to Aug 27, 2026; 7 entries; future windows are calendar months):
- **Unverified math, third case.** OpenAI's Astra results (ten problems, Lean certificates, no peer review) were rated `major` to match the two earlier math entries. All three turn on the same open question.
- **Possible earlier preprint.** DeepMind's WeatherNext Cyclones Nature paper was rated `moderate` as a new result. If a 2025 preprint carried the same figures, it should be `minor` as a confirmation and the preprint added in the 2025 backfill. Search did not confirm one.
- **Sizing a gain without a baseline.** In the Bocconi trial, ChatGPT access raised scores "almost a full point" on a five-point rubric, with no mean given. It was rated `moderate`, since any such gain is at least a tenth. It is also output done with the tool, not learning. Confirm both calls.
- **Thin company figures.** Weathernews's 76% wildfire detection rate (no test or comparison described) was added as `minor`, `not-stated`, under the wide-net rule. Confirm such single-figure company claims should be entries.
- **A health partner's review.** Mercy's imaging results were reviewed by AVIA, which works with Mercy on AI. The entry is `self-reported`. Confirm that a partner's review is not independent.
- **Crop-raiding monkeys.** Nepal's macaque alerts went to food and water (the benefit is crops), not nature. Confirm the boundary for human-wildlife conflict.
- **Month-only date, still open.** The American Foundation for the Blind report is still a lead; all three sources say only August 2026.

Questions from the July 2026 window (11 new entries, one date corrected):
- **A published entry re-dated.** The Nepal macaque entry from the August window was first reported by Mongabay on July 13, not August 13. Its date and id were corrected, with a correction note and the log reference updated. This is the id-follows-date rule in action.
- **Results that earlier windows missed.** This run found two results inside already-searched windows: IRRI's Palay+ rice trials (August 19) and Thames Water's satellite leak trial (September 7). Both are logged as leads. Decide whether a run should add these when found, or leave them to a sweep of the earlier month.
- **AI results from Anthropic's own model.** Two science entries involve Claude: the Jacobian conjecture counterexample and the Parisi group's jamming proof. Both are rated `major` under the same math rule as OpenAI's results. Check that they get no softer treatment, given who wrote them.
- **Sources disagree on facts.** On the Jacobian result, sources differ on the day (July 19 or 20) and on Alpöge's affiliation. The entry takes the earliest day and leaves the affiliation out.
- **A map with no comparison.** The ASU global seagrass map is a first of its kind but reports no accuracy. It was rated `minor` (no usable comparison) rather than `major` (newly possible). Decide which reading of step 4 applies to first-ever maps.
- **Robotaxi safety.** IIHS's Waymo study (68% fewer police-reportable crashes) is `major` because the crash rate is about a third of human drivers'. Austin was 4% worse on a small sample; the outcome stayed `advance`.
- **Setback evidence from a city's own data.** The Flock misreads entry is a `setback`, `self-reported`, because the figures are the police department's alerts and the analyst is not named.

Questions from the June 2026 window (10 entries):
- **Month-only dates, three cases now.** The IDB MIDAS court paper (June 2026) and the AFB report (August 2026) stay leads with no exact day. The marine-trafficking X-ray study was dated by Mongabay's June 16 report under the "earliest exact date confirmed elsewhere" rule. That rule could also date the other two if dated coverage turns up. A standing decision would let runs stop holding these.
- **An auditor's mixed verdict.** Victoria's audit of its AI phone and seatbelt cameras is `mixed`. The camera-measured offence rate fell, but surveyed phone use did not and belt misuse rose. It is rated `minor`, the lower of two readings.
- **Results that earlier windows missed, again.** Houston Methodist's Apella study (October 9, not on the site) and Cedars-Sinai's surgical video AI (July 23, no figures) turned up here. This is the same question as in July.
- **Preprint months from arXiv ids.** The ALEKS "less learning" study was called a June working paper, but its arXiv id (2605) means May. It is held for the May window.
- **Claims with no method.** WildObs ("10 times faster", the director's word) and WindBorne (no figures) were handled differently: WildObs is an entry (`not-stated`, `minor`), and WindBorne was skipped because it gave no figure at all. Confirm that line.

Questions from the May 2026 window (7 entries):
- **Two more math results rated `major`.** OpenAI's unit distance disproof and DeepMind's Lean proofs of Erdős problems follow the standing choice that a newly solved open problem is something that could not be done before. The DeepMind one is `self-reported` (its own preprint).
- **A setback co-written by the operator.** The ALEKS study (students learned less after ChatGPT) is rated `independent` because UC Irvine researchers led it, though McGraw Hill, which runs ALEKS, co-authored it. A stricter reading would make it `self-reported`.
- **An audit with no comparison.** Ontario's Auditor General found most approved AI scribes made errors in two simulated tests. It is a `setback`, `minor`, method `none`, since nothing was compared with notes written without AI. Confirm that an audit finding errors, with no baseline, should read as a setback.
- **Crediting a program for a region-wide fall in road deaths.** Vision Zero South West's 2025 casualty drop (almost 20%) is entered as `moderate`, following the rule that a program result counts when its source names the AI as part of the work. The AI cameras ran only on one road, and the release credits the partnership as a whole. This is the loosest application of that rule so far; it may deserve a tighter line.
- **Launches with only usage, or nothing.** GOV.UK Chat's launch (usage counts only) is an entry at `minor`/`none`. Canada's GEML AI weather model went operational with no skill figures and is held as a lead rather than skipped, in case an evaluation turns up.
- **Results first public before May.** The physics-beats-AI extreme weather paper (preprint August 2025, journal April 2026), the Harvard emergency room diagnosis study (April 30) and GOV.UK Chat's March pilot findings are leads for the April and March windows and the 2025 backfill.
- **Search log gaps.** The exact text of the first searches for the two math entries and the ALEKS entry was not kept; the log names those searches by topic.

Questions from the April 2026 window (7 entries, 2 of them dated 2025):
- **2025 originals added for 2026 status changes.** The Harvard emergency room diagnosis study and the physics-beats-AI extremes study were peer-reviewed in April 2026, but first appeared as preprints in May and August 2025. Following "add both", each has a 2025 entry and a 2026 update. The 2025 cells in `backfill.json` now show 1 added each while still unsearched.
- **A preprint's later version.** The emergency room experiment was not in the Harvard preprint's first version (December 2024), only in version 2 (19 May 2025), so the entry is dated to version 2. The published paper used 76 cases instead of 79, with similar figures.
- **Journal days not confirmed.** Science.org is blocked here. The Science paper is dated April 30 from news reports. The Science Advances paper is dated April 29, from Carbon Brief's report, the earliest exact date found; the journal may be earlier.
- **A bank's fraud figure.** CommBank's fraud losses fell more than 20%, with its fraud technology credited in general, and the AI agent as one part. It is rated `moderate` under the program rule, like Vision Zero in May.
- **Month-only date, a fourth case.** The French IGF and IGAS report on AI in the public administration is dated April 2026 with no day, so it stays a lead.
- **Earlier windows missed more.** HMRC's randomized Copilot trial (July 9) was missed by the July window. VisionPal (February preprint), ECMWF's AIFL (February preprint) and Brookhaven's Potts model solution (January) are leads for later windows.

Questions from the March 2026 window (9 entries):
- **A null trial against a national rollout.** LungIMPACT found AI flagging of chest X-rays sped reports (47 to 34 hours) but not lung cancer diagnosis (44 versus 46 days). It is a `setback` rated `moderate`, because it undercuts the "faster diagnosis" claim in the NHS chest X-ray entry (2026-06-10). It has its own project, since the trial does not name its tool; linking it to that entry is a judgment call.
- **Is it AI?** Emerald AI's grid trial manages the power of AI workloads; the release calls it AI grid technology, but it does not say the control software itself uses AI. It is entered (`early`, `minor`), and may not belong.
- **Maker-run trials.** OpenAI's study mode trial (`mixed`: about 15% better in microeconomics, no clear gain in neuroscience) is `self-reported` with interim figures only.
- **Survey answers from the people tools are for.** AFB's survey (49% of blind riders found driverless cars fully accessible) is entered as `mixed`, `independent`, under the rule that people a tool serves are its best judges. Most of the survey is attitudes, not tool results.
- **The AFB date question is settled.** Its press release gives March 23, so it no longer depends on the month-only rule. Opmed and Mayo (ACC.26, late March, no day) and the French inspectorate report (April) still do.
- **Two entries on one project in one window.** GOV.UK Chat now has its March pilot findings and its May launch as separate entries; the May entry does not point back with `updates`, as it was published before this one existed.

Questions from the January and February 2026 window (10 entries, 2 of them dated before 2026; the 2026 backfill is now complete):
- **The 2026 cells are marked `done`.** Leads still open for 2026 (Opmed and Mayo, the French inspectorate report, Boston school buses, the ODI chatbot test, Canada's GEML model and HMRC's Copilot trial) were moved to `data/leads.json`, so the nightly run picks them up. Leads for 2025 and earlier stay in the cell logs.
- **More originals from earlier years.** DeepMet (bioRxiv, November 2024, dated from its DOI) and the Oxford chatbot medical advice trial (arXiv, April 2025) were entered alongside their 2026 journal versions. The 2024 science and 2025 health cells now count them while still unsearched. DeepMet's published count of new metabolites (36) is lower than the preprint's (47); the summary does not say why.
- **A result the March window missed.** Google's two NHS breast screening papers (March 10) were found here and entered as `mixed`: more cancers found on past scans, but more women recalled in the live test.
- **Program credit on tiny counts.** Highway 7 (five deaths in 2024, none in 2025; serious crashes six to three) is `moderate`, `before-after`, with a chance caveat. Like Vision Zero and CommBank, the AI's share is not separated.
- **Later figures kept out of earlier entries.** ECMWF's AIFL preprint (February) is rated on its abstract only (`minor`, unnamed comparison). The April blog's comparison with Google's model (matching or beating it at 43% of stations) would be a separate entry if the published version confirms it.
- **Leads for 2025 found here.** The NBER EV charging experiment (42% peak cut, first public 2025-11-13), California's methane satellite (2025-11-13) and Brookhaven's AI-assisted Potts solution (March 2025 preprint) are logged for the 2025 backfill.

Decided 2026-12-18 after the 2026 backfill (now in `CLAUDE.md` and `prompts/backfill.md`):
- Results found outside a run's window are written when they pass every rule on their own sources, never held for their date alone.
- Month-only dates: earliest exact date found elsewhere, else the reporting page's publication date, else the 1st of the month, noted in `caveats`.
- A claimed solution to a long-open problem rates no higher than `moderate` until someone other than its authors checks it; the check is its own `major` entry. Existing math entries are not yet re-rated.
- No bare assertions or rumours: a result needs a figure, outcome, count or user account, and the source must say what the AI did.
- When a primary page will not open, figures may come from coverage that cites it, labelled in `impact`.
- Month windows: at least 3 searches per category plus lead rechecks.
- Independence: any author from the builder or operator makes a result `self-reported`; the ALEKS entry was corrected to match.
- Program credit: the AI must be central to the work measured; a small piece of a much larger result does not qualify (reworded "Credit the AI only with what the comparison isolates").
- The four significance calls (Sanford cap, seagrass map, Xaira typical target, Ontario audit) stand. Biology design results stay as leads for now.
- Applied to existing entries: DeepMind Lean proofs, OpenAI Astra and OpenAI's October math release re-rated `major` to `moderate` with corrections. Entries that no longer qualify (WildObs, IRC SignpostChat, Vision Zero South West, Midland fleet, Oracle Opower) were deleted on the owner's instruction (the site is still being built; the never-delete rule applies once it is live). Their log items now read `skipped` with the reason.

Questions from the Q4 2025 window (October to December 2025; 24 entries, 13 of them dated outside the window, 4 of those in 2026):
- **Search depth for a quarter.** The quarter was run as one window with 3 to 5 searches per category, spread across the three months, plus lead rechecks, rather than 3 per category per month. Several categories (accessibility, nature) turned up nothing in the window. Decide whether quarters should get 3 searches per month.
- **Out-of-window results, first run under the new rule.** Thirteen entries fall outside October to December: Tucson's signals (February 2025), Brookhaven's Potts preprint (March 2025), Chile IPS (July 2025), Devon and Cornwall cameras, Forest Foresight, Ulangizi, the India monsoon launch, Octopus EV charging and San José potholes (September 2025), and four from 2026 (Brookhaven's peer-reviewed paper, the Colorado benefits trial, PaddyMitra, NBER teacher AI). Items seen only in search listings were logged as leads, not opened, to keep the run bounded. Confirm that split.
- **Camera detections as a safety outcome.** Devon and Cornwall's AI cameras saw detected seatbelt and phone offences fall 83% and 80% since 2023 (5 to 6 times better), but the earlier August 2024 figures were 50% and 33%, and Victoria's audit found detection rates can fall while real phone use does not. Rated `moderate`, the lower reading.
- **Peer review as the outside check.** Brookhaven's Potts solution is `moderate` as a preprint and `major` once published in Physical Review B, under the decided math rule. Confirm that journal peer review counts as "someone other than its authors", and that a one-dimensional model solution is the kind of long-open problem the rule means.
- **Income versus yield.** PaddyMitra's yields rose 7.4 to 11.6% (straddling `minor` and `moderate`), while net return rose about a quarter. It is `moderate` on income. Confirm net return can carry the rating when yield sits on the line.
- **Equal outcomes with no cost figure.** The Johns Hopkins AI diabetes prevention trial matched human-led programs (31.7% versus 31.9%) and had better uptake; with no cost or staff time reported it is `minor`, `advance`.
- **Dropped as a bare assertion.** A Chilean school's claim of 60% fewer major conflicts (seminar remark, no counts, accuracy from four cases) was skipped. The IPS pension model from the same page is an entry, capped at `moderate` for having no period.
- **Grid capacity for data centres.** Portland General Electric and GridCARE's 80 MW for data centre connections was skipped: the benefit goes to data centre customers and the connections were still expected.
- **A 2025 result linked forward but not back.** The new UNEP MARS-S2L preprint (November 2025) and Google DeepMind's 2025 hurricane season check come before entries already on the site for the same projects; those later entries were left without `updates` pointing back, as they were already published.
- **Recent result added by a backfill run.** The NBER teacher AI study (December 14, 2026) was a lead and is now an entry; it falls within 60 days of being added, so it will appear in the feed.

Questions for automating (raised 2026-12-18 while clearing the items above):
- **Changing an id.** `CLAUDE.md` says never change an id, but `build.py` requires the id to start with the date, so a wrong date cannot be fixed without one. The owner decided (2026-12-18) that the id follows the corrected date, as it would in an automated run; Mollie Chopper's id was changed this way. `CLAUDE.md` now says so: when a correction changes `date`, the `id` changes with it and the correction names the old id.
