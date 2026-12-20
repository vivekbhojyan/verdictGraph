import { z } from "zod";
import type { ContextWarRequest } from "./types";

const rawDocumentSchema = z.object({
  id: z.string().min(1),
  title: z.string().optional(),
  content: z.string().optional(),
  text: z.string().optional(),
  type: z.string().optional(),
  date: z.string().optional(),
}).refine((doc) => typeof doc.content === "string" || typeof doc.text === "string", {
  message: "Each document must include content.",
});

const requestSchema = z.object({
  case_id: z.string().min(1).optional(),
  caseId: z.string().min(1).optional(),
  question: z.string().min(1),
  documents: z.array(rawDocumentSchema).min(1),
}).refine((req) => typeof req.case_id === "string" || typeof req.caseId === "string", {
  message: "case_id is required.",
});

export function parseContextWarRequest(value: unknown): ContextWarRequest {
  const parsed = requestSchema.safeParse(value);
  if (!parsed.success) {
    throw new RequestValidationError(parsed.error.issues[0]?.message ?? "Invalid request body.");
  }
  const normalized: ContextWarRequest = {
    case_id: (parsed.data.case_id ?? parsed.data.caseId)!,
    question: parsed.data.question,
    documents: parsed.data.documents.map((document) => ({
      id: document.id,
      title: document.title,
      content: document.content ?? document.text ?? "",
      type: document.type,
      date: document.date,
    })),
  };
  const ids = normalized.documents.map((document) => document.id);
  if (new Set(ids).size !== ids.length) {
    throw new RequestValidationError("Document IDs must be unique.");
  }
  return normalized;
}

export class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}
