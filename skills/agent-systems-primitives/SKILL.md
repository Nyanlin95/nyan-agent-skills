---
name: agent-systems-primitives
description: Use when designing or implementing an agent runtime, model and tool harness, durable agent turns, approval gates, trusted memory writes, remote agent sessions, paused workflows, operator replay, worker leases, streaming deadlines, shared provider quotas or distributed tracing across a model workflow. Exclude isolated effect recovery, formal verification, exact replay, prompt-only edits and standalone code review.
---

# Agent Systems Primitives

Follow one turn from arrival to its last durable effect. Keep the model free to propose actions inside deterministic lifecycle and authority boundaries. Use only the mechanisms the failure paths justify.

Treat patterns as options. Keep the current design when it satisfies the intended behavior. A missing pattern alone is neither a finding nor a reason to block delivery. Keep questions and design comparisons read-only. Change only authorized behavior. Preserve actual product, safety and authority constraints.

## Choose the depth

| Situation | Smallest useful response | Reason to go further |
| --- | --- | --- |
| Single read with no durable obligation | Direct lookup, bounded wait and clear error | Evidence is missing or stale |
| Predictable transformation | One validated call or fixed steps | The next action depends on new observations |
| Slow job | Existing scheduler and persisted result | Lost progress, competing owners or delayed approval |
| External mutation | Existing transaction or documented provider guarantee | A crash can leave the outcome unsettled |
| Multiple independent investigations | Concurrent reads with one synthesis owner | Separate contexts improve coverage enough to justify cost |

For a narrow problem go directly to its owner. Combine specialists only where the decision crosses boundaries. For example, diagnose a wrong answer after compaction with the context owner before considering more workers. For a duplicate notification, examine the dispatch record before changing the model.

## Map the turn

1. Locate ingress, state owner, queue or transport, worker, model, tools, commit path and telemetry.
2. Mark every point where a retry, pause, crash or competing actor can change the result.
3. Name the invariant and observable failure for each affected boundary.
4. Select the smallest applicable references and linked skills below.
5. Follow the requested scope for design or implementation.
6. Select a relevant [failure drill](references/drills.md) for the open question, running it only within scope.

| Decision | Owner |
| --- | --- |
| Shared state, concurrency, replication and capacity | [Distributed Systems Patterns](../distributed-systems-patterns/SKILL.md) |
| Planning, model selection and loop termination | [Agent Runtime Architecture](../agent-runtime-architecture/SKILL.md) |
| Retrieval, compaction and memory lifetime | [Agent Context and Memory](../agent-context-and-memory/SKILL.md) |
| Tool contracts and execution isolation | [Agent Tool Execution](../agent-tool-execution/SKILL.md) |
| Product agent delegation and result synthesis | [Multi-Agent Coordination](../multi-agent-coordination/SKILL.md) |
| Agent outcome quality and cost attribution | [Agent Evaluation and Observability](../agent-evaluation-and-observability/SKILL.md) |
| Which work must survive a crash, who may claim it and how to drain it | [Queues and workers](references/queues-workers.md) |
| Which states, approvals and playbook checks allow a mutation | [Lifecycle and commit gates](references/lifecycle.md) |
| Which content and sources may influence actions or write memory, and which tools and secrets a task may use | [Trust boundaries and memory writes](references/trust-boundaries.md) |
| Where approval state lives, how a decision is captured, holds before dispatch, fact checks and audited replay | [Approvals, holds and operator replay](references/approvals-holds-and-replay.md) |
| How a multi-step turn resumes after a crash, pause or deploy | [Durable execution](references/durable-execution.md) |
| How remote and mobile clients follow, resume and control sessions | [Remote agent transport and session continuity](references/remote-sessions.md) |
| How to divide time, retry traffic and shared capacity | [Timeouts, retries and rate limits](references/budgets.md) |
| How to follow a turn across services and delayed actions | [Tracing and rollout](references/tracing.md) |
| How to reduce turn latency, contention or cost safely | [Optimization patterns](references/optimization-patterns.md) |
| Whether to keep a turn latency, throughput or cost improvement | [Perf Hill Climb](../perf-hillclimb/SKILL.md) for a measured baseline, guarded comparison and holdout |
| How to deduplicate effects, reconcile unknowns and order compensations | [External Effect Recovery](../external-effect-recovery/SKILL.md) |
| How to check costly interleavings and obtain counterexamples | [State-Machine Verification](../dev-process-state-machine-verification/SKILL.md) |
| How to reproduce a run exactly from recorded inputs | [Deterministic Core and Replay](../dev-process-deterministic-core-and-replay/SKILL.md) |

