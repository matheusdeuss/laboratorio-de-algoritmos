import React from "react";
import Link from "next/link";
import { Capa } from "../components/Capa";
import { ContinuarCard } from "../components/ContinuarCard";
import { HeroSlide } from "../components/HeroSlide";
import {
  getCatalog,
  getCatalogEntry,
  getLessonHref,
  getLessonName,
  getTrackHref,
  TRACKS,
} from "../lib/catalog";
import { summarizeOutcome } from "../lib/lesson";
import { getAlgorithmBySlug } from "../lib/registry";
import { runAlgorithmSafely } from "../lib/runner";

const CAPA_DA_TRILHA: Readonly<Record<string, string>> = {
  sorting: "merge-sort",
  searching: "binary-search",
  graphs: "dijkstra",
  dp: "lcs",
  gulosos: "selecao-atividades",
  arvores: "prim",
  ordem: "coloracao-gulosa",
  fluxo: "ford-fulkerson",
  estrutura: "euler-hamilton",
};

const DISCIPLINAS = [
  {
    nome: "Algoritmos e Programação",
    texto: "Você já conhece vetor e laço. Isso basta para começar.",
    slugs: ["linear-search", "bubble-sort", "binary-search", "jump-search"],
  },
  {
    nome: "Estruturas de Dados",
    texto: "Recursão, pilha, fila e grafos em movimento.",
    slugs: ["merge-sort", "quick-sort", "bfs", "dfs"],
  },
  {
    nome: "Projeto e Análise de Algoritmos",
    texto: "Escolhas gulosas, tabelas e comparação de custo.",
    slugs: [
      "maxmin",
      "selecao-atividades",
      "mochila-fracionaria",
      "troco-guloso",
      "kruskal",
      "troco-minimo",
      "knapsack-01",
    ],
    extras: [{ nome: "Análise de custo", href: "/analise" }],
  },
  {
    nome: "Algoritmos em Grafos",
    texto: "Árvores, caminhos, cores, fluxo e emparelhamento.",
    slugs: [
      "kruskal",
      "ordenacao-topologica",
      "edmonds-karp",
      "emparelhamento-bipartido",
    ],
  },
] as const;

const ETAPAS = [
  ["Ideia", "Uma comparação do dia a dia e as palavras novas explicadas."],
  ["Passo a passo", "A animação, o pseudocódigo e as variáveis andam juntos."],
  ["Sua vez", "Você prevê o próximo movimento antes do algoritmo."],
  ["Custo", "Conte as operações e entenda o que O(n²) quer dizer."],
] as const;

