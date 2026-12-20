import { describe, expect, it } from "vitest";
import { demoCases } from "./cases";
import { resolveContextWar } from "./resolver";
import { validateEvidence } from "./validator";

describe("VerdictGraph resolver adversarial cases", () => {
  it("uses Nexa's final policy instead of its draft", () => {
    const result = resolveContextWar(demoCases[0].input, demoCases[0].extraction);
    expect(result.decision).toBe("eligible");
    expect(result.evidence).toEqual(["nexa-final", "nexa-record"]);
    expect(result.trace.audit.map((item) => item.doc_id)).not.toContain("nexa-record");
    expect(result.trace.audit.find((item) => item.doc_id === "nexa-draft")?.category)
      .toBe("Superseded Draft");
  });

  it("short-circuits on a verified disqualifier with minimum proof", () => {
    const result = resolveContextWar(demoCases[1].input, demoCases[1].extraction);
    expect(result.decision).toBe("ineligible");
    expect(result.evidence).toEqual(["rapid-policy", "rapid-record"]);
  });

  it("ignores an unofficial WhatsApp rumor", () => {
    const result = resolveContextWar(demoCases[2].input, demoCases[2].extraction);
    expect(result.decision).toBe("eligible");
    expect(result.evidence).toEqual(["orbit-policy", "orbit-record"]);
    expect(result.trace.audit.find((item) => item.doc_id === "orbit-whatsapp")?.category)
      .toBe("Unofficial Noise");
  });

  it("applies an official correction that supersedes the earlier record", () => {
    const result = resolveContextWar(demoCases[3].input, demoCases[3].extraction);
    expect(result.decision).toBe("eligible");
    expect(result.evidence).toEqual(["atlas-policy", "atlas-correction"]);
  });

  it("returns insufficient information for equal-authority conflicting facts", () => {
    const result = resolveContextWar(demoCases[4].input, demoCases[4].extraction);
    expect(result.decision).toBe("insufficient_info");
    expect(result.evidence).toEqual([
      "vertex-policy",
      "vertex-transcript-a",
      "vertex-transcript-b",
    ]);
    expect(result.trace.criteria[0].status).toBe("CONFLICT");
  });

  it("returns insufficient information when a required fact is missing", () => {
    const result = resolveContextWar(demoCases[5].input, demoCases[5].extraction);
    expect(result.decision).toBe("insufficient_info");
    expect(result.evidence).toEqual(["lumen-policy"]);
  });

  it("keeps the failed criterion's policy and drops unrelated active policies", () => {
    const input = {
      case_id: "split-policy",
      question: "Is the student eligible?",
      documents: [
        { id: "cgpa-policy", content: "CGPA at least 7.0." },
        { id: "backlog-policy", content: "No active backlogs." },
        { id: "cgpa-record", content: "CGPA 8.0." },
        { id: "backlog-record", content: "One active backlog." },
      ],
    };
    const extraction = {
      requirements: [
        { criterion: "cgpa", operator: ">=" as const, threshold: 7, doc_id: "cgpa-policy", authority: "final_policy" as const, date: "2026-01-01" },
        { criterion: "active_backlogs", operator: "==" as const, threshold: 0, doc_id: "backlog-policy", authority: "final_policy" as const, date: "2026-01-01" },
      ],
      student_facts: [
        { criterion: "cgpa", value: 8, doc_id: "cgpa-record", authority: "official_record" as const, date: "2026-01-02" },
        { criterion: "active_backlogs", value: 1, doc_id: "backlog-record", authority: "official_record" as const, date: "2026-01-02" },
      ],
    };
    const result = resolveContextWar(input, extraction);
    expect(result.decision).toBe("ineligible");
    expect(result.evidence).toEqual(["backlog-policy", "backlog-record"]);
  });

  it("deduplicates evidence and removes IDs absent from the request", () => {
    const requirement = {
      criterion: "cgpa",
      operator: ">=" as const,
      threshold: 7,
      doc_id: "policy",
      authority: "final_policy" as const,
      date: "2026-01-01",
    };
    const evidence = validateEvidence(
      ["policy", "policy", "unknown"],
      [{ id: "policy", content: "CGPA at least 7." }],
      "insufficient_info",
      [requirement],
      [],
    );
    expect(evidence).toEqual(["policy"]);
  });

  it("solves the 30-record packet with minimal citations (<= 5)", () => {
    const thirtyCase = demoCases.find((item) => item.input.case_id === "nexa-30-record-war")!;
    expect(thirtyCase.input.documents).toHaveLength(30);
    const result = resolveContextWar(thirtyCase.input, thirtyCase.extraction);
    expect(result.decision).toBe("eligible");
    expect(result.evidence).toEqual(["D1", "D3", "D5", "D6"]);
    expect(result.evidence.length).toBeLessThanOrEqual(5);
  });

  it("reverses the verdict when a single fact changes", () => {
    const reversalCase = demoCases.find((item) => item.input.case_id === "single-fact-reversal")!;
    const failResult = resolveContextWar(reversalCase.input, reversalCase.extraction);
    expect(failResult.decision).toBe("ineligible");
    expect(failResult.evidence).toEqual(["zenith-policy", "zenith-branch"]);

    const flippedExtraction = {
      ...reversalCase.extraction,
      student_facts: reversalCase.extraction.student_facts.map((fact) =>
        fact.doc_id === "zenith-branch" ? { ...fact, value: "CSE" } : fact,
      ),
    };
    const passResult = resolveContextWar(reversalCase.input, flippedExtraction);
    expect(passResult.decision).toBe("eligible");
    expect(passResult.evidence).toEqual([
      "zenith-policy",
      "zenith-cgpa",
      "zenith-backlogs",
      "zenith-branch",
    ]);
  });

  it("does not allow unofficial_message alone to satisfy a requirement", () => {
    const result = resolveContextWar(
      {
        case_id: "unofficial-only",
        question: "Is the student eligible?",
        documents: [
          { id: "P1", content: "CGPA at least 7.0." },
          { id: "M1", content: "WhatsApp: student has 8.5 CGPA." },
        ],
      },
      {
        requirements: [
          { criterion: "cgpa", operator: ">=", threshold: 7, doc_id: "P1", authority: "final_policy", date: "2026-01-01" },
        ],
        student_facts: [
          { criterion: "cgpa", value: 8.5, doc_id: "M1", authority: "unofficial_message", date: "2026-01-02" },
        ],
      },
    );
    expect(result.decision).toBe("insufficient_info");
    expect(result.evidence).toEqual(["P1"]);
  });

  it("flags equal-authority final policy conflicts as insufficient_info", () => {
    const result = resolveContextWar(
      {
        case_id: "policy-conflict",
        question: "Is the student eligible?",
        documents: [
          { id: "P1", content: "Final Policy A: CGPA >= 7.0." },
          { id: "P2", content: "Final Policy B: CGPA >= 7.5." },
          { id: "S1", content: "Transcript: CGPA 7.2." },
        ],
      },
      {
        requirements: [
          { criterion: "cgpa", operator: ">=", threshold: 7.0, doc_id: "P1", authority: "final_policy", date: "2026-02-01" },
          { criterion: "cgpa", operator: ">=", threshold: 7.5, doc_id: "P2", authority: "final_policy", date: "2026-02-01" },
        ],
        student_facts: [
          { criterion: "cgpa", value: 7.2, doc_id: "S1", authority: "official_record", date: "2026-02-02" },
        ],
      },
    );
    expect(result.decision).toBe("insufficient_info");
    expect(result.evidence).toEqual(["P1", "P2"]);
  });

  it("treats case-insensitive string facts as consistent rather than conflicting", () => {
    const result = resolveContextWar(
      {
        case_id: "case-insensitive-branch",
        question: "Is the student eligible?",
        documents: [
          { id: "P1", content: "Branch in CSE, IT." },
          { id: "S1", content: "Branch: CSE" },
          { id: "S2", content: "Branch: cse" },
        ],
      },
      {
        requirements: [
          { criterion: "branch", operator: "in", threshold: ["CSE", "IT"], doc_id: "P1", authority: "final_policy", date: "2026-02-01" },
        ],
        student_facts: [
          { criterion: "branch", value: "CSE", doc_id: "S1", authority: "official_record", date: "2026-02-02" },
          { criterion: "branch", value: "cse", doc_id: "S2", authority: "official_record", date: "2026-02-02" },
        ],
      },
    );
    expect(result.decision).toBe("eligible");
    expect(result.evidence).toEqual(["P1", "S1"]);
  });

  it("ignores other students' records and verifies the target student", () => {
    const otherStudentCase = demoCases.find((item) => item.input.case_id === "other-student-distractor")!;
    const result = resolveContextWar(otherStudentCase.input, otherStudentCase.extraction);
    expect(result.decision).toBe("eligible");
    expect(result.evidence).toEqual(["cp-policy", "cp-maya-cgpa", "cp-maya-backlogs"]);
  });

  it("uses the newer final policy when an updated final policy is published", () => {
    const updatedPolicyCase = demoCases.find((item) => item.input.case_id === "newer-final-policy-update")!;
    const result = resolveContextWar(updatedPolicyCase.input, updatedPolicyCase.extraction);
    expect(result.decision).toBe("eligible");
    expect(result.evidence).toEqual(["fe-policy-feb", "fe-record"]);
  });
});
