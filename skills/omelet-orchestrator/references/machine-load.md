# Size a heavy phase

Check the machine that will do the work. Use a fresh runner or host reading if available. A desktop meter cannot establish capacity inside a container, on another runner or on a remote GPU.

## Take one sample

On Windows or Linux, run [machine_load.py](../scripts/machine_load.py) with Python 3. Substitute the absolute helper path and an existing directory on the output volume. Check a separate cache or scratch volume as well when it carries substantial writes.

```sh
python "<skill-directory>/scripts/machine_load.py" --path "<output-directory>"
python "<skill-directory>/scripts/machine_load.py" --path "<output-directory>" --jobs 6 --job-mib 1536 --disk-mib 8192
```

Use the second form for a known workload. Replace the example numbers with the allowed concurrency, measured peak RAM per job including descendants, and free space needed for the **whole phase**, including temporary files and margin. Keep unknown estimates unset. If substantial writes are unmeasured, estimate them from prior runs or a small pilot before scaling up. The sample takes two CPU readings half a second apart and reports available physical memory and free disk in MiB. It reads no process arguments and starts no monitoring service.

Check the existing scheduler, active builds, test servers and other agents sharing the host before adding workers. When needed, inspect only relevant process names, counts and recent resource use. Avoid command lines, environment variables and unrelated process details. Distinguish an idle server from active work.

## Apply the result

- Treat `max_new_jobs` as a starting ceiling for independent single-core jobs. Use the smaller of this estimate and actual project, runner, container, affinity and workload limits. Host counters can overstate a guest's allowance.
- Allocate the budget once per host from the primary. Reserve each delegate's share at dispatch, including queued jobs and nested workers that have yet to appear in the sample. Release it on completion or confirmed cancellation. Prefer one level of parallelism.
- Use the project's existing worker flags or schedule smaller batches. Keep the required checks, isolation, timeouts and qualification criteria intact. For internally parallel tools, budget their real thread and memory demand before launching another copy.
- Interpret zero as a reason to defer the affected heavy phase. Check `limited_by`, confirm the estimate or choose a smaller workload that fits, then resample. Continue independent work. A successful probe exit only means the sample ran.
- Treat `null` as unknown. Use equivalent native counters when Python or a metric is unavailable. Validate explicit space and memory needs before proceeding. With unknown job cost or uncertain headroom, start with one small safe pilot and measure its peak. Avoid a full-size trial when it could exhaust the host.
- Treat the helper's 10% RAM reserve and single-job advice at 85% CPU as conservative heuristics. A short spike cannot establish sustained overload. Recheck a surprising result before delaying work. Check GPU memory and thermal warnings separately for rendering or after a crash. Resume with a bounded preview only when safe.

On a slowdown, check job progress, queue state and existing process ownership before retrying. Avoid duplicating an active run. Reduce the next batch first and restore parallelism gradually when capacity returns. Never stop unrelated processes, restart shared services, clear caches or change persistent runner settings to free capacity without authority. Report the constraining measurement and impact when it changes delivery.
