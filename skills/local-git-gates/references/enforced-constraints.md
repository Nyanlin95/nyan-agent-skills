# Integrate focused checks

- [Recurring defect with a recognizable code shape](../../dev-process-bug-to-lint-rule/SKILL.md)
- [Different rules for different files](../../dev-process-context-in-file-paths/SKILL.md)
- [Cycle, layer violation or excessive test selection](../../dev-process-dependency-boundaries-and-git-gates/SKILL.md)
- [Size or latency regression](../../dev-process-budgets-that-fail-the-build/SKILL.md)

Accept one rerunnable command per check from its owner. Verify the same rule configuration reaches the intended local and CI entrypoints. Test a violating change and its repair through the runner. Preserve whole-graph coverage for rules that cross the selected file boundary.
