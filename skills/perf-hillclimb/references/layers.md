# Layer guide

Use the profile ranking from the main loop. Each layer lists metrics, profiling tools, and candidates ordered cheapest first.

## Database

- Metrics: query P95, queries per request, rows scanned per row returned, lock wait time, connection pool wait.
- Start with plain `EXPLAIN`. Reserve `EXPLAIN (ANALYZE, BUFFERS)` for isolated trials because it executes the statement. Rollback cannot undo external trigger effects or sequence advances.
- Profile with `pg_stat_statements`, MySQL slow query log, ORM query logging, APM database spans.
- Candidates:
  1. Remove queries whose results are unused.
  2. Fix N+1 patterns with joins or batched loads.
  3. Add or correct indexes for hot filters and sort orders.
  4. Select only needed columns and paginate with keyset cursors.
  5. Cache stable reads with explicit invalidation.
  6. Move heavy reports to read replicas or precomputed tables.
  7. Tune pool size and statement timeouts.

## Backend/API

- Metrics: P50 and P95 response time per endpoint, CPU time per request, allocations, external call time.
- Profile: APM traces, flame graphs (`py-spy`, `pprof`, `clinic`, `async-profiler`), request timing middleware.
- Candidates:
  1. Remove unused work from the request path.
  2. Memoize repeated computation within a request.
  3. Run independent I/O concurrently.
  4. Defer eligible effects only with durable handoff and recovery. Include completion in the guard.
  5. Add response caching with correct keys and TTLs.
  6. Reduce payload size and serialization cost.
  7. Reuse HTTP and database connections.

## Agent / Async Runtime

Measure provider time to first token (TTFT) from model request to first meaningful token. Separately measure submit to first visible content and end-to-end latency through promised completion. Report supported percentiles under the declared guards. Report non-streaming turns separately. Track completed turns per second, queue wait versus worker execution as shares of turn time, tool-call concurrency and latency, input/output tokens and cost per turn. Include retries and escalations. Report prompt-cache hits per eligible request, 429s per provider attempt and retry amplification as total attempts per logical call.

Follow W3C trace context from ingress through queue wait, context assembly, model request to first token, decode, tool I/O and durable commit/outbox. Compare typical and slow turns using [critical-path profiling](../../agent-systems-primitives/references/optimization-patterns.md). Separate outbox delivery from enqueue and count overlapping spans only once.

Try the cheapest applicable lever first.

1. Skip deterministic model work while preserving validation and current authority.
2. Reuse stable prompt prefixes within the permitted cache scope and revision.
3. Trim bulky tool results while retaining decision evidence and uncertainty.
4. Release scarce execution capacity during waits while preserving in-flight quota accounting.
5. Batch non-urgent writes while preserving atomic intent, ordering and per-item recovery.
6. Overlap independent reads within shared deadlines, rate limits and concurrency caps.
7. Route routine turns to a cheaper model under the same quality and escalation checks.

## Frontend

- Metrics: LCP, CLS, INP, JavaScript bytes, long tasks, time to interactive.
- Profile: Lighthouse, WebPageTest, Chrome Performance panel, bundle analyzers, real-user monitoring.
- Candidates:
  1. Remove unused dependencies and code.
  2. Split code by route and lazy-load below-the-fold UI.
  3. Prioritize the LCP resource and preload critical assets.
  4. Reserve space for images, ads, and embeds to stop layout shift.
  5. Compress and resize images; serve modern formats.
  6. Defer third-party scripts.
  7. Virtualize long lists and reduce re-renders.

## CDN/edge

- Metrics: cache hit ratio, time to first byte by region, origin request rate, bytes transferred.
- Profile: CDN analytics, response headers (`cache-control`, `age`, `cf-cache-status`), regional synthetic checks.
- Candidates:
  1. Set long cache lifetimes on hashed static assets.
  2. Cache public HTML or API responses with correct `Vary` keys.
  3. Enable Brotli or gzip compression.
  4. Use HTTP/2 or HTTP/3.
  5. Move redirects and simple rewrites to the edge.

## Infrastructure

- Metrics: CPU and memory saturation, cold start time, queue depth, autoscaling lag.
- Profile: platform metrics, container stats, function cold-start logs.
- Candidates:
  1. Remove idle or duplicate workloads.
  2. Right-size instances and memory limits.
  3. Tune autoscaling thresholds and minimum instances.
  4. Co-locate services and data in one region.
  Do not purchase capacity without user approval.

## Load

- Metrics: throughput at target latency, error rate at 2x expected peak, saturation point.
- Profile: k6, Locust, Artillery, or JMeter with realistic tenant mix, run against a non-production environment.
- Candidates: apply the relevant layer's fixes to the first resource that saturates. Re-run the load test after each kept change.

## System diagnosis tools

On Linux, use `/proc/stat` and `vmstat` for an initial resource overview, `perf stat` for hardware counters, and `perf record` for CPU attribution. Use eBPF `klockstat` for lock waits and Ftrace `timerlat` for timer latency when available. Follow the diagnostic safety rules before collecting data.

## Monitoring

Within authorized monitoring scope, keep the gains visible:

1. Add dashboards for each climbed metric.
2. Add alerts at the ceiling.
3. Add a performance budget check where the repository's gates allow it.
