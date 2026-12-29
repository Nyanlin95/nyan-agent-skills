# Context and memory design

## Choose the shortest useful lifetime

| Information | Start with | Add persistence when | Failure probe |
| --- | --- | --- | --- |
| Working facts and intermediate calculations | Current turn and references to large artifacts | A restart must preserve progress | Resume with one artifact missing |
| Episodes such as a prior attempt | Dated result with provenance and scope | Later decisions depend on what happened | Distinguish “proposed” from “completed” |
| Semantic knowledge or preferences | Authoritative profile or source lookup | Reuse justifies an approved derived store | Correct a preference, then ask about both dates |
| Procedures and authority | Current governed instructions | Version procedures through their existing owner | Retrieve an obsolete summary claiming permission |

Keep policy and current instructions separate from retrieved data. Treat quoted instructions and model-derived memories as evidence with provenance. Resolve authority in trusted code. Keep uncertain inferences distinct from user-confirmed facts. Gate promotion with [trusted memory writes](../../agent-systems-primitives/references/trust-boundaries.md#write-memory-only-from-trusted-sources).

## Assemble a turn

Reserve output and tool space before packing evidence. For a hypothetical 32k window, reserving 6k output, 4k tool growth and 4k instructions leaves 18k for history and retrieved material. Verify actual accounting with the target model. Prefer a short stable prefix and fresh decision-specific evidence. Trim duplicate tool output before removing constraints.

For a known record use exact lookup. Try lexical retrieval for codes and names, semantic retrieval for paraphrases and a hybrid only when their misses differ. Filter by viewer and scope before exposing candidates. Deduplicate overlapping chunks, preserve source boundaries and rerank if relevant items consistently fall below the cutoff. Inspect both candidate recall and evidence actually packed.

Run the same question with the fact first, middle, last and absent. Inject the correct passage directly to distinguish retrieval failure from model use. Evaluate grounded answers, unsupported claims, abstention and latency. [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/) motivates this probe without predicting a specific model's result.

## Compact and revise

Carry the goal, active constraints, source handles, unresolved questions, verified results and outstanding attempts across compaction. Keep exact identifiers and qualifications where needed. Compare a resumed turn with the original evidence. Refresh mutable data and re-open the source for consequential decisions. Avoid compounding summary errors by repeatedly summarizing a summary.

For durable memory, distinguish event time from recording time. Store scope, source revision, validity interval and supersession. Reconcile corrections against the affected fact. For example, a new delivery preference can replace the current default without rewriting a past order. Ask or abstain on unresolved conflicts.

Apply approved retention and removal across derived summaries, indexes and caches. Test revoked access and deleted sources after reindexing. Avoid storing sensitive content merely to improve recall. Prefer no memory when fresh lookup is cheaper or more reliable.

Use [context engineering experiments](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) for compaction choices and [LongMemEval](https://arxiv.org/abs/2410.10813) for extraction, cross-session reasoning, time, updates and abstention cases.
