import { summarizeOutcome } from "./lesson";
import { calcularFonteCodigoCqw, type SlideOptions } from "./slide";
import type {
  AlgorithmOutcome,
  AlgorithmStep,
  GraphVisualState,
  VisualState,
} from "./types";

const PALETAS = {
  escuro: {
    fundo: "#10182F",
    texto: "#FFFFFF",
    fraco: "#C9D1E8",
    base: "#5F6E9C",
    celula: "#2A3861",
    aresta: "#5F6E9C",
    amarelo: "#FFCB52",
    rosa: "#FF8DBB",
    lilas: "#C9A6FF",
    azul: "#8CCBFF",
    verde: "#86DDB0",
    laranja: "#FFAE7A",
    cinza: "#9AA6C8",
    computado: "#4A5A8C",
  },
  claro: {
    fundo: "#FFFFFF",
    texto: "#10182F",
    fraco: "#47506B",
    base: "#AEB9D4",
    celula: "#E6EAF4",
    aresta: "#AEB9D4",
    amarelo: "#FFB81F",
    rosa: "#F0588F",
    lilas: "#A97BF5",
    azul: "#5AB0F5",
    verde: "#35B57E",
    laranja: "#FF9557",
    cinza: "#8D9ABD",
    computado: "#CBD4E8",
  },
} as const;

type Paleta = (typeof PALETAS)[keyof typeof PALETAS];

