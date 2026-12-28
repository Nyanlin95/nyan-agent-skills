# Agent performance trials

## Define the outcome

Choose one user metric. For a streaming assistant, measure submit to first visible content on the client. For a coding task, measure time to a verified result or cost per verified success. Keep tool-first and text-first turns separate. Count refusals, failures, cancellations and turns with no paint explicitly and retain every started turn. For an agreed deadline-capped latency metric, score missing or late outcomes at the predefined deadline. Report failures alongside the capped score. Never substitute it for uncapped latency. Treat missing instrumentation as incomplete evidence.

Correlate admission, context ready, provider send, first meaningful model output, first paint, tool dispatch and completion, commit and acknowledgement by turn and attempt. Use monotonic durations within a process. Exclude heartbeats and partial tool arguments from visible progress. Track queue age, completion tails and outcome quality alongside the primary metric.

## Freeze representative comparisons

1. Define expected results, required evidence, permitted effects and forbidden actions per task with [agent evaluation](../../agent-evaluation-and-observability/SKILL.md).
2. Split by task or session before generating variants to keep related prefixes out of the holdout.
3. Match inputs, permissions, model settings, concurrency and cache state except for the declared intervention. Record actual output sizes and verify equivalent useful work.
4. Isolate cache namespaces or reset state between sides to prevent one candidate warming the other.
5. Replay recorded event timing and tool outcomes with simulated writes for harness overhead. Exercise slow consumers, interruption and provider refusal separately.
6. Use fresh, authorized provider trials for model quality, actual cache use, billing or network latency claims. Treat a replay that fixes model output as insufficient for changes to model input.

Randomize by independent task or session. Keep all repeats, spend and outcomes for that unit together when swapping labels. Recompute the ratio for each side from totals after every swap. Avoid treating chunks in one stream or retries of one request as independent samples. Return to the main skill for calibration, screening, confirmation and holdout scoring.

## Pick one experiment from the trace

| Observed delay or cost | Candidate | Evidence and rejection case |
| --- | --- | --- |
| Per-chunk CPU or slow paint | Skip unused observer work, or deliver the first fragment immediately and batch later updates within time and byte limits | Count callbacks and paints. Concatenate additive text. Replace only complete snapshots within ordering boundaries. Reject missing text, reordered controls or divergence after reconnect at any delivered cursor. |
| Repeated input processing | Keep stable instructions and tool schemas in deterministic order where permitted. Compare redacted segment fingerprints to locate the first divergence. | Measure eligible cached tokens separately from bytes sent. Invalidate continuation on changed identity, policy, tools or incompatible history. Never retain revoked data for a cache hit. |
| History hydration or compaction | Page backward through eligible inputs until the token budget is filled, or reuse file analysis keyed by workspace, content and parser version | Compare retained IDs with exhaustive loading. Check attachment limits, a same-timestamp edit, call/result pairs and pending approvals. Reject lost constraints or stale evidence. |
| Large tool results | Read one extra match to detect truncation, or retain a bounded head or tail with an authorized continuation | Count bytes produced and tokens consumed. Test exactly at the limit, one over, multibyte lines and failed spill. Mark partial results explicitly. A clipped search cannot prove absence. |
| Independent reads waiting in series | Bound parallel reads and join by call ID in deterministic order | Measure admission and execution separately. Reverse completion order and cancel queued calls. Preserve completed results and serialize conflicting operations. |
| Writer contention | Group compatible pending writes by count, bytes and age. Yield to waiting interactive commands. | Track physical commits, oldest wait and event-loop delay. Reject acknowledgement before commit, lost progress on rollback or starvation. Preserve sync guarantees and checkpoint ownership. |
| Retry storms or occupied workers | Apply shared provider pacing and interruptible waits under the existing deadline | Count physical attempts. Cancel during backoff and verify no new dispatch. Release unrelated locks during model waits. Preserve reservations and reconcile uncertain effects before any replay. |
| Repeated setup or summary stalls | Overlap authorized setup with independent work, or precompute a summary near a measured threshold | Charge abandoned work. Bound handoff by remaining time. Discard stale summaries after history edits. Disable speculation under quota pressure or when it delays real demand. |

Use [context and memory](../../agent-context-and-memory/SKILL.md) for packing and freshness, [tool execution](../../agent-tool-execution/SKILL.md) for isolation and cancellation, and [runtime architecture](../../agent-runtime-architecture/SKILL.md) for loop changes. Keep shared writer and capacity decisions with [distributed systems patterns](../../distributed-systems-patterns/SKILL.md).

## Reconcile the run

Normalize usage using the provider's accounting contract. For example, 10,000 inclusive input tokens with 6,000 cached reads and no writes represent 4,000 ordinary tokens. A provider reporting 4,000 ordinary and 6,000 read separately yields the same 60% read share if all input is eligible. Divide total reads by total eligible input across covered requests. Record missing coverage.

Price each usage class once. Include retries, discarded summaries and warmups in total spend across all attempts. Divide by verified successes. Fail the cost guard if either observed cohort has zero successes. Keep failed tasks in the totals. Withhold cost claims for incomplete billing. Reject a faster first paint if completion, evidence quality, authority or recovery fails its guard.
