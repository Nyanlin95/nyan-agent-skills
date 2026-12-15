---
name: user-testing-findings-report
description: >-
  Use when turning user-test session logs and chaos runs into a ranked findings
  report: deduplicating, severity by harm to each persona, evidence, a verdict,
  what was not tested, and a hand-off for fixes and re-testing.
---

# User Testing Findings Report

Part of the [User Testing Playbook](../user-testing-playbook/SKILL.md). Inputs: session logs from [Session Runner](../user-testing-session-runner/SKILL.md) and failures from [Chaos and Random Input](../user-testing-chaos-and-random-input/SKILL.md). Use [report-template.md](../user-testing-playbook/references/report-template.md) for the layout.

## Steps
1. **Collect.** Count met, partly met, not met, gave up and blocked sessions separately. Show blocked and unrun cases beside any success rate and state its denominator.
2. **Extract.** Separate observed product problems from coverage limits. A safety stop, missing fixture or unavailable test tool alone does not establish a product defect.
3. **Merge.** Combine candidates that share one cause, even when found by different personas. Keep the list of which personas and sessions hit it; that count is a signal.
4. **Rate severity** using the rubric below.
5. **Write each finding** with the format below. One finding, one problem.
6. **Give the verdict** and the list of what was not tested.
7. **Hand off** with clear owners and a re-test list.

## Severity rubric (by harm to that persona's goal)
- **Blocker**: product behavior prevented the persona from reaching the goal, lost data or money, or caused a consequential crash or misunderstanding. Include accessibility barriers to the main job.
- **Major**: reached the goal only with detours, repeated errors, or high confusion; or trust was damaged.
- **Minor**: noticeable hesitation, rough edges, unclear wording, small layout slips, with no effect on the outcome.
- **Polish**: preferences and delight opportunities.
Raise by one level when three or more personas hit it, or when it is on the main job's path. Lower by one when it needs an unusual action that a real person is unlikely to take. State the reason for every Blocker and Major.

## Finding format
```
F-07 [Major] Short plain title (what the user experiences)
Where: screen and element
Who hit it: personas and sessions (for example Achiever S-01, First-Timer S-04)
What happened: observed, in order
What they expected: and why a real person would
Evidence: screenshot paths, log lines, console or network lines, seed (for chaos)
Steps to repeat: from a stated start state
Confidence: confirmed (repeated) / seen once / intermittent / unclear
Hypothesis (optional, labelled): a guess about the cause, which the builder is free to discard
Suggested direction: the outcome wanted, not a prescription
```
Rules: no finding without evidence; label a cause guess as a hypothesis; write what the user felt in plain words; do not blame the user.

## Verdict
Use the first matching verdict and explain the evidence.
- **Block**: at least one Blocker on a P1 job.
- **Fix before release**: any remaining Blocker, a Major affecting a P1 or P2 job, or widespread Majors.
- **Incomplete**: any required case is blocked, unrun or lacks evidence for its recorded outcome. A passing case with another role, build or environment cannot fill the gap.
- **Release with known issues**: remaining Majors affect only low-priority jobs.
- **Looks good for the tested scope**: required cases were exercised and no Blocker or Major remains. Name that scope.
Never say "no issues"; say "no issues found in N sessions covering X; not covered: Y".

## Always include
- **Scope and method**: running build, date, personas, number of sessions, environments, seeds and which effects were live, simulated or unverified.
- **Outcome table**: persona by scenario, including blocked cases and the evidence or limit for each outcome.
- **What worked**: moments of delight and clear flows, so they are kept.
- **What was not tested** and why (needed real accounts, real payments, device types, languages, load, real users).
- **Questions for real users**: things a simulation cannot answer.
- The note that all findings are from simulated users.

## Hand-off and re-test
1. Group findings by owner (design, frontend, backend, content, product) and by suggested order: Blockers, then Majors on P1, then the rest.
2. For each finding that is a bug, suggest the regression check that would have caught it; use [Local Git Gates](../local-git-gates/SKILL.md) when enforcing recurring defects or measured performance budgets in hooks or CI.
3. After a fix, repeat the original failing actions on a comparable fixture and verify the specific failure is gone. For example, check that a double submit produced exactly one isolated effect even if the persona saw a success message. Keep a finding open when the replay misses the failing path or the result is hidden.
4. Separate replay results from expanded coverage. Carry unresolved and blocked cases forward with their original IDs, build and evidence.

## Presenting
Lead with the verdict and the most consequential observed findings. Link sanitized evidence when available. Keep the report in chat or the agreed local artifact unless the user authorizes an external destination.
