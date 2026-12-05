import React from "react";
import type { Metadata } from "next";
import { ArenaExperience } from "../../components/ArenaExperience";

export const metadata: Metadata = {
  title: "Arena · Laboratório de Algoritmos",
  description:
    "Compare dois algoritmos para o mesmo problema e a mesma entrada, passo a passo.",
};

export default function ArenaPage(): React.ReactNode {
  return <ArenaExperience />;
}