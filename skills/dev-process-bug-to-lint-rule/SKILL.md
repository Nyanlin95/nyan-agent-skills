---
name: dev-process-bug-to-lint-rule
description: Use when turning a recurring bug into a lint rule or deciding whether a structural check can catch a demonstrated defect. Leave behavioral assertions with the owning test suite.
---

# Bug to Lint Rule

1. Identify a demonstrated bug pattern or recurring violation that can be detected reliably.
2. Choose the smallest existing test, linter extension, analyzer, or structural check that catches the cause.
3. Add a violating fixture and a valid near-miss fixture.
4. Make the diagnostic explain the corrective action.
5. Inspect existing matches before fixing in-scope violations or documenting justified exceptions.
6. Route enforcement through [local-git-gates](../local-git-gates/SKILL.md).

Prefer a behavioral regression test when syntax cannot reliably distinguish the defect. Use text matching only when syntax, comments, and strings cannot create misleading matches. Preserve local style conventions. Do not turn every review preference into a lint rule or introduce a separate rule registry by default.

For example, resolve a forbidden clock call through aliases in replayable code. Accept a same-named method on an unrelated object. Point the diagnostic to the injected clock. If reachability depends on runtime state, reproduce the failing sequence in a test instead.

Report the originating defect, detection limits, fixture outcomes, existing matches and remaining exceptions. Keep the rationale beside the rule.

## Good first rules

Choose candidates only where the project contract supports them.

- Detect a second pool checkout through a helper inside a transaction.
- Flag ignored affected-row counts on guarded updates and deletes. Accept equivalent returned-row checks.
- Detect English-only prefix branches in multilingual parsers.
- Flag literal polling intervals that bypass shared reconciliation.
- Catch global shortcuts bound to irreversible actions.
- Compare browser test discovery with the CI routing manifest to find unregistered files.
