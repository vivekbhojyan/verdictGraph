"use client";

import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Edit3,
  FileText,
  HelpCircle,
  Loader2,
  Play,
  Plus,
  Radar,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { SignalMeter } from "@/components/SignalMeter";
import { demoCases } from "@/lib/contextWar/cases";
import { parseContextWarRequest } from "@/lib/contextWar/request";
import { resolveContextWar } from "@/lib/contextWar/resolver";
import { scoreCase } from "@/lib/contextWar/scoring";
import type {
  AnalysisResult,
  AuditCategory,
  ContextWarRequest,
  CriterionResolution,
  Decision,
  DocumentInput,
} from "@/lib/contextWar/types";

type PacketFilter = "all" | "cited" | AuditCategory;

const expectedResults = demoCases.map(({ input, extraction }) =>
  resolveContextWar(input, extraction),
);

const panelTheme: Record<
  Decision,
  {
    title: string;
    bgClass: string;
    meterTone: "teal" | "rose" | "amber";
    pillClass: string;
  }
> = {
  eligible: {
    title: "Eligible",
    bgClass: "bg-[#04786c]",
    meterTone: "teal",
    pillClass: "bg-white/15 text-white hover:bg-white/25 border-white/25",
  },
  ineligible: {
    title: "Ineligible",
    bgClass: "bg-rose-700",
    meterTone: "rose",
    pillClass: "bg-white/15 text-white hover:bg-white/25 border-white/25",
  },
  insufficient_info: {
    title: "Insufficient Info",
    bgClass: "bg-amber-600",
    meterTone: "amber",
    pillClass: "bg-white/15 text-white hover:bg-white/25 border-white/25",
  },
};

const auditBadgeClass: Record<AuditCategory, string> = {
  "Superseded Draft": "border-zinc-200 bg-zinc-100 text-zinc-600",
  "Unofficial Noise": "border-amber-200 bg-amber-50 text-amber-700",
  Conflicting: "border-orange-200 bg-orange-50 text-orange-700",
  Irrelevant: "border-zinc-200 bg-zinc-50 text-zinc-500",
};

function formatCaseTitle(id: string) {
  return id.replaceAll("-", " ");
}

function formatThreshold(value: unknown): string {
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}

function formatCriterionLabel(item: CriterionResolution): string {
  const name = item.criterion.replaceAll("_", " ");
  const prettyName = name.charAt(0).toUpperCase() + name.slice(1);
  if (!item.requirement) return prettyName;
  return `${prettyName} ${item.requirement.operator} ${formatThreshold(item.requirement.threshold)}`;
}

