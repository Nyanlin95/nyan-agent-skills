# Optimization patterns

## Find the critical path

Start with [joined spans](tracing.md) for typical and P95/P99 turns under matched load. Follow dependencies from ingress to the promised result. Separate enqueue-to-claim wait, context assembly, model time to first token, decode, tool I/O, durable commit and outbox delivery. Mark retries, approval pauses and gaps explicitly.

Count overlapping time once. For example, if two reads start together and finish at 80 and 300 ms, speeding up the first saves no time at the join. For throughput, also measure slot occupancy and oldest queue age at a fixed arrival rate.

## Avoid work and route by difficulty

- Answer deterministic cases directly. Reuse cached answers only within the same authorized scope and valid input, data and policy revisions. Run normal validation and commit gates on every path.
- Route routine cases to a smaller, faster model. Escalate missing evidence or failed validation to a stronger model only within the remaining budget and before dispatch. Measure quality by task class and include both calls in cost and latency.

## Reduce repeated context

Keep stable instructions and tool definitions in a consistent prefix where caching is supported. Append volatile turn data separately. Compare cold and warm runs and check actual cache hits.

Reuse unchanged context segments by revision. Replace full-history replay with a checked summary plus recent changes. Bound bulky tool results while retaining source pointers, errors, uncertainty and unresolved obligations. Test an edited source and revoked access before relying on reuse.

## Overlap reads and batch writes

- Run independent read-only tools concurrently under one shared [quota and concurrency budget](budgets.md). Bound fan-out and cancel unnecessary branches. Serialize conflicting mutations through the [state gates](lifecycle.md).
- Batch non-urgent database writes or relay already durable outbox rows by size and maximum age. Coalesce only superseded updates such as disposable refresh hints. Keep each domain change atomic with its outbox intent. Preserve ordering keys, stable IDs and per-item acknowledgements. Replay a partial batch failure and verify no lost or repeated effect.

## Control the tail

Derive each hop deadline from the remaining parent and lease budgets, reserving commit time. Charge retries and jittered backoff to the [same limits](budgets.md). Shed or degrade optional work at ingress before queue age spikes. Protect accepted work and honor provider cooldowns.

Hedge only idempotent, read-only calls past a measured tail threshold when an independent route has spare capacity. Charge both attempts against quota and attempt limits. Cancel the loser and measure residual work. Avoid hedges during throttling, saturation or correlated slowdowns where extra traffic compounds the delay.

## Release capacity during waits

Release unrelated worker slots, database transactions, locks and execution permits before model streaming, slow external I/O or human approval. Retain permits that bound active operations until settlement. Suspend execution with bounded buffering and backpressure. Keep active calls counted against provider concurrency until settled.

Persist a [durable handoff](queues-workers.md) before relinquishing ownership. On resume, reacquire capacity and check the current fence, revision, deadline and authority. Reject stale completions and reconcile uncertain effects before any resend.

## Verify the change

Use [Perf Hill Climb](../../perf-hillclimb/SKILL.md) to measure one candidate against a baseline before keeping it. Compare matched outcomes, tail latency, completed throughput and total cost on representative inputs. Include failure and recovery cases. Withhold a win until the guards and holdout pass.
