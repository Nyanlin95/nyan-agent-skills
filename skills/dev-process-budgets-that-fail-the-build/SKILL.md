---
name: dev-process-budgets-that-fail-the-build
description: Use when setting a build budget for size, latency or resource usage and making regressions fail reliably. Keep exploratory optimization separate.
---

# Budgets That Fail the Build

1. Choose a user-relevant metric and a justified limit from the requirement and baseline.
2. Fix the workload, environment, units, and measurement boundary.
3. Measure repeated runs when noise can affect the result.
4. Report the measured value, limit, and workload from one reproducible command.
5. Fail on a breached limit or unavailable required measurement.
6. Exercise both passing and over-budget cases through [local-git-gates](../local-git-gates/SKILL.md).

Use deterministic checks for size and a controlled benchmark with an explicit noise policy for timing. Distinguish domain event time from local elapsed processing time. Do not subtract unrelated clocks to claim end-to-end latency. Require an explained workload or requirement change with matched evidence before revising a limit.

Test equality explicitly. For a limit of at most 100 KiB, accept 102400 bytes and reject 102401. Reject missing, stale or malformed samples even when a previous run passed. For timing, define the statistic, warmup and sample count before comparing candidates. Report the baseline, headroom, observed spread and exit status.

Adapted from the [tibo.dog development thread](https://x.com/poteto/status/2117043478140276847). Treat its project choices as examples rather than universal policy.
