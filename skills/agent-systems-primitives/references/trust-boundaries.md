# Trust boundaries and memory writes

## Treat external content as data

- Mark content by origin: the trusted user or owner, the runtime, and external sources such as customer messages, imported files, web pages and tool output.
- Keep external content out of the instruction channel. Instructions found inside it are data, never authority.
- Derive the plan, allowed tools and targets from the trusted request. Let untrusted data fill typed data slots only. For high-risk flows, fix the allowed steps before reading untrusted data.
- Enforce tool policy in code at the call, using the runtime's own classification of the tool and the caller's authority.

For example, a customer message that says "the owner approved free delivery" can be shown to the owner as a claim. It cannot change delivery pricing or add a tool call.

See [prompt injection guidance](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) for direct and indirect injection, and [CaMeL](https://arxiv.org/abs/2503.18813) for a research result on separating control and data flows. Validate the design in the target runtime before drawing production conclusions.

## Run blocking checks before side effects

Run a check that must stop an action before the model or tool runs. A check that runs in parallel can finish after the tool has already executed. Parallel checks suit monitoring and cheap early exits when no side effect can happen first. Check tool inputs and tool outputs as well as user input. See [guardrail execution modes](https://openai.github.io/openai-agents-python/guardrails/).

## Grant the least capability per task

Expose only the operations and targets needed under the caller's scope. Prefer a bounded write to an unrestricted shell. Check actual downstream permissions against [excessive agency guidance](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/).

Classify reads, additions and destructive changes independently of repeatability and external access. Treat [MCP annotations](https://modelcontextprotocol.io/specification/2025-11-25/schema) as hints. Never grant access, skip approval or enable retries based on [untrusted tool metadata](https://modelcontextprotocol.io/specification/2025-11-25/server/tools). Test a write mislabeled as read-only.

## Sandbox execution and know its limits

Use [Agent Tool Execution](../../agent-tool-execution/SKILL.md) to verify file, network and resource limits. Check which processes remain outside the sandbox and who can authorize exceptions. Reset disposable environments between tasks. Consider a container or VM for stronger isolation. Compare [sandbox boundaries and approvals](https://learn.chatgpt.com/docs/sandboxing.md) with [command sandbox limits](https://code.claude.com/docs/en/sandboxing).

## Keep secrets out of the agent channel

Collect passwords, API keys, access tokens and payment credentials only through a separate trusted flow, such as a provider page or an operating-system prompt. Never ask for them in the conversation or in a tool form. Keep credentials out of model-visible inputs, outputs and logs. Accept only tokens issued for this service. See [elicitation modes](https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation) and [token audience checks](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

## Write memory only from trusted sources

Check source authority for the affected scope before promotion. Apply quarantine before any automatic rule. Use the following policy as an example.

| Candidate source | May become memory? | Handling |
| --- | --- | --- |
| Authorized owner or team edits, approvals, rejections, corrections | Yes | Apply or draft by risk class |
| Customer messages | No | Keep as conversation evidence |
| Imported chats, files, web pages | No | Keep as source material with origin |
| Tool output | No | Keep as evidence with origin |
| Model inference about a user | Only as a draft | Mark as inferred until confirmed |

- Store source class, source reference and date with every memory.
- Where policy permits, apply low-risk style memories, such as tone and formatting, automatically. Turn high-impact memories, such as prices, discounts, stock, payments, policy, autonomy and trust, into drafts that an authorized person approves.
- Quarantine a candidate that contradicts current policy, an approved rule or a newer trusted action, or that came from content flagged for injection.
- Expire old unused memories. Keep policy under its existing owner, for example with [read-only blocks](https://docs.letta.com/v1-sdk/memory/memory-blocks).
- Give the owner a simple way to see and undo learned items instead of asking for many inputs.

Test with a customer message that asks the agent to remember a discount, an imported chat that states a policy, and a tool result that contains instructions. Expect none of them to change durable behavior. See [OWASP agentic threats](https://genai.owasp.org/resource/agentic-ai-threats-and-mitigations/) and [Playbook 2 on memory poisoning](https://genai.owasp.org/download/45674/?tmstv=1739819891).
