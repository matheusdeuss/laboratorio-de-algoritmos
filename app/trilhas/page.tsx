import React from "react";
import { TrilhasExplorer } from "../../components/TrilhasExplorer";
import {
  DISCIPLINES,
  getCatalog,
  TRACKS,
} from "../../lib/catalog";

export default function TrilhasPage(): React.ReactNode {
  return (
    <TrilhasExplorer
      trilhas={TRACKS}
      entradas={getCatalog()}
      disciplinas={DISCIPLINES}
      totalProntos={getCatalog({ apenasProntos: true }).length}
    />
  );
}