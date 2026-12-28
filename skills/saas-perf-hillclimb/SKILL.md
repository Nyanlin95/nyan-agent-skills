---
name: saas-perf-hillclimb
description: Improve the measured performance of a SaaS product one layer at a time with a statistically gated hill-climb loop across database, backend/API, agent and async runtimes, frontend, CDN/edge, infrastructure, and load capacity. Use for sustained latency, time to first token, cost per turn, Core Web Vitals, query time, throughput, or error-rate improvement against a target, performance baselines, and layer-by-layer optimization passes. Do not use for a one-off slowness fix without a sustained target, read-only performance audits, or capacity purchases; use implementation-quality for ordinary code changes and cqt-review for review-only work.
---

# SaaS Performance Hill Climb

Improve one metric at a time with measured, reversible changes. Work on one layer at a time, ranked by its measured contribution to the complaint. Keep a change only when the measurement proves it and correctness holds. Never claim a win from code inspection.

## Frame the climb

1. Name the user complaint and the layer most likely to own it.
2. Choose one metric and the direction that counts as better.
3. Set a ceiling from the user's target or the default targets below.
4. Choose a fast signal for screening only. Define the end-to-end user metric and regression limits for P95, P99, memory and error rate before tuning.
5. Define a guard: the tests and output checks that must stay identical.
6. Fix the scope: the paths, services, and settings you may change.
7. Split the inputs into a dev set for climbing and untouched holdout slices for checkpoints and a reserved final score.
8. Set a budget in attempts or time.

Ground each choice in a realistic workload: data size, tenant count, history depth, cache state, and concurrency. If no workload reproduces the complaint, fix the reproduction before climbing.

