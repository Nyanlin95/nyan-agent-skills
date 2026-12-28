# Contract and execution choices

## Shape the surface

Offer task-level verbs when repeated mechanical joins waste calls. Retain separate steps where the user must choose a target or approve an effect. For example, search returns stable candidate IDs and disambiguating labels. Preview resolves one target and revision. Apply accepts the reviewed proposal reference. Collapse those steps only when ambiguity and authorization are resolved elsewhere.

Use distinct names for overlapping actions. Describe the intended outcome, prerequisites, effect class, examples and exclusions. For a large catalog compare a filtered subset against full discovery. Measure mistaken selection separately from malformed arguments.

| Boundary | Useful contract | Probe |
| --- | --- | --- |
| Input | Explicit required fields, units, timezone, allowed values, absent versus null, schema version | Ambiguous date, unknown field, removed enum |
| Resolution | Stable scoped ID, expected revision and checks for conflicting fields | Same label on two records, stale preview |
| Execution | Trusted principal, tenant, policy, resource scope, cost and deadline | Correctly shaped request with revoked access |
| Output | Outcome, safe summary, evidence handle, freshness and continuation | Truncated list, partial batch, late completion |

Treat syntactic validity as one check. Resolve the current target and permissions in the runtime. Ignore model assertions of autonomy. Enforce the same gate on normal and resumed execution. Bind approved actions to the reviewed arguments and invalidate changed previews.

## Limit impact

Choose a narrow in-process adapter for trusted fixed operations. Isolate extensible or untrusted execution with explicit file, network, time and resource limits. Broker short-lived access for the selected operation. Keep credentials and unrelated data outside model-visible inputs and outputs. Verify actual isolation before relying on its name.

Allow concurrency for independent reads under budget. Serialize dependent writes or detect conflicting versions. Give batch items stable identities and individual outcomes. Preserve successful items when another fails. Test a late reply after cancellation and a repeated batch with partial success.

## Make results actionable

Return bounded fields and a cursor or artifact handle for large results. Distinguish empty, incomplete and unavailable. Include a safe correction for invalid input, a fresh-read option for conflicts and a stop decision for denial. Separate accepted background work from completed work. Route possible execution without a receipt to reconciliation. Keep returned content separate from runtime instructions.

Try changing only the description when users select the wrong tool. Change the schema when correct selection still yields invalid inputs. Compare calls per successful task, result size and corrections on held-out examples. See [tool design experiments](https://www.anthropic.com/engineering/writing-tools-for-agents) and [tool and guardrail guidance](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/).
