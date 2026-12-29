---
name: dev-process-playbook
description: Use when choosing development checks for an agent-assisted project or deciding which development practice would have prevented a failure. Route specific tasks to the focused owner.
---

# Dev Process Playbook

Adapted from [@poteto's thread on building tibo.dog](https://x.com/poteto/status/2117043478140276847).

1. Identify the smallest user-visible slice and its failure cost.
2. Reproduce a defect or state a concrete risk with a valid near miss.
3. Select the cheapest reliable check from the table.
4. Confirm the proposed check catches the failure and accepts the repair.
5. Retain the example and rerun instructions with the existing owner when edits are authorized.

| Evidence | Owner |
| --- | --- |
| Recurring defect with a recognizable code shape | [dev-process-bug-to-lint-rule](../dev-process-bug-to-lint-rule/SKILL.md) |
| Different rules for different files | [dev-process-context-in-file-paths](../dev-process-context-in-file-paths/SKILL.md) |
| Cycle, layer violation or excessive test selection | [dev-process-dependency-boundaries-and-git-gates](../dev-process-dependency-boundaries-and-git-gates/SKILL.md) |
| Interleaved events or stale timers | [dev-process-state-machine-verification](../dev-process-state-machine-verification/SKILL.md) |
| Failure that needs exact reproduction | [dev-process-deterministic-core-and-replay](../dev-process-deterministic-core-and-replay/SKILL.md) |
| Size or latency regression | [dev-process-budgets-that-fail-the-build](../dev-process-budgets-that-fail-the-build/SKILL.md) |
| Tunable outcomes across many trials | [dev-process-bot-playtesting-and-tuning](../dev-process-bot-playtesting-and-tuning/SKILL.md) |
| Assets that need reproducible generation | [dev-process-everything-as-code](../dev-process-everything-as-code/SKILL.md) |
| Hook or CI integration | [local-git-gates](../local-git-gates/SKILL.md) |

For a new project, start with one runnable journey and its most consequential failure. Add a specialist only where it improves feedback. For example, reproduce a duplicate action with replay, then check interleavings if the cause depends on event order.

Return the risk, selected owner, expected failure, success evidence and remaining uncertainty. Keep planning requests advisory.
