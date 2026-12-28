# Nyan Agent Skills

Nyan Agent Skills is a library of independent skills for coding agents. Each
skill has one clear job and lives under `skills/`.

The library covers project starts, implementation, frontend behavior, visual
foundations, code and design review, Git gates, prototypes, technical writing,
bounded OpenCode handoffs, a scoped Wonder design workflow, agent runtimes,
external effect recovery, distributed systems, focused simulation, replay,
state-machine verification, and user-testing skills for simulated sessions,
chaos input, and findings.

The project uses the [MIT License](LICENSE).

See the [architecture and ownership map](docs/architecture.md) for where to make changes and how they are checked.

## Scope

Add a general, reusable skill when it has a distinct job and an existing skill
cannot cover it with a focused change. Search the catalog for an owner first.
Resolve overlap by sharpening each skill's trigger or extending the existing
owner. Give new skills general names that describe their job.

Keep project-specific rules in that project's `AGENTS.md` or `.agents/skills/`.
Use the library's `skills/<skill-name>/` folders as the source for edits. Treat
installed copies as destinations for explicitly authorized synchronization.

## Use a skill

Give the agent the outcome, scope, limits, and relevant evidence. The agent can
select a matching skill from the request. You can also select one directly.

```text
Use $nyan-ui-visual-review to review this dashboard at desktop and mobile widths.
```

For a useful result:

1. State the required outcome.
2. Name the files, routes, or systems in scope.
3. State the behavior that must not change.
4. Provide the relevant code, diff, plan, logs, or rendered evidence.
5. Review the evidence before you authorize a broad change or publication.

## Skills

