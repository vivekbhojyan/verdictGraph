import type { Decision } from "./types";

export interface CaseScoreBreakdown {
  decisionPoints: number;
  evidencePoints: number;
  totalPoints: number;
  matchingIds: number;
  submittedCount: number;
  expectedCount: number;
  exactMatch: boolean;
}

export function scoreEvidence(actual: string[], expected: string[]): {
  evidencePoints: number;
  matchingIds: number;
} {
  if (actual.length === 0 || actual.length > 5) {
    return { evidencePoints: 0, matchingIds: 0 };
  }
  if (new Set(actual).size !== actual.length) {
    return { evidencePoints: 0, matchingIds: 0 };
  }
  if (actual.length + expected.length === 0) {
    return { evidencePoints: 0, matchingIds: 0 };
  }
  const expectedSet = new Set(expected);
  const matchingIds = actual.filter((id) => expectedSet.has(id)).length;
  const evidencePoints = Math.round((120 * matchingIds) / (actual.length + expected.length));
  return { evidencePoints, matchingIds };
}

export function scoreCase(
  actual: { decision: Decision; evidence: string[] },
  expected: { decision: Decision; evidence: string[] },
): CaseScoreBreakdown {
  const decisionPoints = actual.decision === expected.decision ? 40 : 0;
  const { evidencePoints, matchingIds } = scoreEvidence(actual.evidence, expected.evidence);
  const exactMatch =
    actual.decision === expected.decision &&
    actual.evidence.length === expected.evidence.length &&
    matchingIds === expected.evidence.length;

  return {
    decisionPoints,
    evidencePoints,
    totalPoints: decisionPoints + evidencePoints,
    matchingIds,
    submittedCount: actual.evidence.length,
    expectedCount: expected.evidence.length,
    exactMatch,
  };
}
