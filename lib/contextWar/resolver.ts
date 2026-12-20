import type {
  AnalysisResult,
  AuditEntry,
  Authority,
  ContextWarRequest,
  CriterionResolution,
  Extraction,
  FactAuthority,
  Operator,
  PolicyAuthority,
  Requirement,
  StudentFact,
  ThresholdValue,
} from "./types";
import { validateEvidence } from "./validator";

export const policyRank: Record<PolicyAuthority, number> = {
  informal_note: 0,
  draft_policy: 1,
  final_policy: 2,
};

export const factRank: Record<FactAuthority, number> = {
  unofficial_message: 0,
  official_record: 1,
  official_correction: 2,
};

function normalizeThresholdList(value: ThresholdValue): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim().toLocaleLowerCase()).filter(Boolean);
  }
  return String(value)
    .split(/[,|/]/)
    .map((item) => item.trim().toLocaleLowerCase())
    .filter(Boolean);
}

export function compareValues(
  left: string | number | boolean,
  operator: Operator,
  right: ThresholdValue,
): boolean {
  if (operator === "in" || operator === "not_in") {
    const allowed = normalizeThresholdList(right);
    const candidate = String(left).trim().toLocaleLowerCase();
    const matched = allowed.includes(candidate);
    return operator === "in" ? matched : !matched;
  }

  if (typeof left === "number" && typeof right === "number") {
    switch (operator) {
      case ">=": return left >= right;
      case ">": return left > right;
      case "<=": return left <= right;
      case "<": return left < right;
      case "==": return left === right;
      case "!=": return left !== right;
    }
  }

  const a = String(left).trim().toLocaleLowerCase();
  const b = String(right).trim().toLocaleLowerCase();
  switch (operator) {
    case "==": return a === b;
    case "!=": return a !== b;
    case ">=": return a >= b;
    case ">": return a > b;
    case "<=": return a <= b;
    case "<": return a < b;
  }
}

export function valuesEqual(left: ThresholdValue, right: ThresholdValue): boolean {
  if (typeof left === "number" && typeof right === "number") {
    return left === right;
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    const a = normalizeThresholdList(left).sort();
    const b = normalizeThresholdList(right).sort();
    return a.length === b.length && a.every((val, idx) => val === b[idx]);
  }
  return String(left).trim().toLocaleLowerCase() === String(right).trim().toLocaleLowerCase();
}

function latest<T extends { date: string }>(records: T[]): T[] {
  if (records.length < 2) return records;
  const latestDate = records.reduce(
    (max, record) => (record.date > max ? record.date : max),
    records[0].date,
  );
  return records.filter((record) => record.date === latestDate);
}

export function selectAuthoritativeFacts(facts: StudentFact[]): StudentFact[] {
  const official = facts.filter((fact) => factRank[fact.authority] >= factRank.official_record);
  if (official.length < 2) return official;

  const highest = Math.max(...official.map((fact) => factRank[fact.authority]));
  const highestAuthorityFacts = official.filter((fact) => factRank[fact.authority] === highest);
  const highestAuthorityIds = new Set(highestAuthorityFacts.map((fact) => fact.doc_id));
  const superseded = new Set(
    highestAuthorityFacts
      .flatMap((fact) => fact.explicitly_supersedes ?? [])
      .filter((id) => highestAuthorityIds.has(id)),
  );
  const unsuperseded = highestAuthorityFacts.filter((fact) => !superseded.has(fact.doc_id));
  return latest(unsuperseded.length > 0 ? unsuperseded : highestAuthorityFacts);
}

export function selectAuthoritativeRequirements(requirements: Requirement[]): Map<string, Requirement[]> {
  const byCriterion = new Map<string, Requirement[]>();
  for (const requirement of requirements) {
    if (policyRank[requirement.authority] < policyRank.final_policy) continue;
    const records = byCriterion.get(requirement.criterion) ?? [];
    records.push(requirement);
    byCriterion.set(requirement.criterion, records);
  }

  const activeByCriterion = new Map<string, Requirement[]>();
  for (const [criterion, records] of byCriterion.entries()) {
    const ids = new Set(records.map((record) => record.doc_id));
    const superseded = new Set(
      records
        .flatMap((record) => record.explicitly_supersedes ?? [])
        .filter((id) => ids.has(id)),
    );
    const unsuperseded = records.filter((record) => !superseded.has(record.doc_id));
    activeByCriterion.set(criterion, latest(unsuperseded.length > 0 ? unsuperseded : records));
  }
  return activeByCriterion;
}

