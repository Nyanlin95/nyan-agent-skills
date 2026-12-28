---
name: agent-runtime-architecture
description: Use when choosing an agent control loop, planning strategy, replanning rules, model routing, structured output recovery or termination criteria for a model-driven workflow. Keep cross-worker topology and individual tool schemas with their respective owners.
---

# Agent Runtime Architecture

Locate the decisions that actually need model judgment. Keep deterministic code for predictable sequencing. Compare the current path against one simpler alternative before recommending more autonomy.

1. Define an observable goal and the evidence that would settle it.
2. Separate model proposals from runtime decisions and external effects.
3. Choose a [loop, model and stopping policy](references/loops.md) for the uncertainty that remains.
4. Trace one successful path and the cheapest counterexample to progress.
5. Compare outcomes, cost and latency on representative inputs before proposing migration.

Return a compact decision table with the retained or selected loop, exit conditions, recovery owner and unresolved assumptions. Suggest a probe when evidence is weak. Keep design discussions read-only.
