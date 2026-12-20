import { NextResponse } from "next/server";
import { extractContext } from "@/lib/contextWar/extractor";
import { parseContextWarRequest } from "@/lib/contextWar/request";
import { resolveContextWar } from "@/lib/contextWar/resolver";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  let input;
  try {
    input = parseContextWarRequest(await request.json());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON request body.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const extraction = await extractContext(input);
    const result = resolveContextWar(input, extraction);
    return NextResponse.json({ decision: result.decision, evidence: result.evidence });
  } catch (error) {
    console.error("VerdictGraph grading failed:", error);
    const message = error instanceof Error && error.message === "GEMINI_API_KEY is not configured."
      ? error.message
      : "Unable to analyze this case.";
    const status = message === "GEMINI_API_KEY is not configured." ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
