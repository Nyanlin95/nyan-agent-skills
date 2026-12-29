---
name: agent-friendly-repo-eval
description: Use for a read-only agent readiness assessment of a repository, a repeatable score or a comparison with a prior baseline. Exclude review of a specific patch.
---

# Agent-Friendly Repo Eval

1. Pin the revision and identify the repository areas and CI history available to inspect.
2. Trace one representative task from entry instructions to the required verification command.
3. Score each dimension using the [readiness rubric](references/rubric.md).
4. Compute 100 ? sum(weight ? score) / (3 ? sum(included weights)).
5. Compare like dimensions with a previous report only on the same rubric and coverage.

Stay read-only. Inspect tracked configuration and existing results. Use only authorized, isolated, secret-free probes for execution. Cite paths or run identifiers without exposing credentials or local account details. Distinguish a documented command from a successful run.

Report the revision, rubric version, evidence per score, excluded dimensions and included weight out of 100. Round only the final result. With no usable evidence, return unscored. Rank up to three fixes by benefit relative to effort and give a verification step for each. Return a reusable score table in the response.
