# Approvals, holds and operator replay

## Keep approval state on the server

- Store the paused run, the frozen proposal and pending decisions in server storage. Send the reviewer only the details they may see and opaque decision IDs.
- Authenticate the reviewer from the application session. Never take the reviewer's identity from the request body. Possession of a run or decision ID is not authorization.
- Reject replacement arguments, tool calls or serialized state sent by the client.
- Authorize the reviewer for this run and exact server-owned proposal. Use the [atomic approval transition](lifecycle.md#persist-transitions) to consume the decision and schedule one resume. Race two submissions and verify that only one wins.

See [server-owned approval handling](https://openai.github.io/openai-agents-python/human_in_the_loop/). Keep [effect identity](../../external-effect-recovery/references/reconciliation.md) separate from approval.

## Capture deliberate decisions

Accept an approval only from a deliberate activation of the approval control, such as a click or native activation of the focused button. Never interpret a global shortcut or timer as the reviewer's decision. Keep high-impact actions, such as prices, payments, publishing and autonomy changes, behind an explicit human decision even when other work is autonomous.

## Hold before dispatch so the approver can undo

Where delay is acceptable, schedule the approved resume as a durable hold. Race Undo and timer delivery against the same held revision.

| From and event | Guard | Outcome |
| --- | --- | --- |
| Approved, hold starts | Approval consumed | Held with dispatch time and frozen payload |
| Held, undo | Before dispatch time, still held | Cancelled, nothing dispatched |
| Held, timer fires | Due, still held, fresh claim | Revalidate through the [commit gates](lifecycle.md#enforce-the-playbook-twice) before dispatch |
| Held, authority revoked or proposal changed | Any time before dispatch | Cancelled or returned for review |

Show the pending action, time left and Undo control. A restart must neither skip nor repeat the hold. Restore the original [timer deadline](durable-execution.md#use-durable-timers-for-waits). Verify zero sends after a winning cancellation. Once dispatched, use [effect recovery](../../external-effect-recovery/SKILL.md).

## Check facts in code before automatic reuse

Apply this example of [deterministic output validation](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) only where policy permits automatic reuse. Preserve exact approved text verbatim. For rewordings, use the following gate.

1. Extract the facts that matter from the approved source and from the candidate: prices, amounts, dates, quantities, identifiers and policy terms.
2. Require identical facts, including which quantity, unit or condition belongs to which item.
3. If extraction fails, is ambiguous or any fact differs, route to review.
4. Invalidate earlier approvals when the underlying rule or policy changes.

Fail closed on unsupported wording. Test a rewording with identical facts, a changed price, a changed date, a split or merged number, and a locale-specific number format.

## Replay dead-lettered jobs with an audit trail

- Link each replay to the [dead-letter record](queues-workers.md#relay-and-consume) and original trace.
- Let only an authorized operator replay, and require a reason that is recorded with the operator, time and attempt.
- Require an extra confirmation for high-risk job types. Never redrive high-risk effects automatically.
- Check [provider evidence](../../external-effect-recovery/references/reconciliation.md) before replay. Block unresolved or completed effects. Admit a confirmed safe retry only under current authority and the original intent key. See [activity retry risks](https://docs.temporal.io/encyclopedia/detecting-activity-failures).
- Limit replays per job and keep every attempt visible.

## Limit approval fatigue

Reduce the risk of rushed decisions. Avoid redundant prompts for low-risk work already authorized. Preserve every required decision. Show the exact change, scope and reason. When batching approvals, keep each item visible. Track approval volume and time to decision. See the overwhelming human-in-the-loop threat in [agentic threat guidance](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/).

## Provide a scoped kill switch

Provide a switch per scope, such as global, tenant, tool or effect class, that stops new autonomous dispatches while in-flight effects settle and reads stay available. Check the switch at the commit boundary, not only during planning. Record who changed it and why. Turning it back on does not undo effects already sent. See [kill switches and feature flags](https://sre.google/sre-book/reliable-product-launches/).