export default function HomePage(): React.ReactNode {
  const bubble = getAlgorithmBySlug("bubble-sort");
  const entrada = bubble?.presets[0]?.input;
  const execucao =
    bubble && entrada ? runAlgorithmSafely(bubble, entrada) : null;
  const steps = execucao?.ok ? execucao.trace.steps : [];
  const resumo = execucao?.ok
    ? summarizeOutcome(execucao.trace.outcome)
    : "";
  const prontos = getCatalog({ apenasProntos: true });
  const emConstrucao = getCatalog().length - prontos.length;
  const duelo = ["bubble-sort", "merge-sort"].flatMap((slug) => {
    const mod = getAlgorithmBySlug(slug);
    if (!mod || !entrada) return [];
    const corrida = runAlgorithmSafely(mod, entrada);
    return corrida.ok ? [{ nome: mod.name, operacoes: corrida.trace.totalOperations }] : [];
  });
  const teto = Math.max(1, ...duelo.map((item) => item.operacoes));
  const trilhasProntas = new Set(prontos.flatMap((entry) => entry.trilhas));
  const nomes = Object.fromEntries(
    prontos.map((entry) => [entry.slug, entry.nome])
  );

  return (
    <>
      <main className="inicio">
        <section className="hero">
          <div className="hero-texto">
            <h1>Entenda algoritmos vendo cada passo.</h1>
            <p>
              Avance, volte e pause a execução no seu ritmo. O pseudocódigo
              acompanha a animação e cada passo vem explicado em português
              simples.
            </p>
            <div className="hero-acoes">
              <Link href="/aula/bubble-sort" className="botao-primario">
                Começar do zero
              </Link>
              <Link href="/trilhas" className="botao-contorno">
                Ver todas as trilhas
              </Link>
            </div>
          </div>
          <div className="hero-demonstracao">
            <HeroSlide
              nome="Bubble Sort"
              steps={steps}
              inicio={4}
              resumo={resumo}
            />
          </div>
        </section>

        <ContinuarCard nomes={nomes} />

        <section className="secao-disciplinas">
          <h2>Comece pela disciplina que você está cursando</h2>
          <div className="disciplinas-grid">
            {DISCIPLINAS.map((disciplina) => (
              <article key={disciplina.nome} className="disciplina-card">
                <h3>{disciplina.nome}</h3>
                <p>{disciplina.texto}</p>
                <div className="disciplina-links">
                  {disciplina.slugs.map((slug) => {
                    const entry = getCatalogEntry(slug);
                    if (!entry) return null;
                    return (
                      <Link key={slug} href={getLessonHref(slug)}>
                        {entry.nome}
                        {entry.status === "em-construcao" ? (
                          <small>em construção</small>
                        ) : null}
                      </Link>
                    );
                  })}
                  {"extras" in disciplina
                    ? disciplina.extras.map((extra) => (
                        <Link key={extra.href} href={extra.href}>
                          {extra.nome}
                        </Link>
                      ))
                    : null}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="secao-perguntas">
          <h2>Ou pela pergunta que você quer responder</h2>
          <div className="perguntas-grid">
            {TRACKS.map((track) => {
              const capa = CAPA_DA_TRILHA[track.id] ?? "bubble-sort";
              return (
                <Link
                  key={track.id}
                  href={getTrackHref(track.id)}
                  className="pergunta-card"
                >
                  <span className="pergunta-capa">
                    <Capa slug={capa} />
                  </span>
                  <span className="pergunta-texto">
                    <strong>{track.pergunta}</strong>
                    <span>{track.nome}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="secao-etapas">
          <h2>Toda aula segue quatro etapas</h2>
          <ol>
            {ETAPAS.map(([nome, texto], index) => (
              <li key={nome}>
                <span>{index + 1}</span>
                <strong>{nome}</strong>
                <p>{texto}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="chamadas-grid">
          <section className="chamada-arena">
            <h2>Mesma entrada, dois algoritmos</h2>
            <p>
              Na Arena você escolhe dois algoritmos e vê quem termina com menos
              operações.
            </p>
            {duelo.map((item) => (
              <div key={item.nome}>
                <div className="arena-exemplo">
                  <span>
                    <strong>{item.nome}</strong>
                    <span>{item.operacoes} operações</span>
                  </span>
                  <span className="arena-barra" style={{ width: `${(item.operacoes / teto) * 100}%` }} />
                </div>
              </div>
            ))}
            <Link href="/arena" className="botao-amarelo">
              Abrir a Arena
            </Link>
          </section>
          <section className="chamada-professor">
            <h2>Dá aula? Leve a animação para o seu slide</h2>
            <p>
              Escolha o algoritmo, o exemplo e o passo inicial. O laboratório
              entrega um HTML interativo para colar na apresentação, e você
              avança com o passador.
            </p>
            <Link href="/professores" className="botao-claro">
              Montar um slide
            </Link>
          </section>
        </div>
      </main>
      <footer className="rodape">
        <span>
          Laboratório de Algoritmos: {prontos.length} aulas prontas em{" "}
          {trilhasProntas.size} trilhas
          {emConstrucao > 0 ? `, com mais ${emConstrucao} em construção` : ""}.
        </span>
        <a href="https://github.com/matheusdeuss/laboratorio-de-algoritmos">
          Código no GitHub
        </a>
      </footer>
    </>
  );
}