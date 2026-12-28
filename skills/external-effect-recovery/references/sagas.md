# Saga ordering

Map each external step to its preconditions, durable outcome, receipt, recovery owner and point of no return. Keep model proposals separate from committed mutations.

| Class | Example | Recovery |
| --- | --- | --- |
| Compensatable | Reserve inventory or authorize a hold | Release a confirmed reservation or void a valid hold on definitive downstream failure. |
| Pivot | Capture the authorized amount | Reconcile an ambiguous capture before choosing a direction. Commit forward after confirmed success. |
| Retriable | Update a keyed fulfillment record | Resume with the same key until success or bounded escalation. |

Prefer authorization followed by capture when supported. Check hold expiry before capture. Place verifiable, reversible steps first. Put an unverifiable notification last and give it a separate uncertain outcome. Do not classify it as retriable by position alone.

1. Persist each step's intent, stable forward key, status and provider receipt.
2. Resume from recorded outcomes after interruption.
3. Stop on uncertainty in either direction.
4. On definitive failure before the pivot, compensate only confirmed effects in an order that respects dependencies and urgency.
5. Record each compensation as a new forward transaction with its own authorization, deterministic key, attempt history and receipt.
6. Retry confirmed transient compensation failures within budget using that compensation key.
7. Escalate permanent or exhausted failures with the remaining obligations visible.

Treat a refund after capture as a separately authorized business transaction. Preserve the original charge and refund records. Never infer a successful rollback from an attempted compensation.

For example, release an expiring reservation before slower independent cleanup. Parallelize only independent repairs. Re-read current state to avoid overwriting another actor's later change. If a resource has since been reassigned, reconcile the specific original obligation instead of restoring an old snapshot.
