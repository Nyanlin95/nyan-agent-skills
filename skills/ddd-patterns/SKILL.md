---
name: ddd-patterns
description: Use when applying a named DDD pattern such as an aggregate, repository, value object or anticorruption layer within a known context.
---

# DDD Patterns

1. Find the named pattern in the [pattern guide](references/patterns.md).
2. State the rule it serves and the existing owner of that rule.
3. Trace one valid operation and a counterexample through the proposed boundary.
4. Identify the smallest change that preserves the rule under failure or concurrency.
5. Verify the change through the public behavior when implementation is authorized.

For an aggregate, race two reservations for the final seat. Show where one write is rejected and how a retry observes the committed version. A root class alone cannot guarantee that outcome.

Report the fit, tradeoff, code mapping and verification limits. Return to [ddd-selecting-patterns](../ddd-selecting-patterns/SKILL.md) if the model boundary remains unsettled.

Adapted from [Spencer Lyon's DDD Agents](https://github.com/sglyon/ddd-agents).
