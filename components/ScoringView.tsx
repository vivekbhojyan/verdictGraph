"use client";

import { Terminal } from "lucide-react";

export function ScoringView() {
  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <Terminal size={16} className="text-[#04786c]" />
        <h2 className="text-sm font-bold text-zinc-900">Grading Endpoint Contract</h2>
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">
        Strict JSON endpoint at{" "}
        <code className="font-semibold text-zinc-800">POST /api/context-war</code>. Returns{" "}
        <code className="text-zinc-700">decision</code> (
        <code className="text-zinc-700">eligible</code>,{" "}
        <code className="text-zinc-700">ineligible</code>, or{" "}
        <code className="text-zinc-700">insufficient_info</code>) and 1–5 distinct{" "}
        <code className="text-zinc-700">evidence</code> document IDs.
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Request Body
          </div>
          <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-5 text-zinc-200">
{`{
  "case_id": "nexa-demo",
  "question": "Does Asha qualify for Nexa?",
  "documents": [
    { "id": "D1", "content": "Nexa final policy..." },
    { "id": "D3", "content": "Asha has 7.2 CGPA." },
    { "id": "D5", "content": "Asha has 0 backlogs." }
  ]
}`}
          </pre>
        </div>

        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Response (200 OK)
          </div>
          <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-5 text-emerald-300">
{`{
  "decision": "eligible",
  "evidence": ["D1", "D3", "D5"]
}`}
          </pre>
        </div>
      </div>
    </section>
  );
}
