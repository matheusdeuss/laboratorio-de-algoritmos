import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Montador } from "../../components/Montador";
import { getAlgorithmBySlug } from "../../lib/registry";
import { primeiroParametro } from "../../lib/slide";

export const metadata: Metadata = {
  title: "Para professores · Laboratório de Algoritmos",
};

const USOS = [
  { nome: "Demonstrar", texto: "A animação ocupa metade do slide. O seu texto fica do outro lado.", href: "/embed/bubble-sort?tamanho=metade&codigo=0", acao: "Ver slide de exemplo" },
  { nome: "Perguntar", texto: "O slide para antes de cada resultado. A turma responde e você revela.", href: "/embed/bubble-sort?perguntar=1", acao: "Ver slide com pergunta" },
  { nome: "Comparar", texto: "Dois algoritmos com a mesma entrada. A turma aposta em quem faz menos operações.", href: "/arena", acao: "Abrir a Arena" },
] as const;

const FORMATOS = [
  ["reveal.js, Slidev ou Quarto", "Código para slide HTML. A animação roda dentro do slide."],
  ["PowerPoint ou Google Slides", "Link em um botão. A animação abre em tela cheia no navegador."],
  ["Sala sem internet", "Arquivo HTML único, aberto direto do computador."],
  ["Apostila ou prova", "Imagem do passo escolhido."],
] as const;

export default async function ProfessoresPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | readonly string[] | undefined>>;
}): Promise<React.ReactNode> {
  const pedido = primeiroParametro((await searchParams).algoritmo);
  const slug = pedido && getAlgorithmBySlug(pedido) ? pedido : "bubble-sort";

  return (
    <main className="professores">
      <div className="professores-cabecalho">
        <h1>Monte um slide interativo</h1>
        <p>Escolha o que a turma vai ver. O slide abaixo já funciona: clique nele e use as setas ou o passador.</p>
      </div>
      <Montador key={slug} inicial={slug} />
      <section className="professores-secao">
        <h2>Três usos em sala</h2>
        <div className="professores-usos">
          {USOS.map((uso) => (
            <div key={uso.nome}>
              <h3>{uso.nome}</h3>
              <p>{uso.texto}</p>
              <Link href={uso.href}>{uso.acao}</Link>
            </div>
          ))}
        </div>
      </section>
      <section className="professores-secao">
        <h2>Qual formato usar</h2>
        <dl className="professores-formatos">
          {FORMATOS.map(([onde, como]) => (
            <div key={onde}>
              <dt>{onde}</dt>
              <dd>{como}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
