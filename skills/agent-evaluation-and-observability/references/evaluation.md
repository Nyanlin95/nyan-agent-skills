# Evaluation and attribution

## Choose cases and graders

Build a matrix across task, difficulty, risk, language, tool availability and failure type. Pair ordinary successes with ambiguous targets, stale evidence, refusal, empty retrieval, interrupted work and recovery. Separate development examples, stable regression fixtures and unseen holdouts by source or task family. Sanitize incident-derived cases. Keep a small exploratory set for new behavior.

Record initial state, task, allowed outcomes, forbidden effects, environment version and oracle. Reset mutable fixtures and caches between trials unless persistence is the behavior under test. Stub nondeterministic dependencies for controlled comparisons. Use separate authorized integration trials for provider behavior. Verify that a simulator can reach both success and failure.

| Evidence | Prefer | Watch for |
| --- | --- | --- |
| Objective outcome | State diff, artifact checks, receipts and negative assertions | A persuasive answer masking a wrong target |
| Required process | Event predicates such as approval preceding dispatch | Brittle exact sequences rejecting valid alternatives |
| Open-ended quality | Anchored rubric, blinded comparison and human calibration | Position, verbosity and model-family bias |
| User simulation | Bounded goals, stop rules and varied interaction styles | Simulator leaking the expected answer |

For a rescheduling task, check the intended record, time zone, original slot release, unrelated records and notification count. Allow different lookup paths. Score an ambiguous request that correctly pauses separately from a completed booking. Validate graders against known good and deliberately bad fixtures. Swap candidate order and inspect disagreements on a human-labeled sample before trusting a model judge.

## Read repeated trials

Separate chance of at least one success in k tries (pass@k) from chance all k succeed (pass^k). With independent identical trials of success probability p these are 1 − (1 − p)^k and p^k. At p = 0.8 and k = 3 the illustrative values are 99.2% and 51.2%. Do not use independence formulas as measured results. Estimate from grouped repeated runs and show sample sizes. A retry opportunity in a benchmark grants no permission to repeat a real effect.

Pair tasks across candidates. Report wins, losses, ties, timeouts and invalid trials with reasons. Resample by independent task or source cluster for uncertainty when repetitions share inputs. Inspect rare severe failures separately from averages. Keep quality, latency and cost visible when they disagree. Divide total spend including failed attempts by verified successes and report undefined if none succeed.

## Attribute changes

Join a trial to model, prompt, tool schema, retrieval snapshot, policy and environment revisions. Compare stage timings and outcome by cohort. Track first-token latency, tool errors, retry share, approval wait, unknown outcomes and cost. Record redacted action and result metadata sufficient for diagnosis. Keep sampled traces separate from complete counters. Check missing links and sampling bias before inferring frequency.

Change one factor at a time where possible. Substitute known evidence to isolate retrieval, a recorded response to isolate orchestration or a fixed grader to isolate scoring drift. State remaining confounders. Use authorized shadow runs only with effects disabled. For an authorized canary, compare like traffic and inspect recovery after rollback.

Compare [τ-bench](https://arxiv.org/abs/2406.12045) with [agent evaluation practice](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents). Check [span links](https://opentelemetry.io/docs/specs/otel/trace/api/) against what reaches the exporter.
