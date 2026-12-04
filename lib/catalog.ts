import type {
  AlgorithmCategory,
  Discipline,
  ModuleStatus,
} from "./types";
import { getAllAlgorithms, getAlgorithmBySlug } from "./registry";

export interface Track {
  readonly id: AlgorithmCategory;
  readonly nome: string;
  readonly pergunta: string;
  readonly cor: string;
  readonly intro: string;
  readonly antes: readonly string[];
}

export interface DisciplineInfo {
  readonly id: Discipline;
  readonly nome: string;
}

export interface CatalogEntry {
  readonly slug: string;
  readonly nome: string;
  readonly trilhas: readonly AlgorithmCategory[];
  readonly texto: string;
  readonly custo: string;
  readonly disciplinas: readonly Discipline[];
  readonly status: ModuleStatus;
}

export interface LessonIdea {
  readonly titulo: string;
  readonly paragrafos: readonly [string, string];
  readonly termos: readonly (readonly [string, string])[];
}

export const DISCIPLINES: readonly DisciplineInfo[] = [
  { id: "fpaa", nome: "Projeto e Análise de Algoritmos" },
  { id: "grafos", nome: "Algoritmos em Grafos" },
];

export const TRACKS: readonly Track[] = [
  {
    id: "sorting",
    nome: "Ordenação",
    pergunta: "Como colocar em ordem?",
    cor: "#FFCB52",
    intro:
      "Três jeitos de colocar um vetor em ordem. Você começa pelo mais simples e descobre por que os outros dois foram inventados.",
    antes: [
      "O que é um vetor e como ler A[i]",
      'Como funciona um laço "para"',
      "Recursão, só para Merge Sort e Quick Sort",
    ],
  },
  {
    id: "searching",
    nome: "Busca",
    pergunta: "Como encontrar rápido?",
    cor: "#8CCBFF",
    intro:
      "Três jeitos de achar um valor. A diferença está em quanto do vetor você consegue descartar a cada olhada.",
    antes: [
      "O que é um vetor e o que é um índice",
      'Como funciona um laço "enquanto"',
      "O que significa um vetor estar ordenado",
    ],
  },
  {
    id: "graphs",
    nome: "Grafos",
    pergunta: "Qual é o caminho?",
    cor: "#86DDB0",
    intro:
      "Três jeitos de explorar uma rede de pontos e ligações. Cada um usa uma estrutura diferente para decidir quem visitar agora.",
    antes: [
      "O que são vértices e arestas",
      "Como funcionam fila e pilha",
      "O que é uma fila de prioridade, só para Dijkstra",
    ],
  },
  {
    id: "dp",
    nome: "Programação Dinâmica",
    pergunta: "Como não repetir conta?",
    cor: "#FFB0CE",
    intro:
      "Três problemas resolvidos com uma tabela. Cada célula guarda uma resposta pequena que as próximas células reaproveitam.",
    antes: [
      "Como ler uma matriz com linha e coluna",
      "O que é um caso base",
      "Recursão ajuda, mas não é obrigatória",
    ],
  },
  {
    id: "gulosos",
    nome: "Gulosos",
    pergunta: "Qual é a melhor escolha agora?",
    cor: "#FF9F73",
    intro:
      "A cada passo, o algoritmo pega a opção que parece melhor e não volta atrás. Você descobre quando isso dá certo e quando falha.",
    antes: [
      "Como ordenar uma lista",
      'Como funciona um laço "para"',
      "Conjuntos disjuntos, só para Kruskal",
    ],
  },
  {
    id: "arvores",
    nome: "Árvores e caminhos mínimos",
    pergunta: "Como ligar tudo gastando pouco?",
    cor: "#C3E368",
    intro:
      "Dois jeitos de ligar todos os vértices com o menor custo e dois jeitos de achar caminhos mínimos que o Dijkstra não resolve.",
    antes: [
      "O que é um grafo com pesos",
      "O que é uma árvore",
      "Como ler uma matriz, só para Floyd-Warshall",
    ],
  },
  {
    id: "ordem",
    nome: "Ordem e cores",
    pergunta: "Quem vem antes e quem não pode ficar junto?",
    cor: "#C9B6FF",
    intro:
      "Coloque tarefas em uma ordem que respeita as dependências e separe vértices vizinhos em cores diferentes.",
    antes: [
      "O que é um grafo dirigido",
      "Como funcionam fila e pilha",
      "O que é o grau de um vértice",
    ],
  },
  {
    id: "fluxo",
    nome: "Fluxo e emparelhamento",
    pergunta: "Quanto passa e quem combina com quem?",
    cor: "#6FDDE0",
    intro:
      "Descubra quanto uma rede consegue transportar e monte pares sem repetir ninguém.",
    antes: [
      "O que é um grafo dirigido com pesos",
      "Busca em Largura",
      "Como ler uma matriz, só para o método húngaro",
    ],
  },
  {
    id: "estrutura",
    nome: "Estrutura",
    pergunta: "Como este grafo está ligado?",
    cor: "#E3CDA9",
    intro:
      "Olhe para a forma do grafo: pedaços separados, ligações frágeis, passeios completos e desenhos sem cruzamento.",
    antes: [
      "O que são vértices e arestas",
      "Busca em Profundidade",
      "O que é o grau de um vértice",
    ],
  },
];

