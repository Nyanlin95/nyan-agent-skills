---
name: local-git-gates
description: Design, install, review, or improve repository-local Git hooks and verification gates, including their agreement with CI and self-hosted execution. Use for pre-commit/pre-push checks, changed-path or dependency-aware routing, exact-commit qualification, reproducible gate commands, hook or runner verification, and integration of existing checks. Use also to minimize runtime tests by behavioral impact, prune low-value tests, or speed up feedback. Derive commands and policy from the target repository; keep one gate owner and distinguish working-tree feedback from publication proof.
---

# Local Git Gates

Keep hooks small and one project-owned runner responsible for planning, routing, execution, and results. Reuse the target repository's verification commands from local hooks and CI. Adapt the model to existing capabilities; do not copy another project's commands, branches, credentials, runner labels, or testing policy.

## Establish scope and ownership

1. Read repository instructions, testing/release guides, hook setup, runner source, workflow files, and relevant tests.
2. Inspect the current revision, dirty paths, hook configuration origin/scope, and existing command owners.
3. Identify the requested outcome and distinguish design/review, repository edits, local installation, and remote configuration authority.
4. Map each enforcement point to its revision context, selected checks, prerequisites, and success criteria.
5. Preserve unrelated work and existing hook-manager conventions.

Treat an explicit installation request as authority for its required repository-local configuration. Ask before replacing an unknown hooks path, changing global configuration, creating a separate worktree, configuring remote rules or runner services, or expanding beyond the requested scope. Do not infer commit, push, merge, deployment, or credential authority from gate work.

## Separate feedback from qualification

| Mode | Establish | Do not claim |
| --- | --- | --- |
| Pre-commit / explicit paths | Fast feedback for staged scope or selected working-tree files | Validation of a committed tree when commands actually read unstaged content |
| Feature pre-push feedback | Repository-selected feedback for the pushed candidate and range | Full release qualification from feedback-only checks |
| Publication checkpoint / explicit qualifying range | Complete required checks for the exact candidate commit and actual publication base | Qualification of another tip or a dirty checkout |
| CI | Completed checks for the workflow's exact checkout and event scope | Local results as a substitute for the required remote result |
| Supplemental lane | Coverage of its explicitly selected feature or fixture scope | Qualification of an arbitrary diff or a live provider |
| Skipped-live or feedback-only run | Selected checks that actually ran, with `feedback_only` and `qualified: false` recorded | Qualification, promotion, or deployment readiness |

Choose a publication execution model the repository can support. Prefer a clean existing checkout with exact-HEAD and cleanliness guards when sufficient. Use object-isolated execution only when required and authorized; do not create a worktree implicitly. Reject an unsupported pushed object rather than validate HEAD and label it as that object. Read [Publication qualification](references/publication-qualification.md) for revision, range, and multi-ref rules.

## Keep one canonical plan

1. Assign ref parsing, revision validation, path ownership, dependency closure, command selection, and result semantics to the existing runner.
2. Keep hook entrypoints as delegates that preserve stdin, arguments, and exit status.
3. Expose direct reproduction for the supported staged, explicit-path, range, pre-push, and full modes through the same runner.
4. Provide a read-only plan mode when routing complexity warrants it.
5. Include selected paths, base/head, affected owners, checks, and broadening reasons in the plan.
6. Make CI consume the canonical plan instead of maintaining a second path classifier in workflow conditions.

Treat interface flags as repository choices, not a required spelling. Keep check implementations with their existing owners; do not create a parallel verification framework.

## Decide what deserves a test

Recommend and run the fewest runtime tests possible. Start with zero. Prefer existing lint, type and static checks. Stop there when they establish the changed behavior.

For each proposed test, name a consequential failure the selected checks would miss. Reuse the narrowest existing case first. Add a test only for a remaining gap in complex logic, state transitions, integration behavior, security, data integrity or recovery. Stop as soon as those risks are covered. A single journey can cover several risks. Avoid repeating it at every layer or adding tests to meet a count.

