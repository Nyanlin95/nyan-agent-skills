# Queues and workers

## Choose by crash semantics

| Need | Mechanism | Recovery |
| --- | --- | --- |
| Execute accepted work across failures | Durable queue with at-least-once delivery and stable job identity | Reclaim unfinished work and reconcile its effects. |
| Notify connected clients of change | Ephemeral invalidation carrying record key, revision and origin | Ignore stale hints and refetch on gaps or reconnect. |
| Share a mutable record | Authoritative versioned row plus optional invalidation | Compare-and-swap the revision and reconcile conflicts. |

Use a shared notification bus across gateways. Avoid an outbox for disposable hints. Pull on mount, reconnect, visibility or network recovery and gaps. Suspend fallback polling on a healthy stream. Keep heartbeats transport-only with effective access checks on connect, refresh and revocation. Debounce draft writes and flush on blur or hide where feasible. Preserve unsaved edits on conflicts. Avoid stacking locks around a single conditional update.

## Bound admission

Apply Little's law to a stable population over the same interval. Mean queued items equal admitted throughput times mean queue wait (`Lq = λ Wq`). Exclude in-service time from queue wait. Track oldest age and tail wait separately. Estimate backlog growth from sustained arrivals minus aggregate completions.

Bound depth and age. Reject excess work before acceptance or defer it explicitly. Preserve accepted obligations. Partition by the smallest ordering key, cap each tenant and schedule fairly across keys. Monitor hot partitions. Separate interactive and background pools when one can occupy all slots.

## Relay and consume

1. Commit the domain change and an outbox event with a stable ID in one transaction.
2. Claim a due `pending` row as `claimed` with an expiring ownership token.
3. Publish using the stable event ID.
4. Mark `published` under the claim only after broker acknowledgement.

Persist status explicitly. Return retryable or expired claims to pending under a guarded transition. Mark permanent or exhausted publication failures `dead`. Expect duplicate publication after broker acceptance and relay failure. Deduplicate at consumption. Keep published distinct from business completion.

- Pull only into free slots. Limit prefetch and renew visibility and ownership before expiry.
- Allocate a monotonically increasing fence atomically on claim or takeover. Require the stored current fence, unexpired lease, expected state and version on every owned write and renewal. Stop on lost ownership. A database fence cannot protect an external API that ignores it.
- Acknowledge after durable completion or handoff. On shutdown stop pulling, renew active claims to a safe checkpoint within grace, then release safe work. Preserve uncertain dispatches for reconciliation.
- Isolate deterministic poison promptly. Bound repeated crashes by receive count and dead-letter with safe error details, job and trace references. Alert on depth, age and spikes by class. Keep payloads in protected storage. Allow low-risk diagnostic automation within authority. Escalate high-risk effects to humans without automatic patches or redrive. Route manual requests through [audited replay](approvals-holds-and-replay.md#replay-dead-lettered-jobs-with-an-audit-trail).
- Use fenced leader election only for singleton duties. Rely on documented consensus and consistent read guarantees for critical coordination. Avoid deciding ownership from stale replicas.
