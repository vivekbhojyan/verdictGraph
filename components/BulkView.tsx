"use client";

import {
  Check,
  Download,
  FileSpreadsheet,
  HelpCircle,
  Loader2,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { SignalMeter } from "@/components/SignalMeter";
import type {
  AnalysisResult,
  ContextWarRequest,
  Decision,
  Operator,
} from "@/lib/contextWar/types";

interface HiringRule {
  id: string;
  criterion: string;
  operator: Operator;
  threshold: string;
}

interface GenericStudentRow {
  rowIndex: number;
  studentId: string;
  name: string;
  fields: Record<string, string>;
}

interface BulkResult {
  decision?: Decision;
  evidence?: string[];
  summary?: string;
  elapsed?: number;
  error?: string;
}

function summarizeVerdict(analysis: AnalysisResult): string {
  if (analysis.decision === "eligible") {
    return `Meets all ${analysis.trace.criteria.length} criteria`;
  }
  const issues = analysis.trace.criteria.filter((c) => c.status !== "SATISFIED");
  if (issues.length === 0) {
    return "No active policy requirements found";
  }
  return issues
    .map((item) => {
      const name = item.criterion.replaceAll("_", " ");
      if (item.status === "FAILED") {
        const val = item.facts[0]?.value;
        const req = item.requirement
          ? `${item.requirement.operator} ${Array.isArray(item.requirement.threshold) ? item.requirement.threshold.join("/") : item.requirement.threshold}`
          : "";
        return val !== undefined
          ? `${name} (${String(val)} vs ${req})`
          : `Failed ${name}`;
      }
      if (item.status === "MISSING") return `Missing ${name}`;
      return `Conflicting ${name}`;
    })
    .join("; ");
}

const DEFAULT_RULES: HiringRule[] = [
  { id: "R1", criterion: "cgpa", operator: ">=", threshold: "7.0" },
  { id: "R2", criterion: "active_backlogs", operator: "==", threshold: "0" },
  { id: "R3", criterion: "branch", operator: "in", threshold: "CSE, IT, ECE" },
];

const SAMPLE_ROWS: Array<Record<string, string | number>> = [
  {
    student_id: "22CS041",
    name: "Asha Verma",
    cgpa: 7.2,
    active_backlogs: 0,
    branch: "CSE",
    correction: "",
    rumor: "WhatsApp says cutoff is 9.0",
  },
  {
    student_id: "22EC018",
    name: "Rohan Das",
    cgpa: 7.6,
    active_backlogs: 0,
    branch: "MECH",
    correction: "",
    rumor: "Telegram says MECH is allowed",
  },
  {
    student_id: "22IT009",
    name: "Meera Nair",
    cgpa: 8.4,
    active_backlogs: 1,
    branch: "IT",
    correction: "",
    rumor: "",
  },
  {
    student_id: "22CS102",
    name: "Kabir Shah",
    cgpa: 6.9,
    active_backlogs: 0,
    branch: "CSE",
    correction: "Official registrar correction: CGPA updated to 7.3; supersedes transcript.",
    rumor: "",
  },
  {
    student_id: "22EC055",
    name: "Ananya Rao",
    cgpa: 8.1,
    active_backlogs: "",
    branch: "ECE",
    correction: "",
    rumor: "",
  },
];

function rowsToGeneric(rawRows: Array<Record<string, unknown>>): GenericStudentRow[] {
  return rawRows
    .map((row, idx) => {
      const fields: Record<string, string> = {};
      for (const [key, val] of Object.entries(row)) {
        const cleanKey = key.trim();
        const cleanVal = val === null || val === undefined ? "" : String(val).trim();
        if (cleanKey && cleanVal !== "") {
          fields[cleanKey] = cleanVal;
        }
      }
      const findField = (aliases: string[]) => {
        for (const [k, v] of Object.entries(fields)) {
          if (aliases.includes(k.toLocaleLowerCase().replace(/\s+/g, "_"))) return v;
        }
        return "";
      };
      return {
        rowIndex: idx + 1,
        studentId: findField(["student_id", "id", "roll", "roll_no"]) || `STU-${idx + 1}`,
        name: findField(["name", "student_name", "student"]) || `Student ${idx + 1}`,
        fields,
      };
    })
    .filter((r) => Object.keys(r.fields).length > 0);
}

function buildRequestForStudent(
  rules: HiringRule[],
  extraPolicy: string,
  student: GenericStudentRow,
): ContextWarRequest {
  const ruleLines = rules
    .filter((r) => r.criterion.trim() && r.threshold.trim())
    .map((r) => {
      if (r.operator === "in") return `${r.criterion} must be in [${r.threshold}]`;
      if (r.operator === "not_in") return `${r.criterion} must not be in [${r.threshold}]`;
      return `${r.criterion} ${r.operator} ${r.threshold}`;
    });

  const policyContent = [
    ruleLines.length > 0 ? `Final Policy Requirements: ${ruleLines.join("; ")}.` : "",
    extraPolicy.trim(),
  ]
    .filter(Boolean)
    .join(" ");

  const docs: ContextWarRequest["documents"] = [
    {
      id: "P1",
      title: "Final Hiring Policy",
      date: "2026-02-01",
      content: policyContent || "No policy specified.",
    },
  ];

  const officialParts: string[] = [];
  let correctionText = "";
  let rumorText = "";
  let extraDocText = "";

  for (const [key, val] of Object.entries(student.fields)) {
    const norm = key.toLocaleLowerCase().replace(/\s+/g, "_");
    if (norm === "student_id" || norm === "id" || norm === "roll" || norm === "roll_no" || norm === "name" || norm === "student_name") {
      continue;
    }
    if (norm.includes("correction") || norm.includes("amendment")) {
      correctionText = val;
    } else if (norm.includes("rumor") || norm.includes("whatsapp") || norm.includes("chat") || norm.includes("unofficial")) {
      rumorText = val;
    } else if (norm === "documents" || norm === "document" || norm === "records") {
      extraDocText = val;
    } else {
      officialParts.push(`${key}: ${val}`);
    }
  }

  if (officialParts.length > 0) {
    docs.push({
      id: "S1",
      title: `${student.name} Official Record`,
      date: "2026-02-05",
      content: `Official student record for ${student.name} (${student.studentId}): ${officialParts.join("; ")}.`,
    });
  }

  if (extraDocText) {
    docs.push({
      id: "S2",
      title: `${student.name} Attached Document`,
      date: "2026-02-05",
      content: extraDocText,
    });
  }

  if (correctionText) {
    docs.push({
      id: "S3",
      title: `${student.name} Official Correction`,
      date: "2026-02-07",
      content: correctionText,
    });
  }

  if (rumorText) {
    docs.push({
      id: "M1",
      title: "Unofficial Message",
      date: "2026-02-08",
      content: rumorText,
    });
  }

  return {
    case_id: `bulk-${student.studentId}`,
    question: `Does ${student.name} (${student.studentId}) qualify under the Final Hiring Policy?`,
    documents: docs,
  };
}

export function BulkView() {
  const [rules, setRules] = useState<HiringRule[]>(DEFAULT_RULES);
  const [extraPolicy, setExtraPolicy] = useState("");
  const [students, setStudents] = useState<GenericStudentRow[]>(() => rowsToGeneric(SAMPLE_ROWS));
  const [fileName, setFileName] = useState("sample-students.xlsx");
  const [pasteMode, setPasteMode] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [decisionFilter, setDecisionFilter] = useState<"all" | Decision>("all");
  const [results, setResults] = useState<Record<number, BulkResult>>({});
  const [running, setRunning] = useState(false);
  const [tourStep, setTourStep] = useState<1 | 2 | 3 | null>(1);

  function addRule() {
    setRules((prev) => [
      ...prev,
      { id: `R${prev.length + 1}`, criterion: "attendance", operator: ">=", threshold: "75" },
    ]);
  }

  function updateRule(id: string, patch: Partial<HiringRule>) {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function removeRule(id: string) {
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  function handleWorkbookUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = new Uint8Array(reader.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
          defval: "",
        });
        setStudents(rowsToGeneric(jsonRows));
        setResults({});
        setTourStep((prev) => (prev === 2 ? 3 : prev));
      } catch {
        setStudents([]);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function applyPastedSheet() {
    if (!pasteText.trim()) return;
    const workbook = XLSX.read(pasteText, { type: "string" });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
      defval: "",
    });
    setStudents(rowsToGeneric(jsonRows));
    setFileName("pasted-sheet");
    setPasteMode(false);
    setResults({});
  }

  function downloadSampleExcel() {
    const link = document.createElement("a");
    link.href = "/sample-50-students.xlsx";
    link.download = "sample-50-students.xlsx";
    link.click();
    setTourStep((prev) => (prev === 1 ? 2 : prev));
  }

  function exportResultsExcel() {
    const exportRows = students.map((s) => {
      const res = results[s.rowIndex];
      return {
        ...s.fields,
        decision: res?.decision ?? res?.error ?? "pending",
        summary: res?.summary ?? res?.error ?? "",
        evidence: res?.evidence ? res.evidence.join(", ") : "",
        latency_ms: res?.elapsed ?? "",
      };
    });
    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Verified Results");
    XLSX.writeFile(wb, "verdictgraph-verified-results.xlsx");
  }

  async function verifySingleStudent(student: GenericStudentRow) {
    const started = performance.now();
    try {
      const payload = buildRequestForStudent(rules, extraPolicy, student);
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
      const elapsed = Math.round(performance.now() - started);
      if (!response.ok) {
        throw new Error(body.error ?? `Request failed (${response.status})`);
      }
      const analysis = body as AnalysisResult;
      setResults((prev) => ({
        ...prev,
        [student.rowIndex]: {
          decision: analysis.decision,
          evidence: analysis.evidence,
          summary: summarizeVerdict(analysis),
          elapsed,
        },
      }));
    } catch (caught) {
      const elapsed = Math.round(performance.now() - started);
      setResults((prev) => ({
        ...prev,
        [student.rowIndex]: {
          elapsed,
          error: caught instanceof Error ? caught.message : "Failed",
        },
      }));
    }
  }

  async function runBulkCheck() {
    if (students.length === 0) return;
    setTourStep(null);
    setRunning(true);
    setResults({});
    setDecisionFilter("all");

    const CONCURRENCY = 4;
    for (let i = 0; i < students.length; i += CONCURRENCY) {
      const batch = students.slice(i, i + CONCURRENCY);
      await Promise.all(batch.map((student) => verifySingleStudent(student)));
    }

    setRunning(false);
  }

  const completedCount = Object.keys(results).length;
  const eligibleCount = Object.values(results).filter((r) => r.decision === "eligible").length;
  const ineligibleCount = Object.values(results).filter((r) => r.decision === "ineligible").length;
  const insufficientCount = Object.values(results).filter(
    (r) => r.decision === "insufficient_info",
  ).length;
  const progressPct =
    students.length > 0 ? Math.round((completedCount / students.length) * 100) : 0;

  const visibleStudents = useMemo(() => {
    if (decisionFilter === "all") return students;
    return students.filter((s) => results[s.rowIndex]?.decision === decisionFilter);
  }, [students, results, decisionFilter]);

  return (
    <div className="space-y-6">
      {/* Split Hero Card */}
      <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="grid md:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.4fr)]">
          <div className="flex flex-col justify-between rounded-t-2xl bg-[#04786c] p-7 text-white md:rounded-l-2xl md:rounded-tr-none">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10">
                <FileSpreadsheet size={19} />
              </div>
              <h2 className="mt-6 text-3xl font-bold tracking-tight">Check Many Students</h2>
            </div>

            <div className="mt-8 flex flex-wrap gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => void runBulkCheck()}
                  disabled={running || students.length === 0}
                  className={`inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#04786c] shadow-sm transition hover:bg-zinc-100 disabled:cursor-wait disabled:opacity-70 ${
                    tourStep === 3 ? "ring-4 ring-white/50" : ""
                  }`}
                >
                  {running ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      Checking {completedCount}/{students.length}…
                    </>
                  ) : (
                    <>
                      <Play size={12} className="fill-current" />
                      Check {students.length} Students
                    </>
                  )}
                </button>
                {tourStep === 3 && (
                  <TourPopup
                    step={3}
                    title={`Check all ${students.length} students`}
                    body="Click here to run the rules against your uploaded Excel sheet."
                    align="left"
                    onClose={() => setTourStep(null)}
                  />
                )}
              </div>

              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={exportResultsExcel}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  <Download size={13} />
                  Export .xlsx
                </button>
              )}
            </div>
          </div>

          <div className="p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="flex items-baseline gap-1.5">
                <span className="text-5xl font-extrabold tracking-tight text-zinc-950 tabular-nums">
                  {completedCount > 0 ? eligibleCount : students.length}
                </span>
                <span className="text-lg font-semibold text-zinc-400">
                  {completedCount > 0 ? `/ ${students.length} eligible` : "students loaded"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <label
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#04786c]/30 bg-[#04786c]/10 px-3 py-1.5 text-xs font-semibold text-[#04786c] transition hover:bg-[#04786c]/15 ${
                      tourStep === 2 ? "ring-4 ring-[#04786c]/30" : ""
                    }`}
                  >
                    <Upload size={13} />
                    Upload Excel (.xlsx / .csv)
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv,.tsv"
                      onChange={handleWorkbookUpload}
                      className="sr-only"
                    />
                  </label>
                  {tourStep === 2 && (
                    <TourPopup
                      step={2}
                      title="Upload the downloaded Excel"
                      body="Select the sample-50-students.xlsx file you just downloaded."
                      align="left"
                      onClose={() => setTourStep(null)}
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setPasteMode((v) => !v)}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
                >
                  {pasteMode ? "Cancel Paste" : "Paste Cells"}
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={downloadSampleExcel}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      tourStep === 1
                        ? "border-[#04786c] bg-[#04786c]/10 font-semibold text-[#04786c] ring-4 ring-[#04786c]/30"
                        : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
                    }`}
                  >
                    <Download size={13} />
                    Sample 50 .xlsx
                  </button>
                  {tourStep === 1 && (
                    <TourPopup
                      step={1}
                      title="Download Sample 50 Students"
                      body="Click here first to download sample-50-students.xlsx."
                      align="right"
                      onClose={() => setTourStep(null)}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <SignalMeter value={completedCount > 0 ? progressPct : 0} tone="teal" />
            </div>

            {pasteMode && (
              <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste rows copied directly from Excel or Google Sheets..."
                  rows={4}
                  className="w-full rounded-lg border border-zinc-200 bg-white p-2.5 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c]"
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={applyPastedSheet}
                    className="rounded-lg bg-[#04786c] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Load Pasted Rows
                  </button>
                </div>
              </div>
            )}

            {/* Multi-Rule Builder */}
            <div className="mt-6 border-t border-zinc-200 pt-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Attached Hiring Rules ({rules.length})
                </span>
                <button
                  type="button"
                  onClick={addRule}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100"
                >
                  <Plus size={12} />
                  Add Rule
                </button>
              </div>

              <div className="space-y-2">
                {rules.map((rule) => (
                  <div
                    key={rule.id}
                    className="grid grid-cols-[minmax(0,1fr)_90px_minmax(0,1.2fr)_28px] items-center gap-2"
                  >
                    <input
                      type="text"
                      value={rule.criterion}
                      onChange={(e) => updateRule(rule.id, { criterion: e.target.value })}
                      placeholder="criterion (e.g. cgpa)"
                      aria-label="Rule criterion"
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c] focus:bg-white"
                    />
                    <select
                      value={rule.operator}
                      onChange={(e) =>
                        updateRule(rule.id, { operator: e.target.value as Operator })
                      }
                      aria-label="Rule operator"
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c]"
                    >
                      <option value=">=">&gt;=</option>
                      <option value=">">&gt;</option>
                      <option value="<=">&lt;=</option>
                      <option value="<">&lt;</option>
                      <option value="==">==</option>
                      <option value="!=">!=</option>
                      <option value="in">in</option>
                      <option value="not_in">not_in</option>
                    </select>
                    <input
                      type="text"
                      value={rule.threshold}
                      onChange={(e) => updateRule(rule.id, { threshold: e.target.value })}
                      placeholder="value (e.g. 7.0 or CSE, IT)"
                      aria-label="Rule threshold"
                      className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-[#04786c] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeRule(rule.id)}
                      title="Remove rule"
                      className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={extraPolicy}
                onChange={(e) => setExtraPolicy(e.target.value)}
                placeholder="Optional extra policy notes..."
                aria-label="Extra policy notes"
                className="mt-2.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-800 placeholder:text-zinc-400 outline-none focus:border-[#04786c] focus:bg-white"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Results Table */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-zinc-800">
              Student Batch
            </span>
            <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] text-zinc-600">
              {fileName} · {visibleStudents.length} rows
            </span>
          </div>

          {completedCount > 0 && (
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(
                [
                  ["all", `All (${students.length})`],
                  ["eligible", `Eligible (${eligibleCount})`],
                  ["ineligible", `Ineligible (${ineligibleCount})`],
                  ["insufficient_info", `Insufficient (${insufficientCount})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDecisionFilter(key)}
                  className={`rounded-full border px-2.5 py-0.5 font-medium transition ${
                    decisionFilter === key
                      ? "border-[#04786c] bg-[#04786c] text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="bulk-table-caption"
          className="overflow-x-auto outline-none"
        >
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <caption id="bulk-table-caption" className="sr-only">
              Mass student eligibility screening results
            </caption>
            <thead>
              <tr className="border-b border-zinc-200 text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="pb-3 pr-3 font-semibold">Student</th>
                <th className="pb-3 pr-3 font-semibold">Submitted Info</th>
                <th className="pb-3 pr-3 font-semibold">Decision</th>
                <th className="pb-3 pr-3 font-semibold">Summary</th>
                <th className="pb-3 pr-3 font-semibold">Evidence</th>
                <th className="pb-3 text-right font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {visibleStudents.map((student) => {
                const res = results[student.rowIndex];
                const summary = Object.entries(student.fields)
                  .filter(
                    ([k]) =>
                      !["student_id", "id", "roll", "roll_no", "name", "student_name"].includes(
                        k.toLocaleLowerCase().replace(/\s+/g, "_"),
                      ),
                  )
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" · ");

                return (
                  <tr key={student.rowIndex} className="hover:bg-zinc-50/80">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-zinc-900">{student.name}</div>
                      <div className="font-mono text-[10px] text-zinc-400">
                        {student.studentId}
                      </div>
                    </td>
                    <td className="max-w-xs truncate py-3 pr-3 text-zinc-600" title={summary}>
                      {summary || "—"}
                    </td>
                    <td className="py-3 pr-3">
                      {res?.decision ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                          {res.decision === "eligible" ? (
                            <>
                              <Check size={14} className="text-[#04786c]" strokeWidth={2.5} />
                              <span className="text-[#04786c]">eligible</span>
                            </>
                          ) : res.decision === "ineligible" ? (
                            <>
                              <X size={14} className="text-rose-600" strokeWidth={2.5} />
                              <span className="text-rose-600">ineligible</span>
                            </>
                          ) : (
                            <>
                              <HelpCircle size={14} className="text-amber-500" />
                              <span className="text-amber-600">insufficient_info</span>
                            </>
                          )}
                        </span>
                      ) : res?.error ? (
                        <span className="text-rose-600">{res.error}</span>
                      ) : (
                        <span className="text-zinc-300">—</span>
                      )}
                    </td>
                    <td className="max-w-xs py-3 pr-3 text-xs text-zinc-600">
                      {res?.summary ? (
                        <span
                          className={
                            res.decision === "ineligible"
                              ? "text-rose-700"
                              : res.decision === "insufficient_info"
                                ? "text-amber-700"
                                : "text-zinc-600"
                          }
                        >
                          {res.summary}
                        </span>
                      ) : (
                        <span className="text-zinc-300">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] text-zinc-600">
                      {res?.evidence ? res.evidence.join(", ") : "—"}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-zinc-500">
                      {res?.elapsed ? `${res.elapsed} ms` : "—"}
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

function TourPopup({
  step,
  title,
  body,
  align,
  onClose,
}: {
  step: 1 | 2 | 3;
  title: string;
  body: string;
  align: "left" | "right";
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-label={`Quick guide step ${step} of 3`}
      className={`absolute top-full z-30 mt-3 w-64 rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 text-white shadow-xl ${
        align === "right" ? "right-0" : "left-0"
      }`}
    >
      <div
        className={`absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-zinc-800 bg-zinc-950 ${
          align === "right" ? "right-5" : "left-5"
        }`}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-[#04786c] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
          Step {step} / 3
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close guide"
          className="rounded p-0.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
          <X size={13} />
        </button>
      </div>
      <div className="mt-2 text-xs font-bold text-white">{title}</div>
      <p className="mt-1 text-[11px] leading-relaxed text-zinc-300">{body}</p>
    </div>
  );
}