During suite cleanup, ask what consequential failure each assertion would catch. Delete trivial assertions, duplicate cases and checks that merely restate implementation details. Remove obsolete registrations in the same change. For example, drop a test that repeats the exact SQL text and keep the case proving a stale writer cannot report success. Judge the result by the failures still detectable. A smaller test count alone says nothing about lost protection.

## Route by ownership and dependency

Classify the actual change before selecting commands. Use paths to find owners and consumers, then select the smallest checks that exercise the changed behavior.

| Change | Required verification |
| --- | --- |
| Comments, formatting or writing style only | None |
| Mechanical refactoring with verified equivalent behavior | Static checks only |
| Business logic, including state transitions and edge cases | Smallest sufficient set of affected logic tests |
| Integration behavior | Only journeys needed to exercise the changed interaction |
| Shared contract or schema | Checks for affected consumers |

Distinguish prose edits from changed instructions, directives or executable examples. Treat a formatter-only diff as cosmetic only when it preserves semantics. A helper rename inside an adapter needs static checks when equivalence is established. A change to how the adapter handles a timeout needs the affected recovery journey. Touching an integration file alone never selects its suite.

1. Include both old and new owners for renames and the previous owner for deletions.
2. Combine obligations across mixed changes and trace changed contracts through their transitive consumers.
3. Broaden only where impact remains uncertain or an explicit release policy requires it.
4. Record a reason for an intentional no-check plan. Reject missing inputs, unresolved scope or failed discovery as evidence for skipping checks.
5. Validate selected commands and required registrations before expensive setup.
6. Emit the plan for hooks and CI with owners, dependencies, prerequisites and selected commands. Replan against current source when reusing a selector.

Use [CI and self-hosted execution](references/ci-self-hosted.md) for job splits and routing-only changes. Fail on missing, empty, disabled, exclusive, unwired or skipped checks required by the selected plan.

Handle paths as opaque data with NUL-delimited Git output and argument arrays. Avoid line-split filename parsing, shell interpolation, and `eval`. Test spaced, dash-leading, metacharacter, renamed, deleted, and unclassified paths.

Run selected static checks before builds or test matrices in pre-commit and the first CI stage. For manifest-based routing, compare all discovered browser and end-to-end tests in the candidate snapshot against owner or shard registrations. Fail on an unregistered file. Include selected boundary checks here, including forbidden transitive paths from shared UI to backend code. Verify each failure prevents expensive jobs from starting.

## Add enforced constraints

Use [dev-process-dependency-boundaries-and-git-gates](../dev-process-dependency-boundaries-and-git-gates/SKILL.md) for dependency rules and selection measurements. Read [Enforced constraints](references/enforced-constraints.md) for regression rules, path-scoped constraints, or performance budgets. Keep check logic with its existing owner and integrate through the canonical gate; preserve project conventions and justify measurement limits.

## Agree with CI and self-hosted execution

1. Inspect workflow triggers, checkout depth, event SHA/base, wrapper, job names, runner labels, permissions, timeouts, concurrency, and evidence uploads.
2. Require the CI wrapper to match the expected immutable revision to checkout HEAD before selecting checks.
3. Propagate planning and execution failures through a stable required status.
4. Skip expensive setup only after the canonical plan proves it unnecessary and all remaining required checks execute successfully.
5. Separate development feedback, integration, release qualification and deployment readiness through [Publication qualification](references/publication-qualification.md). Preserve deterministic substitutes and retained live lanes. Follow the repository's explicit automatic or manual deployment boundary. Do not add a new manual button or full gate; honor a manual full recheck only where the repository already defines one.
6. Preserve existing required-status names and trigger behavior unless changing them is in scope.
7. Verify remote protection separately before describing publication as protected.
8. Run selected static checks in CI even when local hooks exist. CI never accepts a receipt produced on a developer machine. A remote promotion accepts a source receipt only when CI produced it and its digest verifies ([Publication qualification](references/publication-qualification.md)).
9. Size nested timeouts: each job timeout must exceed its steps' timeouts plus setup and teardown margin.
10. Decide checkpoint ownership on each attempt from the provider's job records, not from the scheduling label. Fresh-retry when assignment moves to another runner.

