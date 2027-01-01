---
name: perf-hillclimb
description: Improve application, service, CI, async runtime or agent performance against a sustained target using measured, reversible changes. Use for performance baselines and layer-by-layer optimization of latency, query time, Core Web Vitals, throughput, error rate, time to first token, agent time to first visible output, cost per turn or cost per verified success. Route one-off fixes to implementation-quality and read-only reviews to cqt-review. Exclude capacity purchases.
---

# Perf Hill Climb

Improve one metric at a time with measured, reversible changes. Work on one layer at a time, ranked by its measured contribution to the complaint. Keep a change only when the measurement proves it and correctness holds. Never claim a win from code inspection.

Before any measurement, calibration, dispatch or holdout access, open the [decision log](references/decision-log.md). On resume, reconcile prior effects, spend and slice exposure first. Continue from the verified checkpoint without resetting budgets or reassigning exposed inputs.

## Frame the climb

1. Name the user complaint and the layer most likely to own it.
2. Choose one metric and the direction that counts as better.
3. Set a ceiling from the user's target or the default targets below.
4. Choose a fast signal for screening only. Define the end-to-end metric and regression limits for latency, memory and error rate before tuning. For small whole-run samples such as CI jobs, predeclare a worst-run limit in place of optional P95/P99 guards that cannot be estimated reliably. Record those percentiles as NA. Never replace a required percentile target or guard.
5. Define invariants and outcome thresholds. Require equivalent deterministic results except for explicitly authorized differences fixed in advance. For stochastic outputs, freeze the rubric and tolerances before measuring.
6. Fix the scope: the paths, services, and settings you may change.
7. Split the inputs into a dev set for climbing and untouched holdout slices for checkpoints and a reserved final score.
8. Reserve time and attempts for calibration through final scoring. For paid work, enforce authorized spend and call limits across all stages, including retries.

Default to isolated, non-production trials with disposable state. Require explicit authorization for live traffic, production changes or paid calls. Stop before exceeding any limit. Sanitize samples, commands, traces, stderr and crash diagnostics before writing any artifact. Exclude credentials, personal data and sensitive payloads. Follow [safe diagnostics](references/safe-diagnostics.md) before collecting diagnostic data.

Ground each choice in a realistic workload: data size, tenant count, history depth, cache state, and concurrency. If no workload reproduces the complaint, fix the reproduction before climbing.

## Default targets

Use matching defaults if the user gives no target; otherwise agree on a workload-specific ceiling.

| Layer | Metric | Default ceiling |
| --- | --- | --- |
| Backend/API | Response time | P50 < 200 ms, P95 < 1 s |
| Database | Query time | P95 < 100 ms |
| Frontend | Core Web Vitals | P75 LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 |
| Load | Capacity | 2x expected peak at < 1% errors |

## Select the workload

Use the [layer guide](references/layers.md) for application and infrastructure bottlenecks. For agent turns, read [agent workflows](references/agent-workflows.md) before freezing the harness. Choose the affected stage from a trace. Set a workload-specific target and guard verified outcomes, cost and durable completion through every trial and holdout.

For async, queued, streaming or agent paths in any layer, use the runtime owners below to define guards before timing. Freeze the promised completion boundary and task-quality criteria. Count accepted work through settlement, including late failures and outstanding obligations.

Use [agent-systems-primitives](../agent-systems-primitives/SKILL.md) to identify the affected authority, budget and recovery checks. Use [distributed-systems-patterns](../distributed-systems-patterns/SKILL.md) for shared ownership, message ordering and overload behavior. Keep the experiment loop here.

## Build the harness

1. Print one summary line per run with the metric, completed work, errors and guardrail measurements. Count externally useful results independently of internal operations.
2. Define expected work per input, any justified counting tolerance and the acceptable score range for a neutral simplification.
3. Verify the guard on the original revision.
4. Freeze the harness, fixtures, guards, workload, warmup, cache policy, host, worker limits and configuration. Record their identities.
5. Freeze the independent unit, aggregation, sample sizes, guard limits and meaningful gain before comparing candidates. Use the same metric for calibration, gain, inference and holdout. Retain every started request. Predeclare identical handling of failures and timeouts on both sides. Never silently drop missing outcomes from percentiles. Use a deadline cap only for an agreed capped metric. Withhold an uncapped target claim if censoring prevents measuring it. For rates divide total events by total opportunities.
6. Run at least five independent A/A comparisons on identical builds of the current best. Match each comparison to the planned trial size and mix using calibration data outside the holdout. Record the median absolute gap between the two aggregate scores as noise in metric units.