export function PlaygroundView() {
  const [customCases, setCustomCases] = useState<ContextWarRequest[]>([]);
  const [selectedCase, setSelectedCase] = useState(0);
  const [draftInput, setDraftInput] = useState<ContextWarRequest>(demoCases[0].input);
  const [editingHeader, setEditingHeader] = useState(false);
  const [jsonMode, setJsonMode] = useState(false);
  const [rawJson, setRawJson] = useState(JSON.stringify(demoCases[0].input, null, 2));
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [highlightedDocId, setHighlightedDocId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [packetFilter, setPacketFilter] = useState<PacketFilter>("all");

  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analyzedInput, setAnalyzedInput] = useState<ContextWarRequest | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showApiJson, setShowApiJson] = useState(false);

  const allScenarios = useMemo(
    () => [...demoCases.map((item) => item.input), ...customCases],
    [customCases],
  );

  const isModified = useMemo(() => {
    const base = allScenarios[selectedCase] ?? demoCases[0].input;
    return JSON.stringify(draftInput) !== JSON.stringify(base);
  }, [draftInput, selectedCase, allScenarios]);

  function selectCase(index: number) {
    const next = allScenarios[index] ?? demoCases[0].input;
    setSelectedCase(index);
    setDraftInput(next);
    setRawJson(JSON.stringify(next, null, 2));
    setEditingHeader(false);
    setEditingDocId(null);
    setHighlightedDocId(null);
    setSearchQuery("");
    setPacketFilter("all");
    setResult(null);
    setAnalyzedInput(null);
    setLatency(null);
    setError("");
  }

  function createCustomCase() {
    const nextNum = customCases.length + 1;
    const newCase: ContextWarRequest = {
      case_id: `custom-case-${nextNum}`,
      question: "Is the student eligible for the placement drive?",
      documents: [
        {
          id: "D1",
          title: "Final Drive Policy",
          date: "2026-02-01",
          content: "Minimum CGPA 7.0 and zero active backlogs.",
        },
        {
          id: "D2",
          title: "Official Student Transcript",
          date: "2026-02-05",
          content: "CGPA is 7.5 and active backlogs: 0.",
        },
      ],
    };
    const nextIndex = demoCases.length + customCases.length;
    setCustomCases((prev) => [...prev, newCase]);
    setSelectedCase(nextIndex);
    setDraftInput(newCase);
    setRawJson(JSON.stringify(newCase, null, 2));
    setEditingHeader(true);
    setEditingDocId(null);
    setHighlightedDocId(null);
    setSearchQuery("");
    setPacketFilter("all");
    setResult(null);
    setAnalyzedInput(null);
    setLatency(null);
    setError("");
  }

  function resetCase() {
    selectCase(selectedCase);
  }

  function updateHeader(patch: Partial<Pick<ContextWarRequest, "case_id" | "question">>) {
    setDraftInput((prev) => {
      const updated = { ...prev, ...patch };
      setRawJson(JSON.stringify(updated, null, 2));
      return updated;
    });
  }

  function updateDocument(docId: string, patch: Partial<DocumentInput>) {
    setDraftInput((prev) => {
      const updated: ContextWarRequest = {
        ...prev,
        documents: prev.documents.map((doc) =>
          doc.id === docId ? { ...doc, ...patch } : doc,
        ),
      };
      setRawJson(JSON.stringify(updated, null, 2));
      return updated;
    });
  }

  function addDocument() {
    const existingIds = new Set(draftInput.documents.map((d) => d.id));
    let n = draftInput.documents.length + 1;
    while (existingIds.has(`D${n}`)) n += 1;
    const newId = `D${n}`;
    const newDoc: DocumentInput = {
      id: newId,
      title: "New Record",
      date: "2026-02-10",
      content: "Enter policy rule, student fact, or rumor here.",
    };
    setDraftInput((prev) => {
      const updated: ContextWarRequest = {
        ...prev,
        documents: [...prev.documents, newDoc],
      };
      setRawJson(JSON.stringify(updated, null, 2));
      return updated;
    });
    setEditingDocId(newId);
    setPacketFilter("all");
    setSearchQuery("");
  }

  function removeDocument(docId: string) {
    if (draftInput.documents.length <= 1) return;
    setDraftInput((prev) => {
      const updated: ContextWarRequest = {
        ...prev,
        documents: prev.documents.filter((doc) => doc.id !== docId),
      };
      setRawJson(JSON.stringify(updated, null, 2));
      return updated;
    });
    if (editingDocId === docId) setEditingDocId(null);
  }

  async function runVerification(overrideInput?: ContextWarRequest) {
    setRunning(true);
    setError("");
    const started = performance.now();

    try {
      const payload = overrideInput
        ? parseContextWarRequest(overrideInput)
        : jsonMode
          ? parseContextWarRequest(JSON.parse(rawJson))
          : parseContextWarRequest(draftInput);

      if (jsonMode && !overrideInput) {
        setDraftInput(payload);
      }

      const response = await fetch("/api/context-war/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const rawText = await response.text();
      let body: { error?: string } & Partial<AnalysisResult>;
      try {
        body = JSON.parse(rawText);
      } catch {
        throw new Error(`HTTP ${response.status} non-JSON response`);
      }
      if (!response.ok) {
        throw new Error(body.error ?? `Request failed (${response.status}).`);
      }

      setResult(body as AnalysisResult);
      setAnalyzedInput(payload);
      setLatency(Math.round(performance.now() - started));
      setPacketFilter("all");
      setHighlightedDocId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Verification failed.");
    } finally {
      setRunning(false);
    }
  }

  function quickFlipReversal() {
    const targetDoc = draftInput.documents.find((d) => d.id === "zenith-branch");
    if (!targetDoc) return;
    const isMech = targetDoc.content.includes("MECH");
    const nextContent = isMech ? "Branch: CSE." : "Branch: MECH.";
    const updated: ContextWarRequest = {
      ...draftInput,
      documents: draftInput.documents.map((d) =>
        d.id === "zenith-branch" ? { ...d, content: nextContent } : d,
      ),
    };
    setDraftInput(updated);
    setRawJson(JSON.stringify(updated, null, 2));
    void runVerification(updated);
  }

  async function copyApiJson() {
    if (!result) return;
    await navigator.clipboard.writeText(
      JSON.stringify({ decision: result.decision, evidence: result.evidence }, null, 2),
    );
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  function focusDocument(docId: string) {
    setPacketFilter("all");
    setSearchQuery("");
    setHighlightedDocId(docId);
    const element = document.getElementById(`doc-card-${docId}`);
    element?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  const citedSet = useMemo(() => new Set(result?.evidence ?? []), [result]);
  const auditById = useMemo(() => {
    const map = new Map<
      string,
      NonNullable<typeof result>["trace"]["audit"][number]
    >();
    for (const entry of result?.trace.audit ?? []) {
      map.set(entry.doc_id, entry);
    }
    return map;
  }, [result]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase();
    return draftInput.documents.filter((doc) => {
      if (packetFilter === "cited" && !citedSet.has(doc.id)) return false;
      if (packetFilter !== "all" && packetFilter !== "cited") {
        const audit = auditById.get(doc.id);
        if (!audit || audit.category !== packetFilter) return false;
      }
      if (!q) return true;
      return (
        doc.id.toLocaleLowerCase().includes(q) ||
        (doc.title ?? "").toLocaleLowerCase().includes(q) ||
        doc.content.toLocaleLowerCase().includes(q)
      );
    });
  }, [draftInput.documents, packetFilter, citedSet, auditById, searchQuery]);

  const auditCounts = useMemo(() => {
    const counts: Record<AuditCategory, number> = {
      "Superseded Draft": 0,
      "Unofficial Noise": 0,
      Conflicting: 0,
      Irrelevant: 0,
    };
    for (const entry of result?.trace.audit ?? []) {
      counts[entry.category] += 1;
    }
    return counts;
  }, [result]);

  const liveScore = useMemo(() => {
    if (!result || !analyzedInput) return null;
    const preset = demoCases[selectedCase];
    if (!preset) return null;
    if (JSON.stringify(analyzedInput) !== JSON.stringify(preset.input)) {
      return null;
    }
    const expected = expectedResults[selectedCase];
    return scoreCase(
      { decision: result.decision, evidence: result.evidence },
      { decision: expected.decision, evidence: expected.evidence },
    );
  }, [result, analyzedInput, selectedCase]);

  const heroScore = liveScore
    ? liveScore.totalPoints
    : result
      ? Math.round((Math.min(5, result.evidence.length) > 0 ? 100 : 0))
      : 0;

  const theme = result ? panelTheme[result.decision] : null;

  return (
    <div className="space-y-6">
      {/* Control Bar */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2.5 text-xs text-zinc-500">
              <span className="font-semibold text-zinc-700">Scenario</span>
              <select
                value={selectedCase}
                onChange={(e) => selectCase(Number(e.target.value))}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium capitalize text-zinc-900 outline-none transition focus:border-[#04786c]"
              >
                {allScenarios.map((item, idx) => (
                  <option key={`${item.case_id}-${idx}`} value={idx}>
                    {idx >= demoCases.length ? "★ " : ""}
                    {formatCaseTitle(item.case_id)} ({item.documents.length} docs)
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={createCustomCase}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#04786c]/30 bg-[#04786c]/10 px-3 py-1.5 text-xs font-semibold text-[#04786c] transition hover:bg-[#04786c]/15"
            >
              <Plus size={13} />
              New Custom Case
            </button>

            {draftInput.documents.length === 30 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#04786c]/25 bg-[#04786c]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#04786c]">
                <Sparkles size={11} />
                30-Record Packet
              </span>
            )}

            {draftInput.case_id === "single-fact-reversal" && (
              <button
                type="button"
                onClick={quickFlipReversal}
                disabled={running}
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <RotateCcw size={11} />
                Flip Branch (
                {draftInput.documents.find((d) => d.id === "zenith-branch")?.content.includes("MECH")
                  ? "MECH → CSE"
                  : "CSE → MECH"}
                )
              </button>
            )}

            {isModified && (
              <button
                type="button"
                onClick={resetCase}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100"
              >
                <RotateCcw size={12} />
                Reset
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setJsonMode((prev) => !prev)}
              aria-expanded={jsonMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                jsonMode
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
              }`}
            >
              <Code2 size={13} />
              {jsonMode ? "Packet View" : "Raw JSON"}
            </button>

            <button
              type="button"
              onClick={() => void runVerification()}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-[#04786c] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#036258] disabled:cursor-wait disabled:opacity-60"
            >
              {running ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Checking…
                </>
              ) : (
                <>
                  <Play size={12} className="fill-current" />
                  Check Eligibility
                </>
              )}
            </button>
          </div>
        </div>

        {/* Question Strip */}
        <div className="mt-4 rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
            <span className="font-mono font-semibold uppercase tracking-wider text-zinc-600">
              Question · {draftInput.case_id}
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono">
                {draftInput.documents.length} records · max 5 citations
              </span>
              <button
                type="button"
                onClick={() => setEditingHeader((v) => !v)}
                className="inline-flex items-center gap-1 font-medium text-[#04786c] hover:underline"
              >
                <Edit3 size={11} />
                {editingHeader ? "Done" : "Edit Question"}
              </button>
            </div>
          </div>

          {editingHeader ? (
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-[200px_minmax(0,1fr)]">
              <input
                type="text"
                value={draftInput.case_id}
                onChange={(e) => updateHeader({ case_id: e.target.value })}
                aria-label="Case ID"
                placeholder="case-id"
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c]"
              />
              <input
                type="text"
                value={draftInput.question}
                onChange={(e) => updateHeader({ question: e.target.value })}
                aria-label="Question"
                placeholder="Enter eligibility question..."
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 outline-none focus:border-[#04786c]"
              />
            </div>
          ) : (
            <p className="mt-1 text-sm font-semibold text-zinc-900">{draftInput.question}</p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
          >
            <AlertTriangle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Signal-Score Split Verdict Card */}
      <section
        aria-label="Verification verdict card"
        className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
      >
        <div className="grid md:grid-cols-[minmax(250px,0.85fr)_minmax(0,1.4fr)]">
          {/* Left Bold Colored Panel */}
          <div
            className={`flex flex-col justify-between p-7 text-white transition-colors duration-300 ${
              theme ? theme.bgClass : "bg-zinc-900"
            }`}
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10">
                <Radar size={20} />
              </div>

              <h2 className="mt-7 text-4xl font-bold tracking-tight">
                {theme ? theme.title : "Result Score"}
              </h2>

              <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-white/80">
                {result
                  ? `${draftInput.case_id} · ${latency ?? 0} MS`
                  : "READY TO CHECK"}
              </p>
            </div>

            {result ? (
              <div className="mt-8">
                <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-white/75">
                  Proof Records ({result.evidence.length}/5)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.evidence.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => focusDocument(id)}
                      className={`rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition ${theme?.pillClass}`}
                      title={`Jump to ${id} in packet`}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="mt-8 text-xs leading-relaxed text-white/75">
                Click <strong>Check Eligibility</strong> to read the official rules, ignore drafts
                and rumors, and prove the answer using at most 5 records.
              </p>
            )}
          </div>

          {/* Right Crisp White Panel */}
          <div className="flex flex-col justify-between p-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div className="flex items-baseline gap-1">
                  <span className="text-6xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
                    {result ? heroScore : "—"}
                  </span>
                  <span className="text-2xl font-semibold text-zinc-400">
                    {liveScore ? "/100" : result ? " pts" : "/100"}
                  </span>
                </div>

                {result && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={copyApiJson}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
                    >
                      {copied ? (
                        <Check size={12} className="text-[#04786c]" />
                      ) : (
                        <Copy size={12} />
                      )}
                      {copied ? "Copied" : "Copy JSON"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowApiJson((v) => !v)}
                      className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50"
                    >
                      {showApiJson ? "Hide API" : "API JSON"}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <SignalMeter
                  value={result ? heroScore : 0}
                  tone={theme ? theme.meterTone : "slate"}
                />
              </div>

              {showApiJson && result && (
                <pre className="mt-4 overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-950 p-3 font-mono text-xs leading-5 text-emerald-300">
                  {JSON.stringify(
                    { decision: result.decision, evidence: result.evidence },
                    null,
                    2,
                  )}
                </pre>
              )}

              {/* Horizontal-Ruled Criteria Checklist */}
              <div className="mt-6 divide-y divide-zinc-200 border-t border-zinc-200">
                {!result ? (
                  <div className="py-4 text-xs text-zinc-500">
                    Policy criteria checks will appear here after verification.
                  </div>
                ) : result.trace.criteria.length === 0 ? (
                  <div className="flex items-center justify-between py-3.5 text-sm text-zinc-600">
                    <span>No active final policy found</span>
                    <HelpCircle size={16} className="text-amber-500" />
                  </div>
                ) : (
                  result.trace.criteria.map((item) => {
                    const targetId = item.facts[0]?.doc_id ?? item.requirement?.doc_id;
                    return (
                      <button
                        key={item.criterion}
                        type="button"
                        onClick={() => targetId && focusDocument(targetId)}
                        className="flex w-full items-center justify-between gap-4 py-3.5 text-left transition hover:bg-zinc-50/80"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-zinc-900">
                            {formatCriterionLabel(item)}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                            {item.requirement && (
                              <span>
                                Policy:{" "}
                                <code className="font-mono text-zinc-700">
                                  {item.requirement.doc_id}
                                </code>
                              </span>
                            )}
                            {item.facts.length > 0 && (
                              <span>
                                · Student:{" "}
                                {item.facts.map((f, idx) => (
                                  <span key={f.doc_id}>
                                    {idx > 0 && ", "}
                                    <code className="font-mono text-zinc-700">{f.doc_id}</code> (
                                    {String(f.value)})
                                  </span>
                                ))}
                              </span>
                            )}
                          </div>
                        </div>

                        {item.status === "SATISFIED" ? (
                          <Check size={17} className="shrink-0 text-[#04786c]" strokeWidth={2.5} />
                        ) : item.status === "FAILED" ? (
                          <X size={17} className="shrink-0 text-rose-600" strokeWidth={2.5} />
                        ) : (
                          <HelpCircle size={17} className="shrink-0 text-amber-500" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Document Packet Inspector */}
      <section
        aria-label="Document packet"
        className="rounded-2xl border border-zinc-200 bg-white shadow-sm"
      >
        {jsonMode ? (
          <div className="p-5">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-zinc-600">
              <span>Editable Request Payload (POST /api/context-war)</span>
              <span className="font-mono text-[11px] text-zinc-400">JSON</span>
            </div>
            <textarea
              aria-label="Request JSON"
              value={rawJson}
              onChange={(e) => setRawJson(e.target.value)}
              spellCheck={false}
              className="min-h-[360px] w-full resize-y rounded-xl border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-5 text-zinc-100 outline-none focus:border-[#04786c]"
            />
          </div>
        ) : (
          <>
            <div className="border-b border-zinc-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileText size={15} className="text-[#04786c]" />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-800">
                    Document Packet Inspector
                  </h2>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600">
                    {filteredDocuments.length}/{draftInput.documents.length}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={addDocument}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#04786c]/30 bg-[#04786c]/10 px-2.5 py-1.5 text-xs font-semibold text-[#04786c] transition hover:bg-[#04786c]/15"
                  >
                    <Plus size={12} />
                    Add Document
                  </button>
                  <div className="relative w-full sm:w-56">
                    <Search
                      size={13}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ID, title, or content…"
                      aria-label="Filter documents"
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-[#04786c] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              {result && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <FilterPill
                    active={packetFilter === "all"}
                    onClick={() => setPacketFilter("all")}
                    label={`All (${draftInput.documents.length})`}
                  />
                  <FilterPill
                    active={packetFilter === "cited"}
                    onClick={() => setPacketFilter("cited")}
                    label={`Proof Records (${result.evidence.length})`}
                    tone="teal"
                  />
                  {auditCounts["Superseded Draft"] > 0 && (
                    <FilterPill
                      active={packetFilter === "Superseded Draft"}
                      onClick={() => setPacketFilter("Superseded Draft")}
                      label={`Old Drafts (${auditCounts["Superseded Draft"]})`}
                    />
                  )}
                  {auditCounts["Unofficial Noise"] > 0 && (
                    <FilterPill
                      active={packetFilter === "Unofficial Noise"}
                      onClick={() => setPacketFilter("Unofficial Noise")}
                      label={`Rumors / Notes (${auditCounts["Unofficial Noise"]})`}
                    />
                  )}
                  {auditCounts.Conflicting > 0 && (
                    <FilterPill
                      active={packetFilter === "Conflicting"}
                      onClick={() => setPacketFilter("Conflicting")}
                      label={`Conflicts (${auditCounts.Conflicting})`}
                    />
                  )}
                  {auditCounts.Irrelevant > 0 && (
                    <FilterPill
                      active={packetFilter === "Irrelevant"}
                      onClick={() => setPacketFilter("Irrelevant")}
                      label={`Other Docs (${auditCounts.Irrelevant})`}
                    />
                  )}
                </div>
              )}
            </div>

            <div className="packet-scroll grid max-h-[520px] gap-3 overflow-y-auto p-4 sm:grid-cols-2 sm:p-5">
              {filteredDocuments.map((doc: DocumentInput) => {
                const isCited = citedSet.has(doc.id);
                const isHighlighted = highlightedDocId === doc.id;
                const audit = auditById.get(doc.id);
                const isEditing = editingDocId === doc.id;

                return (
                  <article
                    key={doc.id}
                    id={`doc-card-${doc.id}`}
                    className={`rounded-xl border p-3.5 transition ${
                      isHighlighted
                        ? "border-[#04786c] bg-[#04786c]/[0.06] ring-2 ring-[#04786c]/20"
                        : isCited
                          ? "border-[#04786c]/40 bg-[#04786c]/[0.03]"
                          : "border-zinc-200 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <code
                          className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                            isCited
                              ? "bg-[#04786c] text-white"
                              : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {doc.id}
                        </code>
                        <span className="truncate text-xs font-semibold text-zinc-900">
                          {doc.title ?? "Untitled record"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {doc.date && (
                          <span className="font-mono text-[10px] text-zinc-400">{doc.date}</span>
                        )}
                        {isCited && (
                          <span className="rounded-full border border-[#04786c]/25 bg-[#04786c]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#04786c]">
                            Proof
                          </span>
                        )}
                        {!isCited && audit && (
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${auditBadgeClass[audit.category]}`}
                            title={audit.reason}
                          >
                            {audit.category}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingDocId(isEditing ? null : doc.id)}
                          title="Edit document (What-If test)"
                          className="rounded p-1 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-800"
                        >
                          <Edit3 size={12} />
                        </button>
                        {draftInput.documents.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDocument(doc.id)}
                            title="Remove document"
                            className="rounded p-1 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="mt-2.5 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={doc.title ?? ""}
                            onChange={(e) => updateDocument(doc.id, { title: e.target.value })}
                            placeholder="Document title"
                            className="rounded-md border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs font-medium text-zinc-900 outline-none focus:border-[#04786c] focus:bg-white"
                          />
                          <input
                            type="text"
                            value={doc.date ?? ""}
                            onChange={(e) => updateDocument(doc.id, { date: e.target.value })}
                            placeholder="YYYY-MM-DD"
                            className="rounded-md border border-zinc-300 bg-zinc-50 px-2 py-1 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c] focus:bg-white"
                          />
                        </div>
                        <textarea
                          value={doc.content}
                          onChange={(e) => updateDocument(doc.id, { content: e.target.value })}
                          rows={2}
                          className="w-full rounded-lg border border-zinc-300 bg-zinc-50 p-2 text-xs text-zinc-900 outline-none focus:border-[#04786c] focus:bg-white"
                        />
                        <div className="flex items-center justify-between text-[11px] text-zinc-500">
                          <span>Edit fields & click Run Verification</span>
                          <button
                            type="button"
                            onClick={() => setEditingDocId(null)}
                            className="font-semibold text-[#04786c] hover:underline"
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs leading-relaxed text-zinc-600">{doc.content}</p>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  label,
  tone = "neutral",
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  tone?: "neutral" | "teal";
}) {
  const activeStyle =
    tone === "teal"
      ? "border-[#04786c] bg-[#04786c] text-white"
      : "border-zinc-900 bg-zinc-900 text-white";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
        active
          ? activeStyle
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
      }`}
    >
      {label}
    </button>
  );
}
