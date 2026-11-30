# Autoresearch in T3 Code

This port follows pi-autoresearch v2.0.0 at `4a82acab036604f48dd7f71eb4f262dca720801d` by Tobi Lutke and David Cortés. The bundled [MIT notice](../assets/LICENSE.pi-autoresearch) covers the upstream material. [Source](https://github.com/davebcn87/pi-autoresearch/tree/v2.0.0) · [2.0 release notes](https://davebcn87.github.io/pi-autoresearch/simpler-cheaper-faster-stronger.html)

## Launch contract

Run [server.mjs](../scripts/server.mjs) through a local stdio MCP entry. Use Node 22+, Git 2.34+, and Bash. On Windows the server uses Windows PowerShell 5.1 for Windows Job Objects and looks for Bash in the standard Git for Windows installation directories. Set `AUTORESEARCH_BASH` to an absolute path for a different installation. On WSL/Linux use native Node, Git, and `/bin/bash` with Linux paths. Leave the server's stdio to the MCP client.

In T3 Code, use an `mcpServers.autoresearch` entry with `"command": "node"` and `"args": ["<absolute-path-to-server.mjs>"]`. Every tool call takes a `repo` with the exact absolute worktree root. Optionally set the entry's `env.AUTORESEARCH_REPO` to bind the server to one worktree. Use one operating environment per worktree.

Review `.auto/measure.sh`, `.auto/checks.sh`, and the workloads they invoke before authorizing them. They execute with the host user's filesystem and network permissions. The server checks the Git scope, pinned script bytes, and local publication state. Use OS isolation when the workload needs containment. Use scripts that leave the tracked worktree and Git state unchanged, keep scratch output inside the repository, and wait for their child processes. WSL/Linux runs use process groups. Windows runs assign Bash to a Job Object before launching the script and drain the job on exit or cancellation.

## Repository and playbook

Work on `autoresearch/<name>`. Supply the repo's actual default branch to initialization. The server also protects locally configured and remote-tracking defaults plus conventional main, master, trunk and release branches. Give each session a dedicated worktree or branch and exclusive access while a tool runs. Linked worktrees use Git's normal shared metadata.

Declare literal repository-relative code files or directory prefixes in `paths`. The server owns `.auto/log.jsonl`. Other regular `.auto/` files are always included as learnings. Use private checkpoints with no known remote publication. Writes require Git's files ref backend. Repositories with active Git content filters, object alternates, or a reference-transaction hook are unsupported. Checkout and Git metadata writes require ordinary local paths, without symlinks or junctions redirecting them. Create the checkpoint with ordinary Git so its repository commit hooks run. The server uses unsigned Git plumbing commits for the accepted code and learning history.

| File | Use |
| --- | --- |
| `.auto/prompt.md` | Record the objective, workload, metrics, approved paths, constraints, tried ideas and reasons to revisit them. |
| `.auto/measure.sh` | Print the metric to stdout. Include a warmup and a median for fast, noisy workloads. |
| `.auto/checks.sh` | Run optional correctness gates after a successful benchmark. Return nonzero on failure. |
| `.auto/ideas.md` | Keep alternatives and record what would make an old idea worth retrying. |
| `.auto/config.json` | Set optional `maxIterations` per baseline segment. Reaching the budget pauses the session. Start a new baseline to continue beyond the cap. |
| `.auto/log.jsonl` | Read committed config headers, runs, and lifecycle history through status. The tool appends run rows and patches the previous row when given `prev_learning`. |

Use LF endings in Bash scripts. Set `.auto/*.sh text eol=lf` in `.gitattributes` on Windows when necessary. Have the user review script updates before adopting the new digest.

## Tool contract

- **`init_experiment`** takes `name`, `metric`, `unit`, `direction`, `paths`, `default_branch`, and a unique `request_id`. Direction defaults to `lower` and unit to an empty string. Use `new_baseline: true` to reset a segment while retaining compatible first-baseline comparisons.
- **`run_experiment`** takes the exact current `checkpoint` SHA, `script_digest`, `description`, and a unique `request_id`. Pass `hypothesis`, `prev_learning`, `revisits_run`, or structured `asi` for durable context. Benchmark and check timeouts default to 600 and 300 seconds. Set `timeout_seconds` and `checks_timeout_seconds` for the workload.
- **`experiment_status`** reports recent results, baselines, current best, lifecycle, pending checkpoints and operations, and committed script digests. Pass `include_playbook: true` for the playbook and ideas, or `after_run` and `limit` to page history.
- **`pause_experiment`** persists a pause. Pass `interrupt_request_id` to cancel that exact active run on the same MCP process. An MCP cancellation notification or graceful disconnect also cancels an active run. Between runs, resolve a pending checkpoint before changing lifecycle.
- **`resume_experiment`** explicitly resumes the loop from committed state. After a context reset, inspect status first and keep the current baseline.
- **`finalize_experiment`** stops the loop and returns a plan anchored to the original session base. After approval, call it again with a fresh request ID and `groups: [{ "slug": "faster-load", "title": "Faster load", "runs": [2, 3] }]`. Include every kept code run exactly once. The tool creates `autoresearch-review/<slug>` refs in one local transaction, checks disjoint paths and verifies their combined code tree. Review dependencies and tests before approving. Imported Pi runs remain visible. Branch synthesis groups code kept by this port from the import point.

Submit a single commit with the last accepted session commit as its only parent. Inspect the diff before committing it. The server publishes accepted code in its own commit and the log and learnings in a subsequent commit. A rejection restores scoped code from the accepted parent and commits the learnings. For an unchanged baseline or repeat measurement, pass the accepted head directly. A published checkpoint is replaced on the dedicated branch, so keep any separate backup refs you need before starting.

Emit `METRIC <name>=<number>` on stdout. The server also recognizes metric lines on benchmark stderr for upstream compatibility. Names allow letters, digits, underscores, dots and `µ`. Use finite decimal or scientific notation. The last valid measurement for a name wins. Emit `TIMING start <name> [unix_ms]` and `TIMING end <name> [unix_ms]` on stdout or stderr. Use names of up to 80 letters, digits, or `_.:/-`. Reserve `run_experiment`, `checks`, and `agent/other` for the server. Stage costs exclude contained stages. Full-loop time includes time between recorded runs, with gaps shown as `agent/other`.

A benchmark crash or timeout logs `crash`. A failing or timed-out gate logs `checks_failed`. The first successful run establishes the baseline. Strict improvement keeps code. Use `keep_on_tie` for exact ties. A passing run with a missing primary metric leaves the checkpoint in place and returns a format error. Fix the output or amend the checkpoint and submit it with a fresh ID.

## Retry and recovery

Give each operation a unique `request_id`. Replay the same ID with the original arguments to recover a committed result without rerunning the scripts. The initial reply includes bounded output tails. Replayed replies contain the durable Git result.

When status shows a prepared or applying publication, replay the original call on the same branch. The server checks the recorded trees, known versions of affected paths, and any review refs before finishing the update. Preserve any untracked or ignored files the tool reports as collisions outside the affected paths before retrying. If it reports unexpected changes, preserve local edits and inspect the index and worktree.

When status shows a running operation after the server exited, verify that the old server and spawned scripts have stopped. Replay the original run with `record_interrupted_as_crash: true` to record a crash without executing scripts again. This also pauses the loop. The journal lives under the worktree's Git metadata, in `t3-autoresearch/transaction.json`. Keep it until recovery. If a lock from another host or an interrupted lock initialization blocks recovery, have the repository owner inspect `t3-autoresearch/lock` and verify ownership before clearing it.

## Migrating from Pi 2.0

Use the five release changes when migrating. Match the score to the configured `METRIC` key. Let the tool decide the outcome. Expect crash and check failures to roll back with a committed log. Map stop and clear requests to a preserved pause. Leave provider retries and continuation to the host. Import a committed 2.0 log through initialization and keep the existing metric identity to retain its baseline.

The port pins reviewed script files to the local worktree root. Pi command overrides, lifecycle shell hooks, relocated `workingDir`, native retry and compaction controls, and terminal UI integrations have no MCP equivalents here. The read-only dashboard and playbook recover model context through T3 tools.

Run the fixture suite with `node --test skills/autoresearch/scripts/autoresearch.test.mjs`.