function esc(valor: string | number): string {
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function numero(valor: number): string {
  return Number.isFinite(valor) ? valor.toFixed(1) : "0";
}

function texto(
  x: number,
  y: number,
  conteudo: string | number,
  opcoes: {
    readonly tamanho?: number;
    readonly cor?: string;
    readonly ancora?: "start" | "middle" | "end";
    readonly peso?: number;
    readonly mono?: boolean;
  } = {}
): string {
  return `<text x="${numero(x)}" y="${numero(y)}" fill="${
    opcoes.cor ?? "currentColor"
  }" font-size="${opcoes.tamanho ?? 16}" text-anchor="${
    opcoes.ancora ?? "middle"
  }" font-weight="${opcoes.peso ?? 400}" font-family="${
    opcoes.mono === false
      ? "Atkinson Hyperlegible Next, Segoe UI, sans-serif"
      : "Atkinson Hyperlegible Mono, Consolas, monospace"
  }">${esc(conteudo)}</text>`;
}

function corBarra(estado: string, p: Paleta): string {
  switch (estado) {
    case "comparing":
      return p.amarelo;
    case "swapping":
      return p.rosa;
    case "pivot":
      return p.lilas;
    case "sorted":
      return p.verde;
    case "subarray":
      return p.azul;
    default:
      return p.base;
  }
}

function corBusca(estado: string, p: Paleta): string {
  switch (estado) {
    case "checking":
      return p.amarelo;
    case "eliminated":
      return p.cinza;
    case "found":
      return p.verde;
    case "window":
      return p.azul;
    default:
      return p.celula;
  }
}

function corNo(estado: string, p: Paleta): string {
  switch (estado) {
    case "start":
      return p.azul;
    case "target":
      return p.lilas;
    case "frontier":
      return p.laranja;
    case "current":
      return p.amarelo;
    case "visited":
      return p.cinza;
    case "path":
      return p.verde;
    default:
      return p.celula;
  }
}

function corAresta(estado: string, p: Paleta): string {
  switch (estado) {
    case "active":
      return p.amarelo;
    case "tree":
      return p.cinza;
    case "relaxed":
      return p.azul;
    case "path":
      return p.verde;
    case "saturated":
      return p.rosa;
    case "residual":
      return p.lilas;
    default:
      return p.aresta;
  }
}

function larguraAresta(estado: string): number {
  switch (estado) {
    case "active":
      return 6;
    case "path":
      return 7;
    case "saturated":
      return 6;
    case "relaxed":
      return 5;
    case "tree":
      return 4;
    default:
      return 3;
  }
}

function barrasSvg(
  visual: Extract<VisualState, { kind: "bars" }>,
  p: Paleta,
  largura: number,
  altura: number
): string {
  const valores = visual.values;
  if (valores.length === 0) {
    return texto(largura / 2, altura / 2, "Vetor vazio", {
      tamanho: 22,
      cor: p.fraco,
      mono: false,
    });
  }
  const topo = 42;
  const base = altura - 44;
  const alturaUtil = Math.max(1, base - topo);
  const minimo = Math.min(0, ...valores);
  const maximo = Math.max(0, ...valores);
  const amplitude = Math.max(1, maximo - minimo);
  const passo = (largura - 40) / valores.length;
  const larguraBarra = Math.max(4, passo * 0.72);
  const zeroY = topo + (maximo / amplitude) * alturaUtil;
  const partes: string[] = [
    `<line x1="20" y1="${numero(zeroY)}" x2="${
      largura - 20
    }" y2="${numero(zeroY)}" stroke="${p.base}" stroke-width="1" />`,
  ];
  valores.forEach((valor, indice) => {
    const alturaBarra = (Math.abs(valor) / amplitude) * alturaUtil;
    const x = 20 + indice * passo + (passo - larguraBarra) / 2;
    const y = valor >= 0 ? zeroY - alturaBarra : zeroY;
    const estado = visual.states[indice] ?? "default";
    partes.push(
      `<rect x="${numero(x)}" y="${numero(y)}" width="${numero(
        larguraBarra
      )}" height="${numero(Math.max(1, alturaBarra))}" rx="3" fill="${corBarra(
        estado,
        p
      )}" />`
    );
    if (passo >= 20) {
      partes.push(
        texto(x + larguraBarra / 2, altura - 18, valor, {
          tamanho: Math.min(17, Math.max(10, passo * 0.34)),
          cor: p.texto,
        })
      );
    }
  });
  return partes.join("");
}

function buscaSvg(
  visual: Extract<VisualState, { kind: "search" }>,
  p: Paleta,
  largura: number,
  altura: number
): string {
  const total = visual.values.length;
  if (total === 0) {
    return texto(largura / 2, altura / 2, "Vetor vazio", {
      tamanho: 22,
      cor: p.fraco,
      mono: false,
    });
  }
  const celula = Math.min(70, (largura - 48) / total);
  const larguraTotal = celula * total;
  const inicioX = (largura - larguraTotal) / 2;
  const y = altura / 2 - 30;
  const partes: string[] = [];
  visual.values.forEach((valor, indice) => {
    const estado = visual.states[indice] ?? "default";
    const x = inicioX + indice * celula;
    partes.push(
      `<rect x="${numero(x + 2)}" y="${numero(y)}" width="${numero(
        Math.max(4, celula - 4)
      )}" height="60" rx="8" fill="${corBusca(
        estado,
        p
      )}" stroke="${p.base}" stroke-width="1" />`
    );
    if (celula >= 22) {
      partes.push(
        texto(x + celula / 2, y + 37, valor, {
          tamanho: Math.min(20, celula * 0.32),
          cor: estado === "eliminated" ? p.fraco : p.texto,
          peso: 600,
        })
      );
    }
    if (celula >= 30) {
      partes.push(
        texto(x + celula / 2, y + 80, indice, {
          tamanho: 12,
          cor: p.fraco,
        })
      );
    }
  });
  visual.pointers.forEach((ponteiro, indice) => {
    if (ponteiro.index < 0 || ponteiro.index >= total) return;
    const x = inicioX + ponteiro.index * celula + celula / 2;
    partes.push(
      texto(x, y - 14 - indice * 20, ponteiro.label, {
        tamanho: 15,
        cor: p.amarelo,
        peso: 600,
      })
    );
  });
  partes.push(
    texto(largura / 2, 30, `alvo ${visual.target}`, {
      tamanho: 18,
      cor: p.texto,
      mono: false,
    })
  );
  return partes.join("");
}

function grafoSvg(
  visual: GraphVisualState,
  p: Paleta,
  largura: number,
  altura: number
): string {
  const margemX = 52;
  const margemY = 48;
  const posicoes = new Map(
    visual.nodes.map((no) => [
      no.id,
      {
        x: margemX + (no.x / 100) * (largura - margemX * 2),
        y: margemY + (no.y / 100) * (altura - margemY * 2),
      },
    ])
  );
  const partes: string[] = [
    `<defs><marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${p.fraco}" /></marker></defs>`,
  ];
  visual.edges.forEach((aresta) => {
    const origem = posicoes.get(aresta.from);
    const destino = posicoes.get(aresta.to);
    if (!origem || !destino) return;
    const chave = `${aresta.from}->${aresta.to}`;
    const estado =
      visual.edgeStates[chave] ??
      (visual.directed ? undefined : visual.edgeStates[`${aresta.to}->${aresta.from}`]) ??
      "default";
    const dx = destino.x - origem.x;
    const dy = destino.y - origem.y;
    const distancia = Math.max(1, Math.hypot(dx, dy));
    const recuo = 23;
    const x2 = destino.x - (dx / distancia) * recuo;
    const y2 = destino.y - (dy / distancia) * recuo;
    partes.push(
      `<line x1="${numero(origem.x)}" y1="${numero(
        origem.y
      )}" x2="${numero(x2)}" y2="${numero(y2)}" stroke="${corAresta(
        estado,
        p
      )}" stroke-width="${larguraAresta(estado)}" ${
        visual.directed ? 'marker-end="url(#seta)"' : ""
      } />`
    );
    const capacidade = visual.capacities?.[chave];
    if (visual.weighted || capacidade !== undefined) {
      partes.push(
        texto(
          (origem.x + destino.x) / 2,
          (origem.y + destino.y) / 2 - 7,
          capacidade === undefined ? aresta.weight : `${visual.flows?.[chave] ?? 0}/${capacidade}`,
          { tamanho: 14, cor: p.texto }
        )
      );
    }
  });
  visual.nodes.forEach((no) => {
    const pos = posicoes.get(no.id);
    if (!pos) return;
    const estado = visual.nodeStates[no.id] ?? "unvisited";
    const cor = visual.nodeColors?.[no.id];
    const cores = [p.amarelo, p.azul, p.verde, p.rosa, p.lilas, p.laranja];
    const distancia = visual.distances[no.id];
    const legenda =
      visual.nodeLabels?.[no.id] ??
      (distancia === undefined ? undefined : distancia === null ? "∞" : `d=${distancia}`);
    partes.push(
      `<circle cx="${numero(pos.x)}" cy="${numero(
        pos.y
      )}" r="23" fill="${cor === undefined || cor === null ? corNo(estado, p) : cores[cor % cores.length]}" stroke="${p.texto}" stroke-width="1.5" />`,
      texto(pos.x, pos.y + 6, no.label, {
        tamanho: 18,
        cor: p.texto,
        peso: 700,
      })
    );
    if (legenda !== undefined) {
      partes.push(
        texto(pos.x, pos.y + 41, legenda, {
          tamanho: 14,
          cor: p.fraco,
        })
      );
    }
  });
  if (visual.summaryBadge) {
    partes.push(
      texto(largura / 2, 24, visual.summaryBadge, {
        tamanho: 16,
        cor: p.fraco,
        mono: false,
      })
    );
  }
  return partes.join("");
}

function tabelaSvg(
  visual: Extract<VisualState, { kind: "dp-table" }>,
  p: Paleta,
  largura: number,
  altura: number
): string {
  const linhas = visual.cells.length;
  const colunas = Math.max(1, ...visual.cells.map((linha) => linha.length));
  const topo = 48;
  const esquerda = Math.min(110, largura * 0.2);
  const larguraCelula = (largura - esquerda - 18) / colunas;
  const alturaCelula = Math.min(
    46,
    (altura - topo - 30) / Math.max(1, linhas)
  );
  const cores: Readonly<Record<string, string>> = {
    empty: p.celula,
    computing: p.amarelo,
    dependency: p.azul,
    computed: p.computado,
    optimal: p.verde,
    covered: p.lilas,
  };
  const partes: string[] = [
    texto(largura / 2, 25, visual.title, {
      tamanho: 18,
      cor: p.texto,
      peso: 700,
      mono: false,
    }),
  ];
  visual.cells.forEach((linha, i) => {
    const y = topo + i * alturaCelula;
    partes.push(
      texto(esquerda - 8, y + alturaCelula * 0.65, visual.rowHeaders[i] ?? i, {
        tamanho: Math.min(15, alturaCelula * 0.4),
        cor: p.fraco,
        ancora: "end",
      })
    );
    linha.forEach((celula, j) => {
      const x = esquerda + j * larguraCelula;
      partes.push(
        `<rect x="${numero(x)}" y="${numero(y)}" width="${numero(
          Math.max(2, larguraCelula - 2)
        )}" height="${numero(
          Math.max(2, alturaCelula - 2)
        )}" rx="3" fill="${cores[celula.state] ?? p.celula}" />`,
        texto(
          x + larguraCelula / 2,
          y + alturaCelula * 0.65,
          celula.value,
          {
            tamanho: Math.min(16, alturaCelula * 0.42, larguraCelula * 0.3),
            cor: p.texto,
          }
        )
      );
    });
  });
  for (let j = 0; j < colunas; j += 1) {
    partes.push(
      texto(
        esquerda + j * larguraCelula + larguraCelula / 2,
        topo - 10,
        visual.colHeaders[j] ?? j,
        { tamanho: Math.min(14, larguraCelula * 0.32), cor: p.fraco }
      )
    );
  }
  if (visual.summaryBadge) {
    partes.push(
      texto(largura / 2, altura - 8, visual.summaryBadge, {
        tamanho: 14,
        cor: p.fraco,
        mono: false,
      })
    );
  }
  return partes.join("");
}

export function renderVisualSvg(
  visual: VisualState,
  tema: "escuro" | "claro" = "escuro",
  largura = 960,
  altura = 430
): string {
  const p = PALETAS[tema];
  let conteudo: string;
  switch (visual.kind) {
    case "bars":
      conteudo = barrasSvg(visual, p, largura, altura);
      break;
    case "search":
      conteudo = buscaSvg(visual, p, largura, altura);
      break;
    case "graph":
      conteudo = grafoSvg(visual, p, largura, altura);
      break;
    case "dp-table":
      conteudo = tabelaSvg(visual, p, largura, altura);
      break;
    case "duo":
      conteudo = visual.panels
        .map((painel, indice) => {
          const metade = largura / 2;
          return `<g transform="translate(${indice * metade} 0)">${texto(metade / 2, 22, painel.title, { tamanho: 17, cor: p.texto, peso: 700, mono: false })}<g transform="translate(0 30)">${grafoSvg(painel.visual, p, metade, altura - 30)}</g></g>`;
        })
        .join("");
      break;
    default: {
      const _exhaustive: never = visual;
      conteudo = String(_exhaustive);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${largura} ${altura}" width="${largura}" height="${altura}" role="img" aria-label="Visualização do passo"><rect width="100%" height="100%" fill="${p.fundo}" />${conteudo}</svg>`;
}

export interface SlideExportData {
  readonly slug: string;
  readonly nome: string;
  readonly pseudocodigo: readonly string[];
  readonly steps: readonly AlgorithmStep[];
  readonly outcome: AlgorithmOutcome;
  readonly inicio: number;
  readonly opcoes: SlideOptions;
  readonly linkInterativo?: string;
}

function jsonSeguro(valor: unknown): string {
  return JSON.stringify(valor).replace(/</g, "\\u003c");
}

export function gerarSlideHtml(dados: SlideExportData): string {
  const escuro = dados.opcoes.tema === "escuro";
  const fundo = escuro ? "#10182F" : "#FFFFFF";
  const texto = escuro ? "#FFFFFF" : "#10182F";
  const fraco = escuro ? "#C9D1E8" : "#47506B";
  const destaque = escuro ? "#FFCB52" : "#2A45E8";
  const textoDestaque = escuro ? "#10182F" : "#FFFFFF";
  const borda = escuro ? "#6C7AA3" : "#8390B0";
  const ultimo = Math.max(0, dados.steps.length - 1);
  const inicio = Math.max(0, Math.min(ultimo, Math.trunc(dados.inicio)));
  const steps = dados.steps.map((step, indice) => {
    const anterior = indice > 0 ? dados.steps[indice - 1] : undefined;
    return {
      svg: renderVisualSvg(step.visual, dados.opcoes.tema),
      linha: step.activeLine,
      texto:
        indice === ultimo
          ? `${step.narration} ${summarizeOutcome(dados.outcome)}`
          : step.narration,
      pergunta:
        indice + 1 < dados.steps.length &&
        step.metrics.comparisons > (anterior?.metrics.comparisons ?? 0),
    };
  });
  const data = {
    titulo: dados.nome,
    pseudocodigo: dados.pseudocodigo,
    inicio,
    mostrarCodigo: dados.opcoes.codigo && dados.opcoes.formato === "inteiro",
    narracao: dados.opcoes.narracao,
    controles: dados.opcoes.controles,
    perguntar: dados.opcoes.perguntar,
    steps,
  };
  const fonteCodigoCqw = calcularFonteCodigoCqw(dados.pseudocodigo);
  const fonteCodigoVh = (fonteCodigoCqw * 1.778).toFixed(2);
  const fonteCodigoMaxPx = (fonteCodigoCqw * 16).toFixed(1);
  const link = dados.linkInterativo
    ? `<p class="rodape">Versão interativa: <a href="${esc(
        dados.linkInterativo
      )}">${esc(dados.linkInterativo)}</a></p>`
    : "";

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(dados.nome)} · Slide interativo</title>
<style>
*{box-sizing:border-box}[hidden]{display:none!important}html,body{height:100%}body{margin:0;background:${fundo};color:${texto};font-family:"Atkinson Hyperlegible Next","Segoe UI",sans-serif;line-height:1.35}.moldura{width:min(100%,1280px);height:100dvh;margin:0 auto;padding:18px 24px 16px;display:flex;flex-direction:column;gap:12px;overflow:hidden}.topo{flex:0 0 auto;display:flex;align-items:baseline;justify-content:space-between;gap:16px}h1{margin:0;font-family:Gabarito,"Segoe UI",sans-serif;font-size:clamp(22px,2.8vw,36px);line-height:1.1}#contador{font-family:"Atkinson Hyperlegible Mono",Consolas,monospace;font-size:clamp(13px,1.3vw,17px);color:${fraco};white-space:nowrap}.miolo{flex:1 1 0;min-height:0;display:flex;gap:20px;align-items:stretch;overflow:hidden}.palco{flex:1 1 0;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}.palco svg{display:block;width:100%;height:100%;max-width:100%;max-height:100%;border-radius:14px}.codigo{flex:0 0 36%;min-width:0;max-height:100%;overflow-y:auto;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;justify-content:safe center;font-family:"Atkinson Hyperlegible Mono",Consolas,monospace;font-size:clamp(11px,min(${fonteCodigoCqw}vw,${fonteCodigoVh}vh),${fonteCodigoMaxPx}px);line-height:1.25}.codigo li{padding:3px 9px;border-radius:7px;white-space:pre-wrap}.codigo li.ativa{background:${destaque};color:${textoDestaque};font-weight:600}.narracao{flex:0 0 auto;margin:0;padding:10px 14px;border-radius:12px;font-size:clamp(15px,1.55vw,20px);line-height:1.3}.narracao.pergunta{background:${destaque};color:${textoDestaque};font-weight:700}.controles{flex:0 0 auto;display:flex;flex-wrap:wrap;gap:9px}.controles button{min-height:44px;padding:0 18px;border:2px solid ${borda};border-radius:11px;background:transparent;color:${texto};font:600 15px inherit;cursor:pointer}.controles .avancar{background:${destaque};border-color:${destaque};color:${textoDestaque}}.rodape{flex:0 0 auto;margin:0;color:${fraco};font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rodape a{color:inherit}@media(max-width:760px){html,body{height:auto}.moldura{height:auto;min-height:100dvh;overflow:visible;padding:16px}.topo{flex-wrap:wrap;gap:8px}.miolo{flex:none;flex-direction:column;overflow:visible}.palco{flex:none;overflow:visible}.palco svg{width:100%;height:auto;max-height:none}.codigo{flex:none;max-height:none;font-size:13px}.codigo li{overflow-wrap:anywhere}.rodape{white-space:normal;overflow-wrap:anywhere}}
</style>
</head>
<body>
<main class="moldura">
<div class="topo"><h1>${esc(dados.nome)}</h1><span id="contador"></span></div>
<div class="miolo"><div class="palco" id="palco"></div><ol class="codigo" id="codigo"></ol></div>
<p class="narracao" id="narracao" aria-live="polite"></p>
<div class="controles" id="controles">
<button type="button" id="anterior">Anterior</button>
<button type="button" class="avancar" id="avancar">Avançar</button>
<button type="button" id="reproduzir">Reproduzir</button>
<button type="button" id="reiniciar">Reiniciar</button>
</div>
${link}
</main>
<script>
const D=${jsonSeguro(data)};
let i=D.inicio,espera=false,timer=null;
const palco=document.getElementById('palco'),lista=document.getElementById('codigo'),narr=document.getElementById('narracao'),contador=document.getElementById('contador'),controles=document.getElementById('controles'),avancar=document.getElementById('avancar'),reproduzir=document.getElementById('reproduzir');
if(!D.mostrarCodigo)lista.hidden=true;
if(!D.controles)controles.hidden=true;
const linhas=D.pseudocodigo.map((t,n)=>{const li=document.createElement('li');li.textContent=t;lista.appendChild(li);return li});
function parar(){if(timer!==null){clearInterval(timer);timer=null}reproduzir.textContent='Reproduzir'}
function desenha(){const s=D.steps[i],ultimo=D.steps.length-1;palco.innerHTML=s.svg;contador.textContent='passo '+(i+1)+' de '+D.steps.length;linhas.forEach((li,n)=>li.classList.toggle('ativa',D.steps[i].linha===n+1));narr.hidden=!(espera||D.narracao);narr.classList.toggle('pergunta',espera);narr.textContent=espera?'Turma: o que acontece agora?':s.texto;avancar.textContent=espera?'Mostrar resposta':i===ultimo?'Começar de novo':'Avançar';reproduzir.textContent=timer===null?'Reproduzir':'Pausar'}
function vai(n){parar();espera=false;i=Math.max(0,Math.min(D.steps.length-1,n));desenha()}
function proximo(){parar();const ultimo=D.steps.length-1;if(i===ultimo){vai(0);return}if(D.perguntar&&!espera&&D.steps[i].pergunta){espera=true;desenha();return}espera=false;i=Math.min(ultimo,i+1);desenha()}
function anterior(){if(espera){espera=false;desenha();return}vai(i-1)}
function tocar(){if(timer!==null){parar();desenha();return}if(i>=D.steps.length-1)i=0;if(espera){espera=false;i=Math.min(D.steps.length-1,i+1)}timer=setInterval(()=>{if(i>=D.steps.length-1||espera){parar();desenha();return}if(D.perguntar&&D.steps[i].pergunta){espera=true;parar();desenha();return}i++;desenha()},900);desenha()}
document.getElementById('anterior').addEventListener('click',anterior);avancar.addEventListener('click',proximo);reproduzir.addEventListener('click',tocar);document.getElementById('reiniciar').addEventListener('click',()=>vai(0));
document.addEventListener('keydown',e=>{const t=e.target;if(t&&t.closest&&t.closest('input,select,textarea'))return;if(e.key===' '&&t&&t.closest&&t.closest('button,a'))return;if(e.key==='ArrowRight'||e.key==='PageDown'||e.key===' '){e.preventDefault();proximo()}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();anterior()}else if(e.key==='r'||e.key==='R'){e.preventDefault();vai(0)}});
desenha();
</script>
</body>
</html>`;
}

export function baixarArquivo(
  nome: string,
  conteudo: string | Blob,
  tipo = "text/plain;charset=utf-8"
): boolean {
  if (typeof document === "undefined") return false;
  const blob =
    typeof conteudo === "string"
      ? new Blob([conteudo], { type: tipo })
      : conteudo;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function baixarSlideHtml(dados: SlideExportData): boolean {
  return baixarArquivo(
    `${dados.slug}-${dados.opcoes.formato === "metade" ? "metade" : "slide"}.html`,
    gerarSlideHtml(dados),
    "text/html;charset=utf-8"
  );
}