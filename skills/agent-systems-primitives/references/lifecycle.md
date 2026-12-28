# Lifecycle and commit gates

## Choose the state boundary

Ask four questions. Does the feature pause across time or restarts? Can actors race? Can it cause an irreversible effect? Do more than two interdependent flags describe one lifecycle?

Treat any yes as a reason to sketch the transitions. Keep an existing guard or transaction when it already expresses the legal moves. Keep stateless reads and independent filters simple. Consider a transition table and illegal-transition tests for ordinary features. Reserve formal modeling such as TLA+ for high-stakes concurrent cores.

Let the harness claim work, assemble context, call models and tools, enforce budgets and commit effects. Let a deterministic transition function decide which events are legal given persisted state. Keep independent lifecycles separate.

Replace overlapping submission flags with one tagged phase. Carry only valid data per phase.

| Phase | Data and permitted behavior |
| --- | --- |
| `loading` | Load identity. Ignore stale completions from earlier loads. |
| `denied` | Access reason. Suppress submission. |
| `storage_error` | Recovery detail. Restore durable state before sending. |
| `ready` | Editable draft and revision. Admit one submit. |
| `submitting` | Frozen intent and active attempt. Block duplicate clicks. |
| `unconfirmed` | Unresolved attempt and evidence reference. Offer reconciliation. |

Derive controls and feedback from the phase. Creating an attempt before the request starts must leave it submitting. Enter unconfirmed only on actual uncertainty. Check attempt identity on every response. Discard obsolete hints on transition.

## Persist transitions

| From and event | Guard | Durable outcome |
| --- | --- | --- |
| Queued or eligible retry, claim | Due, capacity available, current version | Running with new fence and lease |
| Running, approval required | Current owner and proposal revision | Awaiting approval with frozen proposal, worker released |
| Awaiting approval, accept | Authorized actor, exact run and proposal, valid unused token | Consume token and enqueue approved resume atomically |
| Awaiting approval, deny or expire | Still pending at expected version | Denied or expired with no dispatch |
| Approved, resume | Fresh claim and current proposal | Running with approval evidence for revalidation |
| Running, attempt settled | Current owner and verified outcome | Done, failed, retry wait or unknown according to evidence |

Compare expected status and version in the write itself. Include current lease guards for owned work. Advance the revision and append actor, event, from/to states, time and evidence with the transition. On zero rows, suppress effects and reload. Reject unlisted moves. Checkpoint nondeterministic results before the next step.

## Enforce the playbook twice

Use the playbook as model guidance during planning. Enforce applicable policy in core code for every commit path, including manual, automatic, resumed and retried actions. Use the following chain as a design example for gated effects. Accept an existing equivalent check without introducing separate types or services for every stage.

`PlaybookChecked → MoveValidated → Authorized → Permitted → Delivered / Failed / Unknown`

1. Load the applicable playbook and revision from trusted state.
2. Validate the proposed move, target and exact payload against that revision and current state.
3. Resolve current actor, tenant scope, approval and authority in the core.
4. Issue an opaque, short-lived, single-use permit bound to the checked intent and revision.
5. Recheck current authority, revision, ownership, expiry and payload at the commit boundary.
6. Consume the permit atomically with dispatch admission.
7. Record the outcome using external evidence.

Require each stage to accept only the preceding runtime-issued evidence. Reject caller booleans, permission lists, skipped stages and stale approvals. Invalidate evidence on edits or policy changes. Rebuild it after a delayed retry without extending old permits. Keep tool execution isolated with credentials scoped to the permitted action. Never treat permit consumption as proof of remote delivery.
