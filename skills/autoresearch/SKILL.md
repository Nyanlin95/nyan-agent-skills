---
name: autoresearch
description: Run, resume, pause, or finalize a measured optimization loop with the autoresearch MCP server. Use when the user asks for autoresearch, repeated benchmark-guided experiments with automatic keep or rollback, or review branches from kept experiments.
---

# Autoresearch

Use the autoresearch MCP tools for a user-authorized experiment loop on a dedicated Git branch. Read the [operating reference](references/operating.md) for the tool contract, upstream migration, and recovery.

## Start or restore

1. Identify the primary metric, unit and direction, workload, code scope, correctness checks, actual default branch, and stopping condition.
2. Verify that the session is on a clean, dedicated `autoresearch/<name>` branch or linked worktree. Preserve existing local changes.
3. Read `experiment_status` with `include_playbook` when prior session state may exist.
4. Call `init_experiment` once the objective and metric are known, before implementing or benchmarking. Adopt a compatible committed upstream log if present.
5. Write the playbook in `.auto/prompt.md` and the benchmark in `.auto/measure.sh`. Add `.auto/checks.sh` when correctness constraints require it.
6. Have the user review the script contents and later script changes before execution. Treat the scripts as ordinary code with the host user's permissions.
7. Commit the scripts and playbook as a single checkpoint. Get the reviewed script digest from `experiment_status`.

## Run

1. Use the first successful measurement as the baseline. Preserve earlier failed attempts.
2. Make one scoped change. Record the hypothesis and durable learning in the call or `.auto/`.
3. Submit one single-parent checkpoint. Pass its full SHA, the reviewed script digest, and a fresh request ID to `run_experiment`.
4. Use the tool's verdict. Pass `keep_on_tie` only when an exact tie satisfies the user's objective, such as a simplification.
5. Reuse the same ID and arguments to reconcile an uncertain reply. Read status before retrying a run that reports interrupted execution.
6. Continue within the authorized budget. Use the returned timing and retained ideas to choose the next experiment.

Use `experiment_status` after a context reset. Read the playbook, recent results, and pending checkpoint. Continue only an active session. Call `pause_experiment` when asked to pause or after host retries are exhausted, if the host still allows a tool call. Resume a paused session on explicit request. Treat the host as owner of model retries, context compaction, and turn scheduling.

## Finalize

1. Call `finalize_experiment` to stop the loop and get the kept code commits.
2. Group related commits in application order. Merge groups that touch the same paths or depend on each other.
3. Present the exact groups and measured changes to the user for approval.
4. Pass the approved groups in a new `finalize_experiment` call. Report the local review branches and the overall metric change.
