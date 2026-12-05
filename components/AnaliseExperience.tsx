 "use client";

import React, { useState } from "react";
import {
  classesDeCrescimento,
  executarLaco,
  LOOP_EXAMPLES,
  numeroGrande,
  resolverRecorrencia,
} from "../lib/analise";

type TipoRecorrencia = "dividir" | "diminuir";

const CAMPOS_DIVIDIR = [
  { id: "a", rotulo: "Chamadas (a)", min: 1, max: 16 },
  { id: "b", rotulo: "Divisor (b)", min: 2, max: 8 },
  { id: "c", rotulo: "Expoente de n", min: 0, max: 4 },
  { id: "k", rotulo: "Expoente do log", min: 0, max: 2 },
] as const;

const CAMPOS_DIMINUIR = [
  { id: "a", rotulo: "Chamadas (a)", min: 1, max: 4 },
  { id: "c", rotulo: "Expoente de n", min: 0, max: 3 },
] as const;

const EXEMPLOS_DIVIDIR = [
  { nome: "Busca Binária", a: 1, b: 2, c: 0, k: 0 },
  { nome: "Merge Sort", a: 2, b: 2, c: 1, k: 0 },
  { nome: "MaxMin recursivo", a: 2, b: 2, c: 0, k: 0 },
  { nome: "Strassen", a: 7, b: 2, c: 2, k: 0 },
] as const;

const EXEMPLOS_DIMINUIR = [
  { nome: "Fatorial", a: 1, c: 0 },
  { nome: "Quick Sort, pior caso", a: 1, c: 1 },
  { nome: "Torre de Hanói", a: 2, c: 0 },
] as const;

function inteiro(texto: string): number {
  return Number.parseInt(texto, 10);
}

