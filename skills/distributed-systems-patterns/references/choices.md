# Coordination and capacity choices

## Protect the smallest invariant

| Shape | Start with | Escalate when | Discriminating check |
| --- | --- | --- | --- |
| One contested record | Unique constraint or versioned conditional update | Repeat conflicts dominate latency. Consider a short lock or serialized owner. | Race two writers on the same revision. |
| Predicate over several records | Constraint, shared guard row or serializable transaction | Independent writes can jointly violate the predicate. | Let both transactions see two available operators and each remove a different one. |
| Ordered commands per entity | Keyed mailbox with one logical owner | Cross-key waits or hot keys dominate. Split only independent work. | Suspend on I/O, deliver a second event and check assumptions after resumption. |
| Short-lived fan-out | Scoped task group with a concurrency cap | Work has to survive caller exit. Persist the handoff. | Fail one child, observe sibling cancellation and join cleanup. |

Choose optimistic conflict detection for cheap recomputation. Consider pessimistic locking for short, heavily contested sections. Order multiple locks consistently. Keep remote waits outside locks. On serialization failure retry the whole local decision from fresh reads, leaving external effects outside the retried body.

Check actor reentrancy at every suspension. A non-reentrant actor can deadlock on a cyclic call. A reentrant one can resume with obsolete state. For optional parallel reads, collect explicit partial results instead of cancelling useful siblings. Cancellation requests alone give no evidence of termination.

## Decide who can read what

- Allow eventual convergence for a count that may lag. Expose freshness. For read-your-writes, carry a minimum revision and wait briefly or use an authoritative read. Reject regressions for monotonic sessions.
- Preserve causality for dependent events such as a reply referencing a creation. Buffer bounded gaps or fetch the missing predecessor. A partition sequence orders only its own partition.
- Distinguish serializable transaction histories from real-time ordering of individual operations. Verify both when a completed change must constrain a later transaction. Do not infer either from a replica count.
- Prefer the existing transactional store for a singleton claim. Consider a consensus-backed service for shared leadership across failures. Check the protocol's current-leader read barrier, membership and minority behavior. Fence old owners at the resource. Test isolation of a former leader and loss of quorum. Decide which stale reads remain acceptable.

## Choose a history model

Keep ordinary mutable state plus an audit log unless historical reconstruction is a requirement. Split read and command interfaces before adding separate stores. With asynchronous CQRS projections, return the committed revision, expose projection lag and test a read immediately after a write.

Use event sourcing when ordered domain facts are authoritative. Append against the expected stream version. Rebuild projections without firing effects. Version snapshots by stream offset and schema. Compare snapshot-plus-tail with full replay. Upcast older events on read where semantics permit, preserving originals. Correct erroneous facts with explicit later events. Account for retention and deletion before adopting immutable storage.

Pair a transactional producer outbox with an inbox when a consumer must deduplicate local work. Commit the unique consumer/event marker and domain change together. On a duplicate, acknowledge the existing result. A marker committed first can lose work. An external call still needs its own recovery contract.

## Size recovery

Estimate drain time as backlog divided by spare throughput, using consistent work units. At 120 completions/s with 100 arrivals/s, 6,000 queued items take about 300 seconds to drain under steady assumptions. With no spare capacity, scaling consumers against a saturated dependency can make recovery slower. Measure oldest age, hot-key skew, downstream saturation and retry share. Probe a limited drain, reserve live capacity and adjust to observed recovery.

Use the [GitHub partition incident](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/) to distinguish restoring leadership from reconciling data and clearing backlogs. Compare [cascading failures](https://sre.google/sre-book/addressing-cascading-failures/) before raising concurrency.

Check [transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html), [actor scheduling](https://learn.microsoft.com/dotnet/orleans/grains/request-scheduling), [task groups](https://docs.python.org/3/library/asyncio-task.html), [Raft §8](https://raft.github.io/raft.pdf), [CQRS](https://learn.microsoft.com/azure/architecture/patterns/cqrs) and [event evolution](https://learn.microsoft.com/azure/architecture/patterns/event-sourcing) against the selected implementation.
