# Prompt log

Use this file to record real prompts, observed extraction/resolution failures, and revisions. Never include API keys or private student data.

## Three-stage design

- **Stage 1 — Structured extraction:** Gemini JSON Schema output for atomic policy requirements and student facts, with source document IDs, authority labels, dates, and explicitly stated superseding links.
- **Stage 2 — Deterministic resolution:** TypeScript authority ordering, supersession, recency, conflicts, and rule evaluation. No LLM makes the final decision.
- **Stage 3 — Minimal proof validation:** Citation deduplication, source-ID validation, a strict five-document cap, and greedy proof pruning.

## Prompt revision log

### Entry template

- Date / revision:
- Test case:
- Prompt change:
- Expected extraction:
- Observed extraction:
- Resolver outcome:
- Evidence outcome:
- Follow-up:

### Entries

- _Add experiment notes here._
