"use client";

import React, { useEffect, useState } from "react";
import type { AlgorithmStep } from "../lib/types";
import { Palco } from "./Palco";

export function HeroSlide({
  nome,
  steps,
  inicio = 4,
  resumo,
}: {
  readonly nome: string;
  readonly steps: readonly AlgorithmStep[];
  readonly inicio?: number;
  readonly resumo: string;
}): React.ReactNode {
  const ultimo = Math.max(0, steps.length - 1);
  const [passo, setPasso] = useState(Math.min(inicio, ultimo));
  const [tocando, setTocando] = useState(false);

  useEffect(() => {
    if (!tocando) return;
    if (passo >= ultimo) {
      setTocando(false);
      return;
    }
    const timer = window.setTimeout(
      () => setPasso((atual) => Math.min(ultimo, atual + 1)),
      900
    );
    return () => window.clearTimeout(timer);
  }, [tocando, passo, ultimo]);

  const atual = steps[passo];
  if (!atual) return null;

  function irPara(valor: number): void {
    setTocando(false);
    setPasso(Math.max(0, Math.min(ultimo, valor)));
  }

  function tecla(event: React.KeyboardEvent): void {
    const alvo = event.target;
    if (alvo instanceof HTMLElement && alvo.closest("input, select, textarea")) {
      return;
    }
    if (
      event.key === " " &&
      alvo instanceof HTMLElement &&
      alvo.closest("button, a")
    ) {
      return;
    }
    if (event.key === "ArrowRight" || event.key === "PageDown" || event.key === " ") {
      event.preventDefault();
      irPara(passo + 1);
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      irPara(passo - 1);
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      irPara(0);
    }
  }

  return (
    <section
      className="hero-slide"
      tabIndex={0}
      onKeyDown={tecla}
      aria-label="Demonstração de Bubble Sort. Setas mudam o passo, espaço avança e R reinicia."
    >
      <header>
        <h2>{nome}</h2>
        <span>
          passo {passo + 1} de {steps.length}
        </span>
      </header>
      <div className="hero-slide-palco">
        <Palco
          visual={atual.visual}
          tema="escuro"
          alt="100%"
        />
      </div>
      <p aria-live="polite">
        {atual.narration}
        {passo === ultimo ? ` ${resumo}` : ""}
      </p>
      <div className="hero-slide-controles">
        <button type="button" onClick={() => irPara(passo - 1)}>
          Anterior
        </button>
        <button
          type="button"
          className="hero-slide-destaque"
          onClick={() => irPara(passo === ultimo ? 0 : passo + 1)}
        >
          {passo === ultimo ? "Começar de novo" : "Avançar"}
        </button>
        <button
          type="button"
          onClick={() => {
            if (tocando) {
              setTocando(false);
            } else {
              if (passo >= ultimo) setPasso(0);
              setTocando(true);
            }
          }}
        >
          {tocando ? "Pausar" : "Reproduzir"}
        </button>
        <button type="button" onClick={() => irPara(0)}>
          Reiniciar
        </button>
      </div>
    </section>
  );
}