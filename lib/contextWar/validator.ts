import type {
  ContextWarRequest,
  Decision,
  Requirement,
  StudentFact,
} from "./types";
import {
  compareValues,
  selectAuthoritativeFacts,
  selectAuthoritativeRequirements,
  valuesEqual,
} from "./resolver";

function provesDecision(
  ids: Set<string>,
  decision: Decision,
  requirements: Requirement[],
  facts: StudentFact[],
): boolean {
  const activeByCriterion = selectAuthoritativeRequirements(requirements);
  if (activeByCriterion.size === 0) {
    return decision === "insufficient_info";
  }

  const factsByCriterion = new Map<string, StudentFact[]>();
  for (const fact of facts) {
    const rows = factsByCriterion.get(fact.criterion) ?? [];
    rows.push(fact);
    factsByCriterion.set(fact.criterion, rows);
  }

  const criterionStates = [...activeByCriterion.entries()].map(([criterion, activeRequirements]) => {
    const hasPolicy = activeRequirements.every((item) => ids.has(item.doc_id));
    const firstPolicy = activeRequirements[0];
    const hasPolicyConflict = activeRequirements.some(
      (item) => item.operator !== firstPolicy.operator || !valuesEqual(item.threshold, firstPolicy.threshold),
    );
    if (hasPolicyConflict) {
      return {
        hasPolicy,
        status: "CONFLICT" as const,
        values: [] as (string | number | boolean)[],
        facts: [] as StudentFact[],
        isPolicyConflict: true,
      };
    }

    const selected = selectAuthoritativeFacts(factsByCriterion.get(criterion) ?? []);
    if (selected.length === 0) {
      return {
        hasPolicy,
        status: "MISSING" as const,
        values: [] as (string | number | boolean)[],
        facts: [] as StudentFact[],
        isPolicyConflict: false,
      };
    }

    if (selected.some((record) => !valuesEqual(record.value, selected[0].value))) {
      return {
        hasPolicy,
        status: "CONFLICT" as const,
        values: [...new Set(selected.map((record) => String(record.value).trim().toLocaleLowerCase()))],
        facts: selected,
        isPolicyConflict: false,
      };
    }

    const passed = activeRequirements.every((requirement) =>
      compareValues(selected[0].value, requirement.operator, requirement.threshold),
    );
    return {
      hasPolicy,
      status: passed ? ("SATISFIED" as const) : ("FAILED" as const),
      values: [selected[0].value],
      facts: selected,
      isPolicyConflict: false,
    };
  });

  if (decision === "eligible") {
    return criterionStates.every((item) =>
      item.hasPolicy
      && item.status === "SATISFIED"
      && item.facts.some((fact) => ids.has(fact.doc_id)),
    );
  }

  if (decision === "ineligible") {
    return criterionStates.some((item) =>
      item.hasPolicy
      && item.status === "FAILED"
      && item.facts.some((fact) => ids.has(fact.doc_id)),
    );
  }

  return criterionStates.some((item) => {
    if (!item.hasPolicy) return false;
    if (item.status === "MISSING") return true;
    if (item.status !== "CONFLICT") return false;
    if (item.isPolicyConflict) return true;
    const citedValues = new Set(
      item.facts
        .filter((fact) => ids.has(fact.doc_id))
        .map((fact) => String(fact.value).trim().toLocaleLowerCase()),
    );
    return item.values.every((value) => citedValues.has(String(value)));
  });
}

export function validateEvidence(
  proposed: string[],
  documents: ContextWarRequest["documents"],
  decision: Decision,
  requirements: Requirement[],
  facts: StudentFact[],
  fallbackIds: string[] = [],
): string[] {
  const validIds = new Set(documents.map((document) => document.id));
  const result = [...new Set(proposed)].filter((id) => validIds.has(id)).slice(0, 5);

  for (let index = result.length - 1; index >= 0; index -= 1) {
    const candidate = result.filter((_, current) => current !== index);
    if (candidate.length > 0 && provesDecision(new Set(candidate), decision, requirements, facts)) {
      result.splice(index, 1);
    }
  }

  if (result.length === 0) {
    const fallback = fallbackIds.find((id) => validIds.has(id))
      ?? documents.find((document) => document.id)?.id;
    if (fallback) result.push(fallback);
  }
  return result;
}
