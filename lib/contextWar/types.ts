export type Decision = "eligible" | "ineligible" | "insufficient_info";
export type PolicyAuthority = "final_policy" | "draft_policy" | "informal_note";
export type FactAuthority =
  | "official_correction"
  | "official_record"
  | "unofficial_message";
export type Authority = PolicyAuthority | FactAuthority;
export type Criterion = string;
export type Operator = ">=" | ">" | "<=" | "<" | "==" | "!=" | "in" | "not_in";
export type ThresholdValue = string | number | boolean | string[];
export type AuditCategory =
  | "Superseded Draft"
  | "Unofficial Noise"
  | "Irrelevant"
  | "Conflicting";

export interface DocumentInput {
  id: string;
  title?: string;
  content: string;
  type?: string;
  date?: string;
}

export interface ContextWarRequest {
  case_id: string;
  question: string;
  documents: DocumentInput[];
}

export interface Requirement {
  criterion: Criterion;
  operator: Operator;
  threshold: ThresholdValue;
  doc_id: string;
  authority: PolicyAuthority;
  date: string;
  explicitly_supersedes?: string[];
}

export interface StudentFact {
  criterion: Criterion;
  value: string | number | boolean;
  doc_id: string;
  authority: FactAuthority;
  date: string;
  explicitly_supersedes?: string[];
}

export interface Extraction {
  requirements: Requirement[];
  student_facts: StudentFact[];
}

export interface CriterionResolution {
  criterion: Criterion;
  status: "SATISFIED" | "FAILED" | "MISSING" | "CONFLICT";
  requirement?: Requirement;
  facts: StudentFact[];
  reason: string;
}

export interface EvidenceResult {
  decision: Decision;
  evidence: string[];
}

export interface AuditEntry {
  doc_id: string;
  title: string;
  category: AuditCategory;
  reason: string;
  authority?: Authority;
  criterion?: Criterion;
}

export interface AnalysisResult extends EvidenceResult {
  trace: {
    criteria: CriterionResolution[];
    audit: AuditEntry[];
    active_policy_ids: string[];
    dropped_document_count: number;
  };
}
