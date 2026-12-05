import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SlidePlayer } from "../../../components/SlidePlayer";
import { getLessonName } from "../../../lib/catalog";
import { getAlgorithmBySlug, getAllAlgorithms } from "../../../lib/registry";
import { runAlgorithmSafely } from "../../../lib/runner";
import {
  indiceDoPreset,
  indiceInicial,
  parametroBooleano,
  parametroFormato,
  parametroTema,
  primeiroParametro,
} from "../../../lib/slide";

interface EmbedPageProps {
  readonly params: Promise<{ readonly slug: string }>;
  readonly searchParams: Promise<
    Record<string, string | readonly string[] | undefined>
  >;
}

export function generateStaticParams(): readonly { readonly slug: string }[] {
  return getAllAlgorithms()
    .filter((mod) => mod.status === "pronto")
    .map((mod) => ({ slug: mod.slug }));
}

export async function generateMetadata({
  params,
}: EmbedPageProps): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `${getLessonName(slug)} · Slide interativo`,
  };
}

export default async function EmbedPage({
  params,
  searchParams,
}: EmbedPageProps): Promise<React.ReactNode> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const mod = getAlgorithmBySlug(slug);
  if (!mod || mod.status !== "pronto") notFound();

  const presetIndice = indiceDoPreset(
    mod,
    primeiroParametro(query.exemplo)
  );
  const preset = mod.presets[presetIndice] ?? mod.presets[0];
  if (!preset) notFound();

  const execucao = runAlgorithmSafely(mod, preset.input);
  if (!execucao.ok) {
    return (
      <main className="embed-pagina">
        <p role="alert">{execucao.error}</p>
      </main>
    );
  }

  const opcoes = {
    codigo: parametroBooleano(query.codigo, true),
    narracao: parametroBooleano(query.narracao, true),
    controles: parametroBooleano(query.controles, true),
    perguntar: parametroBooleano(query.perguntar, false),
    tema: parametroTema(query.fundo),
    formato: parametroFormato(query.tamanho),
  } as const;
  const inicio = indiceInicial(
    primeiroParametro(query.passo),
    execucao.trace.steps.length
  );

  return (
    <main className={`embed-pagina embed-${opcoes.formato}`}>
      <SlidePlayer
        nome={getLessonName(slug)}
        pseudocodigo={mod.pseudocode}
        steps={execucao.trace.steps}
        outcome={execucao.trace.outcome}
        inicio={inicio}
        {...opcoes}
      />
    </main>
  );
}