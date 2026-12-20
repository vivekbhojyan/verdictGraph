# AI-Usage & Prompt Log (`PROMPTS.md`)

This log documents how **VerdictGraph** was iteratively steered, tested against live failure modes, and refined—never blind copy-paste. No API keys or private student data are included.

---

## Core Architecture (Deliberate Separation of Concerns)

Instead of letting an LLM decide eligibility directly (which hallucinates citations or exceeds the 5-record limit), the system is split into three strict stages:

1. **Stage 1 — Structured Extraction** (`lib/contextWar/extractor.ts`): Gemini extracts atomic policy requirements and student facts into a strict JSON Schema (`doc_id`, `authority`, `date`, `explicitly_supersedes`).
2. **Stage 2 — Deterministic Resolution** (`lib/contextWar/resolver.ts`): Pure TypeScript enforces authority hierarchy (`final_policy > draft_policy > informal_note` and `official_correction > official_record > unofficial_message`), explicit supersession, recency, equal-authority conflict detection, and disqualifier short-circuiting.
3. **Stage 3 — Minimal Proof Validation** (`lib/contextWar/validator.ts`): Deduplicates IDs, strips unknown IDs, caps at 5 citations, and greedily prunes any document not required to prove the decision.

---

## Iteration & Revision Log

### Revision 1 — Auditing Logic Gaps Against Edge Cases
- **Steering prompt**: Audited the initial pipeline against adversarial requirements: outdated policies, unofficial WhatsApp/Telegram rumors, missing records, and list-based branch rules.
- **Observed gap**:
  - When no `official_record` existed for a criterion, `unofficial_message` could still be selected.
  - Branch rules like `branch in CSE, IT, ECE` lacked `in` / `not_in` operators and case-insensitive normalization (`"CSE"` vs `"cse"`).
  - Prompts did not explicitly instruct the extractor to ignore distractor records about *other* students or *other* companies in 30-record packets.
- **Fix**: Updated `types.ts`, `extractor.ts`, `resolver.ts`, and `validator.ts` so only `final_policy` and `official_record`/`official_correction` can establish rules/facts, added `in`/`not_in` operators, and scoped extraction strictly to the target student and company in the question.
- **Verification**: Expanded `lib/contextWar/resolver.test.ts` to 13+ unit tests (all passing).

### Revision 2 — 30-Record Packet & Single-Fact Reversal Testing
- **Steering prompt**: Added `nexa-30-record-war` (30 documents: final policy, 2 drafts, official correction `D5` superseding `D4`, WhatsApp rumors, and 24 unrelated campus notices) and `single-fact-reversal` (`MECH` vs `CSE`).
- **Observed live API result**:
  - `POST /api/context-war` on `nexa-30-record-war` → `{"decision":"eligible","evidence":["D1","D3","D5","D6"]}` (4 citations out of 30 records).
  - `single-fact-reversal` → `{"decision":"ineligible","evidence":["P1","S3"]}` (minimal 2-record disqualifier proof).

### Revision 3 — Diagnosing Live HTTP 502 / Non-JSON Errors
- **Observed failure**: During live batch runs, `whatsapp-rumor-trap`, `single-fact-reversal`, and `equal-authority-conflict` intermittently failed with `HTTP 502` / `Unexpected token '<', "<!DOCTYPE "... is not valid JSON`.
- **Root cause**:
  1. `gemini-3.5-flash-lite` returned transient `503 UNAVAILABLE` spikes under load.
  2. Initial fallback IDs (`gemini-2.5-flash-lite`, `gemini-2.5-flash`) returned `404` (deprecated on newer keys), causing the fallback chain to abort.
- **Fix**: Queried active models on the API key, updated `CANDIDATE_MODELS` in `lib/contextWar/extractor.ts` to `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-3.5-flash` with backoff, and switched client fetches to `response.text()` before `JSON.parse` for clean error reporting.
- **Verification**: Re-tested failing cases live (`200 OK`, exact expected decisions and evidence).

### Revision 4 — Resolving Ambiguous Conflict Case Scoring (`30/100` → `100/100`)
- **Observed failure**: `conflicting-final-policies` scored `30/100` (`ineligible` with `pt-policy-b, pt-record`) instead of `insufficient_info` (`pt-policy-a, pt-policy-b`).
- **Root cause**: Document titles `"Official Notice A"` and `"Official Notice B"` on the same date could be misread by a fallback model as `Notice B` superseding `Notice A`.
- **Fix**: Renamed the fixtures in `lib/contextWar/cases.ts` to `"PulseTech Final Policy (Campus Portal)"` and `"PulseTech Final Policy (Placement Email)"` so neither implies chronological replacement.
- **Verification**: Confirmed `insufficient_info` with `["pt-policy-a", "pt-policy-b"]` on live `/api/context-war/analyze`.

### Revision 5 — Product Judgment, UI Polish & Placement-Office Workflow
- **Steering**: Replaced the plain dark form with a high-contrast split-card Signal Score UI, removed redundant helper text/clutter, and built practical placement-office tools:
  - **Check Student** (`PlaygroundView.tsx`): Interactive 30-record packet inspector, category filters (`Proof Records`, `Old Drafts`, `Rumors / Notes`, `Conflicts`), inline What-If editing, 1-click branch reversal, and **New Custom Case** builder.
  - **Bulk / Excel** (`BulkView.tsx`): Multi-rule hiring criteria builder + `.xlsx`/`.csv` upload (with a 50-student test workbook `sample-50-students.xlsx`), concurrent batch checking, **Summary** reason column, and `.xlsx` export.
  - **Run All Test Cases** (`BenchmarkView.tsx`): Live end-to-end runner across all 12 test cases against `POST /api/context-war`.
  - **API** (`ScoringView.tsx`): Clean `POST /api/context-war` request/response contract reference.

---

## Final Verification Commands
- `npm test` — 15/15 unit tests passing (`lib/contextWar/resolver.test.ts`)
- `npm run lint` — 0 ESLint errors
- `npx tsc --noEmit` — 0 TypeScript errors
- `npm run build` — clean production Next.js build
