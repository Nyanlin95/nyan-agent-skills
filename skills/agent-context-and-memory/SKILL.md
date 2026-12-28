---
name: agent-context-and-memory
description: Use when designing context assembly, retrieval quality, conversation compaction, durable agent memory, knowledge updates or forgetting across model turns. Exclude ordinary database caching and one-off prose summaries.
---

# Agent Context and Memory

Identify the decision that lacks evidence before increasing context size or storing long-term memory. Keep a direct lookup when it supplies the right fact at the right time.

1. Map each needed fact to its source, permitted audience and freshness requirement.
2. Choose its lifetime using [context and memory design](references/memory.md).
3. Inspect the exact evidence available at the decision point with sensitive content removed.
4. Distinguish absent evidence, failed retrieval, lost context and incorrect use.
5. Compare a minimal baseline against the proposed change on matched cases.

Return the context budget, source precedence, update and deletion behavior, and measured or untested failure modes. Recommend retention only for a demonstrated use within existing authority. Keep diagnosis read-only.