const READY_TEXTS: Readonly<Record<string, string>> = {
  "bubble-sort":
    "Compara vizinhos e empurra o maior para o fim a cada passagem.",
  "merge-sort":
    "Divide o vetor ao meio até sobrar um item e junta tudo em ordem.",
  "quick-sort":
    "Escolhe um pivô e separa os menores de um lado, os maiores do outro.",
  "linear-search":
    "Olha item por item, da esquerda para a direita. Funciona em qualquer vetor.",
  "binary-search":
    "Olha o meio do vetor ordenado e descarta metade a cada passo.",
  "jump-search":
    "Pula em blocos até passar perto do alvo e procura só naquele bloco.",
  bfs: "Visita o grafo camada por camada, com uma fila. Acha o caminho com menos arestas.",
  dfs: "Vai até o fim de um ramo, com uma pilha, e só então volta.",
  dijkstra:
    "Acha o caminho mais barato quando cada aresta tem um peso não negativo.",
  "fibonacci-dp":
    "Guarda cada resultado para não calcular a mesma coisa de novo.",
  "knapsack-01":
    "Escolhe os itens de maior valor que cabem no peso permitido.",
  lcs: "Encontra a maior sequência que aparece em dois textos, na mesma ordem.",
};

const SHORT_NAMES: Readonly<Record<string, string>> = {
  "jump-search": "Busca por Saltos",
  "fibonacci-dp": "Fibonacci com tabela",
  "knapsack-01": "Mochila 0/1",
  lcs: "Maior Subsequência Comum",
  bfs: "Busca em Largura",
  dfs: "Busca em Profundidade",
  dijkstra: "Dijkstra",
};

const GRAFO_DISCIPLINES: readonly Discipline[] = ["fpaa", "grafos"];
const FPAA_ONLY: readonly Discipline[] = ["fpaa"];
const GRAFOS_ONLY: readonly Discipline[] = ["grafos"];
const DUAL_DISCIPLINE_SLUGS = new Set(["bfs", "dfs", "dijkstra"]);

interface PlannedTuple extends ReadonlyArray<unknown> {
  readonly 0: string;
  readonly 1: string;
  readonly 2: readonly AlgorithmCategory[];
  readonly 3: string;
  readonly 4: string;
  readonly 5: readonly Discipline[];
}

