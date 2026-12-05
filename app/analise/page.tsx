import React from "react";
import type { Metadata } from "next";
import { AnaliseExperience } from "../../components/AnaliseExperience";

export const metadata: Metadata = {
  title: "Análise · Laboratório de Algoritmos",
  description:
    "Conte execuções de laços, compare classes de crescimento e resolva recorrências.",
};

export default function AnalisePage(): React.ReactNode {
  return <AnaliseExperience />;
}