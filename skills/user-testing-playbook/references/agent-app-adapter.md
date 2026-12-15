# Running on an agent app with a computer-use subagent

- Use the host's supported browser or desktop controls. When delegating, give the tester one self-contained session with the persona, scenario, patience limit and expected evidence.
- Check where the browser runs and which build it can reach. Keep a local target private unless the user authorizes sharing. Distinguish the owner's signed-in view from the intended recipient's view.
- Keep sanitized evidence in the approved private location, organized by case and round. Use a short observation when capturing the screen would expose private data.
- For repeatable chaos runs, use the project's supported test harness when it can isolate the fixture and replay the actions. State which checks the available controls could not perform.
- Include the [playbook safety rules](../SKILL.md#safety-the-rules-for-every-session) and the last permitted action in the handoff. Keep credentials in the approved secret channel.
- Keep one operator per shared desktop. Follow the [session runner](../../user-testing-session-runner/SKILL.md#parallel-runs) for independent sessions.
- Follow the [findings report](../../user-testing-findings-report/SKILL.md) for delivery and retesting.
