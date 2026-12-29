# Timeouts, retries and rate limits

## Spend one deadline

Carry an absolute deadline across hops with clock skew accounted for. Use monotonic elapsed time locally. Charge queue wait, connection setup, generation, tools, sleeps and cleanup to the same budget.

Compute usable time as the smaller of remaining turn and lease time minus a commit margin. Stop launching work when it cannot fit. Use one authoritative attempt timer inside a longer watchdog. Bound connection and handshake separately. Start a first-token clock for streaming, then reset an idle clock on each meaningful chunk. Never reset the turn deadline.

Choose tool tiers from measured tails. Start with short local reads, longer remote operations and durable handoff for work that cannot fit. Propagate cancellation through queries, streams and waits. Preserve evidence for any mutation that may already have crossed the boundary. Give separately accepted background work its own explicit deadline.

For independent parallel calls with slow probability p, estimate the chance of at least one slow call as `1 - (1 - p)^n`. Check correlation before relying on this estimate. Use [tail controls](optimization-patterns.md#control-the-tail) before adding speculative calls.

## Admit retries once

- Assign one retry owner across client, SDK, task and broker. Count initial attempts too. Three attempts at each of three layers can cause 27 downstream calls.
- Stop unchanged validation and authorization failures. Retry transient reads, known refusals and demonstrably repeatable operations only within their contracts. Route uncertain effects to reconciliation.
- Cap tries, elapsed time and aggregate retry traffic. For example, replenish a bounded retry bucket from successful requests and probe recovery separately. Use full jitter with sleep uniformly sampled from zero to `min(cap, base × 2^n)` for retry index n starting at zero.
- On explicit 429 refusal, honor Retry-After as a minimum. Atomically extend a shared blocked-until time for the affected provider quota scope. Spread wakeups after that floor. Persist a delayed retry and release the slot for long waits. Check deadline, fresh ownership, authority and quota on wake.
- Open a circuit on sustained failures, limit half-open probes and close on recovery. Allow fallback only within policy and without duplicating a possible prior effect.

## Share capacity

Reserve request count, estimated input and output tokens, and a tenant concurrency slot atomically across workers at call admission. Reconcile actual usage once, including overages. Account conservatively for missing usage. Release slots on completion and recover abandoned reservations safely.

Choose a fixed counter for coarse windows, a sliding timestamp log for a strict rolling cap, a token bucket for bounded bursts or GCRA for pacing by theoretical arrival time. Do not promise a strict rolling cap from a refill rate. Adjust concurrency gradually against measured latency and throttling.

## Propagate criticality

Propagate [request criticality](https://sre.google/sre-book/handling-overload/) downstream across shared pools. Defer or shed eligible background work before live turns. Preserve accepted obligations.

## Bound expensive admission checks

Trace admission at the proposed concurrency with representative tenant sizes. Bound expensive entitlement or billing checks inside the turn deadline. Precompute or incrementally maintain totals only with an explicit freshness rule. Resolve whether a timed-out request was admitted before retrying it.

Recheck shared quotas and provider throttling at the new cap. Use [Perf Hill Climb](../../perf-hillclimb/SKILL.md) to compare queue wait and completed throughput. Report untested provider limits explicitly.