<!-- skills-catalog:start -->
| Skill | Purpose |
| :--- | :--- |
| [adversarial-review](skills/adversarial-review/) | Challenge material claims with bounded counterexamples, including exact authority, effect recovery, and evidence integrity. |
| [agent-context-and-memory](skills/agent-context-and-memory/) | Select, compress and refresh evidence across model turns. |
| [agent-evaluation-and-observability](skills/agent-evaluation-and-observability/) | Measure agent outcomes, trajectory quality, reliability and cost. |
| [agent-runtime-architecture](skills/agent-runtime-architecture/) | Choose model loops, planning, routing and stopping rules. |
| [agent-systems-primitives](skills/agent-systems-primitives/) | Design reliable agent turns across queues, workers, tools and approvals. |
| [agent-tool-execution](skills/agent-tool-execution/) | Design clear tool contracts and scoped execution for model actions. |
| [architecture-candidate-finder](skills/architecture-candidate-finder/) | Find and explain evidence-backed candidates for improving design patterns, module boundaries, and architecture decisions. |
| [autoresearch](skills/autoresearch/) | Run benchmark-guided experiments with automatic Git verdicts and durable learnings. |
| [build-html-prototype](skills/build-html-prototype/) | Build document, interface, or visual HTML prototypes inside one disposable folder. |
| [clean-copy](skills/clean-copy/) | Remove interface text users do not need while keeping facts they need to act, decide, and recover. |
| [cqt-review](skills/cqt-review/) | Review code and migrations for ownership, dependencies, durable effects, state recovery, and evidence-backed correctness. |
| [dev-process-bot-playtesting-and-tuning](skills/dev-process-bot-playtesting-and-tuning/) | Tune difficulty, thresholds, or other settings with automated bots or replays aimed at a target outcome. |
| [dev-process-deterministic-core-and-replay](skills/dev-process-deterministic-core-and-replay/) | Implement recorded-input replay with explicit compatibility, isolated effects, and divergence checks. |
| [dev-process-state-machine-verification](skills/dev-process-state-machine-verification/) | Check stateful event flows for counterexamples with explicit model bounds and implementation regressions. |
| [distributed-systems-patterns](skills/distributed-systems-patterns/) | Choose consistency, coordination and capacity patterns for shared services. |
| [external-effect-recovery](skills/external-effect-recovery/) | Reconcile ambiguous delivery and recover multi-step mutations safely. |
| [frontend-system-principles](skills/frontend-system-principles/) | Build frontend journeys with scoped state, draft and replay recovery, consistent caching, and measured performance. |
| [handoff-to-opencode](skills/handoff-to-opencode/) | Route limited, non-sensitive implementation work to a current free OpenCode model based on task needs within explicit paths. |
| [implementation-quality](skills/implementation-quality/) | Start runnable projects and implement clear owners, complete journeys, generated assets, durable commands, and explicit failure recovery. |
| [local-git-gates](skills/local-git-gates/) | Design or verify thin Git hooks and one canonical gate with dependency-aware routing, exact-commit qualification, CI/self-hosted agreement, regression rules, and performance budgets. |
| [multi-agent-coordination](skills/multi-agent-coordination/) | Compare single-agent execution with delegation, handoffs and fan-in. |
| [nyan-editorial](skills/nyan-editorial/) | Develop ideas and draft or review source-grounded campaign, social, article, and learning content while preserving author judgment and project voice. |
| [nyan-ui-visual-review](skills/nyan-ui-visual-review/) | Distill or scaffold visual foundations and critique compositions across media, including agent interfaces, using binding grid contracts, measured audits, rendered evidence, and verified optical exceptions. |
| [omelet-orchestrator](skills/omelet-orchestrator/) | Orchestrate grounded work through a thin skill router, with required Stageshow and Nyan visual guidance for all UI and visual work. |
| [saas-perf-hillclimb](skills/saas-perf-hillclimb/) | Improve SaaS performance one layer at a time with a measured, statistically gated hill-climb loop and a holdout check. |
| [simplified-technical-writing](skills/simplified-technical-writing/) | Rewrite technical prose in strict or STE-flavored Simplified Technical English. |
| [ui-copy-review](skills/ui-copy-review/) | Review interface copy and recovery language with compact quick findings or a full state and accessibility review. |
| [user-testing-chaos-and-random-input](skills/user-testing-chaos-and-random-input/) | Run seeded random and careless input so a crash, lost state, or broken layout can be replayed. |
| [user-testing-findings-report](skills/user-testing-findings-report/) | Turn session logs and chaos runs into severity-ranked findings, a verdict, and a re-test hand-off. |
| [user-testing-personas](skills/user-testing-personas/) | Choose or write simulated users as a want, a state of mind, and a behavior rule for a specific app. |
| [user-testing-playbook](skills/user-testing-playbook/) | Test an app the way different users would, find where it breaks or disappoints, and route to the linked User Testing skills. |
| [user-testing-scenarios](skills/user-testing-scenarios/) | Turn an app and its personas into scenarios and a persona-by-situation-by-environment test matrix. |
| [user-testing-session-runner](skills/user-testing-session-runner/) | Run one simulated session in character, log expectation versus result, and capture evidence. |
| [vision](skills/vision/) | Draft and stress-test a project vision with repository evidence and author review. |
| [wonder-design-workflow](skills/wonder-design-workflow/) | Create, change, verify, and save scoped Wonder designs with clear proof boundaries. |
<!-- skills-catalog:end -->

## Common requests

### Start a project

```text
Use $omelet-orchestrator to build a personal reading tracker. Local-only is fine.
Make routine choices for me and ask when a decision materially changes the product.
Deliver a working first version with a clear visual system and verify saving,
reopening, and recovering from a failed save.
```

Start with the outcome; a complete specification is unnecessary. Omelet can use
implementation, frontend, and visual guidance as needed without a fixed sequence.
For shared or externally connected products, settle consequential access, data,
and service choices before implementing the dependent behavior.

Routine setup follows existing project and tool defaults, including the initial
Git branch name. The agent asks about user consequences, not every technical preference.

### Review code or architecture

```text
Use $cqt-review to review this migration for ownership and failure behavior.
```

### Choose an architecture candidate

```text
Use $architecture-candidate-finder to find the strongest structural improvement candidates here. Explain the evidence, pattern terms, and trade-offs in plain language.
```

