# Readiness rubric v1 (adapted)

Use 0 for verified absence, 1 for weak or mostly manual support, 2 for working support with a material gap and 3 for all applicable signals demonstrated. Mark unavailable signals unverified. Exclude a dimension if missing evidence prevents a defensible score. Treat the weights as assessment choices, never project requirements.

| Dimension | Weight | Evidence for full credit |
| --- | ---: | --- |
| Entry | 10 | Discoverable instructions with purpose, setup, commands, constraints and working links |
| Commands | 10 | Portable aggregate and focused checks with in-repo definitions |
| Feedback | 10 | Fast local lane and reliable CI. Cite sample size, window, success rate, median and maximum duration against stated targets |
| Intent | 8 | Current scope, architecture, owners and relevant product contracts |
| Enforcement | 12 | Executed lint and project checks, shared local and CI rules, verified blocking status |
| Tests | 8 | Important behaviors, deterministic isolation, visible skips and actionable observed failures |
| Structure | 10 | Predictable owners and manageable source files. Inspect large outliers separately from generated and vendor files |
| Boundaries | 8 | Checked types or schemas, shared contracts and enforced import directions |
| Setup | 8 | Documented configuration and fixtures that work without production access |
| Parallel work | 10 | Fresh checkout support, isolated ports, data and outputs, clear shared-file ownership |
| Scoped guidance | 6 | Discoverable local rules, concise entry points and checked links to detailed guidance |

For example, if only entry and commands are observable and score 3 and 2, report 83.3/100 on 20/100 weight. Do not compare that result to a full assessment.
