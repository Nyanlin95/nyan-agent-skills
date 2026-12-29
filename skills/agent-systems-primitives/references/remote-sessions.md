# Remote agent transport and session continuity

Compare local rendering with the existing client on a weak link. Treat [Theo's case against interactive SSH](https://www.youtube.com/watch?v=iG5mGnMM0zc) as his opinion. His bandwidth comparison at 08:57 is his claim. Measure actual bytes and interaction latency with [Perf Hill Climb](../../perf-hillclimb/SKILL.md) before claiming a gain.

## Render locally and sync structured state

- Keep session state on the server as structured records and an ordered event log.
- Send state changes and deltas to the client. Let the client render locally.
- Choose the route independently. See [SSH as a tunnel](https://github.com/pingdotgg/t3code/blob/72714063c3fdcfb6ad9bc0271e9c63a6d394df96/docs/internals/05_remote.md).
- Send only what changed. Batch streaming text deltas within a short interval. Send attachments on separate requests.

```text
server: thread state + event log (sequence)
wire:   { kind: "delta", message_id, append: "..." } | { kind: "snapshot", sequence, state }
client: apply to local state -> render locally
```

Mosh shows the state-sync design: server and client each keep the screen state, and the protocol moves the client to the latest server state, skipping intermediate frames when useful ([Mosh design](https://mosh.org/)). For agent sessions, sync structured thread state rather than a screen.

## Resume from a cursor

- Give each stream a monotonically increasing sequence.
- Store the client's cursor as the last applied sequence plus the identity of the event log that produced it. A restored database can reuse sequence numbers, so the number alone is not enough.
- On reconnect, ask for events after the cursor.
- Replay the gap when it is small. Send one current snapshot when the gap is large, when the cursor is ahead of the server, or when the log identity differs.
- Commit cached state and cursor together, only after the update is applied. A cancelled update must not advance the cursor.

```text
resume(cursor):
  if cursor.log_id != current_log_id or cursor.sequence > high_water: SNAPSHOT
  elif gap_events > max_events or gap_bytes > max_bytes: SNAPSHOT
  else: REPLAY (cursor.sequence, high_water]
```

See [bounded replay](https://github.com/pingdotgg/t3code/blob/72714063c3fdcfb6ad9bc0271e9c63a6d394df96/apps/server/src/orchestration-v2/ThreadStream.ts). Choose the replay limits from measured payload sizes. A partial snapshot must not be read as proof that missing items were deleted.

## Show actions early, confirm with server state

- Show a user's action immediately as pending when its local effect is predictable.
- Keep an accepted [pending update](https://github.com/pingdotgg/t3code/blob/72714063c3fdcfb6ad9bc0271e9c63a6d394df96/packages/client-runtime/src/state/threadCommandQueue.ts) until the same log reaches the assigned sequence.
- Remove it on definitive failure. Keep an uncertain outcome unresolved until checked. Drop it when the server history was rewound and will never reach that sequence.
- Mark pending items visibly, as Mosh underlines unconfirmed predictions on slow links ([Mosh paper](https://mosh.org/mosh-paper.pdf)).
- Never show an irreversible outcome, such as paid, sent or delivered, before the server confirms it.

## Own reconnection in one place

- Follow the [connection supervisor example](https://github.com/pingdotgg/t3code/blob/72714063c3fdcfb6ad9bc0271e9c63a6d394df96/docs/internals/09_connection-runtime.md). Give one component ownership of transport retries, with jittered and capped backoff.
- On foreground, network change or an unanswered request, probe the existing session before replacing it. Offline reports from the operating system can be wrong.
- Keep cached state readable offline, but never present it as live or let it overwrite newer live data.
- Resume subscriptions automatically. Never replay mutations just because the connection returned; retries and idempotency belong to each operation.
- Keep long uploads independent of the socket, so a dropped connection does not restart them.
- On phones without active background work, stop reconnecting soon after the app goes to the background, and resume when it opens.

## Support mobile and remote control

Design remote control around small structured messages, resume after disconnects and clear pending states, so a phone on a weak link can check, steer and approve work. Keep approval rules the same on every device: the decision is still a deliberate action on the server-owned approval, as [approvals, holds and operator replay](approvals-holds-and-replay.md) describes.

## Drills

| Inject | Inspect |
| --- | --- |
| Disconnect during streaming, reconnect within the replay limit | Only missed events replay; no duplicates; cursor advances after apply |
| Disconnect longer than the replay limit | One snapshot replaces state; no missing or repeated items |
| Restore the server database from a backup | Old cursor is rejected; client takes a snapshot |
| Send a command on a slow link | Pending display appears at once and clears when the server sequence arrives |
| Command fails after optimistic display | Pending display is removed; no false success |
| Reconnect after a dropped connection with an unsent command | Command is retried only by its own idempotent logic |
