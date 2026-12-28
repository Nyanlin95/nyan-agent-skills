# Coordination topology

| Shape | Useful when | Cost or failure | Smaller alternative |
| --- | --- | --- | --- |
| Parallel map and join | Independent sources or partitions are known | Slowest required branch dominates | Concurrent deterministic reads |
| Supervisor and specialists | New subtasks emerge during investigation | Repeated or overlapping work | One planner with typed tools |
| Explicit handoff | A different role should own the conversation | Lost context or ping-pong transfer | Return a specialist observation |
| Independent proposals and adjudication | Alternatives have an external comparison criterion | Shared model errors can correlate | One proposal plus a deterministic check |
| Shared work board | Long tasks have uneven availability and resumable ownership | Stale claims, contention and inconsistent revisions | One persisted task list |

Distinguish a call that returns evidence to the parent from a transfer of decision ownership. Make transfer acceptance explicit. Record pending, accepted or expired against a revision. Reconcile lost acknowledgements before reassigning. Keep one owner able to publish a final result.

## Define the handoff

Send a stable task ID and revision, question, boundaries, relevant evidence handles, permitted operations, deadline, spend allowance, stop condition and expected result shape. Pass only context needed by that role. Derive authority locally. Accept a result with its task revision, evidence, uncertainty, status and outstanding effects. Ignore superseded output for decisions while retaining evidence of possible effects.

Reserve coordination and synthesis time before splitting the remaining budget. Cap total work, recursion depth and concurrent children. Track visited handoffs and repeated questions. Stop assigning work on cancellation. Join or durably account for outstanding children before declaring completion.

## Reconcile results

For a comparison across three sources, partition by source and ask each worker for dated claims with references. Require all sources only for a claim of exhaustive coverage. Permit a labeled partial answer for exploratory work. Prefer a verified current record over a vote. Keep incompatible evidence visible and request a targeted check only if it can change the answer.

For shared changes, let workers propose versioned deltas. Have one owner validate the merged result and commit. Detect overlapping edits and re-evaluate dependent conclusions after revision changes. Use independent scopes for parallel writes only when their effects cannot conflict.

## Decide whether to split

Compare matched workloads at equal total spend and separately at equal latency targets. Measure unique useful evidence, duplicate calls, handoff loss, unsupported conclusions, end-to-end cost and slowest branch. Test one missing child, duplicated completion, stale input and circular delegation. Drop roles that add no decision-relevant information.

Contrast the breadth-first search workload in [a production research system](https://www.anthropic.com/engineering/multi-agent-research-system) with the design, coordination and verification failures in [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657). Neither establishes a universal worker count.
