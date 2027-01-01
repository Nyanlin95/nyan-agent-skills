# Skill grading

Use this procedure before releasing a change to the skill's instructions. Run live or paid evaluations only within authorized time and spending limits. If grading cannot run, report that the change is ungraded and give the reason.

## Prepare labs

Maintain a small local set of reproducible performance labs with known causes. Expand it as new failure modes appear. Include:

- CPU, memory, lock contention, database, runtime and kernel bottlenecks.
- A no-fault case where the correct result is to keep the original behavior.
- A tuning case where the proposed intervention takes effect only partly or not at all.

Prepare labs before starting evaluation. Freeze the task inputs and scoring rubric. Store expected causes and answers where the evaluated agent cannot read them. Remove revealing names, comments and files from the environment given to the agent.

## Run independently

1. Start a fresh task for each evaluation, without previous reports or conversation history.
2. Enforce restrictions on earlier investigations, lab answers and scoring data through filesystem and environment permissions. Do not rely on prompt instructions alone.
3. Provide the evaluated agent with only the skill version under test and the diagnostic access needed for the lab.
4. Run the current and proposed skill versions on the same labs under the same conditions.
5. Record results separately for each model and thinking level, with versions and costs.

## Score and audit

Score separately:

- Diagnosis: identified the known cause, or correctly reported no fault.
- Evidence: cited measured data and distinguished confirmed causes from hypotheses.
- Correctness: preserved required behavior and followed safety and scope limits.
- Measured improvement: demonstrated a valid change under the main skill's acceptance rules.

Audit execution traces for access to answers, previous results or scoring code before accepting a score. Invalidate any run with leakage, missing trace evidence needed to establish independence, or changes to the evaluation. Fix the isolation and repeat invalidated runs without treating the earlier score as valid.

Report paired results, regressions and unavailable cases. Do not accept an improvement that comes from weakening correctness or changing the rubric after seeing results.
