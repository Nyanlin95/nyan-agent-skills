# System diagnosis

## Check resources across the stack

For every relevant CPU, memory, disk and network resource, check utilization, saturation and errors.

Start with application code, where actionable opportunities are usually more numerous and cheaper to implement. Move to libraries, runtime, kernel, and host or hypervisor when the evidence warrants it or higher layers stall. Do not purchase capacity as part of the climb.

Record each applicable origin below with its measured share of the relevant time or resource and its number of candidate findings. Record unavailable origins and the reason. If an origin has no findings, check whether the collected data covered it before concluding that it has no bottleneck.

| Origin | What to inspect |
| --- | --- |
| Application | Critical-path work, repeated operations, allocations and queueing |
| Libraries and runtime | Dependency costs, garbage collection, thread scheduling and runtime configuration |
| Kernel | System calls, scheduler delay, lock waits, disk and network activity |
| Host or hypervisor | CPU steal, noisy neighbors, container limits and hardware counters |

## Drill into regressions

1. Compare equivalent time windows before and after the regression.
2. Correlate the change with deployments, configuration changes and workload changes.
3. Break tail latency down by relevant dimensions, such as endpoint, operation, tenant cohort or host.
4. Narrow system-wide findings to the affected process or container before attributing a cause.
5. Mark each cause as confirmed or a hypothesis. For each finding, state whether it matters, why, how much, and the next measurement or action.

Check available authorized records for existing fixes or incidents before duplicating an investigation.

## Rank candidates before editing

Before changing code, write a short numbered table in `candidates.md` beside `decision.tsv`. List up to about 10 candidates when the profile supports that many. Never pad the list.

| Column | Content |
| --- | --- |
| Number | Stable candidate identifier |
| Area and origin | Code location or resource, and the stack layer that owns it |
| Optimization | Proposed reversible change and its category |
| Profile evidence | Saved profile or trace and the measured contribution |
| Estimated gain | Rounded end-to-end range in metric units, with uncertainty |
| Trade-offs | Correctness, memory, complexity or operating costs |
| Mechanism check | Independent observation that will prove the change took effect, and its expected coverage |

Check recent commits, open issues and available work records within authorized access. Exclude or flag candidates that duplicate ongoing or recent work.

For a broad profile, assign separate layers to subagents if the budget allows. Have one owner merge and deduplicate their findings. Finish parallel analysis before timed trials, or run it on separate hosts so it cannot disturb measurements.

Reject estimates that exceed what removing or changing the measured work could save. Keep false precision out of estimates.

Choose among candidates with worthwhile projected gains using the main skill's cheapest-first categories. Measure one candidate at a time. Update the table after re-profiling or switching layers.