export function AnaliseExperience(): React.ReactNode {
  const [lacoIndice, setLacoIndice] = useState(2);
  const [n, setN] = useState(8);
  const [m, setM] = useState(16);
  const [tipo, setTipo] = useState<TipoRecorrencia>("dividir");
  const [dividir, setDividir] = useState({ a: 2, b: 2, c: 1, k: 0 });
  const [diminuir, setDiminuir] = useState({ a: 1, c: 1 });

  const laco = LOOP_EXAMPLES[lacoIndice] ?? LOOP_EXAMPLES[0];
  if (!laco) {
    return <main className="analise-pagina">Exemplos de laço indisponíveis.</main>;
  }

  const conta = executarLaco(laco, n);
  const contaDobro = executarLaco(laco, n * 2);
  const vezes = conta > 0 ? contaDobro / conta : 0;
  const classes = classesDeCrescimento(m);
  const recorrencia =
    tipo === "dividir"
      ? ({ tipo, ...dividir } as const)
      : ({ tipo, ...diminuir } as const);
  const solucao = resolverRecorrencia(recorrencia);

  return (
    <main className="analise-pagina">
      <header className="analise-cabecalho">
        <h1>Análise</h1>
        <p>
          Conte as operações, compare o crescimento e resolva recorrências passo
          a passo.
        </p>
      </header>

      <section className="analise-secao" aria-labelledby="titulo-lacos">
        <h2 id="titulo-lacos">Quantas vezes o laço roda?</h2>
        <div className="analise-escolhas" role="group" aria-label="Tipo de laço">
          {LOOP_EXAMPLES.map((item, indice) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={indice === lacoIndice}
              onClick={() => setLacoIndice(indice)}
            >
              {item.nome}
            </button>
          ))}
        </div>
        <div className="analise-lacos-grid">
          <ol className="analise-codigo">
            {laco.codigo.map((linha, indice) => (
              <li
                key={`${indice}-${linha}`}
                className={indice === laco.alvo ? "ativa" : undefined}
              >
                {linha}
              </li>
            ))}
          </ol>
          <div className="analise-contagem">
            <label>
              Tamanho da entrada: n = {n}
              <input
                type="range"
                min={1}
                max={64}
                value={n}
                onChange={(event) => setN(Number(event.target.value))}
              />
            </label>
            <p aria-live="polite">
              <strong>{conta.toLocaleString("pt-BR")}</strong> execuções da linha
              destacada
            </p>
            <p>
              Fórmula: <code>{laco.formula}</code>, que é{" "}
              <code>{laco.classe}</code>.
            </p>
            <p className="analise-dobro">
              Se n dobrar para {n * 2}, serão{" "}
              {contaDobro.toLocaleString("pt-BR")} execuções
              {conta > 0
                ? `, ${vezes.toFixed(1).replace(".", ",")} vezes o valor atual.`
                : "."}
            </p>
          </div>
        </div>
      </section>

      <section className="analise-crescimento" aria-labelledby="titulo-crescimento">
        <div className="analise-crescimento-texto">
          <h2 id="titulo-crescimento">Quem cresce mais rápido?</h2>
          <p>
            Mude n e veja quantas operações cada classe faz. O tempo supõe um
            milhão de operações por segundo.
          </p>
          <label>
            n = {m}
            <input
              type="range"
              min={1}
              max={64}
              value={m}
              onChange={(event) => setM(Number(event.target.value))}
            />
          </label>
        </div>
        <div className="analise-classes">
          {classes.map((classe) => (
            <div key={classe.nome} className="analise-classe">
              <span>
                <strong>{classe.nome}</strong>
                <span>
                  {numeroGrande(classe.operacoes)} operações, {classe.tempo}
                </span>
              </span>
              <span className="analise-classe-trilho" aria-hidden="true">
                <span style={{ width: `${classe.largura}%` }} />
              </span>
            </div>
          ))}
          <p>Escala logarítmica: cada marca vertical vale mil vezes a anterior.</p>
        </div>
      </section>

      <section className="analise-secao" aria-labelledby="titulo-recorrencia">
        <h2 id="titulo-recorrencia">Resolva uma recorrência</h2>
        <div
          className="analise-escolhas"
          role="group"
          aria-label="Tipo de recorrência"
        >
          {(
            [
              ["dividir", "Dividir o problema"],
              ["diminuir", "Diminuir o problema"],
            ] as const
          ).map(([id, nome]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tipo === id}
              onClick={() => setTipo(id)}
            >
              {nome}
            </button>
          ))}
        </div>
        <div className="analise-recorrencia-grid">
          <div className="analise-recorrencia-form">
            <p className="analise-recorrencia-formula">
              {solucao?.recorrencia ?? "Valores fora do intervalo"}
            </p>
            <div className="analise-campos">
              {tipo === "dividir"
                ? CAMPOS_DIVIDIR.map((campo) => (
                    <label key={campo.id}>
                      {campo.rotulo}
                      <select
                        value={String(dividir[campo.id])}
                        onChange={(event) => {
                          const valor = inteiro(event.target.value);
                          setDividir((atual) => ({ ...atual, [campo.id]: valor }));
                        }}
                      >
                        {Array.from(
                          { length: campo.max - campo.min + 1 },
                          (_, indice) => campo.min + indice
                        ).map((valor) => (
                          <option key={valor} value={String(valor)}>
                            {valor}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))
                : CAMPOS_DIMINUIR.map((campo) => (
                    <label key={campo.id}>
                      {campo.rotulo}
                      <select
                        value={String(diminuir[campo.id])}
                        onChange={(event) => {
                          const valor = inteiro(event.target.value);
                          setDiminuir((atual) => ({ ...atual, [campo.id]: valor }));
                        }}
                      >
                        {Array.from(
                          { length: campo.max - campo.min + 1 },
                          (_, indice) => campo.min + indice
                        ).map((valor) => (
                          <option key={valor} value={String(valor)}>
                            {valor}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
            </div>
            <div className="analise-exemplos">
              <strong>Exemplos</strong>
              <div>
                {tipo === "dividir"
                  ? EXEMPLOS_DIVIDIR.map((exemplo) => (
                      <button
                        key={exemplo.nome}
                        type="button"
                        onClick={() =>
                          setDividir({
                            a: exemplo.a,
                            b: exemplo.b,
                            c: exemplo.c,
                            k: exemplo.k,
                          })
                        }
                      >
                        {exemplo.nome}
                      </button>
                    ))
                  : EXEMPLOS_DIMINUIR.map((exemplo) => (
                      <button
                        key={exemplo.nome}
                        type="button"
                        onClick={() =>
                          setDiminuir({ a: exemplo.a, c: exemplo.c })
                        }
                      >
                        {exemplo.nome}
                      </button>
                    ))}
              </div>
            </div>
          </div>
          <div className="analise-solucao">
            {solucao ? (
              <>
                <ol>
                  {solucao.passos.map((passo, indice) => (
                    <li key={`${indice}-${passo}`}>
                      <span>{indice + 1}</span>
                      <span>{passo}</span>
                    </li>
                  ))}
                </ol>
                <p aria-live="polite">
                  Resposta: <strong>{solucao.resposta}</strong>
                </p>
              </>
            ) : (
              <p role="alert">Confira os valores da recorrência.</p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}