# Loop design and model operations

| Decision shape | Candidate | Failure signal | Simpler fallback |
| --- | --- | --- | --- |
| Fixed transformation | Single call with validated output | Missing required content | Template or deterministic conversion |
| Known dependent stages | Chain with checks between steps | Early mistake propagates | Merge stages that add no useful check |
| Distinct request classes | Router with abstention | Uncertain cases repeatedly misroute | One general model |
| Observations determine next move | Reactive action and observation loop | Repeated equivalent calls | Bounded lookup and explicit partial answer |
| Long task with dependencies | Plan, execute and revise | Plan becomes stale after new evidence | Fixed milestones with local decisions |
| Measurable output quality | Generate, evaluate and refine | Critic rewards wording without better results | One pass plus objective validation |

Persist only the state needed across the relevant interruption. Track goal, plan revision, unmet dependencies, observations, attempted actions, remaining budget and stop reason. Keep completed effects anchored to their original identities when revising a plan. Invalidate only steps depending on a contradicted assumption.

**Example.** For a report, fetch known sources in parallel and join by source ID. Add a search loop only if missing evidence can change the conclusion. Stop when every required claim is supported, a source is inaccessible, or a bounded search produces no new evidence. Return unresolved claims explicitly. A successful fetch alone cannot settle the report.

## Bound model decisions

- Decide whether progress means fewer unresolved facts, a changed environment or an independently improved score. Compare normalized action, target and observation across iterations. Permit repeated polling only with a defined state change and wait budget.
- Set independent ceilings for wall time, spend, steps and replans from task tolerance. Reserve enough to persist a checkpoint and explain the exit. Distinguish complete, partial, waiting for input, denied, exhausted and uncertain effects.
- Parse complete outputs against a versioned schema. Check references, units, ranges and cross-field rules separately. For malformed output offer bounded repair with field-level errors. Treat refusal, truncation and tool failure as separate causes. Never dispatch partial streamed arguments.
- Use a human checkpoint for unresolved intent or high-consequence decisions. Show the proposed change, scope, uncertainty and alternatives. Persist the decision against the exact proposal. Return to planning on a substantive edit.

## Choose a model path

Compare one capable baseline with a cheaper route on the same task mix. Include classifier cost, repairs, escalation and latency in total cost per verified success. Break down by risk and language. Prefer simple rules for stable classes. Calibrate a learned router on held-out cases and recheck after traffic shifts.

For fallback, check context length, supported tools, output semantics, data handling and budget. Preserve the last validated checkpoint. Avoid replaying a possibly dispatched mutation. Separate prefix reuse from answer caching. Scope reusable results to authorized inputs, dependency versions, model, policy and freshness. Bypass reuse for mutable facts that need a fresh check.

Compare [workflow patterns](https://www.anthropic.com/research/building-effective-agents), [loop exits and oversight](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/) and [RouteLLM](https://arxiv.org/abs/2406.18665). Treat published routing gains as workload-dependent.
