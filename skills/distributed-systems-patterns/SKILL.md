---
name: distributed-systems-patterns
description: Use when selecting concurrency control, consistency guarantees, replication, messaging semantics, partitioning or overload strategies for shared services. Include actor scheduling, event sourcing and CQRS decisions. Leave a single agent turn to its harness owner.
---

# Distributed Systems Patterns

Start from a concrete history of reads, writes and failures. Keep the existing storage and execution model when it already meets the contract. Treat a missing pattern as a question, never a defect by itself.

1. Identify the authoritative record and the smallest set of operations that must agree.
2. Describe an unacceptable history and the histories the product can tolerate.
3. Compare the simplest local guarantee with the relevant [coordination and capacity patterns](references/choices.md).
4. Check the actual store, client, replica and failover semantics before relying on a guarantee.
5. Test the distinguishing history in isolation when implementation is in scope.

Return the invariant, proposed or retained owner, consistency and availability tradeoff, failure example and migration threshold. Separate observed anomalies from hypothetical schedules. Keep advice read-only.
