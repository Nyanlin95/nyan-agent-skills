---
name: ddd-selecting-patterns
description: Use for DDD pattern selection across subdomains, bounded contexts and integration choices before committing to tactical structures.
---

# DDD Selecting Patterns

1. Classify capabilities as differentiating, supporting or generic using evidence of business value.
2. Identify where identical terms imply different rules or lifecycles.
3. Draw candidate contexts around coherent models and accountable owners.
4. Map upstream influence, negotiation power and translation cost at each interface.
5. Choose a consistency boundary for each rule that must hold immediately.
6. Compare each proposed pattern with the simplest existing solution.

For example, prefer translation at the edge when a supplier controls its schema and adopting it would distort local rules. Accept shared vocabulary where meanings coincide. Keep simple data entry simple.

Return an ordered decision record with evidence, rejected alternative, cost and reconsideration trigger. State where no pattern is needed. Use [ddd-patterns](../ddd-patterns/SKILL.md) to develop a selected pattern.

Adapted from [Spencer Lyon's DDD Agents](https://github.com/sglyon/ddd-agents).