export function resolveContextWar(
  input: ContextWarRequest,
  extraction: Extraction,
): AnalysisResult {
  const documentIds = new Set(input.documents.map((document) => document.id));
  const validRequirements = extraction.requirements.filter((record) => documentIds.has(record.doc_id));
  const activeByCriterion = selectAuthoritativeRequirements(validRequirements);
  const requirements = [...activeByCriterion.values()].flat();
  const facts = extraction.student_facts.filter((record) => documentIds.has(record.doc_id));

  const byCriterion = new Map<string, StudentFact[]>();
  for (const fact of facts) {
    const records = byCriterion.get(fact.criterion) ?? [];
    records.push(fact);
    byCriterion.set(fact.criterion, records);
  }

  const criteria: CriterionResolution[] = [...activeByCriterion.entries()].map(([criterion, policyRecords]) => {
    const firstPolicy = policyRecords[0];
    const hasPolicyConflict = policyRecords.some(
      (record) =>
        record.operator !== firstPolicy.operator || !valuesEqual(record.threshold, firstPolicy.threshold),
    );
    if (hasPolicyConflict) {
      return {
        criterion,
        status: "CONFLICT",
        requirement: firstPolicy,
        facts: [],
        reason: `Equal-authority final policies disagree on ${criterion}.`,
      };
    }

    const selectedFacts = selectAuthoritativeFacts(byCriterion.get(criterion) ?? []);
    if (selectedFacts.length === 0) {
      return {
        criterion,
        status: "MISSING",
        requirement: firstPolicy,
        facts: [],
        reason: `No verified official student fact for ${criterion}.`,
      };
    }
    if (selectedFacts.some((fact) => !valuesEqual(fact.value, selectedFacts[0].value))) {
      return {
        criterion,
        status: "CONFLICT",
        requirement: firstPolicy,
        facts: selectedFacts,
        reason: `Equal-authority records disagree on ${criterion}.`,
      };
    }
    const passed = compareValues(
      selectedFacts[0].value,
      firstPolicy.operator,
      firstPolicy.threshold,
    );
    return {
      criterion,
      status: passed ? "SATISFIED" : "FAILED",
      requirement: firstPolicy,
      facts: selectedFacts,
      reason: passed
        ? `${criterion} meets the active requirement.`
        : `${criterion} does not meet the active requirement.`,
    };
  });

  const failed = criteria.find((criterion) => criterion.status === "FAILED");
  const unresolved = criteria.find((criterion) =>
    criterion.status === "MISSING" || criterion.status === "CONFLICT",
  );
  const decision = failed
    ? "ineligible"
    : unresolved || criteria.length === 0
      ? "insufficient_info"
      : "eligible";

  const activePolicyIds = [...new Set(requirements.map((requirement) => requirement.doc_id))];
  const candidateEvidence = failed
    ? [
        ...(activeByCriterion.get(failed.criterion)?.map((req) => req.doc_id) ?? []),
        ...failed.facts.map((fact) => fact.doc_id),
      ]
    : unresolved
      ? [
          ...(activeByCriterion.get(unresolved.criterion)?.map((req) => req.doc_id) ?? []),
          ...unresolved.facts.map((fact) => fact.doc_id),
        ]
      : [
          ...activePolicyIds,
          ...criteria.flatMap((criterion) => criterion.facts.map((fact) => fact.doc_id)),
        ];

  const evidence = validateEvidence(
    candidateEvidence,
    input.documents,
    decision,
    validRequirements,
    facts,
    activePolicyIds,
  );
  const audit = createAudit(input, extraction, evidence, activePolicyIds, criteria);
  return {
    decision,
    evidence,
    trace: {
      criteria,
      audit,
      active_policy_ids: activePolicyIds,
      dropped_document_count: Math.max(0, input.documents.length - evidence.length),
    },
  };
}

function createAudit(
  input: ContextWarRequest,
  extraction: Extraction,
  evidenceIds: string[],
  activePolicyIds: string[],
  criteria: CriterionResolution[],
): AuditEntry[] {
  const active = new Set(activePolicyIds);
  const cited = new Set(evidenceIds);
  const requirementById = new Map(
    extraction.requirements.map((record) => [record.doc_id, record]),
  );
  const factById = new Map(extraction.student_facts.map((record) => [record.doc_id, record]));
  const conflictedIds = new Set(
    criteria
      .filter((item) => item.status === "CONFLICT")
      .flatMap((item) => item.facts.map((fact) => fact.doc_id)),
  );

  return input.documents.flatMap((document): AuditEntry[] => {
    const requirement = requirementById.get(document.id);
    const fact = factById.get(document.id);
    if (cited.has(document.id)) return [];
    const authority: Authority | undefined = requirement?.authority ?? fact?.authority;

    if (conflictedIds.has(document.id)) {
      return [{
        doc_id: document.id,
        title: document.title ?? document.id,
        category: "Conflicting",
        reason: `Equal-authority ${fact?.authority ?? "records"} disagree on ${fact?.criterion ?? "a criterion"}.`,
        authority,
        criterion: fact?.criterion,
      }];
    }
    if (fact?.authority === "unofficial_message" || requirement?.authority === "informal_note") {
      return [{
        doc_id: document.id,
        title: document.title ?? document.id,
        category: "Unofficial Noise",
        reason: "Lower-authority note cannot establish an eligibility fact or active policy.",
        authority,
        criterion: fact?.criterion ?? requirement?.criterion,
      }];
    }
    if (requirement && !active.has(document.id)) {
      return [{
        doc_id: document.id,
        title: document.title ?? document.id,
        category: "Superseded Draft",
        reason: "A higher-authority or later policy record governs this criterion.",
        authority,
        criterion: requirement.criterion,
      }];
    }
    if (fact && !criteria.some((item) => item.facts.some((record) => record.doc_id === document.id))) {
      return [{
        doc_id: document.id,
        title: document.title ?? document.id,
        category: "Irrelevant",
        reason: `Fact for ${fact.criterion} is superseded or not needed for this decision.`,
        authority,
        criterion: fact.criterion,
      }];
    }
    return [{
      doc_id: document.id,
      title: document.title ?? document.id,
      category: "Irrelevant",
      reason: "No active requirement or verified fact from this document affects the verdict.",
      authority,
      criterion: fact?.criterion ?? requirement?.criterion,
    }];
  });
}
