export const PROGRESS_STORAGE_KEY = "laboratorio-algoritmos:progresso:v1";

export interface LessonProgress {
  readonly slug: string;
  readonly etapa: number;
  readonly concluida: boolean;
  readonly atualizadoEm: number;
}

export interface ProgressData {
  readonly versao: 1;
  readonly aulas: Readonly<Record<string, LessonProgress>>;
}

const EMPTY: ProgressData = { versao: 1, aulas: {} };

function validLesson(value: unknown): value is LessonProgress {
  if (typeof value !== "object" || value === null) return false;
  if (!("slug" in value) || typeof value.slug !== "string") return false;
  if (
    !("etapa" in value) ||
    typeof value.etapa !== "number" ||
    !Number.isInteger(value.etapa) ||
    value.etapa < 1 ||
    value.etapa > 4
  ) {
    return false;
  }
  if (!("concluida" in value) || typeof value.concluida !== "boolean") {
    return false;
  }
  if (
    !("atualizadoEm" in value) ||
    typeof value.atualizadoEm !== "number" ||
    !Number.isFinite(value.atualizadoEm)
  ) {
    return false;
  }
  return true;
}

export function parseProgress(raw: string | null): ProgressData {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return EMPTY;
    if (!("versao" in parsed) || parsed.versao !== 1) return EMPTY;
    if (!("aulas" in parsed) || typeof parsed.aulas !== "object" || parsed.aulas === null) {
      return EMPTY;
    }
    const aulas: Record<string, LessonProgress> = {};
    for (const [slug, value] of Object.entries(parsed.aulas)) {
      if (slug.length > 0 && validLesson(value) && value.slug === slug) {
        aulas[slug] = value;
      }
    }
    return { versao: 1, aulas };
  } catch {
    return EMPTY;
  }
}

export function readProgress(): ProgressData {
  if (typeof window === "undefined") return EMPTY;
  try {
    return parseProgress(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
  } catch {
    return EMPTY;
  }
}

export function writeLessonProgress(
  slug: string,
  etapa: number,
  concluida: boolean
): ProgressData {
  const current = readProgress();
  const lesson: LessonProgress = {
    slug,
    etapa: Math.max(1, Math.min(4, Math.trunc(etapa))),
    concluida,
    atualizadoEm: Date.now(),
  };
  const next: ProgressData = {
    versao: 1,
    aulas: { ...current.aulas, [slug]: lesson },
  };
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // O site continua funcional quando o navegador bloqueia armazenamento.
  }
  return next;
}

export function latestProgress(
  data: ProgressData = readProgress()
): LessonProgress | undefined {
  return Object.values(data.aulas).sort(
    (a, b) => b.atualizadoEm - a.atualizadoEm
  )[0];
}