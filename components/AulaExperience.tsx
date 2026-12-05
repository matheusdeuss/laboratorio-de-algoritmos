"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { buildLocalTutorResponse, type TutorMode, type TutorResponsePayload } from "../lib/aiTutorEngine";
import {
  getCatalog,
  getLessonHref,
  getLessonName,
  getNextLesson,
  getTrack,
  getTrackForSlug,
  LESSON_IDEAS,
} from "../lib/catalog";
import {
  applyLessonFields,
  buildPredictionQuestions,
  formatVariable,
  getLessonFields,
  summarizeOutcome,
} from "../lib/lesson";
import { readProgress, writeLessonProgress } from "../lib/progress";
import { getAlgorithmBySlug } from "../lib/registry";
import { computeBenchmarkSeries, runAlgorithmSafely } from "../lib/runner";
import type { AlgorithmInput, GraphEditor } from "../lib/types";
import { AlgorithmErrorBoundary } from "./AlgorithmErrorBoundary";
import { Capa } from "./Capa";
import { Palco } from "./Palco";

const ETAPAS = ["Ideia", "Passo a passo", "Sua vez", "Custo"] as const;
const VELOCIDADES = [
  { valor: "1400", nome: "Lenta" },
  { valor: "800", nome: "Normal" },
  { valor: "300", nome: "Rápida" },
] as const;