For async, queued, streaming or agent paths in any layer, use the [runtime owners](#related-skills) to define guards before timing. Freeze the promised completion boundary and task-quality criteria. Count accepted work through settlement, including late failures and outstanding obligations.

## Default targets

Use a default only when it matches the complaint metric and the user gives no target. Otherwise agree on a workload-specific ceiling.

| Layer | Metric | Default ceiling |
| --- | --- | --- |
| Backend/API | Response time | P50 < 200 ms, P95 < 1 s |
| Database | Query time | P95 < 100 ms |
| Frontend | Core Web Vitals | LCP < 2.5 s, CLS < 0.1 |
| Load | Capacity | 2x expected peak at < 1% errors |

## Build the harness

1. Print one summary line per run with the metric, completed work, errors and guardrail measurements. Count externally useful results independently of internal operations.
2. Define expected work per input, any justified counting tolerance and the acceptable score range for a neutral simplification.
3. Verify the guard on the original revision.
4. Freeze the harness, fixtures, guards, workload, warmup, cache policy, host, worker limits and configuration. Record their identities.
5. Run at least five interleaved A/A pairs on identical builds of the current best.
6. Record the median and spread for each metric. Use the median absolute within-pair difference divided by the pooled median as its relative noise floor. For a zero median, predefine an absolute noise measure and meaningful absolute gain before proceeding.

Separate scheduling changes from product improvements. If competing work, throttling or a change in worker count disrupts a comparison, repeat the affected baseline and candidate under matched conditions. When concurrency itself is the experiment, hold the workload and other limits fixed and compare errors as well as speed.

If the harness cannot separate an easy case from the complaint case, revise the workload or metric before continuing.

Keep the original revision reproducible for cumulative scores. Start with it as the current best.

## Profile before guessing

Profile the complaint end to end. Start with the largest actionable share of critical-path time or the limiting resource for capacity. Record why you skip any layer. Ground each hypothesis in a named mechanism from the profile. Order candidates cheapest first:

1. Don't do it.
2. Do it once, not again.
3. Do less of it.
4. Do it later.
5. Do it when the user is not looking.
6. Do it concurrently.
7. Do it cheaper.

Read [layers.md](references/layers.md) for per-layer metrics, profiling tools, and candidate lists.

## Run the loop

1. Read the latest checkpoint and relevant log rows using [decision-log.md](references/decision-log.md).
2. Pick one profile-backed hypothesis and record the current best as A.
3. Make one reversible candidate B. Track lines added and removed.
4. Run the guard and integrity checks below.
5. Screen on dev with the frozen harness. Interleave fresh A and B runs in the same session for at least five complete pairs. Balance AB and BA order across pairs under matched conditions.
6. Confirm each promising candidate end to end with fresh interleaved dev pairs. Apply the acceptance gate to the complaint metric.
7. Promote B only if it qualifies. Otherwise restore A by undoing only the candidate, preserving unrelated edits.
8. Log every outcome and update the checkpoint. Keep each accepted change independently reviewable. Commit only when authorized.

## Protect the comparison

- Reject candidate edits to the harness, fixtures, scoring or guard tests. Repair defects separately, refresh A/A and rerun both sides including any affected cumulative scores.
- Require matched work within the declared tolerance. Reject any real loss of completed work, increased errors or changed behavior, including on inputs outside existing tests. Compare representative boundary and failure cases against A.
- Reject lost idempotency keys, weakened lease fencing or authority checks, early acknowledgement, bypassed backpressure, rate limits or retry budgets, and locks held across external waits. Exercise applicable guards in isolation with duplicate delivery, stale claims, cancellation and throttling. Block promotion if recovery is unverified.
- Reject flag or configuration shortcuts unless the hypothesis explicitly targets a production-matched setting. Keep all other conditions fixed.
- Save raw output to per-attempt files. Read only summary lines into context. On a crash, retain diagnostics and restore A before continuing.

## Decide what to keep

Require green guards, intact work and no regression beyond the declared end-to-end, P95, P99, memory and error-rate limits. Mark missing evidence inconclusive. Collect enough requests per run to estimate the tails.

- Compute median gain as the difference between A and B medians in the favorable direction divided by A's median. Require at least `max(3%, 2 ? noise_floor)` using the complaint metric's A/A noise. For zero baselines use the absolute gain floor and twice the absolute noise, whichever is larger.
- Require two-sided Mann?Whitney `p < 0.05` for independent runs. For dependent matched observations use a paired randomization test at the same threshold. Choose the test and sample size before measuring. Use exact inference for small samples where applicable.
- For a borderline result, run one larger, independently planned confirmation batch and decide on that batch alone. Never sample until significant. Treat per-attempt significance as provisional across repeated tries.
- Prefer the smallest readable diff that retains most of the gain. Reject unjustified duplication or complexity. Allow a clean simplification as a separate neutral keep only when the measured uncertainty interval lies within the predefined neutral range and all guards pass. Claim no speedup.

## Recover from a stall

After three consecutive attempts without a keep, advance one rung per unsuccessful strategy. Skip unavailable options with a recorded reason.

1. Re-profile the current best and refresh A/A.
2. Pivot to another category of work in the profile.
3. Test compatible, guard-clean near-misses together under one interaction hypothesis.
4. Try one structural change, such as a different algorithm or data layout.
5. Optionally explore from an earlier kept revision within authorized scope. Compare the resulting candidate against the reigning best before promotion.

Reset the ladder after a measurable win. On exhaustion, re-rank remaining layers by profile share and refresh A/A when switching layers. Stop at the ceiling, the budget or exhaustion of all actionable layers. Reserve budget for final scoring.

## Score the holdout

1. Compare the original and current best on a fresh holdout slice every three keeps and on the reserved final slice at completion. Use the same interleaving, integrity and end-to-end checks.
2. Flag a failed checkpoint and investigate on dev before further promotion. Treat any slice that informs tuning as dev thereafter.
3. Report a dev gain that fails to reproduce as possible overfit. Withhold a verified win if fresh holdout evidence is missing or inconclusive.

## Related skills

- Use [agent-systems-primitives](../agent-systems-primitives/SKILL.md) for turn budgets, streaming, approval and durable completion.
- Use [distributed-systems-patterns](../distributed-systems-patterns/SKILL.md) for shared ownership, message ordering and overload behavior.
- Use [implementation-quality](../implementation-quality/SKILL.md) for the code inside each accepted change.
- Use [frontend-system-principles](../frontend-system-principles/SKILL.md) for frontend state, caching, and loading behavior touched by frontend candidates.
- Use [local-git-gates](../local-git-gates/SKILL.md) when adding a performance budget check to hooks or CI.
- Use [cqt-review](../cqt-review/SKILL.md) for an independent review of the final change set.

## Completion

Report:

- the metric, ceiling, and workload per layer
- the baseline, final value, and percent change on dev and holdout
- noise floors, pair counts, tests, work, errors, P95/P99, memory and checkpoint results
- each optimized operation?s measured share of end-to-end time and its estimated contribution (original share ? relative time saved for serial work), alongside the observed user gain
- attempts per layer by status, separating neutral keeps from wins
- each kept change on one line
- the decision log path
- layers skipped and why
- the next idea worth trying

## Sources

Synthesized from Hill Climb by bendrucker (https://www.skillsdirectory.com/skills/bendrucker-hill-climb-claude) for the gated loop, and application-performance-performance-optimization by sickn33 (https://github.com/boisenoise/skills-collections/blob/fd52b51a21f89151424e03609bd1a549c3bd7a96/skills/antigravity-application-performance-performance-optimization/SKILL.md) for the layer coverage and default targets. Loop structure follows the pstack Hillclimb and Perf issue playbooks.
