---
name: dev-process-dependency-boundaries-and-git-gates
description: Use when tracing circular imports, enforcing layer boundaries, shrinking a dependency allowlist or measuring excessive CI test selection caused by shared modules. Leave hook installation and runner design to local-git-gates.
---

# Dependency Boundaries and Git Gates

## Establish the graph

1. Derive allowed directions and public entry points from the project's architecture.
2. Run the existing graph analyzer with production aliases, package exports and relevant build targets.
3. Record unresolved imports, dynamic loading and excluded roots as coverage gaps.
4. Count cyclic strongly connected components, self-imports and forbidden edges separately by area.
5. Trace a concrete loop or forbidden path to its file locations, including re-exports.

Separate runtime, type, test and build dependencies. Keep type edges in type checks. Omit them from runtime selection only with evidence that compilation erases them and the selector supports that distinction.

## Repair the smallest responsible edge

Prefer a direct leaf import where the public contract allows it. Convert a type-only use when safe. Move a shared contract to a lower layer with no upward imports. For a genuine runtime cycle, inject the operation at composition time. Check initialization order, side effects and public exports after each repair.

Express the allowed directions in the existing linter or graph checker. For example, allow UI to import contracts and reject a re-export of a server implementation through contracts. Test an allowed edge, a forbidden alias, a transitive cycle and a repair. Name the offending import and permitted replacement in diagnostics.

Place cheap size, cycle, layer and test-registration checks before builds in both pre-commit and CI. Measure time to the first useful diagnostic on a violating change and verify no build or test matrix starts.

Allowlist only an exact unresolved edge or cycle with its reason, owner and removal condition. Reject new violations even if another disappears. Detect obsolete entries and remove them after repairs. Verify an adjacent violation still fails. Document the layer map and rerun command with the project's contributor guidance.

Use [local-git-gates](../local-git-gates/SKILL.md) for hook, runner and CI integration. Supply a whole-graph check that detects cycles through unchanged files.

## Measure selection

1. Record the affected slices reachable through reverse dependencies from each changed shared file.
2. Replay the same representative change sets on both graphs with a fixed selector and suite inventory.
3. Compare selected suite identities and counts per change, including added and dropped suites.
4. Justify every drop against required consumers and cross-check representative cases against full runs.
5. Report before and after counts, remaining exceptions, coverage gaps and observed timings separately.

Keep broad selection where dependencies remain unknown. Label graph reach estimates separately from actual CI results. Report no measured payoff when replay is unavailable.
