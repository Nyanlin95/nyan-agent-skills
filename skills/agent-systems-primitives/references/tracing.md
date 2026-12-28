# Tracing and rollout

## Carry causality

- Generate a fresh opaque 128-bit trace ID per inbound turn at trusted ingress. Validate incoming context and restart at untrusted boundaries. Avoid customer-derived hashes and connection-wide roots.
- Propagate W3C `traceparent` through trusted HTTP and queue metadata. Use version, trace ID, 64-bit parent span ID and flags. Restore context per claimed item and clear it before the next item.
- Parent immediate one-to-one work under its producer where appropriate. Link a batch span to each producer. Start fresh traces for delayed approvals, resumes and resolutions with span links to the original proposal or attempt. Persist originating trace and span IDs through delivery.
- Capture queue delay, claim, state transition, model and token counts, first-token latency, tool, attempt, backoff, cancellation, commit and outcome. Correlate logs by trace and span ID. Keep identifiers out of metric labels and raw prompts, payloads, credentials and approval tokens out of telemetry.
- Inspect exported traces after filtering. Verify links and infrastructure spans survive. Compare enqueue and claim times against clock skew, separate pacing from generation and check work beyond cancellation. Distinguish sampled telemetry from durable audit records.

Use the joined spans to [find the critical path](optimization-patterns.md#find-the-critical-path) before tuning.

## Cut over

Check [W3C Trace Context](https://www.w3.org/TR/trace-context/) for propagation and [OpenTelemetry links](https://opentelemetry.io/docs/specs/otel/trace/api/) for causal relationships. Keep existing identifiers when they already meet interoperability and privacy needs. Consider migration only for a demonstrated gap.

Inventory producers, queued envelopes, consumers, exporters, log queries and alerts. Prefer a coordinated switch to generated IDs. Handle old in-flight envelopes with a new root and explicit missing ancestry. Bound unavoidable compatibility by owner and removal condition. Retire parallel correlation schemes after verifying end-to-end joins.

Keep cached context versioned or expiring. Invalidate it on change and read current authority at commit. Test with deterministic faults and effect-free shadow execution. For an authorized rollout, use a scoped flag and canary cohort with stop thresholds for duplicate effects, unknown outcomes, latency and cost. Reverting a flag cannot reverse earlier effects.

Include configuration and prompt changes when estimating rollout impact. The [July 2019 outage account](https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/) illustrates the reach of a globally distributed rule change. Test a slow configuration against a bounded fixture and check whether the rollback path remains usable under load.
