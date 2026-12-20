"use client";

import { Calculator, Terminal } from "lucide-react";
import { useState } from "react";
import { SignalMeter } from "@/components/SignalMeter";
import { scoreCase } from "@/lib/contextWar/scoring";
import type { Decision } from "@/lib/contextWar/types";

export function ScoringView() {
  const [expectedDecision, setExpectedDecision] = useState<Decision>("eligible");
  const [submittedDecision, setSubmittedDecision] = useState<Decision>("eligible");
  const [expectedIds, setExpectedIds] = useState("D1, D3, D5");
  const [submittedIds, setSubmittedIds] = useState("D1, D3, D5");

  const parseIds = (raw: string) =>
    raw
      .split(/[\s,]+/)
      .map((item) => item.trim())
      .filter(Boolean);

  const expectedList = parseIds(expectedIds);
  const submittedList = parseIds(submittedIds);
  const invalidReason =
    submittedList.length === 0
      ? "Missing evidence IDs (at least 1 required)."
      : submittedList.length > 5
        ? "More than 5 evidence IDs invalidates the response."
        : new Set(submittedList).size !== submittedList.length
          ? "Duplicate evidence IDs invalidate the response."
          : null;

  const breakdown = invalidReason
    ? { decisionPoints: 0, evidencePoints: 0, totalPoints: 0 }
    : scoreCase(
        { decision: submittedDecision, evidence: submittedList },
        { decision: expectedDecision, evidence: expectedList },
      );

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Interactive Score Simulator */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="border-b border-zinc-200 bg-zinc-50/70 p-5">
          <div className="flex items-center gap-2">
            <Calculator size={15} className="text-[#04786c]" />
            <h2 className="text-sm font-bold text-zinc-900">Hackathon Score Simulator</h2>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            40 pts decision +{" "}
            <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-zinc-800">
              120 × matching ÷ (submitted + expected)
            </code>
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
                {breakdown.totalPoints}
              </span>
              <span className="text-xl font-semibold text-zinc-400">/100</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setExpectedDecision("eligible");
                  setSubmittedDecision("eligible");
                  setExpectedIds("D1, D3, D5");
                  setSubmittedIds("D1, D3, D5");
                }}
                className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Exact (100)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpectedDecision("eligible");
                  setSubmittedDecision("eligible");
                  setExpectedIds("D1, D3, D5");
                  setSubmittedIds("D1, D3");
                }}
                className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Missing D5 (88)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpectedDecision("eligible");
                  setSubmittedDecision("eligible");
                  setExpectedIds("D1, D3, D5");
                  setSubmittedIds("D1, D3, D5, D8, D9");
                }}
                className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-100"
              >
                +2 Extra (85)
              </button>
            </div>
          </div>

          <div className="mt-4">
            <SignalMeter
              value={breakdown.totalPoints}
              tone={invalidReason ? "rose" : "teal"}
            />
          </div>

          {invalidReason && (
            <p className="mt-3 text-xs font-semibold text-rose-600">{invalidReason}</p>
          )}

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-zinc-600">
              <span>Expected Decision</span>
              <select
                value={expectedDecision}
                onChange={(e) => setExpectedDecision(e.target.value as Decision)}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-[#04786c]"
              >
                <option value="eligible">eligible</option>
                <option value="ineligible">ineligible</option>
                <option value="insufficient_info">insufficient_info</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-zinc-600">
              <span>Submitted Decision</span>
              <select
                value={submittedDecision}
                onChange={(e) => setSubmittedDecision(e.target.value as Decision)}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 outline-none focus:border-[#04786c]"
              >
                <option value="eligible">eligible</option>
                <option value="ineligible">ineligible</option>
                <option value="insufficient_info">insufficient_info</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-zinc-600">
              <span>Expected IDs</span>
              <input
                type="text"
                value={expectedIds}
                onChange={(e) => setExpectedIds(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c]"
              />
            </label>
            <label className="block text-xs font-medium text-zinc-600">
              <span>Submitted IDs (1–5)</span>
              <input
                type="text"
                value={submittedIds}
                onChange={(e) => setSubmittedIds(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c]"
              />
            </label>
          </div>
        </div>
      </section>

      {/* API Contract */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Terminal size={15} className="text-[#04786c]" />
          <h2 className="text-sm font-bold text-zinc-900">Grading Endpoint Contract</h2>
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">
          Strict JSON endpoint at <code className="font-semibold text-zinc-800">POST /api/context-war</code>.
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Request Body
            </div>
            <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-3.5 font-mono text-xs leading-5 text-zinc-200">
{`{
  "case_id": "nexa-demo",
  "question": "Does Asha qualify for Nexa?",
  "documents": [
    { "id": "D1", "content": "Nexa final policy..." },
    { "id": "D3", "content": "Asha has 7.2 CGPA." }
  ]
}`}
            </pre>
          </div>
          <div>
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              Response (200 OK)
            </div>
            <pre className="overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-950 p-3.5 font-mono text-xs leading-5 text-emerald-300">
{`{
  "decision": "eligible",
  "evidence": ["D1", "D3", "D5"]
}`}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
