# Gate performance

## Establish a comparable baseline

1. Capture the revision, dirty inputs, runner versions, hardware limits, worker count, fixture mode and canonical selection.
2. Record the full case identities, including repeated cases, projects, profiles, viewports, skips and retries. Identify the distinct failures those cases can detect.
3. Time the public command from invocation through cleanup. Break out planning, build, fixture startup, analysis, execution and reporting where observable. Use a monotonic clock.
4. Repeat the unchanged baseline to estimate noise. Keep cold and warm results separate.
5. Profile the longest dependency chain. Check CPU, peak memory, I/O, compiler requests and transferred bytes, database load or queue time as relevant. Distinguish elapsed time from summed parallel work.

Choose one change at a time. Follow the repository's benchmark protocol and resource limits. Preserve meaningful timeout, concurrency and recovery scenarios. Apply the [test selection policy](../SKILL.md#decide-what-deserves-a-test) before benchmarking runner changes.

## Match the change to the bottleneck

### Scheduling and isolation

- Budget concurrency across nested runners. Use the smaller of available CPU capacity, memory headroom per worker and supported fixture capacity. Respect container limits, runner policy and user caps. Reserve resources for the host and services. Fall back to serial execution when isolation or capacity is uncertain.
- Start independent read-only analysis alongside setup once its inputs are fixed. Keep prerequisites ahead of consumers. Wait for every required result or terminate and reap owned children under the existing failure policy. Propagate spawn errors, nonzero exits, signals and timeouts under the original deadline.
- Build once when consumers use identical inputs. Validate build identity before sharing it read-only. Keep mutable data, credentials, gateway and runtime ports, file storage and evidence isolated by run and worker. Account for worker restarts and concurrent runs.
- Verify isolation through observable writes and reads on disposable fixtures. Exercise a worker failure while peers run. Check that diagnostics survive and cleanup touches only verified owned resources.
- Increase workers in measured steps. Back off when contention, memory pressure, startup cost, flaky outcomes or total runner cost erase the benefit. Keep hardware acceleration and rendering settings fixed during CPU comparisons.

### Static checks

- Share a compiler snapshot only across compatible checks with the same inputs and resolution semantics. Keep build-mode type checking, project references and standalone entrypoints intact.
- Group repeated symbol lookups by project. Batch the nodes actually queried. Verify response length and correspondence. Preserve alias, shorthand, re-export and dynamic lookup handling.
- Inspect declaration metadata before loading full syntax trees. Skip a fetch only when every declaration kind is irrelevant to that rule. Keep full resolution for ambiguous or merged cases.
- Scope memoized symbols and declarations to one compiler snapshot. Across runs, prefer content-keyed lookup hints that tell the current compiler what to prefetch. Resolve every miss on demand. Never infer a passing check from a hint.
- Treat missing, stale or corrupt optional hints as a cold run. Keep writes atomic and scoped to a trusted cache location. Preserve stricter repository rules for required evidence and exact-revision reuse.
- Compare cold and warm diagnostics on clean and deliberately broken inputs. Change an imported owner while leaving its consumer untouched. Check the violation, its location and recovery. Include an alias and a partial or corrupt cache.

### Repeated setup

- Group independent CLI examples only when their files, diagnostics and recovery assertions stay independently identifiable. Preserve separate processes for startup, cleanup, configuration and isolation behavior.
- Keep the original public journeys callable. Split slow groups by failure boundary and retain every required consumer in local and CI routing. Keep live, scripted, browser and pure-logic evidence distinct.

## Verify the result

1. Compare like-for-like baseline and candidate runs with identical reporting boundaries. Include setup and teardown on both sides.
2. For runner-only comparisons, match case inventories including repetitions, assertions, skips, retries, thresholds and timeouts. Report savings from deliberate pruning or narrower selection separately from faster execution of equivalent work.
3. Exercise the changed failure boundary through the public runner. Confirm the final status fails when one concurrent check fails and recovers after repair.
4. Repeat the winning configuration on an independent run against the final source. Check resource costs as well as latency.
5. Report measured ranges and uncertainty. Label local samples, hosted results and unmeasured effects separately. Keep the simpler path when a gain does not repeat or violates a guardrail.