const EXTRA_TUPLES: readonly PlannedTuple[] = [
  ["maxmin", "MaxMin", ["searching"], "Acha o maior e o menor do vetor e compara quatro jeitos de fazer isso.", "O(n)", FPAA_ONLY],
  ["troco-minimo", "Troco mínimo", ["dp"], "Usa uma tabela para dar o troco com o menor número de moedas.", "O(m · V)", FPAA_ONLY],
  ["selecao-atividades", "Seleção de Atividades", ["gulosos"], "Escolhe o maior número de atividades que não se sobrepõem.", "O(n log n)", FPAA_ONLY],
  ["mochila-fracionaria", "Mochila Fracionária", ["gulosos"], "Pega primeiro o item com maior valor por quilo e corta o último.", "O(n log n)", FPAA_ONLY],
  ["troco-guloso", "Troco guloso", ["gulosos"], "Usa sempre a maior moeda que cabe. Com algumas moedas, isso falha.", "O(m)", FPAA_ONLY],
  ["prim", "Prim", ["arvores"], "Faz a árvore crescer a partir de um vértice, sempre pela aresta mais barata.", "O(E log V)", GRAFOS_ONLY],
  ["kruskal", "Kruskal", ["arvores", "gulosos"], "Percorre as arestas da mais barata para a mais cara e pula as que fecham ciclo.", "O(E log E)", GRAFO_DISCIPLINES],
  ["bellman-ford", "Bellman-Ford", ["arvores"], "Relaxa todas as arestas várias vezes. Aceita pesos negativos e acusa ciclo negativo.", "O(V · E)", GRAFOS_ONLY],
  ["floyd-warshall", "Floyd-Warshall", ["arvores"], "Calcula em uma tabela a menor distância entre todos os pares de vértices.", "O(V³)", GRAFOS_ONLY],
  ["ordenacao-topologica", "Ordenação Topológica", ["ordem"], "Ordena tarefas com dependências. Mostra Kahn e busca em profundidade lado a lado.", "O(V + E)", GRAFOS_ONLY],
  ["coloracao-gulosa", "Coloração gulosa", ["ordem"], "Dá a cada vértice a primeira cor que nenhum vizinho usa.", "O(V + E)", GRAFOS_ONLY],
  ["welsh-powell", "Welsh-Powell", ["ordem"], "Colore primeiro os vértices com mais vizinhos.", "O(V²)", GRAFOS_ONLY],
  ["ford-fulkerson", "Ford-Fulkerson", ["fluxo"], "Aumenta o fluxo enquanto houver um caminho com folga até o destino.", "O(E · f)", GRAFOS_ONLY],
  ["edmonds-karp", "Edmonds-Karp", ["fluxo"], "Usa busca em largura para escolher sempre o caminho aumentante mais curto.", "O(V · E²)", GRAFOS_ONLY],
  ["emparelhamento-bipartido", "Emparelhamento bipartido", ["fluxo"], "Forma o maior número de pares e desfaz escolhas com caminhos aumentantes.", "O(V · E)", GRAFOS_ONLY],
  ["metodo-hungaro", "Método húngaro", ["fluxo"], "Distribui tarefas pelo menor custo total usando uma matriz.", "O(n³)", GRAFOS_ONLY],
  ["componentes-pontes", "Componentes, pontes e articulações", ["estrutura"], "Encontra os pedaços do grafo e o que, se sumir, separa tudo.", "O(V + E)", GRAFOS_ONLY],
  ["euler-hamilton", "Euler e Hamilton", ["estrutura"], "Compara passar por todas as arestas com passar por todos os vértices.", "", GRAFOS_ONLY],
  ["planaridade", "Planaridade", ["estrutura"], "Desenha sem cruzar arestas e confere V − E + F = 2.", "", GRAFOS_ONLY],
  ["representacao", "Matriz e lista de adjacência", ["estrutura"], "Guarda o mesmo grafo de dois jeitos e compara memória e tempo.", "", GRAFOS_ONLY],
];

const EXTRA_SLUGS: ReadonlySet<string> = new Set(EXTRA_TUPLES.map((x) => x[0]));

/** Módulos além dos 12 do design. Viram "pronto" quando entram no registro. */
function getExtraEntries(): readonly CatalogEntry[] {
  return EXTRA_TUPLES.map((x) => {
    const mod = getAlgorithmBySlug(x[0]);
    return {
      slug: x[0],
      nome: x[1],
      trilhas: x[2],
      texto: x[3],
      custo: mod?.complexity.worst ?? x[4],
      disciplinas: x[5],
      status: mod ? ("pronto" as const) : ("em-construcao" as const),
    };
  });
}

