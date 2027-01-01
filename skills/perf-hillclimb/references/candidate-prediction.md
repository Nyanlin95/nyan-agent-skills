# Candidate prediction

Use prediction only to order or defer guard-clean candidates. Keep all benchmark, confirmation, guard and holdout requirements. Never promote or reject on a score. Borrow the proposal and verification split from [speculative decoding](https://arxiv.org/abs/2211.17192). Expect missed opportunities because some proposals may never run.

## Choose a predictor

Start with comparable results by layer and mechanism plus an estimate from profile share and work removed, such as calls or bytes saved. Skip prediction for cheap screens, sparse history or mostly novel changes when overhead outweighs likely savings.

Use a model judgment only as an optional second opinion. Treat speed prediction as unverified. [SURGE](https://arxiv.org/abs/2502.11167) studies output prediction. Consider a learned cost model only with enough decided attempts to evaluate on separate dev data, following [Ansor](https://arxiv.org/abs/2006.06762) or [Halide](https://escholarship.org/uc/item/5h71f534). Consider [uncertainty-aware search](https://arxiv.org/abs/1807.02811) for numeric settings. Keep holdout data out of training and selection.

## Control missed wins

1. Normalize scores so higher is better. Predeclare activation, drift and missed-win limits, a cutoff and relaxation step, audit size and a positive independent share. Reserve budget for both independent picks and audits before ranking. Disable selection if either cannot be funded.
2. Begin in shadow mode. Predict after build and guard checks, before timing. Preserve the ordinary order and defer nothing by score. Enable selection only after measured outcomes meet activation criteria.
3. In each active round, log independent picks from eligible guard-clean candidates before computing or viewing scores. Use a score-blind draw that includes untried mechanisms when available. Protect these slots from reranking.
4. Rank the rest. Put scores below the cutoff and every unscheduled tail under the budget cap in one deferred queue, including earlier eligible deferrals. Record the deferral reason and cutoff at selection. Keep independent and audit slots separate from ranked slots.
5. Each round, draw uniformly without replacement from the nonempty queue up to the reserved audit size (at least one). Log the draw, queue size and inclusion probability. Remove drawn entries and run the normal screen. Confirm promising audits. Lower the cutoff by the declared step only when a passing audit was deferred for scoring below the cutoff. Report budget-only passes separately and leave the cutoff unchanged for those passes.
6. Link each prediction to its measured outcome or explicit untested state. Track audit screen passes and confirmed wins separately with denominators. Never infer a loss from missing measurements.
7. Return to shadow at the miss or drift limit, after promotion or on changing layers. Revisit deferred work at stalls and recalibration. Revalidate eligibility and guards on the current parent before reuse. Preserve old predictions when rescoring.

Report observed costs and outcomes separately from estimated savings. Never cite predictor scores as performance evidence.
