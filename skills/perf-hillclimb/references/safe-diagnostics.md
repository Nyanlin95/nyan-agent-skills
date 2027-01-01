# Safe diagnostics

## Preflight

Before collecting diagnostic data, check:

| Risk | Check |
| --- | --- |
| Overhead | How much the tool slows or loads the target |
| Observer effect | Whether the tool changes the behavior or measurements it observes |
| Crashes | Whether the tool or command could crash the application or kernel |
| Data corruption | Whether it writes to memory, files or system state |
| Security | Whether the tool and its source are trusted |
| Privacy | Whether it could expose credentials, personal data or customer data |

Prefer installed, reviewed tools with known overhead. Review any custom measurement tool before running it, and compare its results with a known tool where possible.

On authorized production diagnostics, prefer overhead below 0.1%. Compare instrumented and uninstrumented runs when feasible. If overhead is unknown, treat the collection as unsuitable for production until measured in isolation. Run heavy profilers and tracers separately from acceptance timing.

## Conflicts and cleanup

1. Check whether another tracer or profiler is active before enabling tracing.
2. Stop if an existing tracer would conflict. Leave that tracer untouched.
3. Bound each collection by time, sample count or output size.
4. Record only the tool's own settings, and restore them after success, failure or cancellation.
5. Sanitize diagnostic artifacts before saving. Remove credentials, personal data and sensitive payloads.

## Reviewed tool patterns

Use these only on platforms and environments where they are installed and permitted. Add project-specific tools to the run's diagnostic record, with the safe command pattern, known overhead and cleanup step.

| Tool | Safe starting pattern | Cleanup |
| --- | --- | --- |
| Linux `/proc/stat` | Read `/proc/stat` twice over a bounded interval and compare deltas | None; read-only |
| `vmstat` | `vmstat 1 5` | None; exits automatically |
| `perf stat` | `perf stat -d -p <pid> -- sleep 10` | None; exits automatically |
| `perf record` | `perf record -p <pid> -g -o <private-output> -- sleep 10` | Sanitize or delete the recorded output; check for captured sensitive data |
| Runtime profilers | Bounded sampling with `py-spy`, `pprof` or the runtime's equivalent | Stop the profiler and sanitize saved profiles |
| eBPF | Read-only tools with a duration argument, such as `klockstat 10` on versions that support it; check the installed tool's help first | Stop only your own probe; sanitize saved output |
| Ftrace | Enable `timerlat` or another tracer only in isolation, in a dedicated trace instance when available, with a fixed duration | Disable and remove only your own trace instance; restore any global settings you changed |

Avoid attaching debuggers or changing system configuration solely to collect diagnostics. If a configuration change is itself the candidate, test it under the main skill's authorization and experiment rules.
