# Hypothesis generation

## Ground proposals in the profile

Attach the limiting resource or top critical-path spans and their measured shares to each proposal. Check utilization, saturation and errors for CPU, memory, disk, network, locks, pools, queues and provider quotas as applicable. Name the work the edit would remove or move. Label the expected gain as an estimate.

## Reuse the decision log

- Normalize each key by layer, mechanism and target operation. For example, group equivalent proposals to batch order lookups under `database / batching / order lookup`.
- Review keeps, near-misses, reversions and crashes with their reasons. Retry a key only with a recorded change such as a new bottleneck, input mix or implementation.
- Derive a layer-by-mechanism grid from the log. Show attempt count and best comparable measured result per cell. Keep untested cells distinct from measured losses.

## Broaden a batch

Propose several distinct changes for the active bottleneck. Reserve a share for unfamiliar approaches, including structural changes. Remove duplicates and guard violations before screening. At a stall, favor an untried cell during the category pivot before combining near-misses. Keep layer priority tied to the profile.

See the [USE method](https://www.brendangregg.com/usemethod.html) and [EffiLearner](https://arxiv.org/abs/2405.15189) for resource checks and profile feedback. Adapt search ideas from [FunSearch](https://deepmind.google/blog/funsearch-making-new-discoveries-in-mathematical-sciences-using-large-language-models/), [AlphaEvolve](https://arxiv.org/abs/2506.13131), [MAP-Elites](https://arxiv.org/abs/1504.04909), [OpenEvolve](https://github.com/codelion/openevolve/blob/main/docs/how-it-works.md) and [novelty search](https://gwern.net/doc/reinforcement-learning/exploration/2011-lehman.pdf). Treat broader coverage as a hypothesis to check against the log.
