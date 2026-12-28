---
name: multi-agent-coordination
description: Use when designing product-level multi-agent coordination, supervisor topology, specialist handoffs, shared task ownership or result synthesis across model workers. Exclude requests to dispatch coding assistants in the current session.
---

# Multi-Agent Coordination

Compare against a single agent with the same tools and an explicit budget. Keep that baseline for tightly coupled work unless separation provides a measurable benefit or a required isolation boundary. Treat this as product architecture guidance without authority to launch agents.

1. Map dependencies, shared writes, independent context and completion criteria.
2. Choose the smallest [coordination topology](references/coordination.md) that meets those needs.
3. Assign ownership of each decision, mutation, budget and final response.
4. Walk through a lost result, competing answer and cancellation.
5. Compare the proposed design against the baseline on identical tasks.

Return the ownership map, handoff contract, join policy, cost and quality evidence, and conditions for returning to a single worker. Keep alternatives advisory unless implementation is requested.
