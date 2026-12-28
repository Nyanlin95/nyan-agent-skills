# Decision log

Keep one `decision.tsv`, a short `progress.md` and raw run files together outside the repository or in a gitignored directory. Use one row per attempt or checkpoint. Identify the stage in the ID. Record each A/A calibration separately with the revision, median, spread and noise floor. Use `NA` for unavailable fields, never a fabricated zero.

| Column | Content |
| --- | --- |
| id | Unique sequence and stage (A/A, dev, checkpoint or final) |
| commit | Candidate SHA or reproducible source snapshot ID for uncommitted work |
| parent_best | Current best for attempts, original revision for holdout comparisons |
| layer | Database, backend, agent/async runtime, frontend, edge, infra or load |
| category | Mechanism such as batching, caching or layout |
| hypothesis | Expected effect and profile evidence |
| change | Smallest description that identifies the edit |
| lines_changed | Additions and deletions separately, e.g. +8/-14 |
| before | Fresh A median with metric and unit |
| after | Fresh B median in the same unit |
| delta_pct | Positive for improvement. Record absolute changes in note for zero baselines |
| noise_floor | Relative A/A noise or labeled absolute noise, with calibration ID |
| pairs | Complete pairs per stage, separating screen, confirmation and any retry |
| p_value | Test name and result for the deciding batch |
| guard | Pass, fail or incomplete, including behavior and integrity checks |
| work_count | A/B completed work and tolerance, flagging any mismatched pair |
| errors | A/B counts and rates |
| guardrails | A/B end-to-end metric, P95, P99, memory and applicable limits |
| status | kept, reverted, crash or near-miss for attempts. Use NA for score-only rows |
| note | Decision reason, evidence path, next idea and any recovery action |

Use `near-miss` only for a restored, guard-clean candidate with promising but insufficient evidence. Use `crash` for an aborted execution and `reverted` for other rejected candidates. Label neutral keeps explicitly with their interval and bounds. Record holdout outcomes in `note` with the slice ID and original A revision.

Name raw files by ID, stage, pair and side. Preserve run order, environment, frozen input identities and commands so another session can reproduce the comparison. Keep summaries in the log and raw samples on disk.

Overwrite `progress.md` after each decision with the original and current best IDs, last completed row, harness and calibration IDs, remaining budget, ladder position, next holdout checkpoint, recovery state and next hypothesis. On resume, verify the checkout and frozen inputs before using the checkpoint. Repeat interrupted comparisons with fresh pairs.
