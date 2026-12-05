"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getCatalog, getLessonName } from "../lib/catalog";
import { getAlgorithmBySlug } from "../lib/registry";
import { runAlgorithmSafely } from "../lib/runner";
import {
  DEFAULT_SLIDE_OPTIONS,
  indiceInicial,
  montarEmbedPath,
  nomeDoArquivo,
  type SlideFormat,
  type SlideOptions,
  type SlideTheme,
} from "../lib/slide";
import { baixarArquivo, baixarSlideHtml, renderVisualSvg } from "../lib/slideExport";
import { Slide } from "./Slide";

const SITE = "https://laboratorio-de-algoritmos.vercel.app";

const SAIDAS = [
  { nome: "Código para slide HTML", acao: "Copiar código", ajuda: "Para slides feitos em HTML, como reveal.js, Slidev ou Quarto. Cole o código no slide e a animação roda dentro dele." },
  { nome: "Link", acao: "Copiar link", ajuda: "Para qualquer apresentador. Coloque o link em um botão do slide: ele abre em tela cheia e as setas do passador funcionam." },
  { nome: "Arquivo sem internet", acao: "Baixar arquivo", ajuda: "Um único arquivo HTML que abre em qualquer navegador sem internet. Leve no pen drive ou deixe no ambiente da disciplina." },
  { nome: "Imagem do passo", acao: "Baixar imagem", ajuda: "A imagem deste passo, para apostila, prova ou PDF. Ela traz o link da versão interativa no rodapé." },
] as const;

const OPCOES = [
  ["perguntar", "Perguntar à turma antes de cada resultado"],
  ["codigo", "Pseudocódigo (slide inteiro)"],
  ["narracao", "Explicação do passo"],
  ["controles", "Botões"],
] as const;

/** Desenha o SVG do passo em um canvas e devolve o PNG, com o link no rodapé. */
function gerarImagem(svg: string, link: string, tema: SlideTheme): Promise<Blob | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const imagem = new Image();
    imagem.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1920;
      canvas.height = 860 + 70;
      const contexto = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!contexto) return resolve(null);
      contexto.fillStyle = tema === "escuro" ? "#10182F" : "#FFFFFF";
      contexto.fillRect(0, 0, canvas.width, canvas.height);
      contexto.drawImage(imagem, 0, 0, 1920, 860);
      contexto.fillStyle = tema === "escuro" ? "#C9D1E8" : "#47506B";
      contexto.font = "24px sans-serif";
      contexto.textAlign = "center";
      contexto.fillText(link, 960, 905, 1860);
      canvas.toBlob(resolve, "image/png");
    };
    imagem.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    imagem.src = url;
  });
}

