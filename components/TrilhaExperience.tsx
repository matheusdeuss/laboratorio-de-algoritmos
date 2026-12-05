"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Capa } from "./Capa";
import type { CatalogEntry, Track } from "../lib/catalog";
import { readProgress, type ProgressData } from "../lib/progress";
import type { BenchmarkSeries } from "../lib/types";

const fmt = new Intl.NumberFormat("pt-BR");

function vezes(valor: number): string {
  return valor.toFixed(1).replace(".", ",");
}

export function TrilhaExperience({
  track,
  aulas,
  series,
}: {
  readonly track: Track;
  readonly aulas: readonly CatalogEntry[];
  readonly series: readonly BenchmarkSeries[];
}): React.ReactNode {
  const [progresso, setProgresso] = useState<ProgressData | null>(null);
  const [indice, setIndice] = useState(3);
  /* Nestas trilhas cada algoritmo resolve um problema diferente: o gráfico mostra um por vez. */
  const dp = track.id !== "sorting" && track.id !== "searching" && track.id !== "graphs";
  const sizes = series[0]?.points.map((point) => point.size) ?? [];
  const maxIndice = Math.max(0, (dp ? series.length : sizes.length) - 1);
  const k = Math.min(indice, maxIndice);

  useEffect(() => {
    const atualizar = (): void => setProgresso(readProgress());
    atualizar();
    window.addEventListener("storage", atualizar);
    return () => window.removeEventListener("storage", atualizar);
  }, []);

  const grafico = useMemo(() => {
    if (series.length === 0) return null;
    if (dp) {
      const serie = series[k];
      if (!serie) return null;
      const pontos = serie.points;
      const teto = Math.max(1, ...pontos.map((point) => point.operations));
      const primeiro = pontos[0];
      const ultimo = pontos[pontos.length - 1];
      return {
        rotulo: "Algoritmo",
        opcoes: series.map((item, index) => ({ nome: item.name, indice: index })),
        barras: pontos.map((ponto) => ({
          nome: `tamanho ${fmt.format(ponto.size)}`,
          valor: fmt.format(ponto.operations),
          largura: (ponto.operations / teto) * 100,
        })),
        frase:
          primeiro && ultimo
            ? `${serie.name}: o tamanho cresce ${vezes(
                ultimo.size / Math.max(1, primeiro.size)
              )} vezes e as operações crescem ${vezes(
                ultimo.operations / Math.max(1, primeiro.operations)
              )} vezes.`
            : "",
      };
    }

    const teto = Math.max(
      1,
      ...series.map((serie) =>
        Math.max(0, ...serie.points.map((point) => point.operations))
      )
    );
    const barras = series.map((serie) => {
      const ponto = serie.points[k] ?? serie.points[serie.points.length - 1];
      return {
        nome: serie.name,
        valor: fmt.format(ponto?.operations ?? 0),
        largura: ((ponto?.operations ?? 0) / teto) * 100,
      };
    });
    const ordenadas = [...series].sort(
      (a, b) =>
        (b.points[k]?.operations ?? 0) - (a.points[k]?.operations ?? 0)
    );
    const maior = ordenadas[0];
    const menor = ordenadas[ordenadas.length - 1];
    const size = sizes[k] ?? sizes[sizes.length - 1] ?? 0;
    const unidade = track.id === "graphs" ? "vértices" : "itens";
    const mesma =
      (maior?.points[k]?.operations ?? 0) ===
      (menor?.points[k]?.operations ?? 0);
    return {
      rotulo: "Tamanho da entrada",
      opcoes: sizes.map((sizeOpcao, index) => ({
        nome: fmt.format(sizeOpcao),
        indice: index,
      })),
      barras,
      frase:
        maior && menor
          ? mesma
            ? `Com ${fmt.format(size)} ${unidade}, os ${
                series.length
              } fazem o mesmo número de operações.`
            : `Com ${fmt.format(size)} ${unidade}, ${maior.name} faz ${vezes(
                (maior.points[k]?.operations ?? 0) /
                  Math.max(1, menor.points[k]?.operations ?? 0)
              )} vezes o trabalho de ${menor.name}.`
          : "",
    };
  }, [dp, k, series, sizes, track.id]);

  return (
    <>
      <section className="trilha-hero" style={{ background: track.cor }}>
        <div className="trilha-hero-inner">
          <nav aria-label="Você está em" className="trilha-breadcrumb">
            <Link href="/trilhas">Trilhas</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{track.nome}</span>
          </nav>
          <div className="trilha-hero-conteudo">
            <div>
              <h1>{track.nome}</h1>
              <p>{track.intro}</p>
            </div>
            <div className="trilha-antes">
              <h2>O que você precisa saber antes</h2>
              <ul>
                {track.antes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <main className="trilha-conteudo">
        <section className="trilha-aulas">
          <h2>Aulas</h2>
          <ol>
            {aulas.map((aula, index) => {
              const progressoAula = progresso?.aulas[aula.slug];
              const emConstrucao = aula.status === "em-construcao";
              const emAndamento = Boolean(progressoAula);
              const estado = emConstrucao
                ? "Em construção: o conteúdo ainda não executa."
                : progressoAula?.concluida
                  ? `Aula concluída · etapa ${progressoAula.etapa} de 4.`
                  : progressoAula
                    ? `Em andamento: etapa ${progressoAula.etapa} de 4.`
                    : "Pronta para começar.";
              const acao = emConstrucao
                ? "Ver previsão"
                : progressoAula?.concluida
                  ? "Rever aula"
                  : emAndamento
                    ? "Continuar"
                    : "Abrir aula";
              return (
                <li key={aula.slug}>
                  <Capa slug={aula.slug} />
                  <h3>
                    {index + 1}. {aula.nome}
                  </h3>
                  <p>{aula.texto}</p>
                  <p className="trilha-aula-estado">{estado}</p>
                  <Link
                    href={`/aula/${aula.slug}`}
                    className={
                      emAndamento && !emConstrucao
                        ? "botao-primario"
                        : "botao-contorno"
                    }
                  >
                    {acao}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>

        {grafico ? (
          <section className="trilha-crescimento">
            <div className="trilha-crescimento-texto">
              <h2>O que acontece quando a entrada cresce?</h2>
              <p>
                {dp
                  ? "Cada algoritmo tem uma entrada diferente. Escolha um e veja o custo em cada tamanho."
                  : "Mude o tamanho da entrada e compare quantas operações cada algoritmo faz."}
              </p>
              <div
                role="group"
                aria-label={grafico.rotulo}
                className="crescimento-opcoes"
              >
                {grafico.opcoes.map((opcao) => (
                  <button
                    key={`${opcao.indice}-${opcao.nome}`}
                    type="button"
                    aria-pressed={opcao.indice === k}
                    onClick={() => setIndice(opcao.indice)}
                  >
                    {opcao.nome}
                  </button>
                ))}
              </div>
              <p aria-live="polite" className="crescimento-frase">
                {grafico.frase}
              </p>
            </div>
            <div className="trilha-barras">
              {grafico.barras.map((barra) => (
                <div key={barra.nome}>
                  <span>
                    <strong>{barra.nome}</strong>
                    <span>{barra.valor} operações</span>
                  </span>
                  <span
                    className="trilha-barra"
                    style={{ width: `${Math.max(0.5, barra.largura)}%` }}
                  />
                </div>
              ))}
              <p>Operações são comparações mais escritas, medidas pelo laboratório.</p>
            </div>
          </section>
        ) : null}
      </main>
    </>
  );
}