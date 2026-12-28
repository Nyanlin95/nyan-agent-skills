# Provider evidence and recovery

## Reserve the intent

- Scope a stable key to tenant, operation and immutable intent. For a tool, persist the run, logical step and tool identity before calling it. Preserve that identity across retries and replanning. Give a genuinely new intent a new key.
- Bind the key to a digest of the canonical effective request, including target and parameters. Enforce uniqueness atomically. Commit the in-progress reservation before network I/O. Keep the transaction short.
- Reject mismatched reuse. Return pending or conflict to a concurrent duplicate. Check access before returning any cached result. Store the receipt, response and local completion together.
- Persist a dispatch marker before crossing the network boundary. Recover a provably undispatched reservation under exclusive ownership. Treat a marked attempt with a missing receipt as possibly executed, even after its lease expires.
- Pass the stable key downstream where supported. Compare local retention, provider key lifetime and the longest redelivery window. Hold expired or unresolved keys for reconciliation. A local lock alone cannot deduplicate a remote effect after a crash.
- Check secondary effects even for a repeatable set operation. Setting a flag twice can still emit two notifications.

## Classify the exact endpoint

| Capability | Useful evidence | Decision after a lost response |
| --- | --- | --- |
| Verifiable | Durable keyed lookup, definitive receipt or authoritative settlement | Match account, intent and outcome. Recover the recorded result or establish non-execution. |
| Partially verifiable | Correlated callbacks, delayed history or an ID available only on success | Wait within the evidence window. Treat missing or stale history as inconclusive. |
| Unverifiable | No reliable lookup, deduplication or correlated acknowledgement | Reserve once and hold on ambiguity. Document the possible loss. |

Check the actual provider contract. Payment and storage operations may expose durable lookup, while chat or push sends may expose only an acceptance response. Assess duplicate suppression separately from readback. A key can prevent a duplicate without proving delivery.

Treat explicit pre-execution refusals as known non-execution. Apply the runtime's bounded retry policy to transient refusals. Treat timeouts, disconnects and 5xx after possible dispatch to an unverifiable destination as `unknown`. Disable hidden SDK retries and alternate-provider sends on that path.

## Reconcile unknown outcomes

1. Freeze an immutable, access-controlled snapshot with operation, saga and step IDs, attempt, protected key reference, destination, payload digest, times, error class and original trace and span IDs.
2. Block automatic resend, dependent mutations and compensation while unresolved.
3. Check keyed lookup or receipts, then authenticated late callbacks and settlement records where available.
4. Append matching evidence under a version guard. Deduplicate callback events and escalate conflicting evidence.
5. Route unresolved cases to an accountable operator at the reconciliation deadline, immediately if no lookup exists.

Offer exactly three human exits. Require authorized identity, timestamp, reason, evidence references and expected unresolved version for each decision.

| Decision | Required basis | Consequence |
| --- | --- | --- |
| Confirmed sent | Positive evidence at the promised level | Record success and suppress repeats. |
| Confirmed not sent | Definitive non-execution with no pending dispatch | Record non-delivery. Require a separate authorized retry decision. |
| Closed as uncertain | Document why the outcome cannot be established | Retain uncertainty and the resend block. |

Start a resolution trace with a span link to the original attempt. Preserve later contradictory evidence for review without rewriting the snapshot or silently reopening dispatch.