Read [CI and self-hosted execution](references/ci-self-hosted.md) for persistent-runner state, cache ownership, credential boundaries, evidence, and availability. Read [CI retries and checkpoints](references/ci-retry-and-checkpoints.md) when a plan resumes, retries, or pins jobs to runners. Treat a queued, offline, cancelled, or missing run as incomplete remote proof; do not change runner infrastructure or purchase capacity merely to make a status green.

Cap each batch by usable CPU affinity, CPU quota, available memory and container limits, accounting for per-worker memory and nested parallelism. Default to one worker when capacity is unknown. Log the inputs and chosen cap for every batch.

## Execute and retain truthful results

1. Resolve prerequisites in the target environment before starting selected checks.
2. Bound commands and jobs with timeouts appropriate to their existing policy.
3. Serialize checks that can interfere through mutable state, including checkout writes, databases, build outputs, ports and artifact directories.
4. Isolate independent lanes only through supported test fixtures and unique resources.
5. Record the candidate revision, plan, selected-check status, exit code, and useful failure logs.
6. Require every selected check to complete successfully before reporting qualification. For tree-identical promotions, follow the explicit provenance-checked reuse contract in [Publication qualification](references/publication-qualification.md); a new merge SHA alone need not repeat tree-dependent checks.
7. Report the failed check, earliest failing boundary, and exact reproduction command.
8. Revalidate the qualified revision context after execution.

Distinguish regenerable fixtures from pinned original evidence. When a check requires original inputs, fail closed if they are missing; do not regenerate, replace, or delete them as routine fixture repair or cleanup.

Use a checkout lock and fresh run-specific evidence directories when concurrent gates or persistent runners can mix results. Keep planning read-only. Do not count stale artifacts, pending checks, timeout, cancellation, or a previous successful run as this attempt's proof. Keep evidence proportional; do not add a reporting service for a small hook.

Never bypass checks with `--no-verify`, `continue-on-error`, success fallbacks, or suppressed failures. Fix real failures. Never hide a regression by deleting its only meaningful check or raising a budget to pass.

## Speed up feedback

Use [Gate performance](references/gate-performance.md) to diagnose the measured bottleneck. Separate savings from test selection and faster execution.

Explain which risks need runtime checks and which static checks suffice. Prove that a real defect still fails and a repair passes. Report end-to-end time, resource costs, run conditions and any unverified lanes. Keep experimental timings separate from enforced performance budgets.

## Install without surprises

1. Inspect the effective hooks path and its configuration origin before writing.
2. Verify the installer is operating on the intended repository root.
3. Verify all delegated hook and runner files exist.
4. Apply authorized repository-local configuration while preserving unknown existing setups.
5. Report the installed path, configuration scope, enforcement points, and rerun commands.

Do not install dependencies globally or modify developer credentials. Preserve worktree-specific configuration intentionally when it already exists; do not invent a new checkout model as part of installation.

## Verify the changed boundary

Apply the same minimum to gate changes. Select only the risk introduced by the diff. For example, a change to missing-base handling may need one existing pre-push case proving it cannot silently skip checks. Leave unrelated ref, cache and installer cases out.

Use the affected public entrypoint when runtime evidence is necessary. Reuse one failing input and its repair where that demonstrates both rejection and recovery. Respect mandatory repository checks and distinguish them from additional recommendations.

Use isolated test repositories and disposable service/data locations. Follow the target's testing conventions; do not require tests that import private helper internals or install hooks into the user's active checkout merely to test an installer. Verify generated tracked inputs' encoding and line endings where relevant.

## Completion

Report changed owners, enforcement/configuration scope, routed checks, execution model, commands/results, and remaining CI or runtime proof. Distinguish implemented policy, installed hooks, local execution, remote exact-SHA success, and verified remote protection. State unavailable coverage explicitly. Keep publication and installed-copy synchronization separate from editing this skill.
