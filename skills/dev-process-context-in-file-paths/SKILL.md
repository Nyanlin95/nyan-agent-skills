---
name: dev-process-context-in-file-paths
description: Use when encoding enforcement scope in file paths, directory conventions or suffixes for pure, generated or performance-sensitive code.
---

# Context in File Paths

Reuse existing directories or suffixes when a path reliably identifies code with special constraints, such as generated sources or a measured hot loop. Introduce a new convention only when it enables a needed check and has a clear owner. Verify matching and nonmatching paths, imports, and build discovery after any rename.

Treat path labels as enforcement scope, not proof of purity or performance. Check prohibited effects or measured costs with suitable tooling. Avoid blanket allocation bans without evidence about the actual runtime and workload.

1. Map one constraint to an existing path and a responsible owner.
2. Check the actual tool's glob against nested files, lookalike names and exclusions.
3. Try the same violation inside and outside the scope in a disposable fixture.
4. Verify a compliant file still passes inside the scope.
5. Test a move across the boundary for stale exclusions and lost coverage.

For example, forbid clock imports in a pure calculation folder while allowing the adapter to supply time. Document the matched paths, command, exemptions and observed results. Route a rule that depends on both ends of an import to [dev-process-dependency-boundaries-and-git-gates](../dev-process-dependency-boundaries-and-git-gates/SKILL.md).