export const LESSON_IDEAS: Readonly<Record<string, LessonIdea>> = {
  "bubble-sort": {
    titulo: "Imagine uma fila por altura",
    paragrafos: [
      "Você compara duas pessoas vizinhas. Se a da esquerda for mais alta, as duas trocam de lugar. No fim da fila, a pessoa mais alta já está na última posição.",
      "Repita com quem sobrou. Se ninguém trocar de lugar, a fila está pronta.",
    ],
    termos: [
      ["Passagem", "Uma ida completa da esquerda até a parte que já está ordenada."],
      ["Estável", "Números iguais mantêm a ordem em que apareceram."],
    ],
  },
  "merge-sort": {
    titulo: "Junte duas pilhas que já estão em ordem",
    paragrafos: [
      "Você tem duas pilhas de provas em ordem alfabética. Olhe a prova de cima de cada pilha, pegue a que vem antes e repita até acabar.",
      "Para chegar a pilhas em ordem, o algoritmo divide o vetor ao meio até sobrar um item. Um item sozinho já está em ordem.",
    ],
    termos: [
      ["Dividir para conquistar", "Quebrar o problema em partes menores, resolver cada uma e juntar as respostas."],
      ["Intercalar", "Juntar duas listas ordenadas em uma lista ordenada."],
    ],
  },
  "quick-sort": {
    titulo: "Escolha um e separe os outros",
    paragrafos: [
      "Pegue uma carta do baralho. Coloque à esquerda as que não são maiores que ela e à direita as maiores. A carta escolhida já está no lugar certo.",
      "Agora faça o mesmo com o grupo da esquerda e com o da direita.",
    ],
    termos: [
      ["Pivô", "O elemento escolhido para separar os outros. Aqui é o elemento central."],
      ["Partição", "A separação entre menores ou iguais ao pivô e maiores que ele."],
    ],
  },
  "linear-search": {
    titulo: "Teste uma chave por vez",
    paragrafos: [
      "Você tem um molho de chaves e uma porta. Sem nenhuma pista, só resta testar a primeira, depois a segunda, até uma servir.",
      "Pode ser a primeira. Pode ser a última. E pode ser que nenhuma sirva.",
    ],
    termos: [
      ["Alvo", "O valor que você quer encontrar."],
      ["Pior caso", "A situação que dá mais trabalho. Aqui, o alvo está no fim ou não existe."],
    ],
  },
  "binary-search": {
    titulo: "Adivinhe o número",
    paragrafos: [
      'Pense em um número de 1 a 100. Se o chute for 50 e a resposta for "maior", metade das opções some de uma vez.',
      "Repita o chute no meio do que sobrou. Só funciona porque os números estão em ordem.",
    ],
    termos: [
      ["Pré-condição", "Algo que precisa ser verdade antes de começar. Aqui, o vetor ordenado."],
      ["Janela", "O trecho do vetor, de esq até dir, onde o alvo ainda pode estar."],
    ],
  },
  "jump-search": {
    titulo: "Folheie o livro em blocos",
    paragrafos: [
      "Para achar a página 47, você não vira folha por folha. Pula várias de uma vez até passar perto.",
      "Quando percebe que passou, volta ao início do último bloco e procura uma por uma.",
    ],
    termos: [
      ["Bloco", "O trecho que o algoritmo pula de uma vez. Tem tamanho √n."],
      ["Por que √n?", "Blocos grandes demais alongam a procura final. Blocos pequenos demais exigem muitos pulos."],
    ],
  },
  bfs: {
    titulo: "Como uma notícia se espalha",
    paragrafos: [
      "Você conta para seus amigos. Depois eles contam para os amigos deles. A notícia chega primeiro a quem está mais perto.",
      "O algoritmo visita primeiro quem está a um passo da origem, depois a dois, depois a três.",
    ],
    termos: [
      ["Fila", "O primeiro que entra é o primeiro que sai."],
      ["Camada", "Todos os vértices que estão à mesma distância da origem."],
    ],
  },
  dfs: {
    titulo: "Explore um labirinto",
    paragrafos: [
      "Siga um corredor até o fim. Se não houver saída, volte até a última bifurcação e tente o próximo caminho.",
      "O algoritmo guarda o caminho de volta em uma pilha.",
    ],
    termos: [
      ["Pilha", "O último que entra é o primeiro que sai."],
      ["Retrocesso", "Voltar ao ponto anterior quando não há mais para onde ir. Em inglês, backtracking."],
    ],
  },
  dijkstra: {
    titulo: "Encontre a rota mais barata",
    paragrafos: [
      "Cada rua tem um custo. Nem sempre o caminho com menos ruas é o mais barato.",
      "O algoritmo sempre expande o vértice com menor custo conhecido e confere se, por ele, fica mais barato chegar aos vizinhos.",
    ],
    termos: [
      ["Peso", "O custo de passar por uma aresta. Aqui, nunca é negativo."],
      ["Relaxar", "Trocar a distância conhecida por outra menor que acabou de aparecer."],
    ],
  },
  "fibonacci-dp": {
    titulo: "Anote para não refazer a conta",
    paragrafos: [
      "Cada número é a soma dos dois anteriores. Sem anotar, você recalcula os mesmos valores muitas vezes.",
      "Com uma tabela, cada valor é calculado uma vez e só consultado depois.",
    ],
    termos: [
      ["Subproblema", "Uma versão menor do mesmo problema."],
      ["Tabulação", "Preencher a tabela do menor caso até o que você quer."],
    ],
  },
  "knapsack-01": {
    titulo: "O que cabe na mochila?",
    paragrafos: [
      "Cada item tem um peso e um valor. Para cada um, só há duas opções: levar inteiro ou deixar.",
      "A tabela responde a mesma pergunta para mochilas menores e usa essas respostas na mochila final.",
    ],
    termos: [
      ["0/1", "Cada item entra zero ou uma vez. Não dá para levar metade."],
      ["dp[i][w]", "O maior valor possível usando os i primeiros itens e peso até w."],
    ],
  },
  lcs: {
    titulo: "O que duas palavras têm em comum?",
    paragrafos: [
      "Risque letras das duas palavras até sobrarem iguais. A maior sobra possível é a resposta.",
      "A tabela compara pedaços do começo de cada palavra, do menor para o maior.",
    ],
    termos: [
      ["Subsequência", "Letras na mesma ordem, mas não precisam estar grudadas."],
      ["Prefixo", "Um pedaço do começo da palavra."],
    ],
  },
};

