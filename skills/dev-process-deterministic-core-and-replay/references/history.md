# Replay boundaries and evolution

Choose the comparison before recording.

| Goal | Capture | Valid conclusion |
| --- | --- | --- |
| Reproduce a deterministic decision | Initial state, ordered events, rule version and injected observations | Same decision under those inputs |
| Resume a durable workflow | Compatible history, committed checkpoints and pending effects | Remaining work can be identified |
| Compare model behavior | Fixed tasks and environment with fresh model trials | Empirical variation across runs |

A fresh model call can vary even with the same inputs. Replay recorded model and tool observations to test the surrounding code. Keep evaluation of new generations separate. Prefer a small reducer fixture over a complete session recording when one decision is at issue.

## Capture a boundary

Record logical event order, clock readings, timer firings, random draws or seeded generator version, configuration and external observations that influence branches. Include cancellation and the order of concurrent completions. Distinguish command issued, remote outcome and observation received. Preserve unknown outcomes. Use scoped substitutes for private values and disclose when redaction prevents exact reproduction.

## Test compatibility

Compare full replay to checkpoint plus tail at the same event offset. Include schema and code versions with the checkpoint. On a mismatch inspect the first divergent command, state or output and the last matching input. Check omitted time, unordered iteration, numeric representation and changed defaults before attributing the failure to a model.

For example, a new branch that schedules an extra tool call before an old recorded result changes the command sequence. Consider routing existing histories to compatible code, gating the new branch on a recorded version or explicitly migrating validated histories. Keep historical input immutable. Test old, new, interrupted and unsupported recordings with network and write adapters disabled.

Consult [workflow versioning guidance](https://docs.temporal.io/develop/python/workflows/versioning) for a concrete implementation. Use the actual runtime's compatibility rules before assuming source edits are replay-safe.