function limparTutor(texto: string): string {
  return texto
    .replace(/\*\*/g, "")
    .replace(/`/g, "")
    .replace(/\*/g, "")
    .replace("no gráfico logo abaixo", "na etapa Custo");
}

function camposDe(input: AlgorithmInput, editor?: GraphEditor): Record<string, string> {
  return Object.fromEntries(
    getLessonFields(input, editor).map((campo) => [campo.id, campo.valor])
  );
}

export function AulaExperience({
  slug,
}: {
  readonly slug: string;
}): React.ReactNode {
  const mod = getAlgorithmBySlug(slug);
  const entradaInicial = mod?.presets[0]?.input ?? null;
  const [entrada, setEntrada] = useState<AlgorithmInput | null>(entradaInicial);
  const [presetId, setPresetId] = useState("0");
  const [valores, setValores] = useState<Record<string, string>>(
    entradaInicial ? camposDe(entradaInicial, mod?.graphEditor) : {}
  );
  const [etapa, setEtapa] = useState(1);
  const [passo, setPasso] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [velocidade, setVelocidade] = useState("800");
  const [aba, setAba] = useState<"codigo" | "tutor">("codigo");
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [duvida, setDuvida] = useState("");
  const [resposta, setResposta] = useState<TutorResponsePayload | null>(null);
  const [q, setQ] = useState(0);
  const [escolha, setEscolha] = useState<number | null>(null);
  const [acertos, setAcertos] = useState(0);
  const [fimQuiz, setFimQuiz] = useState(false);
  const [apresentando, setApresentando] = useState(false);

  const execucao = useMemo(
    () => (mod && entrada ? runAlgorithmSafely(mod, entrada) : null),
    [mod, entrada]
  );
  const trace = execucao?.ok ? execucao.trace : null;
  const steps = useMemo(() => trace?.steps ?? [], [trace]);
  const ultimo = Math.max(0, steps.length - 1);
  const indice = Math.min(Math.max(0, passo), ultimo);
  const atual = steps[indice];
  const perguntas = useMemo(() => buildPredictionQuestions(steps), [steps]);
  const questao = perguntas[q];
  const nome = getLessonName(slug);
  const trilha = getTrackForSlug(slug);
  const irmas = trilha ? getCatalog({ trilha: trilha.id }) : [];
  const ideia = LESSON_IDEAS[slug];
  const proximo = getNextLesson(slug);

  useEffect(() => {
    if (!tocando || steps.length === 0) return;
    if (indice >= ultimo) {
      setTocando(false);
      return;
    }
    const timer = window.setTimeout(
      () => setPasso((valor) => Math.min(ultimo, valor + 1)),
      Number(velocidade)
    );
    return () => window.clearTimeout(timer);
  }, [tocando, indice, ultimo, steps.length, velocidade]);

  useEffect(() => {
    const salvo = readProgress().aulas[slug];
    if (salvo) setEtapa(salvo.etapa);
  }, [slug]);

  useEffect(() => {
    if (!apresentando) return;
    const aoTeclar = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setApresentando(false);
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [apresentando]);

  const pontos = useMemo(() => {
    if (!mod || etapa !== 4) return [];
    return computeBenchmarkSeries([mod])[0]?.points ?? [];
  }, [mod, etapa]);

  if (!mod || !entradaInicial) {
    return (
      <main className="container-v2 pagina-simples">
        <h1>Aula não encontrada</h1>
        <p>O algoritmo solicitado não está no catálogo.</p>
        <Link href="/trilhas" className="botao-primario">
          Ver todas as trilhas
        </Link>
      </main>
    );
  }

  function sincronizar(input: AlgorithmInput): void {
    setValores(camposDe(input, mod?.graphEditor));
  }

  function carregar(
    novo: AlgorithmInput,
    novoPreset: string,
    mensagem?: string
  ): boolean {
    if (!mod) return false;
    const resultado = runAlgorithmSafely(mod, novo);
    if (!resultado.ok) {
      setErro(resultado.error);
      setTocando(false);
      return false;
    }
    setEntrada(novo);
    setPresetId(novoPreset);
    sincronizar(novo);
    setPasso(0);
    setTocando(false);
    setErro("");
    setAviso(mensagem ?? "");
    setResposta(null);
    setQ(0);
    setEscolha(null);
    setAcertos(0);
    setFimQuiz(false);
    return true;
  }

  function mudarEtapa(numero: number): void {
    setTocando(false);
    setEtapa(numero);
    const concluida = readProgress().aulas[slug]?.concluida ?? false;
    writeLessonProgress(slug, numero, concluida);
  }

  function aplicar(event: React.FormEvent): void {
    event.preventDefault();
    if (!entrada) return;
    const resultado = applyLessonFields(entrada, valores, mod?.graphEditor);
    if (!resultado.ok) {
      setErro(resultado.error);
      return;
    }
    carregar(resultado.value, "custom", resultado.warning);
  }

  function irPara(novo: number): void {
    setTocando(false);
    setPasso(Math.max(0, Math.min(ultimo, novo)));
  }

  function tocar(): void {
    if (tocando) {
      setTocando(false);
      return;
    }
    if (ultimo <= 0) return;
    if (indice >= ultimo) setPasso(0);
    setTocando(true);
    writeLessonProgress(slug, 2, false);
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
      irPara(indice + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      irPara(indice - 1);
    } else if (event.key === " ") {
      event.preventDefault();
      tocar();
    } else if (event.key === "r" || event.key === "R") {
      event.preventDefault();
      irPara(0);
    }
  }

  function pedirTutor(modo: TutorMode, pergunta: string): void {
    if (!mod || !atual) return;
    setResposta(
      buildLocalTutorResponse(mod, {
        slug,
        mode: modo,
        question: pergunta,
        stepContext: {
          stepIndex: indice,
          totalSteps: steps.length,
          activeLine: atual.activeLine,
          narration: atual.narration,
          comparisons: atual.metrics.comparisons,
          writes: atual.metrics.writes,
          totalOperations: atual.metrics.totalOperations,
          variables: atual.variables,
        },
      })
    );
    setAba("tutor");
  }

  function responder(numero: number): void {
    if (escolha !== null || !questao) return;
    setEscolha(numero);
    if (numero === questao.certa) setAcertos((valor) => valor + 1);
  }

  function proximaPergunta(): void {
    if (fimQuiz) {
      mudarEtapa(4);
      return;
    }
    if (q >= perguntas.length - 1) {
      setFimQuiz(true);
      writeLessonProgress(slug, 3, false);
      return;
    }
    setQ((valor) => valor + 1);
    setEscolha(null);
  }

  const visual = atual?.visual;
  const ultimaNarracao =
    atual && trace
      ? indice === ultimo
        ? `${atual.narration} ${summarizeOutcome(trace.outcome)}`
        : atual.narration
      : "";
  const p0 = pontos[0];
  const p1 = pontos[pontos.length - 1];
  const topo = Math.max(1, ...pontos.map((ponto) => ponto.operations));
  const visualQuiz = questao
    ? escolha === null
      ? questao.visual
      : questao.depois
    : visual;

  return (
    <div className="aula-v2">
      <div className="aula-layout">
        <aside className="aula-lateral">
          <div className="etapas-trilho" role="group" aria-label="Etapas da aula">
            {ETAPAS.map((nomeEtapa, index) => (
              <button
                key={nomeEtapa}
                type="button"
                className="etapa-botao"
                aria-current={etapa === index + 1 ? "step" : undefined}
                onClick={() => mudarEtapa(index + 1)}
              >
                <span className="etapa-numero">{index + 1}</span>
                <span>{nomeEtapa}</span>
              </button>
            ))}
          </div>
          <nav className="aula-trilha-nav" aria-label="Aulas da trilha">
            <Link href={trilha ? `/trilhas/${trilha.id}` : "/trilhas"} className="aula-trilha-nome">
              {trilha?.nome ?? "Trilhas"}
            </Link>
            {irmas.map((irma) => (
              <Link
                key={irma.slug}
                href={getLessonHref(irma.slug)}
                aria-current={irma.slug === slug ? "page" : undefined}
                className="aula-irma"
              >
                {irma.nome}
                {irma.status === "em-construcao" ? " · em construção" : ""}
              </Link>
            ))}
          </nav>
          <Link href="/trilhas" className="aula-todas">
            Todas as trilhas
          </Link>
        </aside>

        <main className="aula-principal">
          <header className="aula-cabecalho">
            <h1>{nome}</h1>
            <div className="aula-acoes">
              <button
                type="button"
                className="botao-contorno"
                onClick={() => {
                  setTocando(false);
                  setApresentando(true);
                }}
              >
                Apresentar
              </button>
              <Link
                href={`/professores?algoritmo=${slug}`}
                className="botao-contorno"
              >
                Levar para o slide
              </Link>
            </div>
          </header>

          {etapa === 1 ? (
            <section className="aula-ideia">
              <div className="aula-ideia-texto">
                <h2>{ideia?.titulo ?? nome}</h2>
                {(ideia?.paragrafos ?? [mod.summary, mod.invariant]).map(
                  (paragrafo) => (
                    <p key={paragrafo}>{paragrafo}</p>
                  )
                )}
                <dl>
                  {(ideia?.termos ?? []).map(([termo, definicao]) => (
                    <div key={termo}>
                      <dt>{termo}</dt>
                      <dd>{definicao}</dd>
                    </div>
                  ))}
                  <div>
                    <dt>O que nunca deixa de ser verdade</dt>
                    <dd>{mod.invariant}</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  className="botao-primario"
                  onClick={() => mudarEtapa(2)}
                >
                  Ver funcionando
                </button>
              </div>
              <div className="aula-ideia-capa">
                <Capa slug={slug} titulo={`Rastro de ${nome}`} />
              </div>
            </section>
          ) : null}

          {etapa === 2 ? (
            <section className="aula-passo-grid">
              <div className="aula-palco-coluna">
                <form className="aula-form" onSubmit={aplicar}>
                  <label className="campo-label aula-preset">
                    Exemplo
                    <select
                      className="campo-select"
                      value={presetId}
                      onChange={(event) => {
                        const valor = event.target.value;
                        if (valor === "custom") {
                          setPresetId(valor);
                          return;
                        }
                        const preset = mod.presets[Number(valor)];
                        if (preset) carregar(preset.input, valor);
                      }}
                    >
                      {mod.presets.map((preset, index) => (
                        <option key={preset.id} value={String(index)}>
                          {preset.label}
                        </option>
                      ))}
                      {presetId === "custom" ? (
                        <option value="custom">Seu exemplo</option>
                      ) : null}
                    </select>
                  </label>
                  {entrada
                    ? getLessonFields(entrada, mod.graphEditor).map((campo) => (
                        <label
                          key={campo.id}
                          className="campo-label"
                          style={{ flexBasis: campo.largura }}
                        >
                          {campo.rotulo}
                          {campo.opcoes ? (
                            <select
                              className="campo-select"
                              value={valores[campo.id] ?? campo.valor}
                              onChange={(event) =>
                                setValores((atuais) => ({
                                  ...atuais,
                                  [campo.id]: event.target.value,
                                }))
                              }
                            >
                              {campo.opcoes.map((opcao) => (
                                <option key={opcao} value={opcao}>
                                  {opcao}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              className="campo-entrada"
                              value={valores[campo.id] ?? campo.valor}
                              onChange={(event) =>
                                setValores((atuais) => ({
                                  ...atuais,
                                  [campo.id]: event.target.value,
                                }))
                              }
                            />
                          )}
                        </label>
                      ))
                    : null}
                  <button type="submit" className="botao-contorno aula-usar">
                    Usar
                  </button>
                </form>
                {erro ? (
                  <p role="alert" className="alerta-erro">
                    {erro}
                  </p>
                ) : null}
                {aviso ? (
                  <p role="status" className="alerta-aviso">
                    {aviso}
                  </p>
                ) : null}
                {!execucao?.ok ? (
                  <p role="alert" className="alerta-erro">
                    {execucao?.error ?? "Não foi possível gerar os passos."}
                  </p>
                ) : null}

                {visual && atual && trace ? (
                  <div
                    className="palco-moldura"
                    tabIndex={0}
                    onKeyDown={tecla}
                    aria-label="Animação. Espaço reproduz ou pausa, setas mudam o passo, R reinicia."
                  >
                    <AlgorithmErrorBoundary key={slug} moduleName={nome}>
                      <Palco
                        visual={visual}
                        tema="escuro"
                        alt="clamp(240px, calc(100vh - 440px), 900px)"
                      />
                    </AlgorithmErrorBoundary>
                    <p className="palco-narracao" aria-live="polite">
                      {ultimaNarracao}
                    </p>
                    <div className="palco-linha-tempo">
                      <input
                        type="range"
                        aria-label="Linha do tempo"
                        min={0}
                        max={ultimo}
                        value={indice}
                        onChange={(event) => irPara(Number(event.target.value))}
                      />
                      <span>
                        passo {indice + 1} de {steps.length}
                      </span>
                    </div>
                    <div className="palco-controles">
                      <button type="button" onClick={() => irPara(indice - 1)}>
                        Anterior
                      </button>
                      <button
                        type="button"
                        className="palco-proximo"
                        onClick={() => irPara(indice + 1)}
                      >
                        Próximo passo
                      </button>
                      <button type="button" onClick={tocar}>
                        {tocando ? "Pausar" : "Reproduzir"}
                      </button>
                      <button type="button" onClick={() => irPara(0)}>
                        Reiniciar
                      </button>
                      <select
                        aria-label="Velocidade"
                        value={velocidade}
                        onChange={(event) => {
                          setVelocidade(event.target.value);
                        }}
                      >
                        {VELOCIDADES.map((item) => (
                          <option key={item.valor} value={item.valor}>
                            {item.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                    {trace.truncated ? (
                      <p className="palco-truncado">
                        A animação mostra os primeiros {steps.length} passos; o
                        resultado final está completo.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <aside className="painel-apoio">
                <div className="painel-abas" role="group" aria-label="Painel de apoio">
                  {(["codigo", "tutor"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={aba === item}
                      onClick={() => setAba(item)}
                    >
                      {item === "codigo" ? "Código" : "Tutor"}
                    </button>
                  ))}
                </div>

                {aba === "codigo" && atual ? (
                  <div className="painel-codigo">
                    <ol>
                      {mod.pseudocode.map((linha, index) => {
                        const ativa = atual.activeLine === index + 1;
                        return (
                          <li
                            key={`${index}-${linha}`}
                            aria-current={ativa ? "step" : undefined}
                            className={ativa ? "ativa" : undefined}
                          >
                            <span>{index + 1}</span>
                            <code>{linha}</code>
                          </li>
                        );
                      })}
                    </ol>
                    <div className="painel-variaveis">
                      <h2>Variáveis agora</h2>
                      <div>
                        {Object.entries(atual.variables).length === 0 ? (
                          <span>Nenhuma variável auxiliar neste passo.</span>
                        ) : (
                          Object.entries(atual.variables).map(([chave, valor]) => (
                            <span key={chave}>
                              {chave} = <strong>{formatVariable(valor)}</strong>
                            </span>
                          ))
                        )}
                      </div>
                      <p>
                        {atual.metrics.comparisons} comparações +{" "}
                        {atual.metrics.writes} escritas ={" "}
                        <strong>
                          {atual.metrics.totalOperations} operações
                        </strong>
                      </p>
                    </div>
                  </div>
                ) : null}

                {aba === "tutor" ? (
                  <div className="painel-tutor">
                    <div className="tutor-pedidos">
                      <button
                        type="button"
                        onClick={() => pedirTutor("explain", "")}
                      >
                        Explicar este passo
                      </button>
                      <button
                        type="button"
                        onClick={() => pedirTutor("counterfactual", "")}
                      >
                        E se a entrada dobrar?
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          pedirTutor("generate-input", "pior caso adversário")
                        }
                      >
                        Gerar um caso difícil
                      </button>
                    </div>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        if (duvida.trim()) pedirTutor("explain", duvida.trim());
                      }}
                    >
                      <label>
                        Sua pergunta sobre este passo
                        <textarea
                          rows={2}
                          value={duvida}
                          onChange={(event) => setDuvida(event.target.value)}
                          placeholder="Ex.: por que este valor mudou?"
                        />
                      </label>
                      <button type="submit" className="botao-primario">
                        Perguntar
                      </button>
                    </form>
                    <div aria-live="polite" className="tutor-resposta">
                      <p>
                        {resposta
                          ? limparTutor(resposta.answer)
                          : `Pergunte com suas palavras ou escolha um pedido. A resposta usa o passo ${
                              indice + 1
                            }, que está na tela.`}
                      </p>
                      {resposta ? (
                        <ul>
                          {resposta.highlights.map((ponto) => (
                            <li key={ponto}>{limparTutor(ponto)}</li>
                          ))}
                        </ul>
                      ) : null}
                      {resposta?.generatedInput ? (
                        <button
                          type="button"
                          className="botao-contorno"
                          onClick={() => {
                            if (resposta.generatedInput) {
                              carregar(
                                resposta.generatedInput.input,
                                "custom",
                                `Cenário aplicado: ${resposta.generatedInput.label}`
                              );
                              setAba("codigo");
                            }
                          }}
                        >
                          Usar este caso
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </aside>
            </section>
          ) : null}

          {etapa === 3 ? (
            <section className="aula-quiz-grid">
              <div className="aula-quiz-palco">
                {visualQuiz ? (
                  <Palco
                    visual={visualQuiz}
                    tema="escuro"
                    alt="clamp(240px, calc(100vh - 320px), 900px)"
                  />
                ) : null}
                <p>{questao?.agora ?? "Não há previsões para esta execução."}</p>
              </div>
              <div className="aula-quiz-painel">
                {perguntas.length === 0 ? (
                  <>
                    <h2>Sua vez</h2>
                    <p>
                      Esta execução tem poucos passos para gerar uma previsão. Use
                      outro exemplo ou volte ao passo a passo.
                    </p>
                    <button
                      type="button"
                      className="botao-claro"
                      onClick={() => mudarEtapa(4)}
                    >
                      Ir para Custo
                    </button>
                  </>
                ) : (
                  <>
                    <span className="mono">
                      pergunta {Math.min(q + 1, perguntas.length)} de {perguntas.length}
                    </span>
                    <h2>
                      {fimQuiz
                        ? `Você acertou ${acertos} de ${perguntas.length}`
                        : "O que acontece no próximo passo?"}
                    </h2>
                    {!fimQuiz && questao
                      ? questao.opcoes.map((opcao, index) => {
                          const certa = escolha !== null && index === questao.certa;
                          const errada =
                            escolha === index && index !== questao.certa;
                          return (
                            <button
                              key={`${index}-${opcao}`}
                              type="button"
                              className="quiz-opcao"
                              data-certa={certa ? "true" : undefined}
                              data-errada={errada ? "true" : undefined}
                              disabled={escolha !== null}
                              onClick={() => responder(index)}
                            >
                              {opcao}
                            </button>
                          );
                        })
                      : null}
                    {escolha !== null || fimQuiz ? (
                      <>
                        <p
                          role="status"
                          className={`quiz-retorno ${
                            fimQuiz
                              ? "neutro"
                              : escolha === questao?.certa
                                ? "certo"
                                : "errado"
                          }`}
                        >
                          {fimQuiz
                            ? "Agora veja quanto este algoritmo custa quando a entrada cresce."
                            : escolha === questao?.certa
                              ? "Isso mesmo."
                              : `Quase. O próximo passo é: ${
                                  questao?.opcoes[questao.certa] ?? ""
                                }`}
                        </p>
                        <button
                          type="button"
                          className="botao-claro quiz-avancar"
                          onClick={proximaPergunta}
                        >
                          {fimQuiz
                            ? "Ir para Custo"
                            : q >= perguntas.length - 1
                              ? "Ver resultado"
                              : "Próxima pergunta"}
                        </button>
                      </>
                    ) : null}
                    {!fimQuiz ? (
                      <p className="quiz-placar">Acertos até agora: {acertos}</p>
                    ) : null}
                  </>
                )}
              </div>
            </section>
          ) : null}

          {etapa === 4 ? (
            <section className="aula-custo">
              <div className="aula-custo-texto">
                <h2>
                  {p0 && p1
                    ? `De ${p0.size} para ${p1.size}, o trabalho cresce ${
                        p1.operations /
                        Math.max(1, p0.operations)
                          ? (p1.operations / Math.max(1, p0.operations))
                              .toFixed(1)
                              .replace(".", ",")
                          : "0"
                      } vezes`
                    : "O custo desta execução"}
                </h2>
                <p>
                  O tamanho da entrada cresceu{" "}
                  {p0 && p1
                    ? (p1.size / Math.max(1, p0.size)).toFixed(1).replace(".", ",")
                    : "0"}{" "}
                  vezes. A notação abaixo diz como as operações acompanham esse
                  crescimento. Ela não conta segundos.
                </p>
                <dl>
                  {[
                    ["Melhor caso", mod.complexity.best],
                    ["Caso médio", mod.complexity.average],
                    ["Pior caso", mod.complexity.worst],
                    ["Memória extra", mod.complexity.space],
                    ...(mod.complexity.stable === undefined
                      ? []
                      : [["Estável", mod.complexity.stable ? "sim" : "não"]]),
                  ].map(([rotulo, valor]) => (
                    <div key={rotulo}>
                      <dt>{rotulo}</dt>
                      <dd>{valor}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <figure className="aula-custo-grafico">
                <figcaption>
                  Operações medidas no laboratório, por tamanho da entrada
                </figcaption>
                <div className="custo-barras">
                  {pontos.map((ponto) => (
                    <div key={ponto.size}>
                      <span>{ponto.operations.toLocaleString("pt-BR")}</span>
                      <div
                        style={{
                          height: `${Math.max(1, (ponto.operations / topo) * 86)}%`,
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="custo-rotulos">
                  {pontos.map((ponto) => (
                    <span key={ponto.size}>{ponto.size}</span>
                  ))}
                </div>
              </figure>
              <div className="aula-custo-acoes">
                <Link
                  href={proximo.href}
                  className="botao-primario"
                  onClick={() => writeLessonProgress(slug, 4, true)}
                >
                  Concluir e ir para {proximo.nome}
                </Link>
                <Link href="/arena" className="botao-contorno">
                  Comparar na Arena
                </Link>
              </div>
            </section>
          ) : null}
        </main>
      </div>

      {apresentando && visual ? (
        <div
          className="apresentacao"
          role="dialog"
          aria-modal="true"
          aria-label="Modo apresentação"
        >
          <header>
            <strong>Modo apresentação</strong>
            <button type="button" onClick={() => setApresentando(false)}>
              Voltar para a aula
            </button>
          </header>
          <div className="apresentacao-slide">
            <Palco
              visual={visual}
              tema="escuro"
              alt="clamp(260px, calc(100vh - 250px), 850px)"
            />
            <p aria-live="polite">{ultimaNarracao}</p>
            <div>
              <button type="button" onClick={() => irPara(indice - 1)}>
                Anterior
              </button>
              <button type="button" onClick={tocar}>
                {tocando ? "Pausar" : indice === ultimo ? "Recomeçar" : "Reproduzir"}
              </button>
              <button type="button" onClick={() => irPara(indice + 1)}>
                Próximo passo
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AulaEmConstrucao({
  slug,
}: {
  readonly slug: string;
}): React.ReactNode {
  const entry = getCatalog().find((item) => item.slug === slug);
  const trilha = entry ? getTrack(entry.trilhas[0] ?? "") : undefined;
  return (
    <main className="container-v2 aula-construcao">
      <span
        className="aula-construcao-marca"
        style={{ background: trilha?.cor ?? "#D8DEEB" }}
      >
        {entry?.nome ?? "Algoritmo"}
      </span>
      <h1>Esta aula está sendo construída</h1>
      <p>
        {entry?.texto ?? "O conteúdo ainda não passou por todos os testes."}{" "}
        Enquanto isso, escolha outra aula da mesma trilha.
      </p>
      <div>
        <Link href="/trilhas" className="botao-primario">
          Ver todas as trilhas
        </Link>
        {trilha ? (
          <Link href={`/trilhas/${trilha.id}`} className="botao-contorno">
            Voltar para {trilha.nome}
          </Link>
        ) : null}
      </div>
    </main>
  );
}