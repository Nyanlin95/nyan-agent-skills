---
name: external-effect-recovery
description: Use when designing or implementing recovery for external mutations, ambiguous delivery, idempotency keys, provider reconciliation, or saga compensation. Cover the crash between dispatch and receipt persistence even outside agent workflows. Leave general worker scheduling and read-only request retries to their runtime owner.
---

# External Effect Recovery

Use [recovery choices](references/decisions.md) to decide whether the current contract is sufficient. Treat the steps below as design questions during planning. Apply only the relevant mechanisms during authorized implementation. A missing ledger or saga alone warrants no fix.

Define what counts as success for the specific operation. Distinguish provider acceptance, execution, delivery and recipient acknowledgement. Preserve uncertainty at the level the product promises.

1. Identify the durable intent, target, authority, dispatch boundary and evidence needed to settle it.
2. Classify each operation using [provider evidence and recovery](references/reconciliation.md).
3. Reserve the logical operation before dispatch.
4. Persist the observed result before advancing dependent work.
5. Quarantine ambiguous attempts through the same recovery path on timeout, restart or lost ownership.
6. Apply [saga ordering](references/sagas.md) across dependent mutations.
7. Exercise the applicable failure cases with isolated adapters.

## Prove the boundary

- Race identical requests and verify one dispatch admission. Change the payload under the same key and verify rejection.
- Drop the reply after durable completion and verify authorized replay of the stored result with no additional call.
- Crash after provider acceptance but before local persistence. Verify reconciliation or a durable hold with zero blind sends, failovers or compensations.
- Race a late callback against operator closure. Verify one winning transition, preserved evidence and no implicit resend.
- Interrupt compensation and check its own receipt, key and escalation state.
- Contrast a rate limit that guarantees non-execution with a lost reply after dispatch. Retry the former within budget after the provider's delay. A `Retry-After` header alone cannot establish non-execution. Hold ambiguous delivery for review without automatic resend. Verify an audited close without resending preserves uncertainty.
- Allocate disjoint external update-ID ranges to simulated conversations. Replay one twice and verify deduplication within it while the next conversation still processes its first update.

Return the operation contract, evidence for each outcome, remaining duplicate or loss risk, recovery owner and checks run. Identify simulated results and unverified provider guarantees. Keep live sends, redrives and compensations outside the task unless separately authorized.
