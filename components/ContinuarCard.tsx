"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Capa } from "./Capa";
import { latestProgress, readProgress, type LessonProgress } from "../lib/progress";

const ETAPAS = ["Ideia", "Passo a passo", "Sua vez", "Custo"];

export function ContinuarCard({
  nomes,
}: {
  readonly nomes: Readonly<Record<string, string>>;
}): React.ReactNode {
  const [progresso, setProgresso] = useState<LessonProgress | null>(null);

  useEffect(() => {
    const atualizar = (): void => {
      setProgresso(latestProgress(readProgress()) ?? null);
    };
    atualizar();
    window.addEventListener("storage", atualizar);
    return () => window.removeEventListener("storage", atualizar);
  }, []);

  if (!progresso || !nomes[progresso.slug]) return null;
  const nomeEtapa = ETAPAS[progresso.etapa - 1] ?? ETAPAS[0];

  return (
    <section className="continuar-card" aria-label="Continue de onde parou">
      <div className="continuar-capa">
        <Capa slug={progresso.slug} />
      </div>
      <div className="continuar-texto">
        <h2>Continue de onde parou: {nomes[progresso.slug]}</h2>
        <p>
          Etapa {progresso.etapa} de 4, {nomeEtapa}.
          {progresso.concluida
            ? " Esta aula foi concluída; volte quando quiser."
            : " Continue no seu ritmo."}
        </p>
        <div
          className="continuar-progresso"
          role="img"
          aria-label={`${progresso.etapa} de quatro etapas iniciadas`}
        >
          {[1, 2, 3, 4].map((etapa) => (
            <span
              key={etapa}
              data-atual={etapa === progresso.etapa ? "true" : undefined}
              data-feita={etapa < progresso.etapa ? "true" : undefined}
            />
          ))}
        </div>
      </div>
      <Link href={`/aula/${progresso.slug}`} className="botao-claro">
        Continuar aula
      </Link>
    </section>
  );
}