Verify each new microbenchmark against a trace or generated code to confirm it executes the intended work. Report its median and spread alongside the frozen aggregate.

Refresh calibration after promotion, whenever the design changes, and on resume if conditions changed. For cumulative comparisons use a matching original-build calibration. If the budget cannot support valid calibration and scoring, report the evidence gap.

Separate scheduling changes from product improvements. If competing work, throttling or a change in worker count disrupts a comparison, repeat the affected baseline and candidate under matched conditions. When concurrency itself is the experiment, hold the workload and other limits fixed and compare errors as well as speed.

If the harness cannot separate an easy case from the complaint case, revise the workload or metric before continuing.

Keep the original revision reproducible for cumulative scores. Start with it as the current best.

## Profile before guessing

Profile the complaint end to end using [system diagnosis](references/system-diagnosis.md). Start with the largest actionable share of critical-path time or the limiting resource for capacity. Record why you skip any layer. Ground each hypothesis in a named mechanism from the profile. Order candidates cheapest first:

1. Don't do it.
2. Do it once, not again.
3. Do less of it.
4. Do it later.
5. Do it when the user is not looking.
6. Do it concurrently.
7. Do it cheaper.

For overlapping stages, measure the critical path directly. Avoid summing concurrent spans or counting queue wait twice.

