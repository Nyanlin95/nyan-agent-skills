---
name: ddd-workflow
description: Use for an end-to-end domain modeling workflow from assessing whether domain-driven design is warranted through discovery and an implementation handoff.
---

# DDD Workflow

Adapted from [Aristo Rinjuang's DDD Agent Skill](https://github.com/aristorinjuang/ddd-agent-skill).

1. Trace one real business decision through existing terms, code and tests.
2. Check whether simple record operations already capture the rules. Stop with a simpler recommendation if they do.
3. Map past-tense events along the journey, including a rejected command.
4. Identify the actor, command, policy and external effects behind each event.
5. Resolve contested meanings with [ddd-collaborative-design](../ddd-collaborative-design/SKILL.md).
6. Use [ddd-selecting-patterns](../ddd-selecting-patterns/SKILL.md) to choose the smallest justified model.
7. Describe one vertical slice with a successful example and a violated invariant.

For example, distinguish a reservation request from a confirmed reservation. Identify who owns remaining capacity and what happens when two requests claim the last place.

Return a glossary, context map, unresolved assumptions and acceptance examples. Hand authorized code changes to [implementation-quality](../implementation-quality/SKILL.md) with the affected paths and tests. Keep design exploration advisory.
