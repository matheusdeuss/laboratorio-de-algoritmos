import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  AulaEmConstrucao,
  AulaExperience,
} from "../../../components/AulaExperience";
import { getCatalog, getLessonName } from "../../../lib/catalog";
import { getAlgorithmBySlug } from "../../../lib/registry";

export function generateStaticParams(): readonly { readonly slug: string }[] {
  return getCatalog().map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `${getLessonName(slug)} · Laboratório de Algoritmos`,
  };
}

export default async function AulaPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}): Promise<React.ReactNode> {
  const { slug } = await params;
  const entry = getCatalog().find((item) => item.slug === slug);
  if (!entry) notFound();

  if (entry.status === "em-construcao" || !getAlgorithmBySlug(slug)) {
    return <AulaEmConstrucao slug={slug} />;
  }

  return <AulaExperience slug={slug} />;
}