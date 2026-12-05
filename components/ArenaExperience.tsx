 "use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  evaluateArenaVerdict,
  getArenaModule,
  getArenaPresets,
  getArenaProblems,
  normalizeArenaInput,
  type ArenaProblem,
} from "../lib/arena";
import { getLessonName } from "../lib/catalog";
import { summarizeOutcome } from "../lib/lesson";
import { runAlgorithmSafely, type SafeRunResult } from "../lib/runner";
import { AlgorithmErrorBoundary } from "./AlgorithmErrorBoundary";
import { Palco } from "./Palco";

function nomeDoModulo(slug: string): string {
  return getArenaModule(slug)?.name ?? getLessonName(slug);
}

function resultadoDo(modSlug: string, entrada: Parameters<typeof runAlgorithmSafely>[1]): SafeRunResult | null {
  const mod = getArenaModule(modSlug);
  return mod ? runAlgorithmSafely(mod, entrada) : null;
}

function Lado({
  slug,
  resultado,
  passo,
  teto,
}: {
  readonly slug: string;
  readonly resultado: SafeRunResult;
  readonly passo: number;
  readonly teto: number;
}): React.ReactNode {
  if (!resultado.ok) return null;
  const steps = resultado.trace.steps;
  const indice = Math.min(passo, steps.length - 1);
  const atual = steps[indice];
  if (!atual) return null;
  const terminou = indice === steps.length - 1;
  const operacoes = atual.metrics.totalOperations;
  return (
    <section className="arena-lado" aria-label={nomeDoModulo(slug)}>
      <div className="arena-lado-topo">
        <h2>{nomeDoModulo(slug)}</h2>
        <span>
          {terminou ? "terminou" : `passo ${indice + 1} de ${steps.length}`}
        </span>
      </div>
      <AlgorithmErrorBoundary moduleName={nomeDoModulo(slug)}>
        <Palco visual={atual.visual} tema="escuro" alt="clamp(220px, 36vh, 420px)" legenda={false} />
      </AlgorithmErrorBoundary>
      <p className="arena-narracao" aria-live="polite">
        {atual.narration}
      </p>
      <div className="arena-medidor">
        <span>
          <span>
            {atual.metrics.comparisons} comparações + {atual.metrics.writes}{" "}
            escritas
          </span>
          <strong>{operacoes} operações</strong>
        </span>
        <span className="arena-medidor-trilho" aria-hidden="true">
          <span
            style={{
              width: `${Math.min(100, (operacoes / teto) * 100)}%`,
            }}
          />
        </span>
      </div>
    </section>
  );
}

