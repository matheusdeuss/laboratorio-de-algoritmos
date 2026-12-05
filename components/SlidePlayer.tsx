 "use client";

import React, { useEffect, useRef, useState } from "react";
import { summarizeOutcome } from "../lib/lesson";
import { limitarPasso, type SlideFormat, type SlideTheme } from "../lib/slide";
import type { AlgorithmOutcome, AlgorithmStep } from "../lib/types";
import { Palco } from "./Palco";

export interface SlidePlayerProps {
  readonly nome: string;
  readonly pseudocodigo: readonly string[];
  readonly steps: readonly AlgorithmStep[];
  readonly outcome: AlgorithmOutcome;
  readonly inicio?: number;
  readonly tema?: SlideTheme;
  readonly formato?: SlideFormat;
  readonly codigo?: boolean;
  readonly narracao?: boolean;
  readonly controles?: boolean;
  readonly perguntar?: boolean;
  /** Em tela cheia o passador precisa funcionar sem clicar antes no slide. */
  readonly focar?: boolean;
}

export function SlidePlayer({
  nome,
  pseudocodigo,
  steps,
  outcome,
  inicio = 2,
  tema = "escuro",
  formato = "inteiro",
  codigo = true,
  narracao = true,
  controles = true,
  perguntar = false,
  focar = false,
}: SlidePlayerProps): React.ReactNode {
  const moldura = useRef<HTMLElement>(null);
  const teclaRef = useRef<(event: KeyboardEvent | React.KeyboardEvent) => void>(
    () => {}
  );
  useEffect(() => {
    if (focar) moldura.current?.focus();
  }, [focar]);
  useEffect(() => {
    if (!focar) return;
    const ouvir = (event: KeyboardEvent): void => teclaRef.current(event);
    window.addEventListener("keydown", ouvir);
    return () => window.removeEventListener("keydown", ouvir);
  }, [focar]);
  const ultimo = Math.max(0, steps.length - 1);
  const [indice, setIndice] = useState(() =>
    limitarPasso(inicio, steps.length)
  );
  const [espera, setEspera] = useState(false);
  const [tocando, setTocando] = useState(false);

  useEffect(() => {
    setIndice(limitarPasso(inicio, steps.length));
    setEspera(false);
    setTocando(false);
  }, [steps, inicio]);

  const atual = steps[indice];

  useEffect(() => {
    if (!tocando) return;
    if (espera || indice >= ultimo || steps.length === 0) {
      setTocando(false);
      return;
    }
    const anterior = indice > 0 ? steps[indice - 1] : undefined;
    const devePerguntar =
      perguntar &&
      indice + 1 < steps.length &&
      (atual?.metrics.comparisons ?? 0) >
        (anterior?.metrics.comparisons ?? 0);
    const timer = window.setTimeout(() => {
      if (devePerguntar) {
        setEspera(true);
      } else {
        setIndice((valor) => Math.min(ultimo, valor + 1));
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [tocando, espera, indice, ultimo, perguntar, steps, atual]);

  if (!atual) {
    return (
      <section className="slide-player slide-vazio" aria-label={nome}>
        <p>Não foi possível gerar os passos deste algoritmo.</p>
      </section>
    );
  }

  const escuro = tema === "escuro";
  const meio = formato === "metade";
  const fim = indice === ultimo;
  const mostraCodigo = codigo && !meio;

  function irPara(novo: number): void {
    setTocando(false);
    setEspera(false);
    setIndice(limitarPasso(novo, steps.length));
  }

  function decide(indiceAtual: number): boolean {
    const passo = steps[indiceAtual];
    if (!passo || indiceAtual + 1 >= steps.length) return false;
    const anterior = indiceAtual > 0 ? steps[indiceAtual - 1] : undefined;
    return (
      passo.metrics.comparisons > (anterior?.metrics.comparisons ?? 0)
    );
  }

  function avancar(): void {
    setTocando(false);
    if (fim) {
      irPara(0);
      return;
    }
    if (perguntar && !espera && decide(indice)) {
      setEspera(true);
      return;
    }
    setEspera(false);
    setIndice((valor) => Math.min(ultimo, valor + 1));
  }

  function voltar(): void {
    if (espera) {
      setEspera(false);
      return;
    }
    irPara(indice - 1);
  }

  function tocar(): void {
    if (tocando) {
      setTocando(false);
      return;
    }
    if (ultimo <= 0) return;
    if (fim) setIndice(0);
    if (espera) {
      setEspera(false);
      setIndice((valor) => Math.min(ultimo, valor + 1));
    }
    setTocando(true);
  }

  function processarTecla(event: KeyboardEvent | React.KeyboardEvent): void {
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
    if (
      event.key === "ArrowRight" ||
      event.key === "PageDown" ||
      event.key === " "
    ) {
      event.preventDefault();
      avancar();
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      voltar();
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      irPara(0);
    }
  }

  teclaRef.current = processarTecla;

  function tecla(event: React.KeyboardEvent): void {
    if (focar) return;
    processarTecla(event);
  }

  const mostraTexto = espera || narracao;
  const texto = espera
    ? "Turma: o que acontece agora?"
    : fim
      ? `${atual.narration} ${summarizeOutcome(outcome)}`
      : atual.narration;
  const altura =
    (meio ? 60 : 31) +
    (mostraTexto ? 0 : meio ? 16 : 6.6) +
    (controles ? 0 : meio ? 12 : 5.4);

  return (
    <section
      ref={moldura}
      className={`slide-player ${meio ? "slide-metade" : "slide-inteiro"} ${
        escuro ? "slide-escuro" : "slide-claro"
      }`}
      style={{ "--slide-k": meio ? 1.95 : 1 } as React.CSSProperties}
      tabIndex={0}
      onKeyDown={tecla}
      aria-label="Slide interativo. Setas ou Page Down avançam, R reinicia."
    >
      <div className="slide-conteudo">
        <header className="slide-cabecalho">
          <h2>{nome}</h2>
          <span>
            passo {indice + 1} de {steps.length}
          </span>
        </header>
        <div className="slide-miolo">
          <div className="slide-palco">
            <Palco
              visual={atual.visual}
              tema={tema}
              alt={`${altura}cqw`}
              legenda={false}
            />
          </div>
          {mostraCodigo ? (
            <ol
              className="slide-codigo"
              style={{
                fontSize: `${Math.max(
                  0.85,
                  Math.min(
                    1.25,
                    17 /
                      Math.max(
                        1,
                        pseudocodigo.reduce(
                          (soma, linha) =>
                            soma + Math.max(1, Math.ceil(linha.length / 34)),
                          0
                        )
                      )
                  )
                )}cqw`,
              }}
            >
              {pseudocodigo.map((linha, numero) => {
                const ativa = atual.activeLine === numero + 1;
                return (
                  <li
                    key={`${numero}-${linha}`}
                    aria-current={ativa ? "step" : undefined}
                    className={ativa ? "ativa" : undefined}
                  >
                    {linha}
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>
        {mostraTexto ? (
          <p
            className={`slide-narracao ${espera ? "pergunta" : ""}`}
            aria-live="polite"
          >
            {texto}
          </p>
        ) : null}
        {controles ? (
          <div className="slide-controles">
            <button type="button" onClick={voltar}>
              Anterior
            </button>
            <button type="button" className="slide-avancar" onClick={avancar}>
              {espera
                ? "Mostrar resposta"
                : fim
                  ? "Começar de novo"
                  : "Avançar"}
            </button>
            <button type="button" onClick={tocar}>
              {tocando ? "Pausar" : "Reproduzir"}
            </button>
            <button type="button" onClick={() => irPara(0)}>
              Reiniciar
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}