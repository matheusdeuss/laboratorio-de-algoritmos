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
  "maxmin": {
    titulo: "Ache o mais alto e o mais baixo de uma vez",
    paragrafos: [
      "Você quer saber quem é a pessoa mais alta e a mais baixa de uma turma. O jeito direto é comparar cada uma com as duas marcas atuais.",
      "Dá para economizar: compare as pessoas em pares. Só a mais alta do par disputa o máximo e só a mais baixa disputa o mínimo.",
    ],
    termos: [
      ["Comparação entre elementos", "A operação contada aqui: olhar dois valores e decidir qual é maior."],
      ["Dividir e conquistar", "Resolver cada metade e juntar os dois máximos e os dois mínimos."],
    ],
  },
  "selecao-atividades": {
    titulo: "Uma sala, muitos pedidos",
    paragrafos: [
      "Várias turmas pedem a mesma sala em horários que se cruzam. Você quer aceitar o maior número de pedidos.",
      "A cada escolha, fique com o pedido que libera a sala mais cedo. Sobra mais tempo para os próximos.",
    ],
    termos: [
      ["Escolha gulosa", "Decidir pelo que parece melhor agora, sem voltar atrás."],
      ["Compatível", "Duas atividades que não ocupam o mesmo horário."],
    ],
  },
  "mochila-fracionaria": {
    titulo: "Leve primeiro o que vale mais por quilo",
    paragrafos: [
      "Você tem sacos de ouro, prata e cobre em pó e uma mochila que não aguenta tudo. Como é pó, dá para levar só parte de um saco.",
      "Encha com o material mais valioso por quilo. Quando o próximo não couber inteiro, complete a mochila com um pedaço dele.",
    ],
    termos: [
      ["Valor por quilo", "O valor do item dividido pelo peso."],
      ["Fração", "A parte do item que vai para a mochila, de 0% a 100%."],
    ],
  },
  "troco-guloso": {
    titulo: "O troco do caixa",
    paragrafos: [
      "Para devolver um valor, o caixa costuma pegar a maior moeda que ainda cabe e repetir com o que falta.",
      "Funciona bem com muitos conjuntos de moedas, mas não com todos. Com moedas de 1, 3 e 4, o valor 6 mostra a falha.",
    ],
    termos: [
      ["Guloso", "Estratégia que escolhe o maior passo possível agora."],
      ["Contraexemplo", "Uma entrada que mostra que a estratégia nem sempre acerta."],
    ],
  },
  "troco-minimo": {
    titulo: "Anote a melhor resposta de cada valor",
    paragrafos: [
      "Antes de descobrir o troco de 6, descubra o de 1, o de 2 e assim por diante, anotando cada resposta.",
      "Para um valor novo, experimente cada moeda como a última e reaproveite a anotação do que falta.",
    ],
    termos: [
      ["Tabela", "As respostas já calculadas, uma para cada valor."],
      ["Subproblema", "A mesma pergunta para um valor menor."],
    ],
  },
  "kruskal": {
    titulo: "Compre os cabos do mais barato ao mais caro",
    paragrafos: [
      "Você precisa ligar vários prédios com cabos, gastando o mínimo. Olhe as ligações em ordem de preço.",
      "Compre cada cabo que junta prédios ainda separados. Se eles já se comunicam por outro caminho, pule.",
    ],
    termos: [
      ["Árvore geradora mínima", "Ligações que unem todos os vértices, sem ciclo, com o menor custo total."],
      ["Ciclo", "Um caminho que sai de um vértice e volta a ele."],
    ],
  },
  "prim": {
    titulo: "Faça a rede crescer a partir de um prédio",
    paragrafos: [
      "Comece em um prédio. Entre todos os cabos que saem da rede pronta para um prédio de fora, instale o mais barato.",
      "Repita até não sobrar prédio de fora que a rede alcance.",
    ],
    termos: [
      ["Árvore geradora mínima", "Ligações que unem todos os vértices, sem ciclo, com o menor custo total."],
      ["Custo de entrada", "O preço da melhor ligação conhecida entre um vértice de fora e a árvore."],
    ],
  },
  "bellman-ford": {
    titulo: "Corrija as estimativas em rodadas",
    paragrafos: [
      "Cada cidade anota o menor custo que conhece desde a origem. Em cada rodada, todas as estradas são testadas para ver se alguma anotação melhora.",
      "Alguns trechos podem ter custo negativo, como um desconto. Se as anotações nunca param de baixar, há um ciclo negativo.",
    ],
    termos: [
      ["Relaxar", "Trocar a distância de um vértice quando uma aresta oferece um caminho menor."],
      ["Ciclo negativo", "Uma volta cuja soma dos pesos é menor que zero."],
    ],
  },
  "floyd-warshall": {
    titulo: "Passar por ali encurta o caminho?",
    paragrafos: [
      "Monte uma tabela com a distância direta entre cada par de cidades. Depois escolha uma cidade como parada.",
      "Para cada par, pergunte se ir por essa parada fica mais curto. Repita com cada cidade.",
    ],
    termos: [
      ["Matriz de distâncias", "Tabela em que a linha é a origem e a coluna é o destino."],
      ["Vértice intermediário", "A parada que o caminho pode usar naquela rodada."],
    ],
  },
  "ordenacao-topologica": {
    titulo: "Meia antes do sapato",
    paragrafos: [
      "Algumas tarefas só podem começar depois de outras. Você quer uma fila em que nada aparece antes do que precisa.",
      "Um jeito é pegar sempre quem não espera ninguém. Outro é seguir as dependências até o fim e montar a fila de trás para a frente.",
    ],
    termos: [
      ["Dependência", "Uma seta de A para B: A precisa vir antes de B."],
      ["Grafo acíclico", "Grafo com setas em que nenhum caminho volta ao ponto de partida."],
    ],
  },
  "coloracao-gulosa": {
    titulo: "Provas que não podem cair no mesmo horário",
    paragrafos: [
      "Cada matéria é um ponto. Duas matérias com alunos em comum são ligadas e precisam de horários diferentes.",
      "Vá matéria por matéria e dê o primeiro horário que nenhuma vizinha esteja usando.",
    ],
    termos: [
      ["Coloração", "Dar uma cor a cada vértice sem repetir cor entre vizinhos."],
      ["Número cromático", "A menor quantidade de cores que resolve o grafo."],
    ],
  },
  "welsh-powell": {
    titulo: "Resolva primeiro quem tem mais conflitos",
    paragrafos: [
      "Ao montar horários, a matéria com mais conflitos é a mais difícil de encaixar. Cuide dela antes.",
      "Ordene os vértices pelo número de vizinhos. Pegue uma cor e dê a todos da lista que puderem recebê-la, depois passe à próxima cor.",
    ],
    termos: [
      ["Grau", "A quantidade de vizinhos de um vértice."],
      ["Conjunto independente", "Vértices sem nenhuma ligação entre si."],
    ],
  },
  "ford-fulkerson": {
    titulo: "Quanta água passa pelos canos?",
    paragrafos: [
      "Cada cano aguenta uma quantidade. Ache um caminho da fonte ao destino que ainda tenha folga e envie o máximo que ele permite.",
      "Se uma escolha anterior atrapalhar, um caminho novo pode devolver parte da água e mandar por outro lado.",
    ],
    termos: [
      ["Capacidade", "O máximo que uma ligação suporta."],
      ["Caminho aumentante", "Caminho da origem ao destino por onde ainda dá para aumentar o fluxo."],
    ],
  },
  "edmonds-karp": {
    titulo: "Prefira o caminho com menos canos",
    paragrafos: [
      "A ideia é a mesma do fluxo em canos: achar um caminho com folga e enviar o que couber.",
      "A diferença está na escolha: procurar em largura e pegar sempre um caminho com o menor número de ligações.",
    ],
    termos: [
      ["Busca em largura", "Explorar primeiro os vértices mais próximos da origem."],
      ["Corte mínimo", "O conjunto de ligações mais apertado que separa a origem do destino."],
    ],
  },
  "emparelhamento-bipartido": {
    titulo: "Cada vaga com uma pessoa",
    paragrafos: [
      "Há pessoas de um lado e vagas do outro, e cada pessoa aceita só algumas. Você quer preencher o máximo de vagas.",
      "Se a vaga desejada já tem dona, veja se quem está nela pode ir para outra. Assim um par novo abre espaço.",
    ],
    termos: [
      ["Grafo bipartido", "Vértices em dois lados, com ligações só de um lado para o outro."],
      ["Emparelhamento", "Pares escolhidos sem repetir vértice."],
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