---
name: agent-tool-execution
description: Use when designing model-facing tool contracts, argument schemas, tool selection, result envelopes, execution isolation or capability boundaries for agent actions. Leave post-dispatch reconciliation to the effect owner.
---

# Agent Tool Execution

Start with a representative user task and the smallest operation the model needs. Keep a direct typed call when a general tool layer adds no useful control.

1. Identify the action, target, effect class and caller-visible success condition.
2. Compare tool shapes using [contract and execution choices](references/contracts.md).
3. Separate model-selectable inputs from trusted runtime context.
4. Define how the caller distinguishes rejection, completion and uncertainty.
5. Exercise the boundary with isolated fixtures for the applicable cases.

Return the contract, authority owner, failure semantics, evidence and remaining limitations. Recommend schema changes only for demonstrated ambiguity or unmet requirements. Keep live execution outside a design request.
