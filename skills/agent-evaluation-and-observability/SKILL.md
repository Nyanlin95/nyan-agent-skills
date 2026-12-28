---
name: agent-evaluation-and-observability
description: Use when designing agent evaluations, trajectory grading, repeated-trial reliability measures, model regression datasets or production quality attribution for tool-using agents. Exclude generic code reviews and exact recorded-input reproduction.
---

# Agent Evaluation and Observability

Start with the product decision and the observable outcome that could change it. Keep existing tests when they answer the question. Treat missing instrumentation as an evidence limit unless the product contract requires it.

1. Define success, forbidden effects, acceptable alternatives and valid abstention.
2. Build the smallest representative [evaluation and attribution plan](references/evaluation.md).
3. Select outcome checks and only those intermediate checks that protect a meaningful constraint.
4. Compare candidates on matched inputs and isolated initial state when evaluation is authorized.
5. Inspect disagreements and uncertain results before recommending a change.

Report task mix, versions, trial counts, denominators, uncertainty, cost and observed failures. Distinguish simulated, recorded and live evidence. Keep research read-only and use existing release criteria without imposing new gates.
