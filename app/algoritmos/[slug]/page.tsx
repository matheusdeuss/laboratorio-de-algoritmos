import React from "react";
import { notFound, redirect } from "next/navigation";
import { getAlgorithmBySlug } from "../../../lib/registry";

export default async function AlgorithmPage({
  params,
}: {
  readonly params: Promise<{ readonly slug: string }>;
}): Promise<React.ReactNode> {
  const { slug } = await params;
  if (!getAlgorithmBySlug(slug)) notFound();
  redirect(`/aula/${slug}`);
}