export function ArenaExperience(): React.ReactNode {
  const problemas = useMemo(() => getArenaProblems(), []);
  const primeiro = problemas[0];
  const [problemaId, setProblemaId] = useState(primeiro?.id ?? "");
  const problema: ArenaProblem | undefined =
    problemas.find((item) => item.id === problemaId) ?? primeiro;
  const modulos = useMemo(
    () =>
      (problema?.slugs ?? [])
        .map((slug) => getArenaModule(slug))
        .filter((mod) => mod !== undefined),
    [problema]
  );
  const [aSlug, setASlug] = useState(modulos[0]?.slug ?? "");
  const [bSlug, setBSlug] = useState(modulos[1]?.slug ?? "");
  const [presetIndice, setPresetIndice] = useState(0);
  const [passo, setPasso] = useState(0);
  const [tocando, setTocando] = useState(false);

  const modA = getArenaModule(aSlug) ?? modulos[0];
  const modB = getArenaModule(bSlug) ?? modulos.find((mod) => mod.slug !== modA?.slug);
  const presets = useMemo(
    () => (modA && modB ? getArenaPresets(modA, modB) : modA?.presets ?? []),
    [modA, modB]
  );
  const preset = presets[Math.min(presetIndice, Math.max(0, presets.length - 1))];
  const entrada = useMemo(
    () => (modA && modB && preset ? normalizeArenaInput(modA, modB, preset.input) : preset?.input),
    [modA, modB, preset]
  );

  const resultadoA = useMemo(
    () => (modA && entrada ? resultadoDo(modA.slug, entrada) : null),
    [modA, entrada]
  );
  const resultadoB = useMemo(
    () => (modB && entrada ? resultadoDo(modB.slug, entrada) : null),
    [modB, entrada]
  );

  const stepsA = resultadoA?.ok ? resultadoA.trace.steps : [];
  const stepsB = resultadoB?.ok ? resultadoB.trace.steps : [];
  const maximo = Math.max(0, stepsA.length - 1, stepsB.length - 1);
  const t = Math.min(passo, maximo);
  const acabou = t >= maximo;
  const totalA = resultadoA?.ok ? resultadoA.trace.totalOperations : 0;
  const totalB = resultadoB?.ok ? resultadoB.trace.totalOperations : 0;
  const teto = Math.max(1, totalA, totalB);
  const respostaA = resultadoA?.ok ? summarizeOutcome(resultadoA.trace.outcome).replace(/^Resultado: /, "") : "";
  const respostaB = resultadoB?.ok ? summarizeOutcome(resultadoB.trace.outcome).replace(/^Resultado: /, "") : "";
  const erro =
    resultadoA && !resultadoA.ok
      ? `${nomeDoModulo(modA?.slug ?? "")} não aceita esta entrada. ${resultadoA.error}`
      : resultadoB && !resultadoB.ok
        ? `${nomeDoModulo(modB?.slug ?? "")} não aceita esta entrada. ${resultadoB.error}`
        : "";

  useEffect(() => {
    if (!tocando) return;
    if (t >= maximo) {
      setTocando(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setPasso((valor) => Math.min(maximo, valor + 1));
    }, 500);
    return () => window.clearTimeout(timer);
  }, [tocando, t, maximo]);

  if (!problema || !modA || !modB || !preset || !entrada) {
    return (
      <main className="container-v2 pagina-simples">
        <h1>Arena em preparação</h1>
        <p>Ainda não há dois algoritmos prontos para o mesmo problema.</p>
      </main>
    );
  }

  function trocarProblema(id: string): void {
    const novo = problemas.find((item) => item.id === id);
    if (!novo) return;
    setProblemaId(id);
    setASlug(novo.slugs[0] ?? "");
    setBSlug(novo.slugs[1] ?? "");
    setPresetIndice(0);
    setPasso(0);
    setTocando(false);
  }

  function trocarA(slug: string): void {
    const novos = (problema?.slugs ?? []).filter((item) => item !== slug);
    setASlug(slug);
    if (slug === bSlug) setBSlug(novos[0] ?? "");
    setPresetIndice(0);
    setPasso(0);
    setTocando(false);
  }

  function irPara(novo: number): void {
    setTocando(false);
    setPasso(Math.max(0, Math.min(maximo, novo)));
  }

  function duelar(): void {
    if (tocando) {
      setTocando(false);
      return;
    }
    if (t >= maximo) setPasso(0);
    setTocando(true);
  }

  function tecla(event: React.KeyboardEvent): void {
    const alvo = event.target;
    if (
      alvo instanceof HTMLElement &&
      alvo.closest("input, select, textarea, button, a")
    ) {
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      irPara(t + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      irPara(t - 1);
    } else if (event.key === " ") {
      event.preventDefault();
      duelar();
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      irPara(0);
    }
  }

  const verdict =
    resultadoA?.ok && resultadoB?.ok
      ? evaluateArenaVerdict(
          modA,
          resultadoA.trace.outcome,
          totalA,
          modB,
          resultadoB.trace.outcome,
          totalB
        )
      : null;

  return (
    <main className="arena-pagina">
      <div className="arena-cabecalho">
        <div>
          <h1>Arena</h1>
          <p>
            Dois algoritmos para o mesmo problema e a mesma entrada. Vence quem
            precisar de menos operações.
          </p>
        </div>
        <div className="arena-seletores">
          <label>
            Problema
            <select
              value={problema.id}
              onChange={(event) => trocarProblema(event.target.value)}
            >
              {problemas.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Primeiro algoritmo
            <select
              value={modA.slug}
              onChange={(event) => trocarA(event.target.value)}
            >
              {modulos.map((mod) => (
                <option key={mod.slug} value={mod.slug}>
                  {getLessonName(mod.slug)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Segundo algoritmo
            <select
              value={modB.slug}
              onChange={(event) => {
                setBSlug(event.target.value);
                setPasso(0);
                setTocando(false);
              }}
            >
              {modulos
                .filter((mod) => mod.slug !== modA.slug)
                .map((mod) => (
                  <option key={mod.slug} value={mod.slug}>
                    {getLessonName(mod.slug)}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Entrada
            <select
              value={String(Math.min(presetIndice, presets.length - 1))}
              onChange={(event) => {
                setPresetIndice(Number(event.target.value));
                setPasso(0);
                setTocando(false);
              }}
            >
              {presets.map((item, index) => (
                <option key={item.id} value={String(index)}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {erro ? (
        <p role="alert" className="alerta-erro">
          {erro}
        </p>
      ) : resultadoA?.ok && resultadoB?.ok ? (
        <div
          className="arena-duelo"
          tabIndex={0}
          onKeyDown={tecla}
          aria-label="Duelo. Espaço inicia ou pausa, setas mudam o passo, R reinicia."
        >
          <div className="arena-lados">
            <Lado
              slug={modA.slug}
              resultado={resultadoA}
              passo={t}
              teto={teto}
            />
            <Lado
              slug={modB.slug}
              resultado={resultadoB}
              passo={t}
              teto={teto}
            />
          </div>
          <div className="arena-controles">
            <div className="arena-botoes">
              <button type="button" className="botao-primario" onClick={duelar}>
                {tocando
                  ? "Pausar"
                  : acabou
                    ? "Duelar de novo"
                    : "Iniciar duelo"}
              </button>
              <button
                type="button"
                className="botao-contorno"
                onClick={() => irPara(t + 1)}
              >
                Próximo passo
              </button>
              <button
                type="button"
                className="botao-contorno"
                onClick={() => irPara(0)}
              >
                Reiniciar
              </button>
              <button
                type="button"
                className="arena-resultado"
                onClick={() => irPara(maximo)}
              >
                Ver resultado
              </button>
            </div>
            <section
              className={`arena-veredito ${acabou ? "fim" : ""}`}
              aria-live="polite"
            >
              <h2>
                {!acabou || !verdict
                  ? "Quem você acha que vence?"
                  : verdict.kind === "only-solved"
                    ? `${nomeDoModulo(verdict.winner.slug)} venceu (único que resolveu)`
                    : verdict.kind === "neither-solved"
                      ? "Nenhum dos dois encontrou solução"
                      : verdict.kind === "tie"
                        ? `Empate: ${verdict.total} operações cada`
                        : `${nomeDoModulo(verdict.winner.slug)} venceu com ${verdict.winnerOps} operações`}
              </h2>
              <p>
                {!acabou || !verdict
                  ? "Dê o seu palpite. Depois troque a entrada e veja se o resultado muda."
                  : verdict.kind === "only-solved"
                    ? `${nomeDoModulo(verdict.winner.slug)} resolveu em ${verdict.winnerOps} operações. ${nomeDoModulo(verdict.loser.slug)} fez ${verdict.loserOps}, mas não fechou uma solução válida para esta entrada.`
                    : verdict.kind === "neither-solved"
                      ? `Nesta entrada não há solução válida para nenhum dos dois (${nomeDoModulo(modA.slug)}: ${verdict.totalA}; ${nomeDoModulo(modB.slug)}: ${verdict.totalB} operações).`
                      : verdict.kind === "tie"
                        ? "Nesta entrada os dois fazem o mesmo trabalho. Troque a entrada e compare de novo."
                        : `${nomeDoModulo(verdict.loser.slug)} precisou de ${verdict.loserOps}. Troque a entrada e veja se o resultado se mantém.`}
              </p>
              {acabou &&
              verdict &&
              (verdict.kind === "won" || verdict.kind === "tie") &&
              respostaA !== respostaB ? (
                <p>
                  <strong>As respostas não são iguais.</strong> {nomeDoModulo(modA.slug)}: {respostaA}{" "}
                  {nomeDoModulo(modB.slug)}: {respostaB} Menos operações não garante a melhor resposta.
                </p>
              ) : null}
            </section>
          </div>
        </div>
      ) : null}
    </main>
  );
}