export function Montador({ inicial }: { readonly inicial: string }): React.ReactNode {
  const [slug, setSlug] = useState(inicial);
  const [exemplo, setExemplo] = useState(0);
  const [inicio, setInicio] = useState(2);
  const [opcoes, setOpcoes] = useState<SlideOptions>({ ...DEFAULT_SLIDE_OPTIONS, perguntar: true });
  const [saida, setSaida] = useState(0);
  const [retorno, setRetorno] = useState("");
  const [origem, setOrigem] = useState(SITE);

  useEffect(() => setOrigem(window.location.origin), []);

  const mod = getAlgorithmBySlug(slug);
  const preset = mod?.presets[exemplo] ?? mod?.presets[0];
  const execucao = useMemo(
    () => (mod && preset ? runAlgorithmSafely(mod, preset.input) : null),
    [mod, preset]
  );

  if (!mod || !preset || !execucao?.ok) {
    return <p role="alert" className="alerta-erro">Não foi possível montar o slide deste algoritmo.</p>;
  }
  const { steps, outcome } = execucao.trace;
  const ultimo = Math.max(0, steps.length - 1);
  const passo = indiceInicial(String(inicio + 1), steps.length);
  const meio = opcoes.formato === "metade";
  const link = `${origem}${montarEmbedPath(slug, preset.id, passo, opcoes)}`;
  const textos = [
    `<iframe src="${link.replace(/&/g, "&amp;")}" width="${meio ? 640 : 1280}" height="720" title="${getLessonName(slug)} passo a passo" style="border:0" allow="fullscreen"></iframe>`,
    link,
    nomeDoArquivo(slug, preset.id, "html"),
    nomeDoArquivo(slug, preset.id, "png", passo),
  ];
  const escolhida = SAIDAS[saida] ?? SAIDAS[0];

  function mudar(parte: Partial<SlideOptions>): void {
    setOpcoes((atuais) => ({ ...atuais, ...parte }));
    setRetorno("");
  }

  async function usar(): Promise<void> {
    if (!mod || !preset) return;
    if (saida < 2) {
      try {
        await navigator.clipboard.writeText(textos[saida] ?? "");
        setRetorno("Copiado");
      } catch {
        setRetorno("Selecione e copie");
      }
      return;
    }
    if (saida === 2) {
      const ok = baixarSlideHtml({ slug, nome: getLessonName(slug), pseudocodigo: mod.pseudocode, steps, outcome, inicio: passo, opcoes, linkInterativo: link });
      setRetorno(ok ? "Arquivo baixado" : "Não foi possível baixar");
      return;
    }
    const atual = steps[passo];
    const png = atual ? await gerarImagem(renderVisualSvg(atual.visual, opcoes.tema), link, opcoes.tema) : null;
    setRetorno(png && baixarArquivo(textos[3] ?? "passo.png", png) ? "Imagem baixada" : "Não foi possível gerar a imagem");
  }

  return (
    <div className="montador">
      <form className="montador-form" onSubmit={(event) => event.preventDefault()}>
        <label>
          Algoritmo
          <select value={slug} onChange={(event) => { setSlug(event.target.value); setExemplo(0); setInicio(2); setRetorno(""); }}>
            {getCatalog({ apenasProntos: true }).map((entry) => (
              <option key={entry.slug} value={entry.slug}>{entry.nome}</option>
            ))}
          </select>
        </label>
        <label>
          Exemplo
          <select value={String(exemplo)} onChange={(event) => { setExemplo(Number(event.target.value)); setInicio(0); setRetorno(""); }}>
            {mod.presets.map((item, index) => (
              <option key={item.id} value={String(index)}>{item.label}</option>
            ))}
          </select>
        </label>
        <label>
          Começar no passo {passo + 1} de {steps.length}
          <input type="range" min={0} max={ultimo} value={passo} onChange={(event) => { setInicio(Number(event.target.value)); setRetorno(""); }} />
        </label>
        <fieldset>
          <legend>Mostrar no slide</legend>
          {OPCOES.map(([chave, nome]) => (
            <label key={chave} className="montador-caixa">
              <input type="checkbox" checked={opcoes[chave]} onChange={() => mudar({ [chave]: !opcoes[chave] })} />
              <span>{nome}</span>
            </label>
          ))}
        </fieldset>
        <div className="montador-linha">
          <label>
            Fundo
            <select value={opcoes.tema} onChange={(event) => mudar({ tema: event.target.value as SlideTheme })}>
              <option value="escuro">Escuro</option>
              <option value="claro">Claro</option>
            </select>
          </label>
          <label>
            Tamanho
            <select value={opcoes.formato} onChange={(event) => mudar({ formato: event.target.value as SlideFormat })}>
              <option value="inteiro">Slide inteiro</option>
              <option value="metade">Metade do slide</option>
            </select>
          </label>
        </div>
      </form>

      <div className="montador-lado">
        <div className="montador-previa" style={{ width: meio ? "min(100%, 560px)" : "100%" }}>
          <Slide slug={slug} entrada={preset.input} inicio={passo} {...opcoes} codigo={opcoes.codigo && !meio} />
        </div>
        <div className="montador-saida">
          <div role="group" aria-label="Como você vai usar" className="montador-saidas">
            {SAIDAS.map((item, index) => (
              <button key={item.nome} type="button" aria-pressed={saida === index} onClick={() => { setSaida(index); setRetorno(""); }}>
                {item.nome}
              </button>
            ))}
          </div>
          <p>{escolhida.ajuda}</p>
          <div className="montador-copia">
            <textarea readOnly rows={3} aria-label="Texto para copiar" value={textos[saida] ?? ""} onFocus={(event) => event.target.select()} />
            <button type="button" className="botao-primario" onClick={() => void usar()}>{escolhida.acao}</button>
          </div>
          <p role="status">{retorno}</p>
        </div>
      </div>
    </div>
  );
}