Before the first candidate, write a [candidate table](references/system-diagnosis.md#rank-candidates-before-editing).

## Run the loop

1. Verify the current best and remaining budget against the latest log entry.
2. Pick one profile-backed hypothesis, name an independent observation that proves its mechanism is active, and record the current best as A.
3. Make one reversible candidate B. Track lines added and removed. Run A and B from separate immutable artifacts with equivalent isolated state.
4. Run the guard and integrity checks below.
5. Screen on dev with the frozen harness. Interleave fresh A and B runs in the same session for at least five complete pairs. Randomize AB or BA independently within matched pairs.
6. Confirm each promising candidate end to end with fresh interleaved dev pairs. Apply the acceptance gate to the complaint metric.
7. Promote B only if it qualifies. Otherwise restore A by undoing only the candidate, preserving unrelated edits.
8. Log every outcome and update the checkpoint. Keep each accepted change independently reviewable. Commit only when authorized.

## Protect the comparison

- Before promotion, confirm the intervention from independent evidence and log its coverage. An inactive intervention is an implementation failure, not a refuted hypothesis. Mark missing confirmation inconclusive.

- Reject lost idempotency keys, weakened lease fencing or authority checks, early acknowledgement, bypassed backpressure, rate limits or retry budgets, and unrelated locks held across external waits. Exercise applicable guards in isolation with duplicate delivery, stale claims, cancellation and throttling. Block promotion if recovery is unverified.
- Reject candidate edits to the harness, fixtures, scoring or guard tests. Repair defects separately, refresh A/A and rerun both sides including any affected cumulative scores.
- Require matched work within the declared tolerance. Reject any real loss of completed work, errors beyond the declared limit or violated invariants, including on inputs outside existing tests. Compare representative boundary and failure cases against A.
- Reject flag or configuration shortcuts unless the hypothesis explicitly targets a production-matched setting. Keep all other conditions fixed.
- Save sanitized measurements by attempt. Read only summary lines into context. On a crash, retain sanitized diagnostics and restore A. Follow the decision log recovery steps before resuming.

## Decide what to keep

Require green guards, a confirmed intervention, intact work and compliance with every predeclared limit. Mark the comparison inconclusive if required evidence is missing or a required percentile lacks enough observations.

- Subtract the aggregate scores in the favorable direction. Require a gain of at least twice the A/A noise and at least 3% of the absolute A score. For bounded rates or baselines at or below a predefined near-zero threshold, replace the percentage requirement with a positive absolute floor in metric units.
- Require a two-sided paired randomization test with `p < 0.05`. Independently randomize order per matched unit in every stage. Swap whole paired records and recompute the absolute aggregate gap under each assignment. Count ties and undefined permutations as at least as extreme. Enumerate small designs or predeclare a Monte Carlo sample count and use (extreme draws + 1)/(draws + 1).
- Size confirmation and holdout for power before screening. Five pairs only screen because the smallest exact two-sided p is 2/32. Six independent pairs make significance possible, never guaranteed. Keep correlated repeats in one unit.
- Reject a failed confirmation. Never sample until significant. Treat per-attempt significance as provisional across repeated tries.
- Prefer the smallest readable diff that retains most of the gain. Reject unjustified duplication or complexity. Allow a clean simplification as a separate neutral keep only when a predeclared paired confidence interval for the change lies within the predefined neutral range and all guards pass. Claim no speedup.

## Recover from a stall

After three consecutive attempts without a keep, advance one rung per unsuccessful strategy. Skip unavailable options with a recorded reason.

1. Re-profile the current best and refresh A/A.
2. Pivot to another category or layer in the profile.
3. Test compatible, guard-clean near-misses together under one interaction hypothesis.
4. Try one structural change, such as a different algorithm or data layout.
5. Optionally explore from an earlier kept revision within authorized scope. Compare the resulting candidate against the reigning best before promotion.

Reset the ladder after a measurable win. On exhaustion, re-rank remaining layers by profile share and refresh A/A when switching layers. Stop tuning at the dev ceiling, the budget or exhaustion of all actionable layers. Reserve budget for final scoring.

## Score the holdout

1. Compare the original and current best on a fresh slice every three keeps and once on the reserved final slice. Apply the same randomized design, guards, effect floor and significance gate to cumulative gains. For a neutral-only climb apply the neutral interval rule instead.
2. On any hard safety, integrity or correctness failure, stop trials and restore the last known safe revision within scope. Preserve unrelated edits. Reconcile outstanding effects before restarting. Reverting code cannot undo external actions.
3. Retire each exposed slice. Pause promotion after a failed or inconclusive checkpoint. Diagnose on dev and require a corrected candidate to pass dev confirmation and a fresh, preallocated checkpoint before resuming. If none remains, stop and report the gap. Never borrow the final slice or repeat an unchanged comparison to chase significance.
4. Score the final slice once. Treat interrupted or incomplete final scoring as inconclusive. Claim the target only if the final slice passes and meets the target. Report a dev gain that fails to reproduce as possible overfit. Withhold a verified win if fresh holdout evidence is missing or inconclusive.

## Related skills

- Use [implementation-quality](../implementation-quality/SKILL.md) for the code inside each accepted change.
- Use [frontend-system-principles](../frontend-system-principles/SKILL.md) for frontend state, caching, and loading behavior touched by frontend candidates.
- Use [local-git-gates](../local-git-gates/SKILL.md) for CI and test-suite candidates, preserving required coverage, and adding performance budget checks.
- Use [cqt-review](../cqt-review/SKILL.md) for an independent review of the final change set.

## Completion

Report:

- the metric, ceiling, and workload per layer
- the baseline, final value and change on dev and holdout, using absolute changes for rates and near-zero or zero baselines
- noise floors, pair counts, tests, work, errors, applicable percentiles or worst-run measurements, memory and checkpoint results
- each optimized operation's measured share of end-to-end time and its estimated contribution (original share times relative time saved for serial work), alongside the observed user gain
- attempts per layer by status, separating neutral keeps from wins
- each kept change on one line
- for agent turns, the replay or provider scope, verified outcomes, cost coverage and recovery checks
- the decision log path
- layers skipped and why
- the next idea worth trying

## Verify changes to this skill

Grade each change to this skill with [blind performance labs](references/skill-grading.md).

## Sources

Synthesized from Hill Climb by bendrucker (https://www.skillsdirectory.com/skills/bendrucker-hill-climb-claude) for the gated loop, and application-performance-performance-optimization by sickn33 (https://github.com/boisenoise/skills-collections/blob/fd52b51a21f89151424e03609bd1a549c3bd7a96/skills/antigravity-application-performance-performance-optimization/SKILL.md) for the layer coverage and default targets. Loop structure follows the pstack Hillclimb and Perf issue playbooks.

Diagnostic and grading guidance: Brendan Gregg, "Performance Prompts" (SREcon26 EMEA).