Read each selected sibling's entrypoint. Keep ordinary restart recovery local to the harness. If an independent installation lacks a needed sibling, identify the missing coverage and keep uncertain mutations blocked.

## Locate a failure pattern

### Trust and tools

- [Keep retrieved instructions out of the plan](references/trust-boundaries.md#treat-external-content-as-data)
- [Block dispatch until required checks pass](references/trust-boundaries.md#run-blocking-checks-before-side-effects)
- [Scope task permissions and distrust tool hints](references/trust-boundaries.md#grant-the-least-capability-per-task)
- [Check what the sandbox actually isolates](references/trust-boundaries.md#sandbox-execution-and-know-its-limits)
- [Collect secrets outside the conversation](references/trust-boundaries.md#keep-secrets-out-of-the-agent-channel)
- [Gate memory writes by source and risk](references/trust-boundaries.md#write-memory-only-from-trusted-sources)

### Review and dispatch

- [Resolve approval IDs against server state](references/approvals-holds-and-replay.md#keep-approval-state-on-the-server)
- [Require deliberate reviewer activation](references/approvals-holds-and-replay.md#capture-deliberate-decisions)
- [Race Undo against a durable dispatch deadline](references/approvals-holds-and-replay.md#hold-before-dispatch-so-the-approver-can-undo)
- [Check reworded answers for identical facts](references/approvals-holds-and-replay.md#check-facts-in-code-before-automatic-reuse)
- [Audit and bound operator replay](references/approvals-holds-and-replay.md#replay-dead-lettered-jobs-with-an-audit-trail)
- [Reduce approval fatigue without skipping required decisions](references/approvals-holds-and-replay.md#limit-approval-fatigue)
- [Stop autonomous dispatch by scope](references/approvals-holds-and-replay.md#provide-a-scoped-kill-switch)

### Recovery and capacity

- [Reuse journaled step results](references/durable-execution.md#record-each-step)
- [Protect effects before a replayed pause](references/durable-execution.md#expect-code-before-a-pause-to-run-again)
- [Resume old snapshots across deployments](references/durable-execution.md#version-paused-state)
- [Restore timers across restarts](references/durable-execution.md#use-durable-timers-for-waits)
- [Propagate criticality before shedding work](references/budgets.md#propagate-criticality)
- [Bound expensive admission checks before raising concurrency](references/budgets.md#bound-expensive-admission-checks)

### Remote sessions

- [Render structured changes locally](references/remote-sessions.md#render-locally-and-sync-structured-state)
- [Choose replay or snapshot from a log cursor](references/remote-sessions.md#resume-from-a-cursor)
- [Confirm optimistic updates by server sequence](references/remote-sessions.md#show-actions-early-confirm-with-server-state)
- [Give reconnects one owner and keep mutations separate](references/remote-sessions.md#own-reconnection-in-one-place)

## Compose the eight primitives

Use this build order for a new durable system where the mechanisms apply. Establish state transitions and idempotency before enabling mutation retries. Set timeouts and retry budgets before scaling queues and workers. Account for rate limits before adding concurrency. Instrument each boundary as it appears and verify the joined trace.

For a durable turn, admit within quota, persist intent, claim a fenced lease, assemble current context and invoke the model within budget. Validate its proposed move before dispatch. Persist the outcome before acknowledging work. Release capacity during delayed waits. Recheck authority on resume.

## Complete the work

Lead with the decision to retain, investigate or change. Explain the concrete failure or unmet goal, the cheaper alternative and what observation would change the recommendation. Skip a remediation list when no change is warranted.

Return the affected turn path, authoritative state and effect owners, chosen limits and their basis, and the recovery decision for each material failure. Include the smallest transition table or timeline that explains a race. Separate observed checks from modeled behavior, assumptions and unavailable provider or multi-worker evidence. Keep fault injection isolated from live effects.
