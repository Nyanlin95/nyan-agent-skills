# Select a recovery contract

Choose by observable harm and provider capability. Keep a single database transaction for changes under one transactional owner. Prefer a naturally repeatable operation when all its secondary effects are repeatable too. Introduce a durable step ledger when recovery crosses transactions or time.

| Evidence after interruption | Candidate action | What could invalidate it |
| --- | --- | --- |
| Authoritative rejection before execution | Retry a transient refusal within budget | Another attempt is still active |
| Keyed deduplication with a documented replay guarantee | Recover via the same key within its scope and lifetime if policy allows | Key eviction, payload drift or changed account |
| Correlated result with delayed indexing | Wait for a definitive observation | Absence during the indexing window proves little |
| No trustworthy observation of a possible send | Hold and reconcile with an operator | A new key or alternate provider would bypass the original protection |

For a general mutation, distinguish a repeatable end state from an identical response. A second delete may report absence even if the first succeeded. Decide whether the business question concerns current state, who performed the action or which attempt incurred a charge. For an unverifiable message keep the no-resend rule.

## Handle late arrivals

Size deduplication retention against queue delay, delayed clients, replay windows and provider guarantees. Keep unresolved evidence within approved retention. If the retry horizon exceeds receipt retention, prefer refusing expired replays or retaining a minimal authorized tombstone over treating every old request as new. Test drift between local and provider expiry.

Separate a client's repeated intent from a deliberate second purchase with identical fields. Compare the same key with different targets and two distinct keys with equal payloads. Account for callbacks arriving before the synchronous reply, duplicated callbacks, late success after local timeout and contradictory evidence after closure.

## Plan operational recovery

Estimate unresolved arrivals and operator capacity. Track case age, lookup yield, unresolved count and manual closure reasons. When the queue grows, compare improving evidence collection, limiting risky admission and increasing operator capacity. A declining unknown count alone can conceal premature closures.

Use [idempotent API design](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/) for late requests and intent identity. Compare [compensation guidance](https://learn.microsoft.com/en-us/azure/architecture/patterns/compensating-transaction) when the safest repair order differs from reverse execution.
