import { NextResponse } from "next/server";
import { getAlgorithmBySlug } from "../../../lib/registry";
import { SlidingWindowRateLimiter } from "../../../lib/rateLimit";
import {
  buildLocalTutorResponse,
  tryCloudLlmResponse,
} from "../../../lib/aiTutorEngine";
import type {
  TutorMode,
  TutorRequestPayload,
  TutorStepContext,
} from "../../../lib/aiTutorEngine";
import type { VariableScalar } from "../../../lib/types";

const MAX_BODY_BYTES = 8192;
const MAX_QUESTION_CHARS = 280;
const MAX_NARRATION_CHARS = 400;

export const aiTutorLimiter = new SlidingWindowRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
  maxTrackedKeys: 1000,
});

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null && !Array.isArray(val);
}

function isTutorMode(val: unknown): val is TutorMode {
  return (
    val === "explain" ||
    val === "counterfactual" ||
    val === "quiz" ||
    val === "generate-input"
  );
}

function sanitizeVariables(
  raw: unknown
): Readonly<Record<string, VariableScalar>> {
  if (!isRecord(raw)) return {};
  const clean: Record<string, VariableScalar> = {};
  const entries = Object.entries(raw).slice(0, 12);
  for (const [key, value] of entries) {
    const safeKey = key.slice(0, 24);
    if (
      typeof value === "number" &&
      Number.isFinite(value)
    ) {
      clean[safeKey] = value;
    } else if (typeof value === "boolean" || value === null) {
      clean[safeKey] = value;
    } else if (typeof value === "string") {
      clean[safeKey] = value.slice(0, 60);
    }
  }
  return clean;
}

function parseStepContext(raw: unknown): TutorStepContext | null {
  if (!isRecord(raw)) return null;
  const stepIndex =
    typeof raw.stepIndex === "number" && Number.isFinite(raw.stepIndex)
      ? Math.max(0, Math.trunc(raw.stepIndex))
      : 0;
  const totalSteps =
    typeof raw.totalSteps === "number" && Number.isFinite(raw.totalSteps)
      ? Math.max(1, Math.trunc(raw.totalSteps))
      : 1;
  const activeLine =
    typeof raw.activeLine === "number" && Number.isFinite(raw.activeLine)
      ? Math.max(1, Math.trunc(raw.activeLine))
      : 1;
  const narration =
    typeof raw.narration === "string"
      ? raw.narration.slice(0, MAX_NARRATION_CHARS)
      : "";
  const comparisons =
    typeof raw.comparisons === "number" && Number.isFinite(raw.comparisons)
      ? Math.max(0, Math.trunc(raw.comparisons))
      : 0;
  const writes =
    typeof raw.writes === "number" && Number.isFinite(raw.writes)
      ? Math.max(0, Math.trunc(raw.writes))
      : 0;
  const totalOperations =
    typeof raw.totalOperations === "number" &&
    Number.isFinite(raw.totalOperations)
      ? Math.max(0, Math.trunc(raw.totalOperations))
      : 0;

  return {
    stepIndex,
    totalSteps,
    activeLine,
    narration,
    comparisons,
    writes,
    totalOperations,
    variables: sanitizeVariables(raw.variables),
  };
}

function parseRequestPayload(
  raw: unknown
):
  | { readonly ok: true; readonly value: TutorRequestPayload }
  | { readonly ok: false; readonly error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: "Corpo JSON inválido." };
  }

  if (typeof raw.slug !== "string" || raw.slug.trim().length === 0 || raw.slug.length > 64) {
    return { ok: false, error: "Identificador de algoritmo inválido." };
  }

  const mode: TutorMode = isTutorMode(raw.mode) ? raw.mode : "explain";
  const rawQuestion = typeof raw.question === "string" ? raw.question.trim() : "";
  if (rawQuestion.length > MAX_QUESTION_CHARS) {
    return {
      ok: false,
      error: `A pergunta excede o limite de ${MAX_QUESTION_CHARS} caracteres.`,
    };
  }

  const stepContext = parseStepContext(raw.stepContext);
  if (!stepContext) {
    return { ok: false, error: "Contexto do passo ausente ou inválido." };
  }

  return {
    ok: true,
    value: {
      slug: raw.slug.trim(),
      mode,
      question: rawQuestion,
      stepContext,
    },
  };
}

function extractClientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp && firstIp.length <= 64) return firstIp;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) return realIp;
  return "anonymous-local";
}

export async function POST(req: Request): Promise<NextResponse> {
  const clientKey = extractClientKey(req);
  const limitDecision = aiTutorLimiter.check(clientKey);

  if (!limitDecision.allowed) {
    return NextResponse.json(
      {
        error:
          "Limite público de uso atingido para o Tutor de IA. Aguarde alguns segundos e tente novamente.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limitDecision.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  let bodyText = "";
  try {
    bodyText = await req.text();
  } catch {
    return NextResponse.json(
      { error: "Não foi possível ler a requisição." },
      { status: 400 }
    );
  }

  if (bodyText.length > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Payload acima do tamanho máximo permitido (8 KB)." },
      { status: 413 }
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(bodyText);
  } catch {
    return NextResponse.json(
      { error: "Formato JSON malformado." },
      { status: 400 }
    );
  }

  const parsed = parseRequestPayload(rawJson);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const mod = getAlgorithmBySlug(parsed.value.slug);
  if (!mod) {
    return NextResponse.json(
      { error: "Algoritmo não encontrado no catálogo." },
      { status: 404 }
    );
  }

  const cloudResult =
    parsed.value.mode === "explain" || payloadAllowsCloud(parsed.value.mode)
      ? await tryCloudLlmResponse(mod, parsed.value)
      : null;

  const finalPayload =
    cloudResult ?? buildLocalTutorResponse(mod, parsed.value);

  return NextResponse.json(finalPayload, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
      "X-RateLimit-Remaining": String(limitDecision.remaining),
    },
  });
}

function payloadAllowsCloud(mode: TutorMode): boolean {
  return mode === "explain" || mode === "counterfactual";
}
