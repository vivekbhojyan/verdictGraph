"use client";

import { Check, Loader2, Play, X } from "lucide-react";
import { useState } from "react";
import { SignalMeter } from "@/components/SignalMeter";
import { demoCases } from "@/lib/contextWar/cases";
import { resolveContextWar } from "@/lib/contextWar/resolver";
import { scoreCase, type CaseScoreBreakdown } from "@/lib/contextWar/scoring";
import type { Decision } from "@/lib/contextWar/types";

interface ApiOutput {
  decision: Decision;
  evidence: string[];
}

interface BenchmarkRow {
  output?: ApiOutput;
  breakdown?: CaseScoreBreakdown;
  elapsed: number;
  error?: string;
}

const expectedResults = demoCases.map(({ input, extraction }) =>
  resolveContextWar(input, extraction),
);

function displayCaseName(id: string) {
  return id.replaceAll("-", " ");
}

export function BenchmarkView() {
  const [rows, setRows] = useState<Array<BenchmarkRow | null>>(demoCases.map(() => null));
  const [running, setRunning] = useState(false);

  async function runAllCases() {
    setRunning(true);
    setRows(demoCases.map(() => null));

    for (let index = 0; index < demoCases.length; index += 1) {
      const demoCase = demoCases[index];
      const started = performance.now();
      try {
        const response = await fetch("/api/context-war", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(demoCase.input),
        });
        const rawText = await response.text();
        let body: { error?: string; decision?: Decision; evidence?: string[] };
        try {
          body = JSON.parse(rawText);
        } catch {
          throw new Error(`HTTP ${response.status} non-JSON response`);
        }
        const elapsed = Math.round(performance.now() - started);
        if (!response.ok) {
          throw new Error(body.error ?? `Request failed (${response.status}).`);
        }
        const actual = body as ApiOutput;
        const expected = expectedResults[index];
        const breakdown = scoreCase(actual, {
          decision: expected.decision,
          evidence: expected.evidence,
        });
        setRows((prev) =>
          prev.map((row, i) => (i === index ? { output: actual, breakdown, elapsed } : row)),
        );
      } catch (caught) {
        const elapsed = Math.round(performance.now() - started);
        setRows((prev) =>
          prev.map((row, i) =>
            i === index
              ? {
                  elapsed,
                  error: caught instanceof Error ? caught.message : "Request failed.",
                }
              : row,
          ),
        );
      }
    }

    setRunning(false);
  }

  const completed = rows.filter((row): row is BenchmarkRow => row !== null);
  const exactPasses = completed.filter((row) => row.breakdown?.exactMatch).length;
  const meanScore =
    completed.length > 0
      ? Math.round(
          completed.reduce((acc, row) => acc + (row.breakdown?.totalPoints ?? 0), 0) /
            completed.length,
        )
      : 0;
  const avgLatency =
    completed.length > 0
      ? Math.round(completed.reduce((acc, row) => acc + row.elapsed, 0) / completed.length)
      : null;

  return (
    <div className="space-y-6">
      {/* Split Hero Benchmark Card */}
      <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="grid md:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.4fr)]">
          <div className="flex flex-col justify-between bg-[#04786c] p-7 text-white">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Run All Test Cases</h2>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-white/80">
                {demoCases.length} TEST CASES · LIVE CHECK
              </p>
            </div>
            <button
              type="button"
              onClick={runAllCases}
              disabled={running}
              className="mt-8 inline-flex w-fit items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#04786c] shadow-sm transition hover:bg-zinc-100 disabled:cursor-wait disabled:opacity-70"
            >
              {running ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Running Tests…
                </>
              ) : (
                <>
                  <Play size={12} className="fill-current" />
                  Run All {demoCases.length} Test Cases
                </>
              )}
            </button>
          </div>

          <div className="p-7">
            <div className="flex items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-1">
                <span className="text-6xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
                  {completed.length > 0 ? meanScore : "—"}
                </span>
                <span className="text-2xl font-semibold text-zinc-400">/100</span>
              </div>
              <div className="text-right font-mono text-xs text-zinc-500">
                <div>{completed.length}/{demoCases.length} run</div>
                {avgLatency !== null && <div>avg {avgLatency} ms</div>}
              </div>
            </div>

            <div className="mt-4">
              <SignalMeter value={completed.length > 0 ? meanScore : 0} tone="teal" />
            </div>

            <div className="mt-6 grid grid-cols-3 divide-x divide-zinc-200 border-t border-zinc-200 pt-4">
              <div className="pr-3">
                <div className="text-[11px] text-zinc-500">Perfect 100s</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-zinc-900">
                  {completed.length > 0 ? `${exactPasses}/${completed.length}` : "—"}
                </div>
              </div>
              <div className="px-3">
                <div className="text-[11px] text-zinc-500">Average Score</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-[#04786c]">
                  {completed.length > 0 ? `${meanScore}` : "—"}
                </div>
              </div>
              <div className="pl-3">
                <div className="text-[11px] text-zinc-500">Average Time</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-zinc-900">
                  {avgLatency !== null ? `${avgLatency} ms` : "—"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Accessible Results Table */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="benchmark-table-caption"
          className="overflow-x-auto outline-none"
        >
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <caption id="benchmark-table-caption" className="sr-only">
              Benchmark results for VerdictGraph evaluation cases
            </caption>
            <thead>
              <tr className="border-b border-zinc-200 text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="pb-3 pr-3 font-semibold">Case</th>
                <th className="pb-3 pr-3 font-semibold">Docs</th>
                <th className="pb-3 pr-3 font-semibold">Decision</th>
                <th className="pb-3 pr-3 font-semibold">Evidence</th>
                <th className="pb-3 pr-3 font-semibold">Score</th>
                <th className="pb-3 text-right font-semibold">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {demoCases.map((demoCase, index) => {
                const row = rows[index];
                const expected = expectedResults[index];
                const passed = row?.breakdown?.exactMatch ?? false;

                return (
                  <tr key={demoCase.input.case_id} className="hover:bg-zinc-50/80">
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-2">
                        {row ? (
                          passed ? (
                            <Check
                              size={15}
                              className="shrink-0 text-[#04786c]"
                              strokeWidth={2.5}
                              aria-label="Passed"
                            />
                          ) : (
                            <X
                              size={15}
                              className="shrink-0 text-rose-600"
                              strokeWidth={2.5}
                              aria-label="Failed"
                            />
                          )
                        ) : (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-zinc-300" />
                        )}
                        <span className="font-semibold capitalize text-zinc-900">
                          {displayCaseName(demoCase.input.case_id)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 font-mono text-zinc-500">
                      {demoCase.input.documents.length}
                    </td>
                    <td className="py-3.5 pr-3">
                      {row?.output ? (
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            row.output.decision === expected.decision
                              ? "text-[#04786c]"
                              : "text-rose-600"
                          }`}
                        >
                          {row.output.decision}
                        </span>
                      ) : row?.error ? (
                        <span className="text-rose-600">Error</span>
                      ) : (
                        <span className="text-zinc-300">—</span>
                      )}
                    </td>
                    <td className="py-3.5 pr-3 font-mono text-[11px] text-zinc-600">
                      {row?.output ? row.output.evidence.join(", ") : row?.error ?? "—"}
                    </td>
                    <td className="py-3.5 pr-3 font-mono tabular-nums">
                      {row?.breakdown ? (
                        <span
                          className={
                            row.breakdown.totalPoints === 100
                              ? "font-bold text-[#04786c]"
                              : "font-semibold text-amber-600"
                          }
                        >
                          {row.breakdown.totalPoints}/100
                        </span>
                      ) : row ? (
                        "0/100"
                      ) : (
                        <span className="text-zinc-300">—</span>
                      )}
                    </td>
                    <td className="py-3.5 text-right font-mono tabular-nums text-zinc-500">
                      {row ? `${row.elapsed} ms` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
