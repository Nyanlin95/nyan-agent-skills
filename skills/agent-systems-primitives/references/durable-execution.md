# Durable execution

## Record each step

For a turn that spans several external calls or long waits, record each completed step and its result in a durable journal keyed by run and step. On restart, reuse recorded results and continue from the first unfinished step.

| Journal evidence | Resume decision |
| --- | --- |
| Same run, logical step and input digest, completed result | Reuse the recorded result |
| Same step, changed input | Stop and resolve the revision mismatch |
| Unfinished step, dispatch possible | Follow [effect reconciliation](../../external-effect-recovery/references/reconciliation.md) before proceeding |
| New step with no prior attempt | Execute under current authority and record the result |

See [durable execution journals](https://docs.restate.dev/concepts/durable_execution) and [step retries and idempotency](https://www.inngest.com/docs/learn/inngest-steps). Keep nondeterministic calls, such as model and network calls, in recorded steps so replay stays consistent; see [deterministic workflow definitions](https://docs.temporal.io/workflow-definition).

## Expect code before a pause to run again

Some runtimes resume a paused step by running it again from the beginning. Check the runtime's resume behavior before placing effects near a pause.

- Put side effects after the pause, or in their own recorded step.
- Otherwise make them idempotent with a stable key.
- Keep interrupt order stable across re-execution. Test a resume and count calls made before the pause.

See [interrupt resume rules](https://docs.langchain.com/oss/python/langgraph/interrupts): the node restarts from its beginning, so side effects before the interrupt should be idempotent.

## Version paused state

- Store a schema or code version with every paused snapshot, approval and journal.
- Deploy readers that understand older versions before writers produce newer ones.
- Route older state to compatible code, migrate it explicitly, or keep older workers until those runs finish.
- Refuse and alert on an unknown version instead of guessing.
- Test resuming a snapshot written by the previous version, and resuming after a rollback.

See [versioning pending approvals](https://openai.github.io/openai-agents-python/human_in_the_loop/) and [workflow versioning](https://docs.temporal.io/workflow-definition). For exact reconstruction from recorded inputs, use [Deterministic Core and Replay](../../dev-process-deterministic-core-and-replay/SKILL.md).

## Use durable timers for waits

Persist timers for holds, approval expiry and delayed retries so they survive worker and service restarts. Release the worker while waiting, as [releasing capacity during waits](optimization-patterns.md#release-capacity-during-waits) describes. On wake, recheck authority, revision and deadline before acting. See [durable timers](https://docs.temporal.io/workflow-execution/timers-delays). Compare [scheduled workflow steps](https://developers.cloudflare.com/workflows/).
