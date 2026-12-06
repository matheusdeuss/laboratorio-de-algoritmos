import type { AlgorithmModule } from "./types";

export type SlideTheme = "escuro" | "claro";
export type SlideFormat = "inteiro" | "metade";

export interface SlideOptions {
  readonly tema: SlideTheme;
  readonly formato: SlideFormat;
  readonly codigo: boolean;
  readonly narracao: boolean;
  readonly controles: boolean;
  readonly perguntar: boolean;
}

export const DEFAULT_SLIDE_OPTIONS: SlideOptions = {
  tema: "escuro",
  formato: "inteiro",
  codigo: true,
  narracao: true,
  controles: true,
  perguntar: false,
};

export function primeiroParametro(
  valor: string | readonly string[] | undefined
): string | undefined {
  if (typeof valor === "string") return valor;
  return valor?.[0];
}

export function parametroBooleano(
  valor: string | readonly string[] | undefined,
  padrao: boolean
): boolean {
  const texto = primeiroParametro(valor);
  if (texto === "1" || texto === "true") return true;
  if (texto === "0" || texto === "false") return false;
  return padrao;
}

export function parametroTema(
  valor: string | readonly string[] | undefined
): SlideTheme {
  return primeiroParametro(valor) === "claro" ? "claro" : "escuro";
}

export function parametroFormato(
  valor: string | readonly string[] | undefined
): SlideFormat {
  return primeiroParametro(valor) === "metade" ? "metade" : "inteiro";
}

export function indiceDoPreset(
  mod: AlgorithmModule,
  exemplo: string | undefined
): number {
  if (!exemplo) return 0;
  const indice = mod.presets.findIndex((preset) => preset.id === exemplo);
  return indice >= 0 ? indice : 0;
}

export function indiceInicial(
  passo: string | undefined,
  totalPassos: number,
  padrao = 2
): number {
  const ultimo = Math.max(0, totalPassos - 1);
  if (passo === undefined) return Math.min(padrao, ultimo);
  const numero = Number.parseInt(passo, 10);
  if (!Number.isFinite(numero)) return Math.min(padrao, ultimo);
  return Math.max(0, Math.min(ultimo, numero - 1));
}

export function limitarPasso(passo: number, totalPassos: number): number {
  const ultimo = Math.max(0, totalPassos - 1);
  return Math.max(0, Math.min(ultimo, Math.trunc(passo)));
}

export function montarEmbedPath(
  slug: string,
  presetId: string,
  inicio: number,
  opcoes: SlideOptions
): string {
  const params = new URLSearchParams({
    exemplo: presetId,
    passo: String(Math.max(0, Math.trunc(inicio)) + 1),
    codigo: opcoes.codigo && opcoes.formato === "inteiro" ? "1" : "0",
    narracao: opcoes.narracao ? "1" : "0",
    controles: opcoes.controles ? "1" : "0",
    perguntar: opcoes.perguntar ? "1" : "0",
    fundo: opcoes.tema,
    tamanho: opcoes.formato,
  });
  return `/embed/${encodeURIComponent(slug)}?${params.toString()}`;
}

/** Picks the largest readable pseudocode font size (in cqw) that fits inside a 16:9 slide body. */
export function calcularFonteCodigoCqw(
  pseudocodigo: readonly string[],
  larguraColunaCqw = 34.4,
  alturaMaximaCqw = 30.5
): number {
  for (
    let tamanho = 1.35;
    tamanho >= 1.05;
    tamanho = Math.round((tamanho - 0.05) * 100) / 100
  ) {
    const charsPorLinha = Math.max(
      20,
      Math.floor(larguraColunaCqw / (tamanho * 0.62))
    );
    const linhasVisuais = pseudocodigo.reduce(
      (soma, linha) => soma + Math.max(1, Math.ceil(linha.length / charsPorLinha)),
      0
    );
    const alturaEstimada =
      linhasVisuais * tamanho * 1.25 + pseudocodigo.length * 0.44;
    if (alturaEstimada <= alturaMaximaCqw) {
      return tamanho;
    }
  }
  return 1.05;
}

export function nomeDoArquivo(
  slug: string,
  presetId: string,
  extensao: "html" | "png",
  inicio?: number
): string {
  const sufixo =
    extensao === "png" && inicio !== undefined
      ? `-passo-${Math.max(0, Math.trunc(inicio)) + 1}`
      : "";
  return `${slug}-${presetId}${sufixo}.${extensao}`;
}