### Challenge a decision

```text
Use $adversarial-review to test this implementation plan before we approve it.
```

### Implement a focused change

```text
Use $implementation-quality to move this behavior to the correct owner.
```

### Orchestrate skill work

```text
Use $omelet-orchestrator to coordinate this repository change.
```

Omelet acts as both orchestrator and skill router. Keep its main workflow thin and load the relevant [skill routes](skills/omelet-orchestrator/references/skill-routing.md), including its [required visual pair](skills/omelet-orchestrator/SKILL.md#require-visual-review-for-ui-changes). Complete focused work directly or delegate a bounded task when useful. Use focused checks and add independent review for consequential decisions. See [model selection](skills/omelet-orchestrator/SKILL.md#guide-model-selection) for current defaults and [repository orchestration](.codex/README.md) for registered roles and activation proof.

### Add a local Git gate

```text
Use $local-git-gates to add a path-aware pre-push check.
```

### Review a rendered interface

```text
Use $nyan-ui-visual-review to review this existing workflow and its responsive states.
```

Provide a screenshot, live route, component preview, recording, or visual-regression
image. Include non-default states when they can change the result.

### Review changed UI copy

```text
Use $ui-copy-review to review the interface copy changed on this branch.
```

The review compares added and removed language, follows it to affected interface
states, and checks accessible names, instructions, errors, status, and recovery.

Use `quick` for a few strings or one component. The result is one compact table
ordered by severity, followed by evidence limits and a verdict. Use `full` for a
route, workflow, or branch review that needs related states and consumers.

```text
Use $ui-copy-review quick to review these invite and password-reset messages.
```

### Build a contained HTML prototype

```text
Use $build-html-prototype to turn this workflow idea into an interactive browser prototype.
```

The skill can produce document-style artifacts, UI experiments, or richer
Canvas and Three.js studies. It keeps the complete output in one removable folder.

### Hand off bounded work

```text
Use $handoff-to-opencode to select a current free model and implement this task only in src/feature/.
```

Select from the live free-model list using task needs, tool reliability, context limits, and available performance evidence. Keep selection provisional when comparative evidence is unavailable. Do not include credentials, confidential code, or paths outside the approved scope. Omelet retains acceptance and Git delivery decisions.

Use exact supported verification commands, such as `python -m unittest`, before
adding arguments or wildcards. The wrapper rejects unsupported command patterns
before delegation. A failed or incomplete session is not delegated completion;
report verified fallback work separately. Default error diagnostics show a safe
category and HTTP status when available, without raw provider payloads.

### Rewrite technical prose

```text
Use $simplified-technical-writing to rewrite this runbook in strict mode.
```

### Develop or revise editorial content

```text
Use $nyan-editorial to revise draft.md against brief.md and VOICE.md.
Keep the factual offer and write the two approved-length options into draft.md.
```

File-edit requests update the named editable draft. Reports and review notes stay
separate. Discussion or review requests return findings without changing the draft;
publishing and scheduling require separate authority.

### Work in Wonder

```text
Use $wonder-design-workflow to update this Wonder design and verify each requested state.
```

### Design a reliable agent turn

Start with [Agent Systems Primitives](skills/agent-systems-primitives/SKILL.md)
for the whole turn. Its routing table links to focused skills for distributed
systems, runtime loops, context, tools, coordination, evaluation, recovery,
verification and replay. Select a specialist directly for a narrow question.
Use the patterns to compare options, including keeping the existing design.

```text
Use $agent-systems-primitives to design a worker that pauses for approval and resumes after a restart.
Use $agent-context-and-memory to explain why a correction disappears after compaction.
Use $agent-evaluation-and-observability to compare success and cost on the same cases.
Use $external-effect-recovery to handle a message timeout when the provider offers no lookup.
```

### Add focused development checks

Use `local-git-gates` for recurring-defect checks, path-scoped constraints, and
performance budgets. Use `implementation-quality` for text-authored asset
pipelines. Keep project setup and selection of these capabilities with Omelet.

```text
Use $dev-process-state-machine-verification to check this subsystem's interleaved events and recovery rules.
Use $dev-process-deterministic-core-and-replay to reproduce this failure from recorded inputs.
Use $dev-process-bot-playtesting-and-tuning to tune these settings and evaluate them on held-out inputs.
```

### Test a product as its users

The playbook is the meta skill. It routes to a linked skill when the request is more specific:

```text
Use $user-testing-playbook to test this app the way different users would, and report what breaks with evidence.
Use $user-testing-personas to choose or write the simulated users for this test.
Use $user-testing-scenarios to turn the app and personas into a test matrix.
Use $user-testing-session-runner to run one session in character and log expectation versus result.
Use $user-testing-chaos-and-random-input to run a seeded random-input pass and replay what breaks.
Use $user-testing-findings-report to turn session logs into a ranked findings report and a hand-off.
```

## Combine skills

Combine skills only when their distinct jobs help the task. Use `implementation-quality` for implementation and `cqt-review` when independent review can change a consequential decision. Add `adversarial-review` only for an unresolved decision-critical claim; do not make these skills a mandatory chain.

Do not let a review skill silently become the implementation owner.

## Repository rules

- Keep each skill independent.
- Keep one canonical owner for each rule.
- Put the core workflow in `SKILL.md`.
- Put detailed checks in direct files under `references/`.
- Put deterministic helpers under `scripts/`.
- Keep the required interface metadata in `agents/openai.yaml`.
- Verify rendered behavior with rendered evidence.
- Preserve repository and product conventions.
- Do not commit generated research unless the repository explicitly includes it.

Git stores text files with LF line endings. `.gitattributes` normalizes text during
staging. `.editorconfig` configures compatible editors to save LF before staging.

## Add or update a skill

The repository folder `skills/<skill-name>/` is the canonical source for each library skill. Global skill roots are installation or synchronization destinations only; do not treat an installed copy as the source to edit.

1. Read `AGENTS.md`.
2. Create or edit `skills/<skill-name>/`.
3. Keep the folder name equal to the frontmatter `name`.
4. Add or update `agents/openai.yaml`.
5. Put detailed material in `references/`, `scripts/`, or `assets/`.
6. Keep every `SKILL.md` reference direct and one level deep.
7. Regenerate the skill catalog when the table changes.
8. Run the full check after the last material edit.

Run these commands from the repository root with Python 3.11 or newer.

```sh
python scripts/gen_catalog.py
python scripts/check.py
```

The generator sorts by skill name so new skills have a predictable insertion point.
See [AGENTS.md](AGENTS.md#commands) for scoped validation, test discovery, and the opt-in hook.

The validator checks skill structure; it does not prove instruction-following.
For behavioral changes, use isolated realistic tasks and inspect the resulting
actions and artifacts, including a relevant failure or recovery path. Give an
independent evaluator the task and raw inputs without the intended answer.
Fix demonstrated guidance failures and rerun affected cases. Keep synthetic,
bounded, and unavailable coverage explicit.

Match the trial to the skill's actual job:

| Skill family | Useful behavioral checks |
| :--- | :--- |
| Review and architecture | Reproduce a concrete counterexample, compare a small correction with a structural change, and preserve reviewed source. |
| Frontend, visual, and prototype | Exercise browser interactions and recovery, inspect renders and geometry, and verify artifact containment. |
| Copy, technical writing, and editorial | Preserve facts, commands, warnings, and the editable owner while removing unsupported claims or redundant language. |
| Orchestration and delegation | Preserve scope and unrelated edits, enforce bounded commands and lifecycle results, and distinguish fallback from delegated completion. |
| Design-provider workflows | Test pinned-context and unavailable-evidence recovery without treating local receipts as proof of a live canvas edit. |

A local scenario pass does not establish production behavior or reliability across
all prompts. Report the tested model, inputs, commands, artifacts, and limits.
Keep live provider qualification separate from fixture and subprocess tests.