function getDesignEntries(): readonly CatalogEntry[] {
  return getAllAlgorithms()
    .filter((mod) => !EXTRA_SLUGS.has(mod.slug))
    .map((mod) => ({
      slug: mod.slug,
      nome: SHORT_NAMES[mod.slug] ?? mod.name,
      trilhas: [mod.category],
      texto: READY_TEXTS[mod.slug] ?? mod.summary,
      custo: mod.complexity.worst,
      disciplinas: DUAL_DISCIPLINE_SLUGS.has(mod.slug)
        ? GRAFO_DISCIPLINES
        : FPAA_ONLY,
      status: "pronto" as const,
    }));
}

export function getCatalog(
  options: {
    readonly trilha?: AlgorithmCategory;
    readonly disciplina?: Discipline;
    readonly apenasProntos?: boolean;
  } = {}
): readonly CatalogEntry[] {
  return [...getDesignEntries(), ...getExtraEntries()].filter(
    (entry) =>
      (!options.apenasProntos || entry.status === "pronto") &&
      (!options.trilha || entry.trilhas.includes(options.trilha)) &&
      (!options.disciplina || entry.disciplinas.includes(options.disciplina))
  );
}

export function getCatalogEntry(slug: string): CatalogEntry | undefined {
  return getCatalog().find((entry) => entry.slug === slug);
}

export function getTrack(id: string): Track | undefined {
  return TRACKS.find((track) => track.id === id);
}

export function getTrackForSlug(slug: string): Track | undefined {
  const entry = getCatalogEntry(slug);
  return entry ? getTrack(entry.trilhas[0] ?? "") : undefined;
}

export function getLessonName(slug: string): string {
  const entry = getCatalogEntry(slug);
  if (entry) return entry.nome;
  return getAlgorithmBySlug(slug)?.name ?? slug;
}

export function getNextLesson(
  slug: string
): { readonly href: string; readonly nome: string } {
  const track = getTrackForSlug(slug);
  if (track) {
    const aulas = getCatalog({ trilha: track.id });
    const pos = aulas.findIndex((entry) => entry.slug === slug);
    const seguinte = aulas
      .slice(Math.max(0, pos + 1))
      .find((entry) => entry.status === "pronto");
    if (seguinte) {
      return {
        href: getLessonHref(seguinte.slug),
        nome: seguinte.nome,
      };
    }
  }

  const trilhaComAula = TRACKS.find(
    (item) => getCatalog({ trilha: item.id, apenasProntos: true }).length > 0
  );
  if (trilhaComAula) {
    const primeira = getCatalog({
      trilha: trilhaComAula.id,
      apenasProntos: true,
    })[0];
    if (primeira) {
      return {
        href: getLessonHref(primeira.slug),
        nome: primeira.nome,
      };
    }
  }

  return { href: "/trilhas", nome: "Trilhas" };
}

export function getLessonHref(slug: string): string {
  return `/aula/${slug}`;
}

export function getTrackHref(id: string): string {
  return `/trilhas/${id}`;
}

export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}