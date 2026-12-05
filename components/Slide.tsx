 "use client";

import React, { useMemo } from "react";
import { getLessonName } from "../lib/catalog";
import { getAlgorithmBySlug } from "../lib/registry";
import { runAlgorithmSafely } from "../lib/runner";
import type { SlideOptions } from "../lib/slide";
import type { AlgorithmInput } from "../lib/types";
import { SlidePlayer } from "./SlidePlayer";

export interface SlideProps extends SlideOptions {
  readonly slug: string;
  readonly entrada: AlgorithmInput;
  readonly inicio?: number;
}

export function Slide({
  slug,
  entrada,
  inicio = 2,
  tema,
  formato,
  codigo,
  narracao,
  controles,
  perguntar,
}: SlideProps): React.ReactNode {
  const mod = getAlgorithmBySlug(slug);
  const execucao = useMemo(
    () => (mod ? runAlgorithmSafely(mod, entrada) : null),
    [mod, entrada]
  );

  if (!mod || !execucao) {
    return (
      <section className="slide-player slide-vazio">
        <p>Algoritmo não encontrado.</p>
      </section>
    );
  }
  if (!execucao.ok) {
    return (
      <section className="slide-player slide-vazio" role="alert">
        <p>{execucao.error}</p>
      </section>
    );
  }

  return (
    <SlidePlayer
      nome={getLessonName(slug)}
      pseudocodigo={mod.pseudocode}
      steps={execucao.trace.steps}
      outcome={execucao.trace.outcome}
      inicio={inicio}
      tema={tema}
      formato={formato}
      codigo={codigo}
      narracao={narracao}
      controles={controles}
      perguntar={perguntar}
    />
  );
}