# Faster trials

Treat savings as estimates until measured on this workload. Include setup, simulation, prediction and audit costs. Keep the harness read-only throughout the climb.

## Stabilize the host

- Use fixed CPU affinity and a stable frequency policy where authorized and representative. Record CPU placement, governor, boost, background load and unavailable controls. Wait for competing jobs to finish.
- Fix warmup for warm caches and reset disposable state for cold caches. Record build flags, binary layout and environment per side. Investigate incidental differences before attributing a gain to the edit.
- Cache builds and fixtures only with matching inputs and equivalent outputs. Keep mutable copies isolated. Prevent preparation and other trials from competing for the same hypervisor, database, cache, storage, network or provider quota. Serialize when isolation is uncertain.
- Invalidate disrupted comparisons after host changes. Restore matched conditions and refresh A/A before restarting.

See [Google Benchmark](https://google.github.io/benchmark/reducing_variance.html), [pyperf](https://pyperf.readthedocs.io/en/latest/system.html), [hyperfine](https://github.com/sharkdp/hyperfine), [Criterion](https://github.com/bheisler/criterion.rs/blob/master/book/src/analysis.md), [setup bias](https://dl.acm.org/doi/10.1145/1508284.1508275), [colocation interference](https://arxiv.org/abs/2207.12499) and [ccache](https://ccache.dev/manual/latest.html).

## Fixed-sample randomization

Test once at the planned size. Swap whole paired records and recompute the absolute aggregate gap under each assignment. Count ties and undefined permutations as at least as extreme. Enumerate small designs or predeclare a Monte Carlo sample count and use (extreme draws + 1)/(draws + 1). Five pairs only screen because the smallest exact two-sided p is 2/32. Six independent pairs make significance possible, never guaranteed.

## Sequential confirmation

1. Validate a two-sided always-valid paired test for the exact frozen metric and independent unit. Require separate evidence for each direction with total error controlled across both tails and all looks. Default to fixed sampling before screening if unsupported, especially for pooled percentiles or ratios. Never substitute per-unit means.
2. Freeze power, error rates, first look, maximum pairs and stopping boundaries. Set the first look no earlier than significance and all required guards can be assessed. Run each A/A comparison to the cap and record noise for every eligible prefix.
3. At each eligible pair count k, stop without promotion on an adverse boundary crossing, futility or failed guard. Use an impossibility bound only with valid bounds on remaining outcomes.
4. Stop for success only when the improvement boundary is met at this look with two-sided p below 0.05, raw gain at least twice the matching prefix-k noise, the practical floor met and all guards verified. Never carry significance forward from another look or direction.
5. Stop without promotion at an unsuccessful cap. Log the stopping look, direction and reason. Never claim neutrality from a sequential stop, add a fixed-sample test, switch tests midstage or extend the cap.

See [Always Valid Inference](https://arxiv.org/abs/1512.04922). Treat the [SPRT overview](https://encyclopediaofmath.org/wiki/Sequential_probability_ratio_test) as secondary background. Do not assume its sample savings transfer.

## CPU screening

Use instructions or simulated cycles only for CPU-bound screens. Pair deterministic simulations across distinct representative dev inputs. Never count identical replays as independent pairs. Use elapsed time for waits and for vectorization, branch or locality changes that can run faster with more instructions. Include simulator overhead in costs.

## Batch screening

- Freeze the batch parent, pair budgets, elimination fraction and stopping round. Check guards and integrity before timing each candidate.
- Screen each selected candidate against that parent with at least five randomized dev pairs. Rank by the fast signal, drop the weaker share from the round and double the pair budget for survivors within the cap. Reserve slots for low-ranked, untried mechanisms.
- Confirm survivors individually with fresh end-to-end pairs against the current best. After promotion, refresh A/A and re-profile. Rebase and rebuild remaining candidates, rerun guards and screen afresh against the new parent. Discard stale rankings. Never pool screens into confirmation.

See [successive halving](https://arxiv.org/abs/1502.07943), [Hyperband](https://arxiv.org/abs/1603.06560), [sequential elimination](https://arxiv.org/abs/2106.06848), [AlphaEvolve](https://arxiv.org/abs/2506.13131), [CodSpeed](https://codspeed.io/docs/instruments/cpu) and [Callgrind](https://valgrind.org/docs/manual/cl-manual.html).

## Covariate adjustment

Limit adjustment to fixed-sample gain tests on additive totals or means with matched work. Exclude pooled percentiles, ratios, neutral intervals and sequential designs. Freeze one rule for dev confirmation and holdout.

- Use independent pre-experiment data alone to check predictive value for paired differences, choose whether to adjust and freeze the coefficient. Never select or fit on candidate or holdout outcomes.
- Require covariates fixed before either side runs, independent of assignment and free of carryover. Skip adjustment if values shared within each pair cancel.
- Subtract the frozen coefficient times the covariate from each observation. Swap whole records including covariates and recompute the adjusted gap in every permutation. Use this single test for significance.
- Calibrate raw and adjusted A/A gaps separately. Require the raw gain to clear both original thresholds and the adjusted gain to favor the candidate by at least twice adjusted noise. Reject conflicting directions. Report both effects and noise floors. Keep targets and guards on raw measurements.

See [CUPED](https://exp-platform.com/cuped/) for the method. Treat online experiment results as context only.

## Diagnose regressions

Check both ends of a [filtered bisect](https://chromium.googlesource.com/chromium/src/+/main/docs/speed/bisects.md) on dev. If the failure is noisy or nonmonotonic, check individual changes and interactions before assigning cause. Use [change points](https://arxiv.org/abs/2003.00584), [PerfCompare](https://firefox-source-docs.mozilla.org/testing/perfdocs/perfcompare.html) and [historical thresholds](https://bencher.dev/docs/explanation/thresholds/) as diagnostic leads only.

## Refresh calibration and handle disruptions

Refresh calibration after promotion, whenever the design changes, and on resume if conditions changed. For cumulative comparisons use a matching original-build calibration. If the budget cannot support valid calibration and scoring, report the evidence gap.

Separate scheduling changes from product improvements. If competing work, throttling or a change in worker count disrupts a comparison, repeat the affected baseline and candidate under matched conditions. When concurrency itself is the experiment, hold the workload and other limits fixed and compare errors as well as speed.
