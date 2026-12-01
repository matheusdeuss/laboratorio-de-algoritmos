import React from "react";
import { notFound } from "next/navigation";
import { getAlgorithmBySlug } from "../../../lib/registry";
import { AlgorithmWorkbench } from "../../../components/AlgorithmWorkbench";

export default async function AlgorithmPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}): Promise<React.ReactNode> {
  const { slug } = await params;
  const mod = getAlgorithmBySlug(slug);
  if (!mod) {
    notFound();
  }

  return <AlgorithmWorkbench slug={slug} />;
}
