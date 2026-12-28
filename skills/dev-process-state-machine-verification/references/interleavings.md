# Choosing a verification boundary

Start with a table of state, event, guard, next state and observable effect. Enumerate rejected events as well as successful paths. Use generated event sequences for large input combinations. Consider bounded model checking when the ordering of independently scheduled actors dominates the risk. Keep a table if it exposes the entire issue.

## Model competing transitions

Example bounds for an approval race include two workers, one proposal with two revisions, a delayed approval, one takeover and a duplicate callback. Represent expiry as an explicit event if elapsed duration is immaterial. Split precondition checks from writes wherever the implementation can yield. Combine them only when storage guarantees atomicity.

- **Safety.** Check that a dispatch uses the approved revision and current owner. Count dispatch admissions separately from provider effects. Model lost acknowledgements independently of remote success.
- **Progress.** State the assumptions under which a pending item eventually resolves or reaches an operator. An unavailable provider or missing human response can invalidate unconditional completion. Avoid assuming fairness for an action that can stay disabled.
- **Coverage.** Witness at least one approval, takeover and successful dispatch before trusting the corresponding invariant. Distinguish a legitimate waiting state from a deadlock. Check that the model can detect a deliberately weakened guard in an isolated copy when useful.

## Interpret a trace

Try this schedule. A reads approval for revision 1. The proposal changes to revision 2. B takes over. A attempts to dispatch using the old evidence. Map each step to a real read, suspension or write. A store that atomically checks both revision and owner rules out that particular trace. A local check before a remote call may still leave a gap.

Minimize by removing unrelated events while preserving the violation. Identify the first illegal observation. Classify it as reachable in code, model-only, excluded by an enforced assumption, or unresolved. Report explored bounds, fairness, state counts if available and unmodeled behavior. Increase bounds around the suspected race only when doing so can change the decision.

Use [AWS experience with formal specifications](https://lamport.azurewebsites.net/tla/amazon-excerpt.html) for examples of design-level verification. Keep implementation claims tied to a concrete mapping or reproduction.
