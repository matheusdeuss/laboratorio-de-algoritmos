import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrilhaExperience } from "../../../components/TrilhaExperience";
import { getCatalog, getTrack, TRACKS } from "../../../lib/catalog";
import { getAlgorithmsByCategory } from "../../../lib/registry";
import { computeBenchmarkSeries } from "../../../lib/runner";

export function generateStaticParams(): { id: string }[] {
  return TRACKS.map((track) => ({ id: track.id }));
}

export async function generateMetadata({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const track = getTrack(id);
  return {
    title: track
      ? `${track.nome} · Laboratório de Algoritmos`
      : "Trilha não encontrada · Laboratório de Algoritmos",
  };
}

export default async function TrilhaPage({
  params,
}: {
  readonly params: Promise<{ readonly id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  const track = getTrack(id);
  if (!track) notFound();

  const aulas = getCatalog({ trilha: track.id });
  const modulos = getAlgorithmsByCategory(track.id);
  /* MaxMin mora na trilha de Busca, mas não resolve o mesmo problema que as buscas. */
  const series = computeBenchmarkSeries(
    track.id === "searching" ? modulos.filter((mod) => mod.inputKind === "searching") : modulos
  );

  return <TrilhaExperience track={track} aulas={aulas} series={series} />;
}