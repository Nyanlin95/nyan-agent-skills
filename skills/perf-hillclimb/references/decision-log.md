# Decision log

Keep one `decision.tsv`, a short `progress.md` and sanitized run files together outside the repository or in a gitignored directory. Use one row per proposal, attempt or checkpoint. Identify the stage in the ID. Record each A/A calibration separately with the revision, aggregate scores, spread and noise floor. Use `NA` for unavailable fields, never a fabricated zero.

| Column | Content |
| --- | --- |
| id | Unique sequence and stage (proposal, A/A, dev, checkpoint or final) |
| commit | Candidate SHA or reproducible source snapshot ID for uncommitted work |
| parent_best | Current best for attempts, original revision for holdout comparisons |
| layer | Database, backend, frontend, edge, infra, load, CI or agent/async runtime stage |
| category | Mechanism such as batching, caching or layout |
| hypothesis_key | Normalized layer, mechanism and target. Note changed conditions for repeats |
| predicted | Prediction ID, version, score, mode and decision (run, defer, audit or independent pick), or NA |
| host | Recorded host settings ID per side, or NA |
| design | Stage, test, planned sample size or cap, stopping rules, adjustment and screening schedule |
| hypothesis | Expected effect and profile evidence |
| change | Smallest description that identifies the edit |
| lines_changed | Additions and deletions separately, e.g. +8/-14 |
| before | Fresh A aggregate with metric and unit |
| after | Fresh B aggregate in the same unit |
| delta_pct | Positive for improvement. Use NA for absolute gates and record the change with units in note |
| noise_floor | Absolute A/A noise, units and calibration ID. Include prefix length for sequential looks or separate raw and adjusted floors |
| pairs | Complete pairs per stage, separating screen, confirmation and holdout and replacements for documented external disruptions |
| p_value | Chosen test and result at the deciding look, with pair count and stop reason |
| guard | Pass, fail or incomplete, including behavior and integrity checks |
| work_count | A/B completed work and tolerance, flagging any mismatched pair |
| errors | A/B counts and rates |
| guardrails | A/B end-to-end metric, applicable P95/P99 or worst-run measurement, memory and limits |
| status | kept, reverted, crash or near-miss for attempts. Use NA for all non-attempt rows and exclude them from attempt counts |
| note | Decision reason, evidence path, next idea and any recovery action |

In `hypothesis`, name the independent observation that will prove the intervention is active. In `note`, cite the diagnostic evidence, whether the intervention took effect, and the share of the workload covered. If it did not take effect, mark the attempt `reverted` and record an implementation failure in `note`. Record unknown coverage as `NA`.

Store the pre-edit candidate table as `candidates.md` beside `decision.tsv`, and update it when re-profiling changes the candidates.

Log each prediction before screening. Link later actions and outcomes by prediction ID and parent best. Keep the original score and decision. Record guard-clean deferrals as proposals. Start a dev attempt on guard failure or entry into screening. Charge preparation and guards even for untested proposals. Distinguish pending, untested at close, screen result and confirmation outcome in `note`. Never count untested proposals as losses. Save predictor mode, deferred queue, audit draws, independent picks and threshold changes in `progress.md` before dispatch. Retain raw and adjusted effects and directional stopping evidence with the run files.

Use `near-miss` only for a restored, guard-clean candidate with promising but insufficient evidence. Use `crash` for an aborted execution and `reverted` for other rejected candidates. Label neutral keeps explicitly with their interval and bounds. Record holdout outcomes in `note` with the slice ID and original A revision.

Name sanitized files by ID, stage, pair and side. Preserve run order, environment, frozen input identities and commands so another session can reproduce the comparison. Keep summaries in the log and sanitized samples on disk.

Overwrite `progress.md` after each decision with the original and current best IDs, last completed row, harness and calibration IDs, remaining budget, ladder position, next holdout checkpoint, recovery state and next hypothesis. Before dispatch or holdout access, persist the attempt ID, stage, slice reservation and maximum authorized exposure. Record actual consumption and settlement as work completes.

On resume, verify the checkout and frozen inputs. Reconcile in-flight effects, calls and spend against authoritative records, including work since the last checkpoint. Block uncertain redispatch and reserve unresolved charges against the cap. Retire potentially exposed slices. Stop if safety or remaining budget cannot be established. After reconciliation, refresh A/A if the baseline or conditions changed. Replace only externally disrupted dev comparisons with fresh pairs. Count candidate failures as outcomes. Apply the main skill's checkpoint and final rules to interrupted holdouts.

For agent trials, link each row to a redacted run record. Include task cohort, replay or provider scope, cache state, stage timings, attempted and verified tasks, missing paints, usage coverage, spend including abandoned work, and recovery outcomes. Record unknown values as NA. Keep prompts, credentials and raw tool payloads out of the log.
