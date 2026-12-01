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
const FORBIDDEN_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);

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
  const clean: Record<string, VariableScalar> = Object.create(null) as Record<
    string,
    VariableScalar
  >;
  const entries = Object.entries(raw).slice(0, 12);
  for (const [key, value] of entries) {
    const safeKey = key.slice(0, 24);
    if (FORBIDDEN_PROTO_KEYS.has(safeKey)) continue;
    if (typeof value === "number" && Number.isFinite(value)) {
      clean[safeKey] = value;
    } else if (typeof value === "boolean" || value === null) {
      clean[safeKey] = value;
    } else if (typeof value === "string") {
      clean[safeKey] = value.slice(0, 60);
    }
  }
  return { ...clean };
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

  if (
    typeof raw.slug !== "string" ||
    raw.slug.trim().length === 0 ||
    raw.slug.length > 64
  ) {
    return { ok: false, error: "Identificador de algoritmo inválido." };
  }

  const mode: TutorMode = isTutorMode(raw.mode) ? raw.mode : "explain";
  const rawQuestion =
    typeof raw.question === "string" ? raw.question.trim() : "";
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

export function extractClientKey(req: Request): string {
  // Prioritize platform-trusted headers before generic X-Forwarded-For
  const vercelIp = req.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    const first = vercelIp.split(",")[0]?.trim();
    if (first && first.length <= 64) return first;
  }

  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) return realIp;

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const rightmost = parts[parts.length - 1];
    if (rightmost && rightmost.length <= 64) return rightmost;
  }

  return "anonymous-local";
}

async function readBoundedBodyText(
  req: Request,
  maxBytes: number
): Promise<
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly status: 400 | 413; readonly error: string }
> {
  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return {
        ok: false,
        status: 413,
        error: "Payload acima do tamanho máximo permitido (8 KB).",
      };
    }
  }

  if (!req.body) {
    return { ok: true, text: "" };
  }

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          return {
            ok: false,
            status: 413,
            error: "Payload acima do tamanho máximo permitido (8 KB).",
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      ok: false,
      status: 400,
      error: "Não foi possível ler a requisição.",
    };
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { ok: true, text: new TextDecoder("utf-8").decode(merged) };
}

function payloadAllowsCloud(mode: TutorMode): boolean {
  return mode === "explain" || mode === "counterfactual";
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

  const bodyResult = await readBoundedBodyText(req, MAX_BODY_BYTES);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.error },
      { status: bodyResult.status }
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(bodyResult.text);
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

  const cloudResult = payloadAllowsCloud(parsed.value.mode)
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
