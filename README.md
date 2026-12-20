# VerdictGraph

VerdictGraph is an evidence-first campus placement eligibility engine. A structured Gemini extraction feeds a deterministic TypeScript resolver; a final validator ensures the grading API returns only a small, valid proof set.

## Run locally

```bash
npm install
Copy-Item .env.example .env.local
# Set GEMINI_API_KEY in .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Add `GEMINI_API_KEY` to the Vercel project's environment variables before deploying. The key is read only by server routes and is never exposed to the browser.

## Grading API

`POST /api/context-war`

Request:

```json
{
  "case_id": "nexa-demo",
  "question": "Is the student eligible?",
  "documents": [
    {
      "id": "policy-1",
      "title": "Final policy",
      "content": "Minimum CGPA is 7.0.",
      "type": "policy",
      "date": "2026-01-15"
    }
  ]
}
```

The only successful response fields are:

```json
{
  "decision": "eligible",
  "evidence": ["policy-1"]
}
```

`decision` is `eligible`, `ineligible`, or `insufficient_info`. `evidence` contains 1–5 distinct IDs present in the request documents. Invalid requests receive HTTP 400; missing Gemini configuration receives HTTP 503; upstream analysis failures receive HTTP 502.

`POST /api/context-war/analyze` accepts the same request and returns the same verdict plus a `trace` object for the dashboard. The strict grading endpoint does not include that trace or any other extra success fields.

## Pipeline

1. **Structured extraction** (`lib/contextWar/extractor.ts`): Gemini 3.5 Flash Lite runs at temperature 0 with a JSON schema to extract policy requirements and student facts. Source IDs must match supplied documents; claims are not inferred from missing evidence.
2. **Deterministic resolution** (`lib/contextWar/resolver.ts`): pure TypeScript applies policy and fact authority, explicit fact supersession, recency, conflict detection, and the eligibility rules. It short-circuits on a verified disqualifier.
3. **Minimal proof validation** (`lib/contextWar/validator.ts`): deduplicates citations, rejects unknown IDs, caps evidence at five, and prunes citations that are not needed to preserve the decision.

The dashboard includes six adversarial fixtures, optional raw JSON input, a minimal evidence view, an ignored-document drawer, and a batch runner against the grading endpoint.

## Tests

```bash
npm test
npm run build
```
