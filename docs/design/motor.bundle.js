(function(){
var defs={},cache={};function req(id){if(cache[id])return cache[id];var e=cache[id]={};defs[id](e,req);return e;}
defs["lib/registry"]=function(exports,req){

const { sortingAlgorithms } = req("lib/algorithms/sorting/index");
const { searchingAlgorithms } = req("lib/algorithms/searching/index");
const { graphAlgorithms } = req("lib/algorithms/graphs/index");
const { dpAlgorithms } = req("lib/algorithms/dp/index");






function validateModuleMetadata(mod         )                         {
  if (typeof mod !== "object" || mod === null) return false;
  if (!("slug" in mod) || typeof mod.slug !== "string" || mod.slug.length === 0)
    return false;
  if (!("name" in mod) || typeof mod.name !== "string" || mod.name.length === 0)
    return false;
  if (
    !("pseudocode" in mod) ||
    !Array.isArray(mod.pseudocode) ||
    mod.pseudocode.length === 0
  )
    return false;
  if (
    !("presets" in mod) ||
    !Array.isArray(mod.presets) ||
    mod.presets.length === 0
  )
    return false;
  if (!("run" in mod) || typeof mod.run !== "function") return false;
  return true;
}

function getCatalog()                    {
  const rawGroups                                          = [
    sortingAlgorithms,
    searchingAlgorithms,
    graphAlgorithms,
    dpAlgorithms,
  ];

  const valid                    = [];
  const errors           = [];
  const seenSlugs = new Set        ();

  for (const group of rawGroups) {
    for (const candidate of group) {
      if (!validateModuleMetadata(candidate)) {
        errors.push("Módulo inválido ignorado durante o carregamento do catálogo.");
        continue;
      }
      if (seenSlugs.has(candidate.slug)) {
        errors.push(`Slug duplicado ignorado: ${candidate.slug}`);
        continue;
      }
      seenSlugs.add(candidate.slug);
      valid.push(candidate);
    }
  }

  return { modules: valid, errors };
}

function getAllAlgorithms()                             {
  return getCatalog().modules;
}

function getAlgorithmBySlug(slug        )                              {
  return getCatalog().modules.find((m) => m.slug === slug);
}

function getAlgorithmsByCategory(
  category
)                             {
  return getCatalog().modules.filter((m) => m.category === category);
}

exports.getCatalog = getCatalog;
exports.getAllAlgorithms = getAllAlgorithms;
exports.getAlgorithmBySlug = getAlgorithmBySlug;
exports.getAlgorithmsByCategory = getAlgorithmsByCategory;
};
defs["lib/algorithms/sorting/index"]=function(exports,req){

const { bubbleSortModule } = req("lib/algorithms/sorting/bubble-sort");
const { mergeSortModule } = req("lib/algorithms/sorting/merge-sort");
const { quickSortModule } = req("lib/algorithms/sorting/quick-sort");



const sortingAlgorithms                             = [
  bubbleSortModule,
  mergeSortModule,
  quickSortModule,
];

exports.bubbleSortModule = bubbleSortModule;
exports.mergeSortModule = mergeSortModule;
exports.quickSortModule = quickSortModule;
exports.sortingAlgorithms = sortingAlgorithms;
};
defs["lib/algorithms/sorting/bubble-sort"]=function(exports,req){








const PSEUDOCODE                    = [
  "procedimento bubbleSort(A[0..n-1]):",
  "  se n <= 1 então retorne A",
  "  para i de 0 até n - 2 faça:",
  "    trocou ← falso",
  "    para j de 0 até n - 2 - i faça:",
  "      se A[j] > A[j + 1] então:",
  "        troque A[j] ↔ A[j + 1]",
  "        trocou ← verdadeiro",
  "    se não trocou então interrompa",
  "  retorne A",
];

function createReverseInput(size        )                 {
  const safeSize = Math.max(0, Math.trunc(size));
  return {
    kind: "sorting",
    values: Array.from({ length: safeSize }, (_, idx) => safeSize - idx),
  };
}

function buildBarStates(
  length        ,
  sortedFrom        ,
  overrides
)             {
  const states             = [];
  for (let idx = 0; idx < length; idx += 1) {
    const override = overrides?.get(idx);
    if (override !== undefined) {
      states.push(override);
    } else if (idx >= sortedFrom) {
      states.push("sorted");
    } else {
      states.push("default");
    }
  }
  return states;
}

function runBubbleSort(input                )                     {
  if (input.kind !== "sorting") {
    throw new Error("Bubble Sort requer entrada do tipo 'sorting'.");
  }

  const arr = [...input.values];
  const n = arr.length;
  const steps                  = [];
  let comparisons = 0;
  let writes = 0;

  if (n <= 1) {
    steps.push({
      activeLine: 2,
      narration:
        n === 0
          ? "Vetor vazio: nenhuma operação necessária."
          : `Vetor com 1 elemento (${arr[0] ?? 0}) já está ordenado.`,
      variables: { n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: {
        kind: "bars",
        values: [...arr],
        states: arr.map(()           => "sorted"),
      },
    });

    return {
      steps,
      outcome: { kind: "sorted", values: [...arr] },
    };
  }

  steps.push({
    activeLine: 1,
    narration: `Iniciando Bubble Sort em um vetor de ${n} elementos.`,
    variables: { n },
    metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
    visual: {
      kind: "bars",
      values: [...arr],
      states: buildBarStates(n, n),
      range: { left: 0, right: n - 1 },
    },
  });

  for (let i = 0; i < n - 1; i += 1) {
    let trocou = false;
    const unsortedRight = n - 1 - i;

    steps.push({
      activeLine: 4,
      narration: `Passagem i = ${i}: varrendo o prefixo A[0..${unsortedRight}] com trocou = falso.`,
      variables: { n, i, trocou },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildBarStates(n, n - i),
        range: { left: 0, right: unsortedRight },
      },
    });

    for (let j = 0; j < unsortedRight; j += 1) {
      const leftVal = arr[j];
      const rightVal = arr[j + 1];
      if (leftVal === undefined || rightVal === undefined) {
        continue;
      }

      comparisons += 1;
      const compareOverrides = new Map                  ();
      compareOverrides.set(j, "comparing");
      compareOverrides.set(j + 1, "comparing");

      steps.push({
        activeLine: 6,
        narration: `Comparando A[${j}] = ${leftVal} com A[${j + 1}] = ${rightVal}.`,
        variables: {
          n,
          i,
          j,
          "A[j]": leftVal,
          "A[j+1]": rightVal,
          trocou,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildBarStates(n, n - i, compareOverrides),
          range: { left: 0, right: unsortedRight },
        },
      });

      if (leftVal > rightVal) {
        arr[j] = rightVal;
        arr[j + 1] = leftVal;
        writes += 2;
        trocou = true;

        const swapOverrides = new Map                  ();
        swapOverrides.set(j, "swapping");
        swapOverrides.set(j + 1, "swapping");

        steps.push({
          activeLine: 7,
          narration: `${leftVal} > ${rightVal}: trocando A[${j}] e A[${j + 1}].`,
          variables: {
            n,
            i,
            j,
            "A[j]": rightVal,
            "A[j+1]": leftVal,
            trocou,
          },
          metrics: {
            comparisons,
            writes,
            totalOperations: comparisons + writes,
          },
          visual: {
            kind: "bars",
            values: [...arr],
            states: buildBarStates(n, n - i, swapOverrides),
            range: { left: 0, right: unsortedRight },
          },
        });
      }
    }

    const fixedIndex = n - 1 - i;
    const fixedVal = arr[fixedIndex] ?? 0;

    if (!trocou) {
      steps.push({
        activeLine: 9,
        narration: `Nenhuma troca ocorreu na passagem i = ${i}; o vetor já está ordenado e a execução encerra antecipadamente.`,
        variables: { n, i, trocou },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildBarStates(n, 0),
        },
      });
      break;
    }

    steps.push({
      activeLine: 9,
      narration: `Fim da passagem i = ${i}: elemento ${fixedVal} fixado na posição final ${fixedIndex}.`,
      variables: { n, i, trocou, fixadoEm: fixedIndex },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildBarStates(n, fixedIndex),
        range: { left: 0, right: Math.max(0, fixedIndex - 1) },
      },
    });
  }

  steps.push({
    activeLine: 10,
    narration: "Bubble Sort concluído: todos os elementos estão em ordem crescente.",
    variables: { n },
    metrics: {
      comparisons,
      writes,
      totalOperations: comparisons + writes,
    },
    visual: {
      kind: "bars",
      values: [...arr],
      states: arr.map(()           => "sorted"),
    },
  });

  return {
    steps,
    outcome: { kind: "sorted", values: [...arr] },
  };
}

const bubbleSortModule                  = {
  slug: "bubble-sort",
  name: "Bubble Sort",
  category: "sorting",
  inputKind: "sorting",
  summary:
    "Percorre o vetor repetidamente comparando pares adjacentes e flutuando o maior elemento para o final a cada passagem, com parada antecipada quando nenhuma troca ocorre.",
  invariant:
    "Ao final da passagem i, os últimos i + 1 elementos ocupam suas posições finais definitivas em ordem crescente.",
  complexity: {
    best: "O(n)",
    average: "O(n²)",
    worst: "O(n²)",
    space: "O(1)",
    stable: true,
  },
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: "mixed",
      label: "Desordenado misto",
      description:
        "Amostra variada para acompanhar trocas adjacentes e o sufixo ordenado crescendo.",
      input: { kind: "sorting", values: [34, 12, 48, 7, 29, 19, 3, 25] },
    },
    {
      id: "reverse",
      label: "Ordem inversa (pior caso)",
      description:
        "Vetor estritamente decrescente que força todas as n(n-1)/2 comparações e trocas.",
      input: { kind: "sorting", values: [50, 42, 35, 28, 21, 14, 7, 1] },
    },
    {
      id: "negatives-duplicates",
      label: "Negativos e duplicatas",
      description:
        "Combina valores negativos, zero e chaves repetidas preservando estabilidade.",
      input: { kind: "sorting", values: [15, -8, 0, 15, -22, 4, -8, 9] },
    },
    {
      id: "nearly-sorted",
      label: "Quase ordenado",
      description:
        "Apenas um par fora de ordem para demonstrar a parada antecipada em O(n).",
      input: { kind: "sorting", values: [-5, 2, 8, 14, 11, 23, 31, 40] },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 24, 32],
  createBenchmarkInput: createReverseInput,
  run: runBubbleSort,
};

exports.bubbleSortModule = bubbleSortModule;
};
defs["lib/algorithms/sorting/merge-sort"]=function(exports,req){








const PSEUDOCODE                    = [
  "procedimento mergeSort(A, esq, dir):",
  "  se esq >= dir então retorne",
  "  meio ← ⌊(esq + dir) / 2⌋",
  "  mergeSort(A, esq, meio)",
  "  mergeSort(A, meio + 1, dir)",
  "  intercalar(A, esq, meio, dir):",
  "    copie A[esq..meio] para E e A[meio+1..dir] para D",
  "    enquanto houver itens em E e D faça:",
  "      se E[i] <= D[j] então A[k] ← E[i++] senão A[k] ← D[j++]",
  "    copie os itens restantes de E ou D para A[k..dir]",
  "  retorne A ordenado",
];

function createReverseInput(size        )                 {
  const safeSize = Math.max(0, Math.trunc(size));
  return {
    kind: "sorting",
    values: Array.from({ length: safeSize }, (_, idx) => safeSize - idx),
  };
}

function buildMergeStates(
  length        ,
  left        ,
  right        ,
  overrides
)             {
  const states             = [];
  for (let idx = 0; idx < length; idx += 1) {
    const override = overrides?.get(idx);
    if (override !== undefined) {
      states.push(override);
    } else if (idx >= left && idx <= right) {
      states.push("subarray");
    } else {
      states.push("default");
    }
  }
  return states;
}

function runMergeSort(input                )                     {
  if (input.kind !== "sorting") {
    throw new Error("Merge Sort requer entrada do tipo 'sorting'.");
  }

  const arr = [...input.values];
  const n = arr.length;
  const steps                  = [];
  let comparisons = 0;
  let writes = 0;

  if (n <= 1) {
    steps.push({
      activeLine: 2,
      narration:
        n === 0
          ? "Vetor vazio: nenhuma divisão ou intercalação necessária."
          : `Vetor unitário (${arr[0] ?? 0}) já está ordenado.`,
      variables: { n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: {
        kind: "bars",
        values: [...arr],
        states: arr.map(()           => "sorted"),
      },
    });

    return {
      steps,
      outcome: { kind: "sorted", values: [...arr] },
    };
  }

  steps.push({
    activeLine: 1,
    narration: `Iniciando Merge Sort recursivo no intervalo A[0..${n - 1}].`,
    variables: { n, esq: 0, dir: n - 1 },
    metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
    visual: {
      kind: "bars",
      values: [...arr],
      states: arr.map(()           => "default"),
      range: { left: 0, right: n - 1 },
    },
  });

  function mergeRange(left        , mid        , right        )       {
    const leftPart = arr.slice(left, mid + 1);
    const rightPart = arr.slice(mid + 1, right + 1);
    const isFullRange = left === 0 && right === n - 1;

    steps.push({
      activeLine: 7,
      narration: `Intercalando subvetores ordenados A[${left}..${mid}] (${leftPart.length} itens) e A[${mid + 1}..${right}] (${rightPart.length} itens).`,
      variables: {
        esq: left,
        meio: mid,
        dir: right,
        tamEsq: leftPart.length,
        tamDir: rightPart.length,
      },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildMergeStates(n, left, right),
        range: { left, right },
      },
    });

    let i = 0;
    let j = 0;
    let k = left;

    while (i < leftPart.length && j < rightPart.length) {
      const leftVal = leftPart[i];
      const rightVal = rightPart[j];
      if (leftVal === undefined || rightVal === undefined) {
        break;
      }

      comparisons += 1;
      const compareOverrides = new Map                  ();
      compareOverrides.set(Math.min(left + i, mid), "comparing");
      compareOverrides.set(Math.min(mid + 1 + j, right), "comparing");
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          if (!compareOverrides.has(idx)) {
            compareOverrides.set(idx, "sorted");
          }
        }
      }

      steps.push({
        activeLine: 8,
        narration: `Comparando frente da esquerda E[${i}] = ${leftVal} com frente da direita D[${j}] = ${rightVal}.`,
        variables: {
          esq: left,
          meio: mid,
          dir: right,
          i,
          j,
          k,
          "E[i]": leftVal,
          "D[j]": rightVal,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, compareOverrides),
          range: { left, right },
        },
      });

      const takeLeft = leftVal <= rightVal;
      const chosen = takeLeft ? leftVal : rightVal;
      arr[k] = chosen;
      writes += 1;
      if (takeLeft) {
        i += 1;
      } else {
        j += 1;
      }

      const writeOverrides = new Map                  ();
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          writeOverrides.set(idx, "sorted");
        }
      }
      writeOverrides.set(k, "swapping");

      steps.push({
        activeLine: 9,
        narration: `Escrevendo ${chosen} em A[${k}] (${takeLeft ? "menor ou igual veio de E" : "menor veio de D"}).`,
        variables: {
          esq: left,
          meio: mid,
          dir: right,
          i,
          j,
          k,
          escrito: chosen,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, writeOverrides),
          range: { left, right },
        },
      });

      k += 1;
    }

    while (i < leftPart.length) {
      const remLeft = leftPart[i];
      if (remLeft === undefined) {
        break;
      }
      arr[k] = remLeft;
      writes += 1;
      i += 1;

      const remOverrides = new Map                  ();
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          remOverrides.set(idx, "sorted");
        }
      }
      remOverrides.set(k, "swapping");

      steps.push({
        activeLine: 10,
        narration: `Copiando item restante ${remLeft} da metade esquerda E para A[${k}].`,
        variables: { esq: left, meio: mid, dir: right, i, j, k, escrito: remLeft },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, remOverrides),
          range: { left, right },
        },
      });

      k += 1;
    }

    while (j < rightPart.length) {
      const remRight = rightPart[j];
      if (remRight === undefined) {
        break;
      }
      arr[k] = remRight;
      writes += 1;
      j += 1;

      const remOverrides = new Map                  ();
      if (isFullRange) {
        for (let idx = 0; idx < k; idx += 1) {
          remOverrides.set(idx, "sorted");
        }
      }
      remOverrides.set(k, "swapping");

      steps.push({
        activeLine: 10,
        narration: `Copiando item restante ${remRight} da metade direita D para A[${k}].`,
        variables: { esq: left, meio: mid, dir: right, i, j, k, escrito: remRight },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildMergeStates(n, left, right, remOverrides),
          range: { left, right },
        },
      });

      k += 1;
    }
  }

  function sortRange(left        , right        , depth        )       {
    if (left >= right) {
      return;
    }

    const mid = Math.floor((left + right) / 2);

    steps.push({
      activeLine: 3,
      narration: `Dividindo A[${left}..${right}] no meio = ${mid} em A[${left}..${mid}] e A[${mid + 1}..${right}].`,
      variables: { esq: left, meio: mid, dir: right, nivel: depth },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildMergeStates(n, left, right),
        range: { left, right },
      },
    });

    sortRange(left, mid, depth + 1);
    sortRange(mid + 1, right, depth + 1);
    mergeRange(left, mid, right);
  }

  sortRange(0, n - 1, 0);

  steps.push({
    activeLine: 11,
    narration: "Merge Sort concluído: todas as partes foram intercaladas em ordem crescente.",
    variables: { n },
    metrics: {
      comparisons,
      writes,
      totalOperations: comparisons + writes,
    },
    visual: {
      kind: "bars",
      values: [...arr],
      states: arr.map(()           => "sorted"),
    },
  });

  return {
    steps,
    outcome: { kind: "sorted", values: [...arr] },
  };
}

const mergeSortModule                  = {
  slug: "merge-sort",
  name: "Merge Sort",
  category: "sorting",
  inputKind: "sorting",
  summary:
    "Divide recursivamente o vetor ao meio até subvetores unitários e intercala pares ordenados em tempo linear por nível, garantindo O(n log n) em todos os casos.",
  invariant:
    "Ao concluir intercalar(esq, meio, dir), o subvetor A[esq..dir] contém os mesmos elementos originais em ordem não-decrescente e estável.",
  complexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n log n)",
    space: "O(n)",
    stable: true,
  },
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: "mixed",
      label: "Desordenado misto",
      description:
        "Oito elementos variados para visualizar a árvore de divisão e intercalação em níveis.",
      input: { kind: "sorting", values: [38, 27, 43, 3, 9, 82, 10, 19] },
    },
    {
      id: "reverse",
      label: "Ordem inversa (pior caso)",
      description:
        "Vetor invertido que comprova o limite garantido O(n log n) sem degradação.",
      input: { kind: "sorting", values: [64, 51, 39, 28, 17, 9, 4, 1] },
    },
    {
      id: "negatives-duplicates",
      label: "Negativos e duplicatas",
      description:
        "Demonstra intercalação estável com valores negativos, zero e elementos repetidos.",
      input: { kind: "sorting", values: [12, -7, 12, 0, -19, 5, -7, 3] },
    },
    {
      id: "nearly-sorted",
      label: "Quase ordenado",
      description:
        "Mostra que o Merge Sort realiza a mesma divisão equilibrada mesmo com poucos desvios.",
      input: { kind: "sorting", values: [-6, 1, 9, 15, 12, 24, 30, 41] },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 24, 32],
  createBenchmarkInput: createReverseInput,
  run: runMergeSort,
};

exports.mergeSortModule = mergeSortModule;
};
defs["lib/algorithms/sorting/quick-sort"]=function(exports,req){








const PSEUDOCODE                    = [
  "procedimento quickSort(A, esq, dir):",
  "  se esq >= dir então retorne",
  "  meio ← ⌊(esq + dir) / 2⌋",
  "  troque A[meio] ↔ A[dir]; pivo ← A[dir]",
  "  i ← esq",
  "  para j de esq até dir - 1 faça:",
  "    se A[j] <= pivo então:",
  "      troque A[i] ↔ A[j]; i ← i + 1",
  "  troque A[i] ↔ A[dir]",
  "  quickSort(A, esq, i - 1)",
  "  quickSort(A, i + 1, dir)",
  "  retorne A ordenado",
];

function createReverseInput(size        )                 {
  const safeSize = Math.max(0, Math.trunc(size));
  return {
    kind: "sorting",
    values: Array.from({ length: safeSize }, (_, idx) => safeSize - idx),
  };
}

function buildQuickStates(
  lockedSorted                    ,
  activeRange                                                    ,
  overrides
)             {
  const states             = [];
  for (let idx = 0; idx < lockedSorted.length; idx += 1) {
    const override = overrides?.get(idx);
    if (override !== undefined) {
      states.push(override);
    } else if (lockedSorted[idx]) {
      states.push("sorted");
    } else if (
      activeRange !== undefined &&
      idx >= activeRange.left &&
      idx <= activeRange.right
    ) {
      states.push("subarray");
    } else {
      states.push("default");
    }
  }
  return states;
}

function runQuickSort(input                )                     {
  if (input.kind !== "sorting") {
    throw new Error("Quick Sort requer entrada do tipo 'sorting'.");
  }

  const arr = [...input.values];
  const n = arr.length;
  const lockedSorted            = arr.map(() => false);
  const steps                  = [];
  let comparisons = 0;
  let writes = 0;

  if (n <= 1) {
    if (n === 1) {
      lockedSorted[0] = true;
    }
    steps.push({
      activeLine: 2,
      narration:
        n === 0
          ? "Vetor vazio: nenhuma partição necessária."
          : `Vetor unitário (${arr[0] ?? 0}) já está ordenado.`,
      variables: { n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: {
        kind: "bars",
        values: [...arr],
        states: arr.map(()           => "sorted"),
      },
    });

    return {
      steps,
      outcome: { kind: "sorted", values: [...arr] },
    };
  }

  steps.push({
    activeLine: 1,
    narration: `Iniciando Quick Sort em A[0..${n - 1}] com escolha de pivô central.`,
    variables: { n, esq: 0, dir: n - 1 },
    metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
    visual: {
      kind: "bars",
      values: [...arr],
      states: buildQuickStates(lockedSorted, { left: 0, right: n - 1 }),
      range: { left: 0, right: n - 1 },
    },
  });

  function sortSubarray(low        , high        )       {
    if (low > high) {
      return;
    }

    if (low === high) {
      lockedSorted[low] = true;
      const singleVal = arr[low] ?? 0;
      steps.push({
        activeLine: 2,
        narration: `Subvetor unitário A[${low}] = ${singleVal} fixado em sua posição definitiva.`,
        variables: { esq: low, dir: high, fixado: singleVal },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildQuickStates(lockedSorted, { left: low, right: high }),
          range: { left: low, right: high },
        },
      });
      return;
    }

    const mid = Math.floor((low + high) / 2);
    const midVal = arr[mid];
    const highVal = arr[high];
    if (midVal === undefined || highVal === undefined) {
      return;
    }

    const pivo = midVal;
    if (mid !== high) {
      arr[mid] = highVal;
      arr[high] = midVal;
      writes += 2;
    }

    const pivotSetupOverrides = new Map                  ();
    if (mid !== high) {
      pivotSetupOverrides.set(mid, "swapping");
    }
    pivotSetupOverrides.set(high, "pivot");

    steps.push({
      activeLine: 4,
      narration: `Selecionando pivô central A[${mid}] = ${pivo} e posicionando-o em A[${high}] para particionar A[${low}..${high}].`,
      variables: { esq: low, meio: mid, dir: high, pivo, i: low },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildQuickStates(
          lockedSorted,
          { left: low, right: high },
          pivotSetupOverrides
        ),
        range: { left: low, right: high },
      },
    });

    let i = low;

    for (let j = low; j < high; j += 1) {
      const current = arr[j];
      if (current === undefined) {
        continue;
      }

      comparisons += 1;
      const compareOverrides = new Map                  ();
      compareOverrides.set(high, "pivot");
      compareOverrides.set(j, "comparing");

      steps.push({
        activeLine: 7,
        narration: `Comparando A[${j}] = ${current} com o pivô ${pivo}.`,
        variables: {
          esq: low,
          dir: high,
          i,
          j,
          "A[j]": current,
          pivo,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "bars",
          values: [...arr],
          states: buildQuickStates(
            lockedSorted,
            { left: low, right: high },
            compareOverrides
          ),
          range: { left: low, right: high },
        },
      });

      if (current <= pivo) {
        const swapOverrides = new Map                  ();
        swapOverrides.set(high, "pivot");

        if (i !== j) {
          const atI = arr[i];
          if (atI !== undefined) {
            arr[i] = current;
            arr[j] = atI;
            writes += 2;
          }
          swapOverrides.set(i, "swapping");
          swapOverrides.set(j, "swapping");
          const prevI = i;
          i += 1;

          steps.push({
            activeLine: 8,
            narration: `${current} <= ${pivo}: trocando A[${prevI}] ↔ A[${j}] e avançando i para ${i}.`,
            variables: { esq: low, dir: high, i, j, pivo },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "bars",
              values: [...arr],
              states: buildQuickStates(
                lockedSorted,
                { left: low, right: high },
                swapOverrides
              ),
              range: { left: low, right: high },
            },
          });
        } else {
          swapOverrides.set(i, "swapping");
          i += 1;

          steps.push({
            activeLine: 8,
            narration: `${current} <= ${pivo} já está na partição esquerda; avançando fronteira i para ${i}.`,
            variables: { esq: low, dir: high, i, j, pivo },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "bars",
              values: [...arr],
              states: buildQuickStates(
                lockedSorted,
                { left: low, right: high },
                swapOverrides
              ),
              range: { left: low, right: high },
            },
          });
        }
      }
    }

    if (i !== high) {
      const atI = arr[i];
      const atHigh = arr[high];
      if (atI !== undefined && atHigh !== undefined) {
        arr[i] = atHigh;
        arr[high] = atI;
        writes += 2;
      }
    }

    lockedSorted[i] = true;
    const placeOverrides = new Map                  ();
    if (i !== high) {
      placeOverrides.set(high, "swapping");
    }
    placeOverrides.set(i, "sorted");

    steps.push({
      activeLine: 9,
      narration: `Pivô ${pivo} colocado em sua posição final definitiva A[${i}].`,
      variables: { esq: low, dir: high, i, pivo },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "bars",
        values: [...arr],
        states: buildQuickStates(
          lockedSorted,
          { left: low, right: high },
          placeOverrides
        ),
        range: { left: low, right: high },
      },
    });

    sortSubarray(low, i - 1);
    sortSubarray(i + 1, high);
  }

  sortSubarray(0, n - 1);

  steps.push({
    activeLine: 12,
    narration: "Quick Sort concluído: todos os elementos foram particionados em ordem crescente.",
    variables: { n },
    metrics: {
      comparisons,
      writes,
      totalOperations: comparisons + writes,
    },
    visual: {
      kind: "bars",
      values: [...arr],
      states: arr.map(()           => "sorted"),
    },
  });

  return {
    steps,
    outcome: { kind: "sorted", values: [...arr] },
  };
}

const quickSortModule                  = {
  slug: "quick-sort",
  name: "Quick Sort",
  category: "sorting",
  inputKind: "sorting",
  summary:
    "Escolhe o elemento central como pivô, particiona o subvetor separando menores ou iguais à esquerda e maiores à direita, e ordena recursivamente cada lado in-place.",
  invariant:
    "Durante a partição de A[esq..dir] com pivô p, A[esq..i-1] <= p e A[i..j-1] > p; ao final da partição, o pivô ocupa sua posição definitiva.",
  complexity: {
    best: "O(n log n)",
    average: "O(n log n)",
    worst: "O(n²)",
    space: "O(log n)",
    stable: false,
  },
  pseudocode: PSEUDOCODE,
  presets: [
    {
      id: "mixed",
      label: "Desordenado misto",
      description:
        "Particionamentos sucessivos usando o elemento central como pivô.",
      input: { kind: "sorting", values: [29, 10, 14, 37, 13, 42, 6, 21] },
    },
    {
      id: "reverse",
      label: "Ordem inversa (pivô central)",
      description:
        "Vetor invertido que mantém divisões equilibradas O(n log n) graças ao pivô no meio.",
      input: { kind: "sorting", values: [56, 48, 39, 31, 22, 15, 8, 2] },
    },
    {
      id: "negatives-duplicates",
      label: "Negativos e duplicatas",
      description:
        "Testa partição com números negativos, zero e múltiplos valores repetidos.",
      input: { kind: "sorting", values: [18, -9, 0, 18, -9, 7, -25, 7] },
    },
    {
      id: "nearly-sorted",
      label: "Quase ordenado",
      description:
        "Subvetores já alinhados com poucas trocas em torno dos pivôs centrais.",
      input: { kind: "sorting", values: [-4, 3, 9, 16, 12, 25, 33, 47] },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 24, 32],
  createBenchmarkInput: createReverseInput,
  run: runQuickSort,
};

exports.quickSortModule = quickSortModule;
};
defs["lib/algorithms/searching/index"]=function(exports,req){

const { linearSearchModule } = req("lib/algorithms/searching/linear-search");
const { binarySearchModule } = req("lib/algorithms/searching/binary-search");
const { jumpSearchModule } = req("lib/algorithms/searching/jump-search");



const searchingAlgorithms                             = [
  linearSearchModule,
  binarySearchModule,
  jumpSearchModule,
];

exports.linearSearchModule = linearSearchModule;
exports.binarySearchModule = binarySearchModule;
exports.jumpSearchModule = jumpSearchModule;
exports.searchingAlgorithms = searchingAlgorithms;
};
defs["lib/algorithms/searching/linear-search"]=function(exports,req){









const PSEUDOCODE                    = [
  "função buscaLinear(vetor, alvo):",
  "  para i de 0 até tamanho(vetor) - 1 faça:",
  "    se vetor[i] == alvo então:",
  "      retorne i  // alvo encontrado",
  "    // descarta índice i e avança",
  "  retorne -1  // alvo ausente",
];

const PRESETS                                                   = [
  {
    id: "linear-found",
    label: "Alvo encontrado",
    description: "Vetor desordenado onde o alvo 29 aparece no meio da varredura.",
    input: {
      kind: "searching",
      values: [18, 7, 42, 3, 29, 11, 25, 9],
      target: 29,
    },
  },
  {
    id: "linear-missing",
    label: "Sem resultado (alvo ausente)",
    description: "Percorre todas as posições até confirmar que 30 não pertence ao vetor.",
    input: {
      kind: "searching",
      values: [14, 8, 27, 5, 39, 12, 46],
      target: 30,
    },
  },
  {
    id: "linear-negatives",
    label: "Com números negativos",
    description: "Busca pelo valor negativo -19 em um vetor misto com zero e positivos.",
    input: {
      kind: "searching",
      values: [15, -8, 0, -31, -19, 24, -4],
      target: -19,
    },
  },
  {
    id: "linear-worst",
    label: "Extremo final / pior caso",
    description: "Alvo localizado apenas na última posição, exigindo n comparações.",
    input: {
      kind: "searching",
      values: [6, 13, 21, 34, 48, 55, 63, 77, 91],
      target: 91,
    },
  },
];

function buildStates(
  length        ,
  currentIndex        ,
  currentState
)                    {
  return Array.from({ length }, (_, idx) => {
    if (idx < currentIndex) return "eliminated";
    if (idx === currentIndex) return currentState;
    return "default";
  });
}

const linearSearchModule                  = {
  slug: "linear-search",
  name: "Busca Linear",
  category: "searching",
  inputKind: "searching",
  summary:
    "Inspeciona sequencialmente cada posição do vetor da esquerda para a direita até encontrar o alvo ou esgotar os elementos, sem exigir ordenação.",
  invariant:
    "Ao iniciar a verificação do índice i, nenhuma posição em vetor[0..i-1] contém o alvo.",
  complexity: {
    best: "O(1)",
    average: "O(n)",
    worst: "O(n)",
    space: "O(1)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [8, 16, 32, 64, 128, 256],
  createBenchmarkInput(size        )                 {
    const safeSize = Math.max(0, Math.trunc(size));
    return {
      kind: "searching",
      values: Array.from({ length: safeSize }, (_, idx) => idx * 2),
      target: safeSize * 2 + 1,
    };
  },
  run(input                )                     {
    if (input.kind !== "searching") {
      throw new Error("Entrada inválida para Busca Linear: esperado 'searching'.");
    }

    const values = [...input.values];
    const target = input.target;
    const n = values.length;
    const steps                  = [];
    let comparisons = 0;

    if (n === 0) {
      steps.push({
        activeLine: 1,
        narration: `Iniciando Busca Linear pelo alvo ${target} em um vetor vazio.`,
        variables: { alvo: target, tamanho: 0 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: {
          kind: "search",
          values: [],
          target,
          states: [],
          pointers: [],
        },
      });
      steps.push({
        activeLine: 6,
        narration: `Vetor vazio: o alvo ${target} não está presente. Retornando -1.`,
        variables: { alvo: target, tamanho: 0, resultado: -1 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: {
          kind: "search",
          values: [],
          target,
          states: [],
          pointers: [],
        },
      });
      return {
        steps,
        outcome: {
          kind: "search-result",
          found: false,
          index: -1,
          value: null,
          searchedArray: [],
        },
      };
    }

    steps.push({
      activeLine: 1,
      narration: `Iniciando Busca Linear para localizar o alvo ${target} em ${n} elemento(s).`,
      variables: { alvo: target, tamanho: n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: {
        kind: "search",
        values: [...values],
        target,
        states: Array.from({ length: n }, () => "default"),
        pointers: [],
      },
    });

    for (let i = 0; i < n; i += 1) {
      const current = values[i];
      if (current === undefined) continue;

      comparisons += 1;
      const isMatch = current === target;

      steps.push({
        activeLine: 3,
        narration: isMatch
          ? `Comparando vetor[${i}] = ${current} com o alvo ${target}: igualdade confirmada!`
          : `Comparando vetor[${i}] = ${current} com o alvo ${target}: diferente, descartando índice ${i}.`,
        variables: { i, "vetor[i]": current, alvo: target, tamanho: n },
        metrics: {
          comparisons,
          writes: 0,
          totalOperations: comparisons,
        },
        visual: {
          kind: "search",
          values: [...values],
          target,
          states: buildStates(n, i, "checking"),
          pointers: [{ index: i, label: "i" }],
        },
      });

      if (isMatch) {
        steps.push({
          activeLine: 4,
          narration: `Alvo ${target} encontrado no índice ${i} após ${comparisons} comparação(ões).`,
          variables: { i, "vetor[i]": current, alvo: target, resultado: i },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: {
            kind: "search",
            values: [...values],
            target,
            states: buildStates(n, i, "found"),
            pointers: [{ index: i, label: "encontrado" }],
          },
        });

        return {
          steps,
          outcome: {
            kind: "search-result",
            found: true,
            index: i,
            value: current,
            searchedArray: [...values],
          },
        };
      }
    }

    steps.push({
      activeLine: 6,
      narration: `Todos os ${n} elemento(s) foram inspecionados sem encontrar ${target}. Retornando -1.`,
      variables: { i: n, alvo: target, tamanho: n, resultado: -1 },
      metrics: {
        comparisons,
        writes: 0,
        totalOperations: comparisons,
      },
      visual: {
        kind: "search",
        values: [...values],
        target,
        states: Array.from({ length: n }, () => "eliminated"),
        pointers: [],
      },
    });

    return {
      steps,
      outcome: {
        kind: "search-result",
        found: false,
        index: -1,
        value: null,
        searchedArray: [...values],
      },
    };
  },
};

exports.linearSearchModule = linearSearchModule;
};
defs["lib/algorithms/searching/binary-search"]=function(exports,req){











const SORTED_NOTE = "Vetor ordenado automaticamente (pré-condição da busca)";

const PSEUDOCODE                    = [
  "função buscaBinaria(vetor, alvo):",
  "  esq ← 0; dir ← tamanho(vetor) - 1",
  "  enquanto esq <= dir faça:",
  "    meio ← piso((esq + dir) / 2)",
  "    se vetor[meio] == alvo então retorne meio",
  "    se vetor[meio] < alvo então esq ← meio + 1",
  "    senão dir ← meio - 1",
  "  retorne -1  // janela vazia, alvo ausente",
];

const PRESETS                                                   = [
  {
    id: "binary-found",
    label: "Alvo encontrado",
    description: "Divide o vetor ordenado ao meio sucessivamente até localizar 44.",
    input: {
      kind: "searching",
      values: [4, 9, 15, 22, 31, 44, 58, 67, 83],
      target: 44,
    },
  },
  {
    id: "binary-missing",
    label: "Sem resultado (alvo ausente)",
    description: "Reduz a janela [esq..dir] até ficar vazia ao procurar o valor ausente 30.",
    input: {
      kind: "searching",
      values: [3, 11, 18, 25, 34, 47, 60, 75, 89],
      target: 30,
    },
  },
  {
    id: "binary-negatives",
    label: "Com números negativos",
    description: "Localiza -19 em um vetor ordenado contendo números negativos, zero e positivos.",
    input: {
      kind: "searching",
      values: [-45, -32, -19, -8, 0, 12, 27, 41],
      target: -19,
    },
  },
  {
    id: "binary-worst",
    label: "Extremo final / pior caso",
    description: "Busca no limite direito com alvo inexistente acima do maior elemento.",
    input: {
      kind: "searching",
      values: [2, 6, 14, 20, 28, 36, 48, 59, 71, 84, 96],
      target: 99,
    },
  },
];

function prepareSortedValues(rawValues                   )


  {
  const copy = [...rawValues];
  let isAscending = true;
  for (let i = 1; i < copy.length; i += 1) {
    const prev = copy[i - 1];
    const curr = copy[i];
    if (prev !== undefined && curr !== undefined && prev > curr) {
      isAscending = false;
      break;
    }
  }
  if (!isAscending) {
    copy.sort((a, b) => a - b);
    return { values: copy, sortedNote: SORTED_NOTE };
  }
  return { values: copy };
}

function makeVisual(
  values                   ,
  target        ,
  states                            ,
  pointers                          ,
  sortedNote
)                    {
  if (sortedNote !== undefined) {
    return {
      kind: "search",
      values: [...values],
      target,
      states: [...states],
      pointers: [...pointers],
      sortedNote,
    };
  }
  return {
    kind: "search",
    values: [...values],
    target,
    states: [...states],
    pointers: [...pointers],
  };
}

function buildWindowStates(
  length        ,
  esq        ,
  dir        ,
  focusIndex         ,
  focusState
)                    {
  return Array.from({ length }, (_, idx) => {
    if (focusIndex !== undefined && focusState !== undefined && idx === focusIndex) {
      return focusState;
    }
    if (idx >= esq && idx <= dir) {
      return "window";
    }
    return "eliminated";
  });
}

const binarySearchModule                  = {
  slug: "binary-search",
  name: "Busca Binária",
  category: "searching",
  inputKind: "searching",
  summary:
    "Explora a ordenação do vetor inspecionando o elemento central da janela ativa e descartando metade dos candidatos a cada passo.",
  invariant:
    "Se o alvo pertence ao vetor ordenado, seu índice está sempre contido no intervalo fechado [esq..dir].",
  complexity: {
    best: "O(1)",
    average: "O(log n)",
    worst: "O(log n)",
    space: "O(1)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [8, 16, 32, 64, 128, 256],
  createBenchmarkInput(size        )                 {
    const safeSize = Math.max(0, Math.trunc(size));
    return {
      kind: "searching",
      values: Array.from({ length: safeSize }, (_, idx) => idx * 2),
      target: safeSize * 2 + 1,
    };
  },
  run(input                )                     {
    if (input.kind !== "searching") {
      throw new Error("Entrada inválida para Busca Binária: esperado 'searching'.");
    }

    const { values, sortedNote } = prepareSortedValues(input.values);
    const target = input.target;
    const n = values.length;
    const steps                  = [];
    let comparisons = 0;

    if (n === 0) {
      steps.push({
        activeLine: 2,
        narration: `Iniciando Busca Binária pelo alvo ${target} em vetor vazio (esq = 0, dir = -1).`,
        variables: { esq: 0, dir: -1, alvo: target, tamanho: 0 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: makeVisual([], target, [], [], sortedNote),
      });
      steps.push({
        activeLine: 8,
        narration: `Janela inicial vazia (esq > dir): alvo ${target} ausente. Retornando -1.`,
        variables: { esq: 0, dir: -1, alvo: target, resultado: -1 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: makeVisual([], target, [], [], sortedNote),
      });
      return {
        steps,
        outcome: {
          kind: "search-result",
          found: false,
          index: -1,
          value: null,
          searchedArray: [],
        },
      };
    }

    let esq = 0;
    let dir = n - 1;

    steps.push({
      activeLine: 2,
      narration:
        sortedNote !== undefined
          ? `Vetor ordenado automaticamente para cumprir a pré-condição. Janela inicial definida em [${esq}..${dir}] para buscar ${target}.`
          : `Janela inicial de busca definida em [${esq}..${dir}] para localizar o alvo ${target}.`,
      variables: { esq, dir, alvo: target, tamanho: n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: makeVisual(
        values,
        target,
        buildWindowStates(n, esq, dir),
        [
          { index: esq, label: "esq" },
          { index: dir, label: "dir" },
        ],
        sortedNote
      ),
    });

    while (esq <= dir) {
      const meio = Math.floor((esq + dir) / 2);
      const midVal = values[meio];
      if (midVal === undefined) break;

      comparisons += 1;

      steps.push({
        activeLine: 4,
        narration: `Calculado meio = ${meio} na janela [${esq}..${dir}]. Inspecionando vetor[${meio}] = ${midVal} contra o alvo ${target}.`,
        variables: { esq, meio, dir, "vetor[meio]": midVal, alvo: target },
        metrics: {
          comparisons,
          writes: 0,
          totalOperations: comparisons,
        },
        visual: makeVisual(
          values,
          target,
          buildWindowStates(n, esq, dir, meio, "checking"),
          [
            { index: esq, label: "esq" },
            { index: meio, label: "meio" },
            { index: dir, label: "dir" },
          ],
          sortedNote
        ),
      });

      if (midVal === target) {
        steps.push({
          activeLine: 5,
          narration: `vetor[${meio}] == ${target}: alvo encontrado no índice ${meio} em ${comparisons} comparação(ões)!`,
          variables: {
            esq,
            meio,
            dir,
            "vetor[meio]": midVal,
            alvo: target,
            resultado: meio,
          },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildWindowStates(n, esq, dir, meio, "found"),
            [{ index: meio, label: "encontrado" }],
            sortedNote
          ),
        });

        return {
          steps,
          outcome: {
            kind: "search-result",
            found: true,
            index: meio,
            value: midVal,
            searchedArray: [...values],
          },
        };
      }

      if (midVal < target) {
        const oldEsq = esq;
        esq = meio + 1;
        const nextPointers                  =
          esq <= dir
            ? [
                { index: esq, label: "esq" },
                { index: dir, label: "dir" },
              ]
            : [];

        steps.push({
          activeLine: 6,
          narration: `Como vetor[${meio}] = ${midVal} < ${target}, descartamos a metade esquerda [${oldEsq}..${meio}] e atualizamos esq ← ${esq}.`,
          variables: { esq, meio, dir, "vetor[meio]": midVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildWindowStates(n, esq, dir),
            nextPointers,
            sortedNote
          ),
        });
      } else {
        const oldDir = dir;
        dir = meio - 1;
        const nextPointers                  =
          esq <= dir
            ? [
                { index: esq, label: "esq" },
                { index: dir, label: "dir" },
              ]
            : [];

        steps.push({
          activeLine: 7,
          narration: `Como vetor[${meio}] = ${midVal} > ${target}, descartamos a metade direita [${meio}..${oldDir}] e atualizamos dir ← ${dir}.`,
          variables: { esq, meio, dir, "vetor[meio]": midVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildWindowStates(n, esq, dir),
            nextPointers,
            sortedNote
          ),
        });
      }
    }

    steps.push({
      activeLine: 8,
      narration: `Janela esgotada (esq = ${esq} > dir = ${dir}) após ${comparisons} comparação(ões): alvo ${target} ausente. Retornando -1.`,
      variables: { esq, dir, alvo: target, resultado: -1 },
      metrics: {
        comparisons,
        writes: 0,
        totalOperations: comparisons,
      },
      visual: makeVisual(
        values,
        target,
        Array.from({ length: n }, () => "eliminated"),
        [],
        sortedNote
      ),
    });

    return {
      steps,
      outcome: {
        kind: "search-result",
        found: false,
        index: -1,
        value: null,
        searchedArray: [...values],
      },
    };
  },
};

exports.binarySearchModule = binarySearchModule;
};
defs["lib/algorithms/searching/jump-search"]=function(exports,req){











const SORTED_NOTE = "Vetor ordenado automaticamente (pré-condição da busca)";

const PSEUDOCODE                    = [
  "função jumpSearch(vetor, alvo):",
  "  bloco ← máx(1, piso(√tamanho(vetor)))",
  "  ant ← 0; fim ← mín(bloco, tamanho(vetor)) - 1",
  "  enquanto fim < tamanho(vetor) - 1 e vetor[fim] < alvo faça:",
  "    ant ← fim + 1; fim ← mín(ant + bloco - 1, tamanho(vetor) - 1)",
  "  para i de ant até fim faça:",
  "    se vetor[i] == alvo então retorne i",
  "    se vetor[i] > alvo então pare  // passou do alvo",
  "  retorne -1  // alvo ausente",
];

const PRESETS                                                   = [
  {
    id: "jump-found",
    label: "Alvo encontrado",
    description: "Salta em blocos de √n até cercar o intervalo do valor 44 e refina linearmente.",
    input: {
      kind: "searching",
      values: [4, 9, 15, 22, 31, 44, 58, 67, 83],
      target: 44,
    },
  },
  {
    id: "jump-missing",
    label: "Sem resultado (alvo ausente)",
    description: "Para no bloco onde 30 deveria estar e interrompe ao encontrar um valor maior.",
    input: {
      kind: "searching",
      values: [3, 11, 18, 25, 34, 47, 60, 75, 89],
      target: 30,
    },
  },
  {
    id: "jump-negatives",
    label: "Com números negativos",
    description: "Salta sobre blocos negativos até localizar -11 em um vetor misto ordenado.",
    input: {
      kind: "searching",
      values: [-48, -35, -24, -11, -3, 0, 9, 21, 38],
      target: -11,
    },
  },
  {
    id: "jump-worst",
    label: "Extremo final / pior caso",
    description: "Percorre todos os saltos √n e varre o último bloco inteiro até o fim.",
    input: {
      kind: "searching",
      values: [5, 12, 19, 26, 33, 41, 49, 57, 68, 79],
      target: 85,
    },
  },
];

function prepareSortedValues(rawValues                   )


  {
  const copy = [...rawValues];
  let isAscending = true;
  for (let i = 1; i < copy.length; i += 1) {
    const prev = copy[i - 1];
    const curr = copy[i];
    if (prev !== undefined && curr !== undefined && prev > curr) {
      isAscending = false;
      break;
    }
  }
  if (!isAscending) {
    copy.sort((a, b) => a - b);
    return { values: copy, sortedNote: SORTED_NOTE };
  }
  return { values: copy };
}

function makeVisual(
  values                   ,
  target        ,
  states                            ,
  pointers                          ,
  sortedNote
)                    {
  if (sortedNote !== undefined) {
    return {
      kind: "search",
      values: [...values],
      target,
      states: [...states],
      pointers: [...pointers],
      sortedNote,
    };
  }
  return {
    kind: "search",
    values: [...values],
    target,
    states: [...states],
    pointers: [...pointers],
  };
}

function buildBlockStates(
  length        ,
  ant        ,
  fim        ,
  focusIndex         ,
  focusState                  ,
  eliminatedBeforeIndex
)                    {
  const cutoff = eliminatedBeforeIndex ?? ant;
  return Array.from({ length }, (_, idx) => {
    if (focusIndex !== undefined && focusState !== undefined && idx === focusIndex) {
      return focusState;
    }
    if (idx < cutoff) {
      return "eliminated";
    }
    if (idx >= ant && idx <= fim) {
      return "window";
    }
    return "default";
  });
}

const jumpSearchModule                  = {
  slug: "jump-search",
  name: "Busca por Saltos (Jump Search)",
  category: "searching",
  inputKind: "searching",
  summary:
    "Salta em blocos fixos de tamanho √n sobre um vetor ordenado para encontrar o bloco candidato e executa busca linear apenas dentro dele.",
  invariant:
    "Todos os elementos antes de 'ant' são estritamente menores que o alvo; após os saltos, o alvo só pode ocorrer em [ant..fim].",
  complexity: {
    best: "O(1)",
    average: "O(√n)",
    worst: "O(√n)",
    space: "O(1)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [8, 16, 32, 64, 128, 256],
  createBenchmarkInput(size        )                 {
    const safeSize = Math.max(0, Math.trunc(size));
    return {
      kind: "searching",
      values: Array.from({ length: safeSize }, (_, idx) => idx * 2),
      target: safeSize * 2 + 1,
    };
  },
  run(input                )                     {
    if (input.kind !== "searching") {
      throw new Error("Entrada inválida para Jump Search: esperado 'searching'.");
    }

    const { values, sortedNote } = prepareSortedValues(input.values);
    const target = input.target;
    const n = values.length;
    const steps                  = [];
    let comparisons = 0;

    if (n === 0) {
      steps.push({
        activeLine: 1,
        narration: `Iniciando Busca por Saltos pelo alvo ${target} em vetor vazio.`,
        variables: { alvo: target, tamanho: 0 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: makeVisual([], target, [], [], sortedNote),
      });
      steps.push({
        activeLine: 9,
        narration: `Vetor vazio: alvo ${target} ausente. Retornando -1.`,
        variables: { alvo: target, tamanho: 0, resultado: -1 },
        metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
        visual: makeVisual([], target, [], [], sortedNote),
      });
      return {
        steps,
        outcome: {
          kind: "search-result",
          found: false,
          index: -1,
          value: null,
          searchedArray: [],
        },
      };
    }

    const bloco = Math.max(1, Math.floor(Math.sqrt(n)));
    let ant = 0;
    let fim = Math.min(bloco, n) - 1;

    steps.push({
      activeLine: 3,
      narration:
        sortedNote !== undefined
          ? `Vetor ordenado automaticamente. Passo de salto bloco = √${n} ≈ ${bloco}; janela inicial [${ant}..${fim}].`
          : `Definido passo de salto bloco = √${n} ≈ ${bloco}. Primeiro bloco candidato: [${ant}..${fim}].`,
      variables: { bloco, ant, fim, alvo: target, tamanho: n },
      metrics: { comparisons: 0, writes: 0, totalOperations: 0 },
      visual: makeVisual(
        values,
        target,
        buildBlockStates(n, ant, fim),
        [
          { index: ant, label: "ant" },
          { index: fim, label: "fim" },
        ],
        sortedNote
      ),
    });

    while (fim < n - 1) {
      const endVal = values[fim];
      if (endVal === undefined) break;

      comparisons += 1;

      if (endVal < target) {
        steps.push({
          activeLine: 4,
          narration: `Testando topo do bloco: vetor[${fim}] = ${endVal} < ${target}. O bloco [${ant}..${fim}] inteiro é menor que o alvo.`,
          variables: { bloco, ant, fim, "vetor[fim]": endVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, fim, "checking"),
            [
              { index: ant, label: "ant" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });

        const prevAnt = ant;
        const prevFim = fim;
        ant = fim + 1;
        fim = Math.min(ant + bloco - 1, n - 1);

        steps.push({
          activeLine: 5,
          narration: `Descartado [${prevAnt}..${prevFim}]; saltando para o próximo bloco [${ant}..${fim}].`,
          variables: { bloco, ant, fim, alvo: target, tamanho: n },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim),
            [
              { index: ant, label: "ant" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });
      } else {
        steps.push({
          activeLine: 4,
          narration: `Parada dos saltos: vetor[${fim}] = ${endVal} >= ${target}. Iniciando varredura linear no bloco [${ant}..${fim}].`,
          variables: { bloco, ant, fim, "vetor[fim]": endVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, fim, "checking"),
            [
              { index: ant, label: "ant" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });
        break;
      }
    }

    for (let i = ant; i <= fim; i += 1) {
      const currVal = values[i];
      if (currVal === undefined) continue;

      comparisons += 1;

      if (currVal === target) {
        steps.push({
          activeLine: 7,
          narration: `Varredura linear no bloco [${ant}..${fim}]: vetor[${i}] = ${currVal} == ${target}. Alvo encontrado no índice ${i}!`,
          variables: {
            bloco,
            ant,
            fim,
            i,
            "vetor[i]": currVal,
            alvo: target,
            resultado: i,
          },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, i, "found", i),
            [{ index: i, label: "encontrado" }],
            sortedNote
          ),
        });

        return {
          steps,
          outcome: {
            kind: "search-result",
            found: true,
            index: i,
            value: currVal,
            searchedArray: [...values],
          },
        };
      }

      if (currVal > target) {
        steps.push({
          activeLine: 8,
          narration: `Varredura linear: vetor[${i}] = ${currVal} > ${target}. Como o bloco está ordenado, ${target} não existe no vetor.`,
          variables: { bloco, ant, fim, i, "vetor[i]": currVal, alvo: target },
          metrics: {
            comparisons,
            writes: 0,
            totalOperations: comparisons,
          },
          visual: makeVisual(
            values,
            target,
            buildBlockStates(n, ant, fim, i, "checking", i),
            [
              { index: ant, label: "ant" },
              { index: i, label: "i" },
              { index: fim, label: "fim" },
            ],
            sortedNote
          ),
        });
        break;
      }

      steps.push({
        activeLine: 6,
        narration: `Varredura linear no bloco [${ant}..${fim}]: vetor[${i}] = ${currVal} < ${target}, avançando i.`,
        variables: { bloco, ant, fim, i, "vetor[i]": currVal, alvo: target },
        metrics: {
          comparisons,
          writes: 0,
          totalOperations: comparisons,
        },
        visual: makeVisual(
          values,
          target,
          buildBlockStates(n, ant, fim, i, "checking", i),
          [
            { index: ant, label: "ant" },
            { index: i, label: "i" },
            { index: fim, label: "fim" },
          ],
          sortedNote
        ),
      });
    }

    steps.push({
      activeLine: 9,
      narration: `Alvo ${target} ausente após ${comparisons} comparação(ões) entre saltos e varredura local. Retornando -1.`,
      variables: { bloco, ant, fim, alvo: target, resultado: -1 },
      metrics: {
        comparisons,
        writes: 0,
        totalOperations: comparisons,
      },
      visual: makeVisual(
        values,
        target,
        Array.from({ length: n }, () => "eliminated"),
        [],
        sortedNote
      ),
    });

    return {
      steps,
      outcome: {
        kind: "search-result",
        found: false,
        index: -1,
        value: null,
        searchedArray: [...values],
      },
    };
  },
};

exports.jumpSearchModule = jumpSearchModule;
};
defs["lib/algorithms/graphs/index"]=function(exports,req){

const { bfsModule } = req("lib/algorithms/graphs/bfs");
const { dfsModule } = req("lib/algorithms/graphs/dfs");
const { dijkstraModule } = req("lib/algorithms/graphs/dijkstra");



const graphAlgorithms                             = [
  bfsModule,
  dfsModule,
  dijkstraModule,
];

exports.bfsModule = bfsModule;
exports.dfsModule = dfsModule;
exports.dijkstraModule = dijkstraModule;
exports.graphAlgorithms = graphAlgorithms;
};
defs["lib/algorithms/graphs/bfs"]=function(exports,req){













const FRONTIER_LABEL = "Fila (FIFO)";

const PSEUDOCODE                    = [
  "inicializar dist[v] ← ∞, pai[v] ← nulo para todo vértice v",
  "dist[origem] ← 0; enfileirar(fila, origem)",
  "enquanto fila não estiver vazia faça",
  "  u ← desenfileirar(fila)",
  "  se u = destino então reconstruir caminho por pai[]",
  "  para cada vizinho v adjacente a u faça",
  "    se dist[v] = ∞ então",
  "      dist[v] ← dist[u] + 1; pai[v] ← u",
  "      enfileirar(fila, v)",
  "retornar destino inalcançável (sem caminho)",
];

const PRESETS                                                   = [
  {
    id: "malha-camadas",
    label: "Malha em camadas",
    description:
      "Grafo conexo com ciclos onde a BFS descobre o menor número de saltos nível a nível de A até F.",
    input: {
      kind: "graph",
      directed: false,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 50 },
        { id: "B", label: "B", x: 36, y: 22 },
        { id: "C", label: "C", x: 36, y: 78 },
        { id: "D", label: "D", x: 62, y: 22 },
        { id: "E", label: "E", x: 62, y: 78 },
        { id: "F", label: "F", x: 86, y: 50 },
      ],
      edges: [
        { from: "A", to: "B", weight: 4 },
        { from: "A", to: "C", weight: 2 },
        { from: "B", to: "C", weight: 1 },
        { from: "B", to: "D", weight: 5 },
        { from: "C", to: "E", weight: 8 },
        { from: "D", to: "E", weight: 2 },
        { from: "D", to: "F", weight: 6 },
        { from: "E", to: "F", weight: 3 },
      ],
    },
  },
  {
    id: "digrafo-ciclico",
    label: "Dígrafo com ciclos",
    description:
      "Grafo direcionado com arestas de retorno onde o controle de visitados impede laços infinitos.",
    input: {
      kind: "graph",
      directed: true,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 48 },
        { id: "B", label: "B", x: 36, y: 20 },
        { id: "C", label: "C", x: 38, y: 78 },
        { id: "D", label: "D", x: 62, y: 22 },
        { id: "E", label: "E", x: 64, y: 76 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "A", to: "C", weight: 3 },
        { from: "B", to: "D", weight: 4 },
        { from: "D", to: "B", weight: 1 },
        { from: "C", to: "B", weight: 2 },
        { from: "C", to: "E", weight: 5 },
        { from: "E", to: "A", weight: 2 },
        { from: "D", to: "F", weight: 3 },
        { from: "E", to: "F", weight: 1 },
      ],
    },
  },
  {
    id: "grafo-desconexo",
    label: "Grafo desconexo (sem caminho)",
    description:
      "Duas componentes conexas isoladas: a busca esgota a componente de A sem conseguir alcançar F.",
    input: {
      kind: "graph",
      directed: false,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 15, y: 32 },
        { id: "B", label: "B", x: 36, y: 18 },
        { id: "C", label: "C", x: 36, y: 72 },
        { id: "D", label: "D", x: 66, y: 22 },
        { id: "E", label: "E", x: 68, y: 74 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "A", to: "C", weight: 4 },
        { from: "B", to: "C", weight: 1 },
        { from: "D", to: "E", weight: 3 },
        { from: "E", to: "F", weight: 2 },
        { from: "D", to: "F", weight: 5 },
      ],
    },
  },
];

function createLayeredBenchmarkGraph(size        )                 {
  const count = Math.max(2, Math.trunc(size));
  const cols = Math.ceil(count / 2);
  const nodes              = [];
  const edges              = [];

  for (let i = 0; i < count; i += 1) {
    const col = Math.floor(i / 2);
    const row = i % 2;
    const x = cols <= 1 ? 50 : Math.round(10 + (col / (cols - 1)) * 80);
    const y = row === 0 ? 28 : 72;
    nodes.push({ id: `N${i}`, label: `N${i}`, x, y });

    if (i + 1 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 1}`, weight: 1 });
    }
    if (i + 2 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 2}`, weight: 3 });
    }
    if (row === 0 && i + 3 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 3}`, weight: 5 });
    }
  }

  return {
    kind: "graph",
    nodes,
    edges,
    directed: true,
    weighted: false,
    startNode: "N0",
    targetNode: `N${count - 1}`,
  };
}

function setEdgeState(
  edgeStates                                ,
  u        ,
  v        ,
  directed         ,
  state
)       {
  edgeStates[`${u}->${v}`] = state;
  if (!directed) {
    edgeStates[`${v}->${u}`] = state;
  }
}

function getEdgeState(
  edgeStates                                          ,
  u        ,
  v        ,
  directed
)                 {
  const forward = edgeStates[`${u}->${v}`];
  if (forward !== undefined) return forward;
  if (!directed) {
    const reverse = edgeStates[`${v}->${u}`];
    if (reverse !== undefined) return reverse;
  }
  return "default";
}

function buildAdjacency(
  nodes                      ,
  edges                      ,
  directed
)                        {
  const validIds = new Set(nodes.map((n) => n.id));
  const adj = new Map                  ();
  for (const node of nodes) {
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    if (!validIds.has(edge.from) || !validIds.has(edge.to)) {
      continue;
    }
    const fromList = adj.get(edge.from);
    if (fromList) {
      fromList.push(edge.to);
    }
    if (!directed && edge.from !== edge.to) {
      const toList = adj.get(edge.to);
      if (toList) {
        toList.push(edge.from);
      }
    }
  }
  return adj;
}

function reconstructPath(
  parent                             ,
  startNode        ,
  targetNode
)           {
  const reversed           = [];
  let cursor                     = targetNode;
  const seen = new Set        ();

  while (cursor !== undefined && !seen.has(cursor)) {
    seen.add(cursor);
    reversed.push(cursor);
    if (cursor === startNode) {
      reversed.reverse();
      return reversed;
    }
    cursor = parent.get(cursor);
  }
  return [];
}

function runBfs(input                )                     {
  if (input.kind !== "graph") {
    throw new Error("Entrada incompatível para Busca em Largura (BFS).");
  }

  const nodes              = input.nodes.map((n) => ({ ...n }));
  const edges              = input.edges.map((e) => ({ ...e }));
  const { directed, weighted, startNode, targetNode } = input;

  const steps                  = [];
  const nodeStates                                 = {};
  const edgeStates                                 = {};
  const distances                                = {};
  const queue           = [];
  const visitOrder           = [];
  let comparisons = 0;
  let writes = 0;

  const pushStep = (
    activeLine        ,
    narration        ,
    variables                                          ,
    currentPath                    = []
  )       => {
    steps.push({
      activeLine,
      narration,
      variables: { ...variables },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "graph",
        nodes: nodes.map((n) => ({ ...n })),
        edges: edges.map((e) => ({ ...e })),
        directed,
        weighted,
        nodeStates: { ...nodeStates },
        edgeStates: { ...edgeStates },
        distances: { ...distances },
        frontier: [...queue],
        frontierLabel: FRONTIER_LABEL,
        path: [...currentPath],
      },
    });
  };

  if (nodes.length === 0) {
    pushStep(10, "Grafo vazio: nenhum vértice disponível para iniciar a busca.", {
      origem: startNode,
      destino: targetNode,
    });
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  for (const node of nodes) {
    nodeStates[node.id] = "unvisited";
    distances[node.id] = null;
  }

  if (nodeIds.has(targetNode)) {
    nodeStates[targetNode] = "target";
  }

  if (!nodeIds.has(startNode)) {
    pushStep(
      10,
      `Vértice de origem "${startNode}" não pertence ao grafo; busca encerrada.`,
      { origem: startNode, destino: targetNode }
    );
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const adj = buildAdjacency(nodes, edges, directed);
  const parent = new Map                ();

  distances[startNode] = 0;
  nodeStates[startNode] = "frontier";
  queue.push(startNode);
  writes += 2;

  pushStep(
    2,
    `Inicializamos dist[${startNode}] = 0, demais vértices com ∞ e enfileiramos ${startNode}.`,
    { origem: startNode, destino: targetNode, tamanhoFila: queue.length }
  );

  while (queue.length > 0) {
    comparisons += 1;
    const u = queue.shift();
    if (u === undefined) {
      break;
    }
    writes += 1;
    visitOrder.push(u);
    nodeStates[u] = "current";
    const uDist = distances[u] ?? 0;

    comparisons += 1;
    if (u === targetNode) {
      const path =
        startNode === targetNode
          ? [startNode]
          : reconstructPath(parent, startNode, targetNode);

      for (const pNode of path) {
        nodeStates[pNode] = "path";
      }
      for (let i = 0; i + 1 < path.length; i += 1) {
        const from = path[i];
        const to = path[i + 1];
        if (from !== undefined && to !== undefined) {
          setEdgeState(edgeStates, from, to, directed, "path");
        }
      }

      const hops = path.length > 0 ? path.length - 1 : 0;
      pushStep(
        5,
        `Destino ${targetNode} alcançado com ${hops} salto(s): ${path.join(" → ")}.`,
        { u, destino: targetNode, saltos: hops, visitados: visitOrder.length },
        path
      );

      return {
        steps,
        outcome: {
          kind: "graph-result",
          reachable: true,
          visitOrder,
          path,
          totalCost: hops,
        },
      };
    }

    pushStep(
      4,
      `Desenfileiramos ${u} (camada d = ${uDist}) para inspecionar seus vizinhos.`,
      { u, distU: uDist, tamanhoFila: queue.length }
    );

    const neighbors = adj.get(u) ?? [];
    for (const v of neighbors) {
      const prevEdge = getEdgeState(edgeStates, u, v, directed);
      setEdgeState(edgeStates, u, v, directed, "active");
      const currentDist = distances[v] ?? null;
      comparisons += 1;

      if (currentDist === null) {
        const nextDist = uDist + 1;
        distances[v] = nextDist;
        parent.set(v, u);
        queue.push(v);
        writes += 2;

        nodeStates[v] = "frontier";
        setEdgeState(edgeStates, u, v, directed, "tree");

        pushStep(
          9,
          `Descobrimos ${v} via ${u}: dist[${v}] ← ${nextDist} e ${v} entra no fim da fila.`,
          { u, v, distV: nextDist, tamanhoFila: queue.length }
        );
      } else {
        pushStep(
          7,
          `Vizinho ${v} já possui dist[${v}] = ${currentDist}; aresta ${u} → ${v} não gera novo enfileiramento.`,
          { u, v, distV: currentDist, tamanhoFila: queue.length }
        );
        setEdgeState(edgeStates, u, v, directed, prevEdge);
      }
    }

    nodeStates[u] = u === startNode ? "start" : "visited";
  }

  comparisons += 1;
  pushStep(
    10,
    `A fila esvaziou após visitar [${visitOrder.join(", ")}] sem alcançar ${targetNode}.`,
    { origem: startNode, destino: targetNode, alcancavel: false }
  );

  return {
    steps,
    outcome: {
      kind: "graph-result",
      reachable: false,
      visitOrder,
      path: [],
      totalCost: null,
    },
  };
}

const bfsModule                  = {
  slug: "bfs",
  name: "Busca em Largura (BFS)",
  category: "graphs",
  inputKind: "graph",
  summary:
    "Explora o grafo camada por camada usando uma fila FIFO, garantindo o caminho com menor número de arestas em grafos não ponderados.",
  invariant:
    "A fila mantém vértices em ordem não-decrescente de distância em saltos, e todo vértice descoberto já recebe sua distância mínima em arestas desde a origem.",
  complexity: {
    best: "O(1)",
    average: "O(V + E)",
    worst: "O(V + E)",
    space: "O(V)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [6, 10, 16, 24, 36],
  createBenchmarkInput: createLayeredBenchmarkGraph,
  run: runBfs,
};

exports.bfsModule = bfsModule;
};
defs["lib/algorithms/graphs/dfs"]=function(exports,req){













const FRONTIER_LABEL = "Pilha (DFS)";

const PSEUDOCODE                    = [
  "marcar todos os vértices como não visitados; pilha ← []",
  "marcar origem como visitado e empilhar(pilha, origem)",
  "enquanto pilha não estiver vazia faça",
  "  u ← topo(pilha)",
  "  se u = destino então reconstruir caminho da pilha",
  "  se u possui próximo vizinho v ainda não inspecionado então",
  "    se v não foi visitado então",
  "      pai[v] ← u; marcar v visitado; empilhar(pilha, v)",
  "  senão desempilhar(pilha) // backtracking",
  "retornar destino inalcançável (sem caminho)",
];

const PRESETS                                                   = [
  {
    id: "labirinto-ramificado",
    label: "Labirinto ramificado",
    description:
      "Grafo com beco sem saída e ciclo onde a DFS mergulha em profundidade e faz backtracking na pilha.",
    input: {
      kind: "graph",
      directed: false,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 50 },
        { id: "B", label: "B", x: 36, y: 22 },
        { id: "C", label: "C", x: 60, y: 18 },
        { id: "D", label: "D", x: 38, y: 78 },
        { id: "E", label: "E", x: 64, y: 72 },
        { id: "F", label: "F", x: 86, y: 50 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 3 },
        { from: "A", to: "D", weight: 4 },
        { from: "D", to: "E", weight: 2 },
        { from: "E", to: "B", weight: 1 },
        { from: "E", to: "F", weight: 3 },
      ],
    },
  },
  {
    id: "digrafo-ciclico",
    label: "Dígrafo com ciclos",
    description:
      "Grafo direcionado com arestas de retorno e cruzamento explorado em profundidade.",
    input: {
      kind: "graph",
      directed: true,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 14, y: 48 },
        { id: "B", label: "B", x: 36, y: 20 },
        { id: "C", label: "C", x: 62, y: 20 },
        { id: "D", label: "D", x: 38, y: 78 },
        { id: "E", label: "E", x: 64, y: 78 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 2 },
        { from: "C", to: "A", weight: 1 },
        { from: "A", to: "D", weight: 3 },
        { from: "D", to: "B", weight: 2 },
        { from: "D", to: "E", weight: 4 },
        { from: "E", to: "F", weight: 2 },
      ],
    },
  },
  {
    id: "grafo-desconexo",
    label: "Grafo desconexo (sem caminho)",
    description:
      "Duas componentes separadas: a pilha percorre e desempilha toda a componente de A sem atingir F.",
    input: {
      kind: "graph",
      directed: false,
      weighted: false,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 15, y: 32 },
        { id: "B", label: "B", x: 36, y: 18 },
        { id: "C", label: "C", x: 36, y: 72 },
        { id: "D", label: "D", x: 66, y: 22 },
        { id: "E", label: "E", x: 68, y: 74 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 1 },
        { from: "A", to: "C", weight: 4 },
        { from: "D", to: "E", weight: 3 },
        { from: "E", to: "F", weight: 2 },
        { from: "D", to: "F", weight: 5 },
      ],
    },
  },
];






function createLayeredBenchmarkGraph(size        )                 {
  const count = Math.max(2, Math.trunc(size));
  const cols = Math.ceil(count / 2);
  const nodes              = [];
  const edges              = [];

  for (let i = 0; i < count; i += 1) {
    const col = Math.floor(i / 2);
    const row = i % 2;
    const x = cols <= 1 ? 50 : Math.round(10 + (col / (cols - 1)) * 80);
    const y = row === 0 ? 28 : 72;
    nodes.push({ id: `N${i}`, label: `N${i}`, x, y });

    if (i + 1 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 1}`, weight: 1 });
    }
    if (i + 2 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 2}`, weight: 3 });
    }
    if (row === 0 && i + 3 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 3}`, weight: 5 });
    }
  }

  return {
    kind: "graph",
    nodes,
    edges,
    directed: true,
    weighted: false,
    startNode: "N0",
    targetNode: `N${count - 1}`,
  };
}

function setEdgeState(
  edgeStates                                ,
  u        ,
  v        ,
  directed         ,
  state
)       {
  edgeStates[`${u}->${v}`] = state;
  if (!directed) {
    edgeStates[`${v}->${u}`] = state;
  }
}

function getEdgeState(
  edgeStates                                          ,
  u        ,
  v        ,
  directed
)                 {
  const forward = edgeStates[`${u}->${v}`];
  if (forward !== undefined) return forward;
  if (!directed) {
    const reverse = edgeStates[`${v}->${u}`];
    if (reverse !== undefined) return reverse;
  }
  return "default";
}

function buildAdjacency(
  nodes                      ,
  edges                      ,
  directed
)                        {
  const validIds = new Set(nodes.map((n) => n.id));
  const adj = new Map                  ();
  for (const node of nodes) {
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    if (!validIds.has(edge.from) || !validIds.has(edge.to)) {
      continue;
    }
    const fromList = adj.get(edge.from);
    if (fromList) {
      fromList.push(edge.to);
    }
    if (!directed && edge.from !== edge.to) {
      const toList = adj.get(edge.to);
      if (toList) {
        toList.push(edge.from);
      }
    }
  }
  return adj;
}

function reconstructPath(
  parent                             ,
  startNode        ,
  targetNode
)           {
  const reversed           = [];
  let cursor                     = targetNode;
  const seen = new Set        ();

  while (cursor !== undefined && !seen.has(cursor)) {
    seen.add(cursor);
    reversed.push(cursor);
    if (cursor === startNode) {
      reversed.reverse();
      return reversed;
    }
    cursor = parent.get(cursor);
  }
  return [];
}

function runDfs(input                )                     {
  if (input.kind !== "graph") {
    throw new Error("Entrada incompatível para Busca em Profundidade (DFS).");
  }

  const nodes              = input.nodes.map((n) => ({ ...n }));
  const edges              = input.edges.map((e) => ({ ...e }));
  const { directed, weighted, startNode, targetNode } = input;

  const steps                  = [];
  const nodeStates                                 = {};
  const edgeStates                                 = {};
  const distances                                = {};
  const stack             = [];
  const visitOrder           = [];
  let comparisons = 0;
  let writes = 0;

  const pushStep = (
    activeLine        ,
    narration        ,
    variables                                          ,
    currentPath                    = []
  )       => {
    steps.push({
      activeLine,
      narration,
      variables: { ...variables },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "graph",
        nodes: nodes.map((n) => ({ ...n })),
        edges: edges.map((e) => ({ ...e })),
        directed,
        weighted,
        nodeStates: { ...nodeStates },
        edgeStates: { ...edgeStates },
        distances: { ...distances },
        frontier: stack.map((frame) => frame.node),
        frontierLabel: FRONTIER_LABEL,
        path: [...currentPath],
      },
    });
  };

  if (nodes.length === 0) {
    pushStep(10, "Grafo vazio: nenhum vértice disponível para explorar.", {
      origem: startNode,
      destino: targetNode,
    });
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  for (const node of nodes) {
    nodeStates[node.id] = "unvisited";
  }

  if (nodeIds.has(targetNode)) {
    nodeStates[targetNode] = "target";
  }

  if (!nodeIds.has(startNode)) {
    pushStep(
      10,
      `Vértice de origem "${startNode}" não existe no grafo; busca encerrada.`,
      { origem: startNode, destino: targetNode }
    );
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const adj = buildAdjacency(nodes, edges, directed);
  const visited = new Set        ([startNode]);
  const parent = new Map                ();

  visitOrder.push(startNode);
  stack.push({ node: startNode, nextIndex: 0 });
  nodeStates[startNode] = "current";
  writes += 2;

  pushStep(
    2,
    `Iniciamos a DFS marcando ${startNode} como visitado e empilhando-o no topo da pilha.`,
    { origem: startNode, destino: targetNode, alturaPilha: stack.length }
  );

  while (stack.length > 0) {
    comparisons += 1;
    const topFrame = stack[stack.length - 1];
    if (!topFrame) {
      break;
    }
    const u = topFrame.node;
    nodeStates[u] = "current";

    comparisons += 1;
    if (u === targetNode) {
      const path =
        startNode === targetNode
          ? [startNode]
          : reconstructPath(parent, startNode, targetNode);

      for (const pNode of path) {
        nodeStates[pNode] = "path";
      }
      for (let i = 0; i + 1 < path.length; i += 1) {
        const from = path[i];
        const to = path[i + 1];
        if (from !== undefined && to !== undefined) {
          setEdgeState(edgeStates, from, to, directed, "path");
        }
      }

      const hops = path.length > 0 ? path.length - 1 : 0;
      pushStep(
        5,
        `Destino ${targetNode} encontrado no topo da pilha! Caminho reconstruído: ${path.join(" → ")}.`,
        { u, destino: targetNode, saltos: hops, visitados: visitOrder.length },
        path
      );

      return {
        steps,
        outcome: {
          kind: "graph-result",
          reachable: true,
          visitOrder,
          path,
          totalCost: hops,
        },
      };
    }

    const neighbors = adj.get(u) ?? [];
    comparisons += 1;
    if (topFrame.nextIndex < neighbors.length) {
      const v = neighbors[topFrame.nextIndex];
      topFrame.nextIndex += 1;
      if (v === undefined) {
        continue;
      }

      const prevEdge = getEdgeState(edgeStates, u, v, directed);
      setEdgeState(edgeStates, u, v, directed, "active");
      comparisons += 1;

      if (!visited.has(v)) {
        visited.add(v);
        parent.set(v, u);
        visitOrder.push(v);
        nodeStates[u] = u === startNode ? "start" : "frontier";
        nodeStates[v] = "current";
        setEdgeState(edgeStates, u, v, directed, "tree");
        stack.push({ node: v, nextIndex: 0 });
        writes += 2;

        pushStep(
          8,
          `Avançamos em profundidade por ${u} → ${v}; ${v} entra no topo da pilha (ordem #${visitOrder.length}).`,
          { u, v, alturaPilha: stack.length, visitados: visitOrder.length }
        );
      } else {
        pushStep(
          7,
          `Vizinho ${v} já foi visitado anteriormente; aresta ${u} → ${v} ignorada para evitar ciclo.`,
          { u, v, alturaPilha: stack.length }
        );
        setEdgeState(edgeStates, u, v, directed, prevEdge);
      }
    } else {
      stack.pop();
      writes += 1;
      nodeStates[u] = u === startNode ? "start" : "visited";
      const nextTop = stack[stack.length - 1];
      if (nextTop) {
        nodeStates[nextTop.node] = "current";
      }

      pushStep(
        9,
        nextTop
          ? `Sem vizinhos novos em ${u}; desempilhamos ${u} e fazemos backtracking para ${nextTop.node}.`
          : `Sem vizinhos novos em ${u}; desempilhamos ${u} e a pilha fica vazia.`,
        { desempilhado: u, topoAtual: nextTop ? nextTop.node : null, alturaPilha: stack.length }
      );
    }
  }

  comparisons += 1;
  pushStep(
    10,
    `Pilha esgotada após explorar [${visitOrder.join(", ")}]: destino ${targetNode} é inalcançável.`,
    { origem: startNode, destino: targetNode, alcancavel: false }
  );

  return {
    steps,
    outcome: {
      kind: "graph-result",
      reachable: false,
      visitOrder,
      path: [],
      totalCost: null,
    },
  };
}

const dfsModule                  = {
  slug: "dfs",
  name: "Busca em Profundidade (DFS)",
  category: "graphs",
  inputKind: "graph",
  summary:
    "Mergulha o mais fundo possível em cada ramo usando uma pilha LIFO antes de retroceder (backtracking) para ramos pendentes.",
  invariant:
    "A pilha armazena exatamente o caminho ativo desde a origem até o vértice em expansão, e o conjunto de visitados impede revisitas em ciclos.",
  complexity: {
    best: "O(1)",
    average: "O(V + E)",
    worst: "O(V + E)",
    space: "O(V)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [6, 10, 16, 24, 36],
  createBenchmarkInput: createLayeredBenchmarkGraph,
  run: runDfs,
};

exports.dfsModule = dfsModule;
};
defs["lib/algorithms/graphs/dijkstra"]=function(exports,req){













const FRONTIER_LABEL = "Fila de Prioridade";

const PSEUDOCODE                    = [
  "inicializar dist[v] ← ∞, pai[v] ← nulo para todo vértice v",
  "dist[origem] ← 0; inserir(filaPrioridade, (origem, 0))",
  "enquanto filaPrioridade não estiver vazia faça",
  "  (u, d) ← extrairMinimo(filaPrioridade)",
  "  se u já foi fechado então continuar",
  "  fechar u; se u = destino então reconstruir caminho ótimo",
  "  para cada aresta (u, v) com peso w ≥ 0 faça",
  "    novaDist ← dist[u] + w",
  "    se novaDist < dist[v] então",
  "      dist[v] ← novaDist; pai[v] ← u; inserir(filaPrioridade, (v, novaDist))",
  "retornar destino inalcançável (custo ∞)",
];

const PRESETS                                                   = [
  {
    id: "atalho-enganoso",
    label: "Atalho enganoso",
    description:
      "O caminho de 2 arestas (A → D → E) custa 18, enquanto a rota de 3 arestas (A → B → C → E) custa apenas 6.",
    input: {
      kind: "graph",
      directed: false,
      weighted: true,
      startNode: "A",
      targetNode: "E",
      nodes: [
        { id: "A", label: "A", x: 14, y: 50 },
        { id: "B", label: "B", x: 38, y: 20 },
        { id: "C", label: "C", x: 64, y: 20 },
        { id: "D", label: "D", x: 50, y: 78 },
        { id: "E", label: "E", x: 86, y: 50 },
      ],
      edges: [
        { from: "A", to: "D", weight: 9 },
        { from: "D", to: "E", weight: 9 },
        { from: "A", to: "B", weight: 2 },
        { from: "B", to: "C", weight: 2 },
        { from: "C", to: "E", weight: 2 },
        { from: "B", to: "D", weight: 4 },
      ],
    },
  },
  {
    id: "rede-logistica-digrafo",
    label: "Rede logística direcionada",
    description:
      "Dígrafo ponderado com ciclos e múltiplos relaxamentos sucessivos até consolidar o menor custo de A a F.",
    input: {
      kind: "graph",
      directed: true,
      weighted: true,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 12, y: 50 },
        { id: "B", label: "B", x: 36, y: 20 },
        { id: "C", label: "C", x: 36, y: 80 },
        { id: "D", label: "D", x: 62, y: 20 },
        { id: "E", label: "E", x: 62, y: 80 },
        { id: "F", label: "F", x: 88, y: 50 },
      ],
      edges: [
        { from: "A", to: "B", weight: 7 },
        { from: "A", to: "C", weight: 2 },
        { from: "C", to: "B", weight: 3 },
        { from: "B", to: "D", weight: 4 },
        { from: "C", to: "E", weight: 8 },
        { from: "B", to: "E", weight: 2 },
        { from: "E", to: "D", weight: 1 },
        { from: "D", to: "F", weight: 5 },
        { from: "E", to: "F", weight: 4 },
      ],
    },
  },
  {
    id: "grafo-desconexo",
    label: "Grafo desconexo (sem caminho)",
    description:
      "Duas componentes ponderadas sem ponte entre si: F permanece com distância ∞ (inalcançável a partir de A).",
    input: {
      kind: "graph",
      directed: false,
      weighted: true,
      startNode: "A",
      targetNode: "F",
      nodes: [
        { id: "A", label: "A", x: 15, y: 32 },
        { id: "B", label: "B", x: 36, y: 18 },
        { id: "C", label: "C", x: 36, y: 72 },
        { id: "D", label: "D", x: 66, y: 22 },
        { id: "E", label: "E", x: 68, y: 74 },
        { id: "F", label: "F", x: 86, y: 48 },
      ],
      edges: [
        { from: "A", to: "B", weight: 3 },
        { from: "A", to: "C", weight: 6 },
        { from: "B", to: "C", weight: 2 },
        { from: "D", to: "E", weight: 4 },
        { from: "E", to: "F", weight: 1 },
        { from: "D", to: "F", weight: 7 },
      ],
    },
  },
];












class MinPriorityQueue {
                   heap              = [];
          seq = 0;

  get size()         {
    return this.heap.length;
  }

  push(node        , dist        )         {
    this.seq += 1;
    this.heap.push({ node, dist, order: this.seq });
    return this.siftUp(this.heap.length - 1);
  }

  pop()                                                                    {
    if (this.heap.length === 0) {
      return { entry: undefined, swaps: 0 };
    }
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0 && last !== undefined) {
      this.heap[0] = last;
      const swaps = this.siftDown(0);
      return { entry: top, swaps };
    }
    return { entry: top, swaps: 0 };
  }

  formatSnapshot(settled                     )           {
    const bestByNode = new Map                ();
    for (const item of this.heap) {
      if (settled.has(item.node)) continue;
      const prev = bestByNode.get(item.node);
      if (prev === undefined || item.dist < prev) {
        bestByNode.set(item.node, item.dist);
      }
    }
    return Array.from(bestByNode.entries())
      .sort((a, b) => (a[1] !== b[1] ? a[1] - b[1] : a[0].localeCompare(b[0])))
      .map(([node, dist]) => `${node} (${dist})`);
  }

          precedes(a           , b           )          {
    if (a.dist !== b.dist) return a.dist < b.dist;
    return a.order < b.order;
  }

          siftUp(startIdx        )         {
    let idx = startIdx;
    let ops = 0;
    while (idx > 0) {
      const parentIdx = Math.floor((idx - 1) / 2);
      const current = this.heap[idx];
      const parent = this.heap[parentIdx];
      if (!current || !parent) break;
      ops += 1;
      if (this.precedes(current, parent)) {
        this.heap[idx] = parent;
        this.heap[parentIdx] = current;
        idx = parentIdx;
      } else {
        break;
      }
    }
    return ops;
  }

          siftDown(startIdx        )         {
    let idx = startIdx;
    let ops = 0;
    const length = this.heap.length;
    while (true) {
      const leftIdx = idx * 2 + 1;
      const rightIdx = idx * 2 + 2;
      let smallestIdx = idx;

      const currentSmallest = this.heap[smallestIdx];
      const left = this.heap[leftIdx];
      if (leftIdx < length && left && currentSmallest) {
        ops += 1;
        if (this.precedes(left, currentSmallest)) {
          smallestIdx = leftIdx;
        }
      }

      const updatedSmallest = this.heap[smallestIdx];
      const right = this.heap[rightIdx];
      if (rightIdx < length && right && updatedSmallest) {
        ops += 1;
        if (this.precedes(right, updatedSmallest)) {
          smallestIdx = rightIdx;
        }
      }

      if (smallestIdx === idx) break;
      const a = this.heap[idx];
      const b = this.heap[smallestIdx];
      if (!a || !b) break;
      this.heap[idx] = b;
      this.heap[smallestIdx] = a;
      idx = smallestIdx;
    }
    return ops;
  }
}

function createLayeredBenchmarkGraph(size        )                 {
  const count = Math.max(2, Math.trunc(size));
  const cols = Math.ceil(count / 2);
  const nodes              = [];
  const edges              = [];

  for (let i = 0; i < count; i += 1) {
    const col = Math.floor(i / 2);
    const row = i % 2;
    const x = cols <= 1 ? 50 : Math.round(10 + (col / (cols - 1)) * 80);
    const y = row === 0 ? 28 : 72;
    nodes.push({ id: `N${i}`, label: `N${i}`, x, y });

    if (i + 1 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 1}`, weight: 1 });
    }
    if (i + 2 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 2}`, weight: 3 });
    }
    if (row === 0 && i + 3 < count) {
      edges.push({ from: `N${i}`, to: `N${i + 3}`, weight: 5 });
    }
  }

  return {
    kind: "graph",
    nodes,
    edges,
    directed: true,
    weighted: true,
    startNode: "N0",
    targetNode: `N${count - 1}`,
  };
}

function setEdgeState(
  edgeStates                                ,
  u        ,
  v        ,
  directed         ,
  state
)       {
  edgeStates[`${u}->${v}`] = state;
  if (!directed) {
    edgeStates[`${v}->${u}`] = state;
  }
}

function getEdgeState(
  edgeStates                                          ,
  u        ,
  v        ,
  directed
)                 {
  const forward = edgeStates[`${u}->${v}`];
  if (forward !== undefined) return forward;
  if (!directed) {
    const reverse = edgeStates[`${v}->${u}`];
    if (reverse !== undefined) return reverse;
  }
  return "default";
}

function buildWeightedAdjacency(
  nodes                      ,
  edges                      ,
  directed
)                              {
  const validIds = new Set(nodes.map((n) => n.id));
  const adj = new Map                        ();
  for (const node of nodes) {
    adj.set(node.id, []);
  }
  for (const edge of edges) {
    if (!validIds.has(edge.from) || !validIds.has(edge.to)) {
      continue;
    }
    const safeWeight = Math.max(0, edge.weight);
    const fromList = adj.get(edge.from);
    if (fromList) {
      fromList.push({ to: edge.to, weight: safeWeight });
    }
    if (!directed && edge.from !== edge.to) {
      const toList = adj.get(edge.to);
      if (toList) {
        toList.push({ to: edge.from, weight: safeWeight });
      }
    }
  }
  return adj;
}

function reconstructPath(
  parent                             ,
  startNode        ,
  targetNode
)           {
  const reversed           = [];
  let cursor                     = targetNode;
  const seen = new Set        ();

  while (cursor !== undefined && !seen.has(cursor)) {
    seen.add(cursor);
    reversed.push(cursor);
    if (cursor === startNode) {
      reversed.reverse();
      return reversed;
    }
    cursor = parent.get(cursor);
  }
  return [];
}

function runDijkstra(input                )                     {
  if (input.kind !== "graph") {
    throw new Error("Entrada incompatível para o Algoritmo de Dijkstra.");
  }

  const nodes              = input.nodes.map((n) => ({ ...n }));
  const edges              = input.edges.map((e) => ({ ...e }));
  const { directed, startNode, targetNode } = input;

  const steps                  = [];
  const nodeStates                                 = {};
  const edgeStates                                 = {};
  const distances                                = {};
  const pq = new MinPriorityQueue();
  const settled = new Set        ();
  const visitOrder           = [];
  let comparisons = 0;
  let writes = 0;

  const pushStep = (
    activeLine        ,
    narration        ,
    variables                                          ,
    currentPath                    = []
  )       => {
    steps.push({
      activeLine,
      narration,
      variables: { ...variables },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "graph",
        nodes: nodes.map((n) => ({ ...n })),
        edges: edges.map((e) => ({ ...e })),
        directed,
        weighted: true,
        nodeStates: { ...nodeStates },
        edgeStates: { ...edgeStates },
        distances: { ...distances },
        frontier: pq.formatSnapshot(settled),
        frontierLabel: FRONTIER_LABEL,
        path: [...currentPath],
      },
    });
  };

  if (nodes.length === 0) {
    pushStep(11, "Grafo vazio: nenhum vértice disponível para calcular caminhos mínimos.", {
      origem: startNode,
      destino: targetNode,
    });
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  for (const node of nodes) {
    nodeStates[node.id] = "unvisited";
    distances[node.id] = null;
  }

  if (nodeIds.has(targetNode)) {
    nodeStates[targetNode] = "target";
  }

  if (!nodeIds.has(startNode)) {
    pushStep(
      11,
      `Vértice de origem "${startNode}" não pertence ao grafo; execução encerrada.`,
      { origem: startNode, destino: targetNode }
    );
    return {
      steps,
      outcome: {
        kind: "graph-result",
        reachable: false,
        visitOrder: [],
        path: [],
        totalCost: null,
      },
    };
  }

  const adj = buildWeightedAdjacency(nodes, edges, directed);
  const parent = new Map                ();

  distances[startNode] = 0;
  nodeStates[startNode] = "frontier";
  comparisons += pq.push(startNode, 0);
  writes += 2;

  pushStep(
    2,
    `Inicializamos dist[${startNode}] = 0, demais vértices com ∞ e inserimos (${startNode}, 0) na fila de prioridade.`,
    { origem: startNode, destino: targetNode, filaPrioridade: pq.size }
  );

  while (pq.size > 0) {
    comparisons += 1;
    const popped = pq.pop();
    comparisons += popped.swaps;
    const entry = popped.entry;
    if (!entry) {
      break;
    }
    writes += 1;

    const { node: u, dist: d } = entry;
    comparisons += 1;
    if (settled.has(u)) {
      continue;
    }

    settled.add(u);
    visitOrder.push(u);
    nodeStates[u] = "current";
    writes += 1;

    comparisons += 1;
    if (u === targetNode) {
      const path =
        startNode === targetNode
          ? [startNode]
          : reconstructPath(parent, startNode, targetNode);

      for (const pNode of path) {
        nodeStates[pNode] = "path";
      }
      for (let i = 0; i + 1 < path.length; i += 1) {
        const from = path[i];
        const to = path[i + 1];
        if (from !== undefined && to !== undefined) {
          setEdgeState(edgeStates, from, to, directed, "path");
        }
      }

      pushStep(
        6,
        `Extraímos o destino ${targetNode} com custo mínimo definitivo ${d}! Caminho ótimo: ${path.join(" → ")}.`,
        { u, custoMinimo: d, arestasNoCaminho: Math.max(0, path.length - 1) },
        path
      );

      return {
        steps,
        outcome: {
          kind: "graph-result",
          reachable: true,
          visitOrder,
          path,
          totalCost: d,
        },
      };
    }

    pushStep(
      4,
      `Extraímos ${u} com menor distância provisória d = ${d} e fechamos seu custo ótimo.`,
      { u, distU: d, fechados: settled.size }
    );

    const neighbors = adj.get(u) ?? [];
    for (const { to: v, weight } of neighbors) {
      comparisons += 1;
      if (settled.has(v)) {
        continue;
      }

      const prevEdge = getEdgeState(edgeStates, u, v, directed);
      setEdgeState(edgeStates, u, v, directed, "active");

      const candidate = d + weight;
      const currentDist = distances[v] ?? null;
      comparisons += 1;

      if (currentDist === null || candidate < currentDist) {
        const prevParent = parent.get(v);
        if (prevParent !== undefined) {
          setEdgeState(edgeStates, prevParent, v, directed, "default");
        }

        distances[v] = candidate;
        parent.set(v, u);
        comparisons += pq.push(v, candidate);
        writes += 2;

        nodeStates[v] = "frontier";
        setEdgeState(edgeStates, u, v, directed, "relaxed");

        const beforeText = currentDist === null ? "∞" : String(currentDist);
        pushStep(
          10,
          `Relaxamento em ${u} → ${v} (peso ${weight}): dist[${v}] cai de ${beforeText} para ${candidate}.`,
          { u, v, peso: weight, novaDist: candidate, distAnterior: currentDist }
        );
      } else {
        pushStep(
          9,
          `Aresta ${u} → ${v} (peso ${weight}) oferece ${candidate} ≥ dist[${v}] = ${currentDist}; sem melhora.`,
          { u, v, peso: weight, tentativa: candidate, distV: currentDist }
        );
        setEdgeState(edgeStates, u, v, directed, prevEdge);
      }
    }

    nodeStates[u] = u === startNode ? "start" : "visited";
  }

  comparisons += 1;
  pushStep(
    11,
    `Fila de prioridade vazia: ${targetNode} permanece com distância ∞ (inalcançável a partir de ${startNode}).`,
    { origem: startNode, destino: targetNode, custoMinimo: null }
  );

  return {
    steps,
    outcome: {
      kind: "graph-result",
      reachable: false,
      visitOrder,
      path: [],
      totalCost: null,
    },
  };
}

const dijkstraModule                  = {
  slug: "dijkstra",
  name: "Algoritmo de Dijkstra",
  category: "graphs",
  inputKind: "graph",
  summary:
    "Determina caminhos de custo mínimo a partir da origem em grafos com pesos não-negativos usando extração gulosa por fila de prioridade e relaxamento de arestas.",
  invariant:
    "Todo vértice extraído e fechado da fila de prioridade já possui sua distância mínima global definitiva desde a origem.",
  complexity: {
    best: "O(E + V log V)",
    average: "O((V + E) log V)",
    worst: "O((V + E) log V)",
    space: "O(V)",
  },
  pseudocode: PSEUDOCODE,
  presets: PRESETS,
  benchmarkSizes: [6, 10, 16, 24, 36],
  createBenchmarkInput: createLayeredBenchmarkGraph,
  run: runDijkstra,
};

exports.dijkstraModule = dijkstraModule;
};
defs["lib/algorithms/dp/index"]=function(exports,req){

const { fibonacciDpModule } = req("lib/algorithms/dp/fibonacci-dp");
const { knapsack01Module } = req("lib/algorithms/dp/knapsack-01");
const { lcsModule } = req("lib/algorithms/dp/lcs");

const dpAlgorithms                             = [
  fibonacciDpModule,
  knapsack01Module,
  lcsModule,
];

exports.dpAlgorithms = dpAlgorithms;
};
defs["lib/algorithms/dp/fibonacci-dp"]=function(exports,req){








const MAX_FIB_INDEX = 30;

function buildFibRow(
  values                            ,
  highlights
)                                 {
  const row           = values.map((val, idx) => {
    const override = highlights[idx];
    if (override !== undefined) {
      return {
        value: val === null ? "—" : val,
        state: override,
      };
    }
    if (val === null) {
      return { value: "—", state: "empty" };
    }
    return { value: val, state: "computed" };
  });
  return [row];
}

const fibonacciDpModule                  = {
  slug: "fibonacci-dp",
  name: "Fibonacci (Tabulação DP)",
  category: "dp",
  inputKind: "dp-fib",
  summary:
    "Calcula F(n) de baixo para cima preenchendo uma tabela linear F(0)..F(n), eliminando a recomputação exponencial da recursão ingênua.",
  invariant:
    "Ao iniciar a iteração i, todas as posições dp[0..i-1] já armazenam os valores exatos F(0)..F(i-1).",
  complexity: {
    best: "O(n)",
    average: "O(n)",
    worst: "O(n)",
    space: "O(n)",
  },
  pseudocode: [
    "função fibonacciDP(n):",
    "  se n == 0: dp[0] ← 0; retorne 0",
    "  dp[0] ← 0; dp[1] ← 1",
    "  para i de 2 até n faça:",
    "    dp[i] ← dp[i - 1] + dp[i - 2]",
    "  destacar solução ótima F(n) na tabela",
    "  retorne dp[n]",
  ],
  presets: [
    {
      id: "fib-8",
      label: "Padrão F(8)",
      description:
        "Progressão clássica até F(8) = 21 demonstrando reutilização direta de dp[i-1] e dp[i-2].",
      input: { kind: "dp-fib", n: 8 },
    },
    {
      id: "fib-15",
      label: "Intermediário F(15)",
      description:
        "Calcula F(15) = 610 em tempo linear com apenas 16 células tabuladas.",
      input: { kind: "dp-fib", n: 15 },
    },
    {
      id: "fib-20",
      label: "Escala F(20)",
      description:
        "Calcula F(20) = 6765 evitando mais de 21 mil chamadas recursivas redundantes.",
      input: { kind: "dp-fib", n: 20 },
    },
    {
      id: "fib-0",
      label: "Caso base F(0)",
      description: "Caso limite mínimo n = 0 retornando imediatamente F(0) = 0.",
      input: { kind: "dp-fib", n: 0 },
    },
  ],
  benchmarkSizes: [4, 8, 12, 16, 20, 24, 28],
  createBenchmarkInput(size        )                 {
    const clamped = Math.max(0, Math.min(MAX_FIB_INDEX, Math.trunc(size)));
    return { kind: "dp-fib", n: clamped };
  },
  run(input                ) {
    if (input.kind !== "dp-fib") {
      throw new Error(
        `Entrada inválida para Fibonacci DP: esperado "dp-fib", recebido "${input.kind}".`
      );
    }

    const n = Math.max(0, Math.min(MAX_FIB_INDEX, Math.trunc(input.n)));
    const colHeaders = Array.from({ length: n + 1 }, (_, idx) => `F(${idx})`);
    const rowHeaders = ["dp"];
    const title = `Tabela de Tabulação Fibonacci (0 .. ${n})`;

    const dp                    = Array.from({ length: n + 1 }, () => null);
    const steps                  = [];
    let comparisons = 0;
    let writes = 0;

    comparisons += 1;
    if (n === 0) {
      dp[0] = 0;
      writes += 1;
      steps.push({
        activeLine: 2,
        narration:
          "Caso base n = 0 detectado: inicializamos dp[0] = 0 sem necessidade de laço iterativo.",
        variables: { n: 0, "dp[0]": 0 },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "dp-table",
          title,
          rowHeaders,
          colHeaders,
          cells: buildFibRow(dp, { 0: "computing" }),
          summaryBadge: "Caso base F(0)",
        },
      });

      steps.push({
        activeLine: 7,
        narration: "Solução ótima concluída no caso base: F(0) = 0.",
        variables: { n: 0, resultado: 0 },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "dp-table",
          title,
          rowHeaders,
          colHeaders,
          cells: buildFibRow(dp, { 0: "optimal" }),
          summaryBadge: "F(0) = 0",
        },
      });

      return {
        steps,
        outcome: { kind: "dp-fib-result", n: 0, value: 0 },
      };
    }

    dp[0] = 0;
    dp[1] = 1;
    writes += 2;

    steps.push({
      activeLine: 3,
      narration:
        "Inicializamos os casos base da recorrência: dp[0] = 0 e dp[1] = 1.",
      variables: { n, "dp[0]": 0, "dp[1]": 1 },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildFibRow(dp, { 0: "computing", 1: "computing" }),
        summaryBadge: "Casos base prontos",
      },
    });

    for (let i = 2; i <= n; i += 1) {
      comparisons += 1;
      const prev1 = dp[i - 1] ?? 0;
      const prev2 = dp[i - 2] ?? 0;
      const sum = prev1 + prev2;
      dp[i] = sum;
      writes += 1;

      steps.push({
        activeLine: 5,
        narration: `Calculamos dp[${i}] = dp[${i - 1}] (${prev1}) + dp[${i - 2}] (${prev2}) = ${sum}, reutilizando os dois subproblemas anteriores em O(1).`,
        variables: {
          n,
          i,
          "dp[i-1]": prev1,
          "dp[i-2]": prev2,
          "dp[i]": sum,
        },
        metrics: {
          comparisons,
          writes,
          totalOperations: comparisons + writes,
        },
        visual: {
          kind: "dp-table",
          title,
          rowHeaders,
          colHeaders,
          cells: buildFibRow(dp, {
            [i - 2]: "dependency",
            [i - 1]: "dependency",
            [i]: "computing",
          }),
          summaryBadge: `F(${i}) = ${sum}`,
        },
      });
    }

    comparisons += 1;
    const finalValue = dp[n] ?? 0;
    const optimalHighlights                              = {
      [n]: "optimal",
    };
    if (n >= 2) {
      optimalHighlights[n - 1] = "optimal";
      optimalHighlights[n - 2] = "optimal";
    }

    steps.push({
      activeLine: 7,
      narration:
        n >= 2
          ? `Tabulação encerrada: F(${n}) = ${finalValue} obtido a partir de F(${n - 1}) + F(${n - 2}).`
          : `Tabulação encerrada no caso base: F(1) = ${finalValue}.`,
      variables: { n, resultado: finalValue },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildFibRow(dp, optimalHighlights),
        summaryBadge: `F(${n}) = ${finalValue}`,
      },
    });

    return {
      steps,
      outcome: { kind: "dp-fib-result", n, value: finalValue },
    };
  },
};

exports.fibonacciDpModule = fibonacciDpModule;
};
defs["lib/algorithms/dp/knapsack-01"]=function(exports,req){









const BENCHMARK_FIXED_ITEMS                          = [
  { name: "Câmera", weight: 2, value: 6 },
  { name: "Sensor", weight: 3, value: 8 },
  { name: "Bateria", weight: 4, value: 11 },
  { name: "Rádio", weight: 5, value: 14 },
  { name: "Drone", weight: 7, value: 20 },
];

function cellKey(r        , c        )         {
  return `${r}:${c}`;
}

function readMatrixValue(
  matrix                                         ,
  r        ,
  c
)         {
  const val = matrix[r]?.[c];
  return typeof val === "number" ? val : 0;
}

function writeMatrixValue(
  matrix                     ,
  r        ,
  c        ,
  val
)       {
  const row = matrix[r];
  if (row && c >= 0 && c < row.length) {
    row[c] = val;
  }
}

function buildMatrixCells(
  matrix                                         ,
  highlights
)                                 {
  return matrix.map((row, rIdx) =>
    row.map((val, cIdx) => {
      const override = highlights[cellKey(rIdx, cIdx)];
      if (override !== undefined) {
        return {
          value: val === null ? "—" : val,
          state: override,
        };
      }
      if (val === null) {
        return { value: "—", state: "empty" };
      }
      return { value: val, state: "computed" };
    })
  );
}

const knapsack01Module                  = {
  slug: "knapsack-01",
  name: "Mochila 0/1 (Knapsack)",
  category: "dp",
  inputKind: "dp-knapsack",
  summary:
    "Resolve o problema clássico da Mochila 0/1 preenchendo uma matriz (n + 1) × (W + 1) de subproblemas e reconstrói o subconjunto ótimo por retrocesso (backtracking).",
  invariant:
    "Após concluir a linha i, cada célula dp[i][w] contém o valor máximo alcançável usando um subconjunto dos i primeiros itens sem exceder o peso w.",
  complexity: {
    best: "O(n · W)",
    average: "O(n · W)",
    worst: "O(n · W)",
    space: "O(n · W)",
  },
  pseudocode: [
    "função mochila01(itens[1..n], W):",
    "  para w de 0 até W: dp[0][w] ← 0",
    "  para i de 1 até n faça:",
    "    para w de 0 até W faça:",
    "      se peso[i] <= w então:",
    "        dp[i][w] ← máx(dp[i-1][w], valor[i] + dp[i-1][w - peso[i]])",
    "      senão:",
    "        dp[i][w] ← dp[i-1][w]",
    "  wRestante ← W; selecionados ← []",
    "  para i de n descendo até 1 faça:",
    "    se dp[i][wRestante] != dp[i-1][wRestante]: incluir item i e descontar peso[i]",
    "  retorne (dp[n][W], selecionados)",
  ],
  presets: [
    {
      id: "kit-padrao",
      label: "Kit de expedição (padrão)",
      description:
        "Quatro equipamentos candidatos para capacidade W = 7 combinando valor e peso de forma ótima.",
      input: {
        kind: "dp-knapsack",
        capacity: 7,
        items: [
          { name: "Câmera", weight: 3, value: 10 },
          { name: "Bateria", weight: 2, value: 7 },
          { name: "Drone", weight: 4, value: 13 },
          { name: "Lanterna", weight: 1, value: 4 },
        ],
      },
    },
    {
      id: "armadilha-gulosa",
      label: "Armadilha gulosa",
      description:
        "Um item pesado (peso 9, valor 16) tenta enganar a estratégia gulosa em W = 10, mas dois itens 5kg/10 somam 20.",
      input: {
        kind: "dp-knapsack",
        capacity: 10,
        items: [
          { name: "Servidor", weight: 9, value: 16 },
          { name: "SSD", weight: 5, value: 10 },
          { name: "RAM", weight: 5, value: 10 },
        ],
      },
    },
    {
      id: "capacidade-zero",
      label: "Capacidade zero (W = 0)",
      description:
        "Caso limite onde a mochila tem capacidade zero: nenhum item cabe e o valor máximo é 0.",
      input: {
        kind: "dp-knapsack",
        capacity: 0,
        items: [
          { name: "Notebook", weight: 3, value: 12 },
          { name: "Livro", weight: 2, value: 6 },
        ],
      },
    },
    {
      id: "sem-itens",
      label: "Lista de itens vazia",
      description:
        "Caso limite com zero itens disponíveis em capacidade W = 6.",
      input: {
        kind: "dp-knapsack",
        capacity: 6,
        items: [],
      },
    },
  ],
  benchmarkSizes: [4, 6, 8, 12, 16, 20],
  createBenchmarkInput(size        )                 {
    const capacity = Math.max(1, Math.trunc(size));
    return {
      kind: "dp-knapsack",
      capacity,
      items: BENCHMARK_FIXED_ITEMS.map((item) => ({ ...item })),
    };
  },
  run(input                ) {
    if (input.kind !== "dp-knapsack") {
      throw new Error(
        `Entrada inválida para Mochila 0/1: esperado "dp-knapsack", recebido "${input.kind}".`
      );
    }

    const capacity = Math.max(0, Math.trunc(input.capacity));
    const items                 = input.items.map((item) => ({
      name: item.name,
      weight: Math.max(1, Math.trunc(item.weight)),
      value: Math.max(0, Math.trunc(item.value)),
    }));
    const n = items.length;

    const rowHeaders           = [
      "0: ∅",
      ...items.map(
        (item, idx) => `${idx + 1}: ${item.name} (${item.weight}kg, $${item.value})`
      ),
    ];
    const colHeaders           = Array.from(
      { length: capacity + 1 },
      (_, w) => `w=${w}`
    );
    const title = `Matriz DP da Mochila 0/1 (${n} ${n === 1 ? "item" : "itens"} × capacidade W=${capacity})`;

    const dp                      = Array.from({ length: n + 1 }, () =>
      Array.from({ length: capacity + 1 }, () => null)
    );

    const steps                  = [];
    let comparisons = 0;
    let writes = 0;

    const baseHighlights                              = {};
    for (let w = 0; w <= capacity; w += 1) {
      writeMatrixValue(dp, 0, w, 0);
      baseHighlights[cellKey(0, w)] = "computing";
      writes += 1;
    }

    steps.push({
      activeLine: 2,
      narration: `Inicializamos a linha base i = 0 (zero itens considerados) com valor 0 para todas as capacidades w = 0..${capacity}.`,
      variables: { itens: n, capacidadeW: capacity, linhaBase: 0 },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildMatrixCells(dp, baseHighlights),
        summaryBadge: `Linha base 0..${capacity} zerada`,
      },
    });

    for (let i = 1; i <= n; i += 1) {
      const item = items[i - 1];
      if (!item) continue;

      for (let w = 0; w <= capacity; w += 1) {
        comparisons += 1;
        if (item.weight <= w) {
          const withoutItem = readMatrixValue(dp, i - 1, w);
          const prevCap = w - item.weight;
          const withItem = item.value + readMatrixValue(dp, i - 1, prevCap);
          comparisons += 1;
          const best = withItem > withoutItem ? withItem : withoutItem;
          writeMatrixValue(dp, i, w, best);
          writes += 1;

          const highlights                              = {
            [cellKey(i - 1, w)]: "dependency",
            [cellKey(i - 1, prevCap)]: "dependency",
            [cellKey(i, w)]: "computing",
          };

          steps.push({
            activeLine: 6,
            narration: `Item "${item.name}" (peso ${item.weight}, valor ${item.value}) cabe em w=${w}: máx(excluir=${withoutItem}, incluir=${item.value}+dp[${i - 1}][${prevCap}]=${withItem}) = ${best}.`,
            variables: {
              i,
              item: item.name,
              w,
              excluir: withoutItem,
              incluir: withItem,
              "dp[i][w]": best,
            },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildMatrixCells(dp, highlights),
              summaryBadge: `dp[${i}][${w}] = ${best}`,
            },
          });
        } else {
          const inherited = readMatrixValue(dp, i - 1, w);
          writeMatrixValue(dp, i, w, inherited);
          writes += 1;

          steps.push({
            activeLine: 8,
            narration: `Item "${item.name}" (peso ${item.weight}) excede a capacidade w=${w}; herdamos dp[${i - 1}][${w}] = ${inherited}.`,
            variables: {
              i,
              item: item.name,
              pesoItem: item.weight,
              w,
              "dp[i][w]": inherited,
            },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildMatrixCells(dp, {
                [cellKey(i - 1, w)]: "dependency",
                [cellKey(i, w)]: "computing",
              }),
              summaryBadge: `dp[${i}][${w}] = ${inherited}`,
            },
          });
        }
      }
    }

    const optimalHighlights                              = {};
    const selectedReversed           = [];
    let totalWeight = 0;
    let remW = capacity;

    for (let i = n; i >= 1; i -= 1) {
      const item = items[i - 1];
      if (!item) continue;

      optimalHighlights[cellKey(i, remW)] = "optimal";
      const currentVal = readMatrixValue(dp, i, remW);
      const aboveVal = readMatrixValue(dp, i - 1, remW);
      comparisons += 1;

      if (currentVal !== aboveVal && remW >= item.weight) {
        selectedReversed.push(item.name);
        totalWeight += item.weight;
        const nextW = remW - item.weight;

        steps.push({
          activeLine: 11,
          narration: `Backtracking em dp[${i}][${remW}] (${currentVal}) != dp[${i - 1}][${remW}] (${aboveVal}): selecionamos "${item.name}" e reduzimos wRestante de ${remW} para ${nextW}.`,
          variables: {
            i,
            itemEscolhido: item.name,
            wAntes: remW,
            wRestante: nextW,
            pesoAcumulado: totalWeight,
          },
          metrics: {
            comparisons,
            writes,
            totalOperations: comparisons + writes,
          },
          visual: {
            kind: "dp-table",
            title,
            rowHeaders,
            colHeaders,
            cells: buildMatrixCells(dp, {
              ...optimalHighlights,
              [cellKey(i - 1, remW)]: "dependency",
              [cellKey(i - 1, nextW)]: "dependency",
            }),
            summaryBadge: `Incluído: ${item.name}`,
          },
        });

        remW = nextW;
      } else {
        steps.push({
          activeLine: 10,
          narration: `Backtracking em dp[${i}][${remW}] (${currentVal}) == dp[${i - 1}][${remW}] (${aboveVal}): item "${item.name}" não foi necessário; mantemos wRestante = ${remW}.`,
          variables: {
            i,
            itemIgnorado: item.name,
            wRestante: remW,
            pesoAcumulado: totalWeight,
          },
          metrics: {
            comparisons,
            writes,
            totalOperations: comparisons + writes,
          },
          visual: {
            kind: "dp-table",
            title,
            rowHeaders,
            colHeaders,
            cells: buildMatrixCells(dp, {
              ...optimalHighlights,
              [cellKey(i - 1, remW)]: "dependency",
            }),
            summaryBadge: `Ignorado: ${item.name}`,
          },
        });
      }
    }

    optimalHighlights[cellKey(0, remW)] = "optimal";
    const selectedItems = [...selectedReversed].reverse();
    const maxValue = readMatrixValue(dp, n, capacity);

    steps.push({
      activeLine: 12,
      narration:
        selectedItems.length > 0
          ? `Reconstrução ótima concluída: valor máximo ${maxValue} usando peso ${totalWeight}/${capacity} com [${selectedItems.join(", ")}].`
          : `Reconstrução ótima concluída: valor máximo ${maxValue} (nenhum item selecionado para capacidade ${capacity}).`,
      variables: {
        valorMaximo: maxValue,
        pesoTotal: totalWeight,
        capacidadeW: capacity,
        qtdSelecionados: selectedItems.length,
      },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildMatrixCells(dp, optimalHighlights),
        summaryBadge: `Ótimo = ${maxValue} (peso ${totalWeight}/${capacity})`,
      },
    });

    return {
      steps,
      outcome: {
        kind: "dp-knapsack-result",
        maxValue,
        totalWeight,
        selectedItems,
      },
    };
  },
};

exports.knapsack01Module = knapsack01Module;
};
defs["lib/algorithms/dp/lcs"]=function(exports,req){








const PATTERN_A = "ABCBDA";
const PATTERN_B = "BDCABA";

function cellKey(r        , c        )         {
  return `${r}:${c}`;
}

function readCell(
  matrix                                         ,
  r        ,
  c
)         {
  const val = matrix[r]?.[c];
  return typeof val === "number" ? val : 0;
}

function writeCell(
  matrix                     ,
  r        ,
  c        ,
  val
)       {
  const row = matrix[r];
  if (row && c >= 0 && c < row.length) {
    row[c] = val;
  }
}

function buildLcsCells(
  matrix                                         ,
  highlights
)                                 {
  return matrix.map((row, rIdx) =>
    row.map((val, cIdx) => {
      const override = highlights[cellKey(rIdx, cIdx)];
      if (override !== undefined) {
        return {
          value: val === null ? "—" : val,
          state: override,
        };
      }
      if (val === null) {
        return { value: "—", state: "empty" };
      }
      return { value: val, state: "computed" };
    })
  );
}

function deterministicString(pattern        , length        )         {
  const safeLen = Math.max(0, Math.trunc(length));
  return Array.from(
    { length: safeLen },
    (_, idx) => pattern[idx % pattern.length] ?? "A"
  ).join("");
}

const lcsModule                  = {
  slug: "lcs",
  name: "Maior Subsequência Comum (LCS)",
  category: "dp",
  inputKind: "dp-lcs",
  summary:
    "Encontra a maior subsequência presente simultaneamente em duas sequências A e B (sem exigir contiguidade) via tabela (m + 1) × (n + 1) e reconstrução reversa.",
  invariant:
    "Ao concluir a célula (i, j), dp[i][j] registra o comprimento exato da maior subsequência comum entre os prefixos A[0..i-1] e B[0..j-1].",
  complexity: {
    best: "O(m · n)",
    average: "O(m · n)",
    worst: "O(m · n)",
    space: "O(m · n)",
  },
  pseudocode: [
    "função LCS(A[1..m], B[1..n]):",
    "  inicializar bordas dp[i][0] ← 0 e dp[0][j] ← 0",
    "  para i de 1 até m faça:",
    "    para j de 1 até n faça:",
    "      se A[i] == B[j] então:",
    "        dp[i][j] ← dp[i - 1][j - 1] + 1",
    "      senão:",
    "        dp[i][j] ← máx(dp[i - 1][j], dp[i][j - 1])",
    "  i ← m; j ← n; subseq ← \"\"",
    "  enquanto i > 0 e j > 0 faça:",
    "    se A[i] == B[j]: anexar A[i], i--, j--; senão avançar para maior vizinho",
    "  retorne (dp[m][n], reverter(subseq))",
  ],
  presets: [
    {
      id: "classico-clrs",
      label: "Clássico (ABCBDAB × BDCABA)",
      description:
        "Exemplo canônico de programação dinâmica produzindo LCS \"BCBA\" de tamanho 4.",
      input: { kind: "dp-lcs", textA: "ABCBDAB", textB: "BDCABA" },
    },
    {
      id: "alinhamento-dna",
      label: "Alinhamento de DNA",
      description:
        "Comparação de fitas genéticas destacando nucleotídeos conservados na evolução.",
      input: { kind: "dp-lcs", textA: "GTCGTTCG", textB: "TGCCGTTG" },
    },
    {
      id: "sem-comum",
      label: "Strings disjuntas",
      description:
        "Sequências sem nenhum caractere em comum (ABCD × XYZ) retornando tamanho 0.",
      input: { kind: "dp-lcs", textA: "ABCD", textB: "XYZ" },
    },
    {
      id: "caso-vazio",
      label: "Sequência vazia",
      description:
        "Caso limite onde uma das strings é vazia, encerrando direto nas bordas zero.",
      input: { kind: "dp-lcs", textA: "", textB: "ALGO" },
    },
  ],
  benchmarkSizes: [2, 4, 6, 8, 10, 12],
  createBenchmarkInput(size        )                 {
    const cleanSize = Math.max(1, Math.trunc(size));
    return {
      kind: "dp-lcs",
      textA: deterministicString(PATTERN_A, cleanSize),
      textB: deterministicString(PATTERN_B, cleanSize),
    };
  },
  run(input                ) {
    if (input.kind !== "dp-lcs") {
      throw new Error(
        `Entrada inválida para LCS: esperado "dp-lcs", recebido "${input.kind}".`
      );
    }

    const textA = input.textA;
    const textB = input.textB;
    const m = textA.length;
    const n = textB.length;

    const rowHeaders           = [
      "0: ∅",
      ...Array.from({ length: m }, (_, idx) => `${idx + 1}: ${textA[idx] ?? ""}`),
    ];
    const colHeaders           = [
      "0: ∅",
      ...Array.from({ length: n }, (_, idx) => `${idx + 1}: ${textB[idx] ?? ""}`),
    ];
    const title = `Matriz LCS ("${textA || "∅"}" × "${textB || "∅"}")`;

    const dp                      = Array.from({ length: m + 1 }, () =>
      Array.from({ length: n + 1 }, () => null)
    );

    const steps                  = [];
    let comparisons = 0;
    let writes = 0;

    const borderHighlights                              = {};
    for (let i = 0; i <= m; i += 1) {
      writeCell(dp, i, 0, 0);
      borderHighlights[cellKey(i, 0)] = "computing";
      writes += 1;
    }
    for (let j = 1; j <= n; j += 1) {
      writeCell(dp, 0, j, 0);
      borderHighlights[cellKey(0, j)] = "computing";
      writes += 1;
    }

    steps.push({
      activeLine: 2,
      narration: `Inicializamos a linha 0 e a coluna 0 com zeros (prefixos vazios nunca possuem caracteres em comum).`,
      variables: { m, n, bordasInicializadas: m + n + 1 },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildLcsCells(dp, borderHighlights),
        summaryBadge: "Casos base ∅ = 0",
      },
    });

    for (let i = 1; i <= m; i += 1) {
      const charA = textA[i - 1] ?? "";
      for (let j = 1; j <= n; j += 1) {
        const charB = textB[j - 1] ?? "";
        comparisons += 1;

        if (charA === charB) {
          const diag = readCell(dp, i - 1, j - 1);
          const nextVal = diag + 1;
          writeCell(dp, i, j, nextVal);
          writes += 1;

          steps.push({
            activeLine: 6,
            narration: `Coincidência A[${i}] == B[${j}] == '${charA}': somamos 1 à diagonal dp[${i - 1}][${j - 1}] (${diag}) → dp[${i}][${j}] = ${nextVal}.`,
            variables: {
              i,
              j,
              charA,
              charB,
              diagonal: diag,
              "dp[i][j]": nextVal,
            },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildLcsCells(dp, {
                [cellKey(i - 1, j - 1)]: "dependency",
                [cellKey(i, j)]: "computing",
              }),
              summaryBadge: `Match '${charA}' → ${nextVal}`,
            },
          });
        } else {
          const top = readCell(dp, i - 1, j);
          const left = readCell(dp, i, j - 1);
          comparisons += 1;
          const best = top >= left ? top : left;
          writeCell(dp, i, j, best);
          writes += 1;

          steps.push({
            activeLine: 8,
            narration: `A[${i}] ('${charA}') != B[${j}] ('${charB}'): preservamos máx(topo dp[${i - 1}][${j}]=${top}, esquerda dp[${i}][${j - 1}]=${left}) = ${best}.`,
            variables: {
              i,
              j,
              charA,
              charB,
              topo: top,
              esquerda: left,
              "dp[i][j]": best,
            },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildLcsCells(dp, {
                [cellKey(i - 1, j)]: "dependency",
                [cellKey(i, j - 1)]: "dependency",
                [cellKey(i, j)]: "computing",
              }),
              summaryBadge: `dp[${i}][${j}] = ${best}`,
            },
          });
        }
      }
    }

    const optimalHighlights                              = {};
    const matchedReversed           = [];
    let bi = m;
    let bj = n;

    while (bi > 0 && bj > 0) {
      optimalHighlights[cellKey(bi, bj)] = "optimal";
      const charA = textA[bi - 1] ?? "";
      const charB = textB[bj - 1] ?? "";
      comparisons += 1;

      if (charA === charB) {
        matchedReversed.push(charA);
        steps.push({
          activeLine: 11,
          narration: `Backtracking em (${bi}, ${bj}): A[${bi}] == B[${bj}] == '${charA}' pertence à LCS; subimos na diagonal para (${bi - 1}, ${bj - 1}).`,
          variables: {
            i: bi,
            j: bj,
            caractereCapturado: charA,
            capturadosAteAqui: matchedReversed.length,
          },
          metrics: {
            comparisons,
            writes,
            totalOperations: comparisons + writes,
          },
          visual: {
            kind: "dp-table",
            title,
            rowHeaders,
            colHeaders,
            cells: buildLcsCells(dp, {
              ...optimalHighlights,
              [cellKey(bi - 1, bj - 1)]: "dependency",
            }),
            summaryBadge: `Capturado '${charA}'`,
          },
        });
        bi -= 1;
        bj -= 1;
      } else {
        const top = readCell(dp, bi - 1, bj);
        const left = readCell(dp, bi, bj - 1);
        comparisons += 1;
        if (top >= left) {
          steps.push({
            activeLine: 11,
            narration: `Backtracking em (${bi}, ${bj}): '${charA}' != '${charB}' e dp[${bi - 1}][${bj}] (${top}) >= dp[${bi}][${bj - 1}] (${left}); subimos para (${bi - 1}, ${bj}).`,
            variables: { i: bi, j: bj, destinoI: bi - 1, destinoJ: bj },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildLcsCells(dp, {
                ...optimalHighlights,
                [cellKey(bi - 1, bj)]: "dependency",
              }),
              summaryBadge: `Subindo (${bi - 1}, ${bj})`,
            },
          });
          bi -= 1;
        } else {
          steps.push({
            activeLine: 11,
            narration: `Backtracking em (${bi}, ${bj}): '${charA}' != '${charB}' e dp[${bi}][${bj - 1}] (${left}) > dp[${bi - 1}][${bj}] (${top}); movemos à esquerda para (${bi}, ${bj - 1}).`,
            variables: { i: bi, j: bj, destinoI: bi, destinoJ: bj - 1 },
            metrics: {
              comparisons,
              writes,
              totalOperations: comparisons + writes,
            },
            visual: {
              kind: "dp-table",
              title,
              rowHeaders,
              colHeaders,
              cells: buildLcsCells(dp, {
                ...optimalHighlights,
                [cellKey(bi, bj - 1)]: "dependency",
              }),
              summaryBadge: `Esquerda (${bi}, ${bj - 1})`,
            },
          });
          bj -= 1;
        }
      }
    }

    optimalHighlights[cellKey(bi, bj)] = "optimal";
    const subsequence = [...matchedReversed].reverse().join("");
    const length = readCell(dp, m, n);

    steps.push({
      activeLine: 12,
      narration:
        length > 0
          ? `Reconstrução ótima concluída: LCS = "${subsequence}" (comprimento ${length}).`
          : `Reconstrução concluída: nenhuma subsequência comum encontrada (comprimento 0).`,
      variables: {
        comprimento: length,
        subsequencia: subsequence || "∅",
      },
      metrics: {
        comparisons,
        writes,
        totalOperations: comparisons + writes,
      },
      visual: {
        kind: "dp-table",
        title,
        rowHeaders,
        colHeaders,
        cells: buildLcsCells(dp, optimalHighlights),
        summaryBadge: `LCS = "${subsequence || "∅"}" (${length})`,
      },
    });

    return {
      steps,
      outcome: {
        kind: "dp-lcs-result",
        length,
        subsequence,
      },
    };
  },
};

exports.lcsModule = lcsModule;
};
defs["lib/runner"]=function(exports,req){









const MAX_TRACE_STEPS = 2500;





function cloneAlgorithmInput(input                )                 {
  switch (input.kind) {
    case "sorting":
      return { kind: "sorting", values: [...input.values] };
    case "searching":
      return {
        kind: "searching",
        values: [...input.values],
        target: input.target,
      };
    case "graph":
      return {
        kind: "graph",
        nodes: input.nodes.map((n) => ({ ...n })),
        edges: input.edges.map((e) => ({ ...e })),
        directed: input.directed,
        weighted: input.weighted,
        startNode: input.startNode,
        targetNode: input.targetNode,
      };
    case "dp-fib":
      return { kind: "dp-fib", n: input.n };
    case "dp-knapsack":
      return {
        kind: "dp-knapsack",
        capacity: input.capacity,
        items: input.items.map((item) => ({ ...item })),
      };
    case "dp-lcs":
      return { kind: "dp-lcs", textA: input.textA, textB: input.textB };
    default: {
      const _exhaustive        = input;
      return _exhaustive;
    }
  }
}

function clampActiveLine(line        , totalLines        )         {
  if (!Number.isFinite(line) || totalLines <= 0) {
    return 1;
  }
  const rounded = Math.trunc(line);
  if (rounded < 1) return 1;
  if (rounded > totalLines) return totalLines;
  return rounded;
}

function runAlgorithmSafely(
  mod                 ,
  rawInput
)                {
  try {
    if (rawInput.kind !== mod.inputKind) {
      return {
        ok: false,
        error: `Entrada incompatível para ${mod.name}: esperado "${mod.inputKind}", recebido "${rawInput.kind}".`,
      };
    }

    const cloned = cloneAlgorithmInput(rawInput);
    const output = mod.run(cloned);

    if (output.steps.length === 0) {
      return {
        ok: false,
        error: `O módulo "${mod.name}" não gerou passos de execução.`,
      };
    }

    const totalLines = mod.pseudocode.length;
    const normalizedSteps                  = output.steps.map((step) => ({
      ...step,
      activeLine: clampActiveLine(step.activeLine, totalLines),
    }));

    const lastStep = normalizedSteps[normalizedSteps.length - 1];
    const totalOperations = lastStep ? lastStep.metrics.totalOperations : 0;

    if (normalizedSteps.length > MAX_TRACE_STEPS && lastStep) {
      const capped = [
        ...normalizedSteps.slice(0, MAX_TRACE_STEPS - 1),
        lastStep,
      ];
      return {
        ok: true,
        trace: {
          steps: capped,
          outcome: output.outcome,
          totalOperations,
          truncated: true,
        },
      };
    }

    return {
      ok: true,
      trace: {
        steps: normalizedSteps,
        outcome: output.outcome,
        totalOperations,
        truncated: false,
      },
    };
  } catch (err         ) {
    const detail =
      err instanceof Error ? err.message : "Falha inesperada no módulo.";
    return {
      ok: false,
      error: `Módulo "${mod.name}" isolado após erro: ${detail}`,
    };
  }
}

function computeBenchmarkSeries(
  modules
)                             {
  const series                    = [];

  for (const mod of modules) {
    const points                         = [];
    for (const size of mod.benchmarkSizes) {
      try {
        const input = mod.createBenchmarkInput(size);
        const result = runAlgorithmSafely(mod, input);
        if (result.ok) {
          const finalStep =
            result.trace.steps[result.trace.steps.length - 1];
          points.push({
            size,
            operations: result.trace.totalOperations,
            comparisons: finalStep ? finalStep.metrics.comparisons : 0,
            writes: finalStep ? finalStep.metrics.writes : 0,
          });
        }
      } catch {
        // Isolate faulty benchmark point without crashing peer modules
      }
    }

    if (points.length > 0) {
      series.push({
        slug: mod.slug,
        name: mod.name,
        complexityWorst: mod.complexity.worst,
        points,
      });
    }
  }

  return series;
}

exports.MAX_TRACE_STEPS = MAX_TRACE_STEPS;
exports.cloneAlgorithmInput = cloneAlgorithmInput;
exports.runAlgorithmSafely = runAlgorithmSafely;
exports.computeBenchmarkSeries = computeBenchmarkSeries;
};
defs["lib/inputParser"]=function(exports,req){


const MAX_ARRAY_ITEMS = 36;
const MIN_NUMBER_VALUE = -999;
const MAX_NUMBER_VALUE = 999;
const MAX_FIB_N = 30;
const MAX_KNAPSACK_CAPACITY = 24;
const MAX_KNAPSACK_ITEMS = 8;
const MAX_LCS_LENGTH = 14;





function adjustmentWarning(raw        , value        )                     {
  const parsed = Number(raw);
  if (!raw.includes(".") && Number.isInteger(parsed) && parsed === value) {
    return undefined;
  }
  return `${raw} → ${value}`;
}

function joinWarnings(...warnings                                 )                     {
  const notes = warnings.filter((warning)                    => Boolean(warning));
  return notes.length > 0 ? notes.join(" ") : undefined;
}

function parseNumberList(raw        )                                 {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { ok: true, value: [] };
  }

  const tokens = trimmed.split(/[\s,;]+/).filter((t) => t.length > 0);
  const parsed           = [];
  const adjusted           = [];

  for (const token of tokens) {
    if (!/^[+-]?\d+(\.\d+)?$/.test(token)) {
      return {
        ok: false,
        error: `Valor inválido "${token}". Digite apenas números separados por vírgula ou espaço (ex.: 14, -3, 8, 0, 5).`,
      };
    }
    const num = Number(token);
    if (!Number.isFinite(num)) {
      return {
        ok: false,
        error: `Número fora do intervalo suportado: "${token}".`,
      };
    }
    const clamped = Math.max(
      MIN_NUMBER_VALUE,
      Math.min(MAX_NUMBER_VALUE, Math.round(num))
    );
    parsed.push(clamped);
    const adjustment = adjustmentWarning(token, clamped);
    if (adjustment) adjusted.push(adjustment);
  }

  const adjustmentNotice =
    adjusted.length > 0
      ? `Valores ajustados para inteiros entre ${MIN_NUMBER_VALUE} e ${MAX_NUMBER_VALUE}: ${adjusted.join(", ")}.`
      : undefined;

  if (parsed.length > MAX_ARRAY_ITEMS) {
    return {
      ok: true,
      value: parsed.slice(0, MAX_ARRAY_ITEMS),
      warning: joinWarnings(
        adjustmentNotice,
        `Entrada limitada aos primeiros ${MAX_ARRAY_ITEMS} itens para manter a animação fluida.`
      ),
    };
  }

  return { ok: true, value: parsed, warning: adjustmentNotice };
}

function parseTargetNumber(raw        )                      {
  const trimmed = raw.trim();
  if (trimmed === "" || !/^[+-]?\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `Informe um número alvo inteiro entre ${MIN_NUMBER_VALUE} e ${MAX_NUMBER_VALUE} (ex.: 23 ou -5).`,
    };
  }
  const num = Number(trimmed);
  if (
    !Number.isFinite(num) ||
    !Number.isInteger(num) ||
    num < MIN_NUMBER_VALUE ||
    num > MAX_NUMBER_VALUE
  ) {
    return {
      ok: false,
      error: `Número alvo fora do intervalo suportado (${MIN_NUMBER_VALUE} a ${MAX_NUMBER_VALUE}).`,
    };
  }
  return {
    ok: true,
    value: num === 0 ? 0 : num,
  };
}

function parseSortingInput(rawList        )                              {
  const res = parseNumberList(rawList);
  if (!res.ok) return res;
  return {
    ok: true,
    value: { kind: "sorting", values: res.value },
    warning: res.warning,
  };
}

function parseSearchingInput(
  rawList        ,
  rawTarget
)                              {
  const listRes = parseNumberList(rawList);
  if (!listRes.ok) return listRes;
  const targetRes = parseTargetNumber(rawTarget);
  if (!targetRes.ok) return targetRes;
  return {
    ok: true,
    value: {
      kind: "searching",
      values: listRes.value,
      target: targetRes.value,
    },
    warning: listRes.warning,
  };
}

function parseFibInput(rawN        )                              {
  const trimmed = rawN.trim();
  if (trimmed === "" || !/^[+-]?\d+$/.test(trimmed)) {
    return {
      ok: false,
      error: `Informe um inteiro entre 0 e ${MAX_FIB_N} para calcular F(n).`,
    };
  }
  const num = Number(trimmed);
  if (num < 0) {
    return {
      ok: false,
      error: "Fibonacci não aceita índice negativo. Use um inteiro >= 0.",
    };
  }
  if (num > MAX_FIB_N) {
    return {
      ok: true,
      value: { kind: "dp-fib", n: MAX_FIB_N },
      warning: `Valor ajustado para n = ${MAX_FIB_N} para preservar a visualização passo a passo.`,
    };
  }
  return { ok: true, value: { kind: "dp-fib", n: num } };
}

function parseKnapsackInput(
  rawCapacity        ,
  rawItems
)                              {
  const capTrimmed = rawCapacity.trim();
  if (capTrimmed === "" || !/^[+-]?\d+$/.test(capTrimmed)) {
    return {
      ok: false,
      error: `Capacidade inválida. Digite um inteiro entre 0 e ${MAX_KNAPSACK_CAPACITY}.`,
    };
  }
  const rawCap = Number(capTrimmed);
  if (rawCap < 0) {
    return { ok: false, error: "A capacidade da mochila não pode ser negativa." };
  }
  let warning                    ;
  const capacity = Math.min(MAX_KNAPSACK_CAPACITY, rawCap);
  if (rawCap > MAX_KNAPSACK_CAPACITY) {
    warning = `Capacidade limitada a ${MAX_KNAPSACK_CAPACITY} para manter a matriz legível.`;
  }

  const trimmedItems = rawItems.trim();
  if (trimmedItems === "") {
    return {
      ok: true,
      value: { kind: "dp-knapsack", capacity, items: [] },
      warning,
    };
  }

  // Format: Nome:peso:valor separated by commas or newlines, e.g. "Câmera:3:12, Livro:2:7"
  const entries = trimmedItems
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const items                 = [];
  for (const entry of entries) {
    const parts = entry.split(":").map((p) => p.trim());
    if (parts.length !== 3) {
      return {
        ok: false,
        error: `Item inválido "${entry}". Use o formato Nome:peso:valor (ex.: Câmera:3:12, Livro:2:7).`,
      };
    }
    const [name, wStr, vStr] = parts;
    if (
      !name ||
      !wStr ||
      !vStr ||
      !/^\d+$/.test(wStr) ||
      !/^\d+$/.test(vStr) ||
      Number(wStr) < 1
    ) {
      return {
        ok: false,
        error: `Peso (>= 1) e valor (>= 0) devem ser inteiros válidos em "${entry}" (ex.: Câmera:3:12).`,
      };
    }
    const weight = Math.max(1, Math.min(MAX_KNAPSACK_CAPACITY, Number(wStr)));
    const value = Math.max(0, Math.min(999, Number(vStr)));
    items.push({ name: name.slice(0, 18), weight, value });
  }

  if (items.length > MAX_KNAPSACK_ITEMS) {
    const capNote = `Lista limitada aos primeiros ${MAX_KNAPSACK_ITEMS} itens.`;
    warning = warning ? `${warning} ${capNote}` : capNote;
    return {
      ok: true,
      value: {
        kind: "dp-knapsack",
        capacity,
        items: items.slice(0, MAX_KNAPSACK_ITEMS),
      },
      warning,
    };
  }

  return {
    ok: true,
    value: { kind: "dp-knapsack", capacity, items },
    warning,
  };
}

function parseLcsInput(
  rawA        ,
  rawB
)                              {
  const cleanA = rawA.trim().toUpperCase();
  const cleanB = rawB.trim().toUpperCase();

  let warning                    ;
  const textA = cleanA.slice(0, MAX_LCS_LENGTH);
  const textB = cleanB.slice(0, MAX_LCS_LENGTH);

  if (cleanA.length > MAX_LCS_LENGTH || cleanB.length > MAX_LCS_LENGTH) {
    warning = `Strings truncadas em ${MAX_LCS_LENGTH} caracteres para manter a tabela de programação dinâmica legível.`;
  }

  return {
    ok: true,
    value: { kind: "dp-lcs", textA, textB },
    warning,
  };
}

exports.MAX_ARRAY_ITEMS = MAX_ARRAY_ITEMS;
exports.MIN_NUMBER_VALUE = MIN_NUMBER_VALUE;
exports.MAX_NUMBER_VALUE = MAX_NUMBER_VALUE;
exports.MAX_FIB_N = MAX_FIB_N;
exports.MAX_KNAPSACK_CAPACITY = MAX_KNAPSACK_CAPACITY;
exports.MAX_KNAPSACK_ITEMS = MAX_KNAPSACK_ITEMS;
exports.MAX_LCS_LENGTH = MAX_LCS_LENGTH;
exports.parseNumberList = parseNumberList;
exports.parseTargetNumber = parseTargetNumber;
exports.parseSortingInput = parseSortingInput;
exports.parseSearchingInput = parseSearchingInput;
exports.parseFibInput = parseFibInput;
exports.parseKnapsackInput = parseKnapsackInput;
exports.parseLcsInput = parseLcsInput;
};
defs["lib/aiTutorEngine"]=function(exports,req){

const { CATEGORY_LABELS } = req("lib/types");







































function formatVars(vars                                          )         {
  const entries = Object.entries(vars).slice(0, 6);
  if (entries.length === 0) return "nenhuma variável auxiliar ativa";
  return entries
    .map(([k, v]) => `${k} = ${v === null ? "∞" : String(v)}`)
    .join(", ");
}

function synthesizeInputFromPrompt(
  mod                 ,
  prompt
)                                                             {
  const q = prompt.toLowerCase();

  switch (mod.inputKind) {
    case "sorting": {
      if (q.includes("invert") || q.includes("pior") || q.includes("decres")) {
        const values = q.includes("negativ")
          ? [24, 15, 8, 0, -4, -11, -19, -27]
          : [64, 52, 41, 33, 25, 18, 9, 3];
        return {
          label: "Caso adversário decrescente gerado pelo Tutor",
          input: { kind: "sorting", values },
        };
      }
      if (q.includes("repet") || q.includes("duplic") || q.includes("iguai")) {
        return {
          label: "Vetor com muitas duplicatas e negativos",
          input: { kind: "sorting", values: [7, -3, 7, 0, -3, 12, 7, 0, -3] },
        };
      }
      if (q.includes("ordenad") || q.includes("melhor") || q.includes("quase")) {
        return {
          label: "Vetor quase ordenado (teste de saída antecipada)",
          input: { kind: "sorting", values: [-8, -2, 4, 9, 12, 11, 18, 25] },
        };
      }
      if (q.includes("negativ")) {
        return {
          label: "Mistura de negativos, zero e positivos",
          input: { kind: "sorting", values: [-18, 25, -4, 0, 13, -29, 8, -1] },
        };
      }
      return {
        label: "Amostra caótica balanceada",
        input: { kind: "sorting", values: [19, -7, 42, 0, 19, -15, 8, 31, 4] },
      };
    }

    case "searching": {
      if (
        q.includes("sem ") ||
        q.includes("ausente") ||
        q.includes("inexist") ||
        q.includes("não") ||
        q.includes("nao") ||
        q.includes("pior")
      ) {
        return {
          label: "Busca sem resultado (alvo ausente no vetor)",
          input: {
            kind: "searching",
            values: [-14, -5, 2, 8, 15, 23, 37, 49, 64],
            target: 30,
          },
        };
      }
      if (q.includes("negativ")) {
        return {
          label: "Busca de valor negativo em vetor misto",
          input: {
            kind: "searching",
            values: [-32, -19, -11, -4, 0, 7, 18, 29],
            target: -19,
          },
        };
      }
      return {
        label: "Busca no extremo final do vetor",
        input: {
          kind: "searching",
          values: [3, 9, 14, 21, 28, 36, 45, 58, 72],
          target: 72,
        },
      };
    }

    case "graph": {
      if (
        q.includes("sem caminho") ||
        q.includes("desconex") ||
        q.includes("isolad") ||
        q.includes("imposs")
      ) {
        return {
          label: "Grafo desconexo (destino F inalcançável a partir de A)",
          input: {
            kind: "graph",
            directed: false,
            weighted: mod.slug === "dijkstra",
            startNode: "A",
            targetNode: "F",
            nodes: [
              { id: "A", label: "A", x: 16, y: 30 },
              { id: "B", label: "B", x: 38, y: 18 },
              { id: "C", label: "C", x: 38, y: 65 },
              { id: "D", label: "D", x: 68, y: 25 },
              { id: "E", label: "E", x: 84, y: 68 },
              { id: "F", label: "F", x: 86, y: 24 },
            ],
            edges: [
              { from: "A", to: "B", weight: 2 },
              { from: "A", to: "C", weight: 5 },
              { from: "B", to: "C", weight: 1 },
              { from: "D", to: "E", weight: 3 },
              { from: "E", to: "F", weight: 2 },
            ],
          },
        };
      }
      return {
        label: "Atalho enganoso (menos arestas é mais caro que caminho longo)",
        input: {
          kind: "graph",
          directed: false,
          weighted: mod.slug === "dijkstra",
          startNode: "A",
          targetNode: "E",
          nodes: [
            { id: "A", label: "A", x: 14, y: 50 },
            { id: "B", label: "B", x: 38, y: 22 },
            { id: "C", label: "C", x: 62, y: 22 },
            { id: "D", label: "D", x: 50, y: 78 },
            { id: "E", label: "E", x: 86, y: 50 },
          ],
          edges: [
            { from: "A", to: "D", weight: 9 },
            { from: "D", to: "E", weight: 9 },
            { from: "A", to: "B", weight: 2 },
            { from: "B", to: "C", weight: 2 },
            { from: "C", to: "E", weight: 2 },
            { from: "B", to: "D", weight: 3 },
          ],
        },
      };
    }

    case "dp-fib": {
      const match = prompt.match(/\b(\d{1,2})\b/);
      const parsed = match ? Math.min(28, Math.max(0, Number(match[1]))) : 12;
      return {
        label: `Cálculo tabulado de F(${parsed})`,
        input: { kind: "dp-fib", n: parsed },
      };
    }

    case "dp-knapsack": {
      return {
        label: "Armadilha gulosa (item mais valioso sozinho perde para dupla ótima)",
        input: {
          kind: "dp-knapsack",
          capacity: 10,
          items: [
            { name: "Servidor", weight: 9, value: 16 },
            { name: "SSD", weight: 5, value: 10 },
            { name: "RAM", weight: 5, value: 10 },
            { name: "Cabo", weight: 2, value: 3 },
          ],
        },
      };
    }

    case "dp-lcs": {
      if (q.includes("sem ") || q.includes("vazi") || q.includes("diferent")) {
        return {
          label: "Strings disjuntas (LCS vazia = 0)",
          input: { kind: "dp-lcs", textA: "ABCD", textB: "WXYZ" },
        };
      }
      return {
        label: "Sequência genética com múltiplos alinhamentos",
        input: { kind: "dp-lcs", textA: "GATCBTAG", textB: "ATCBATGA" },
      };
    }

    default: {
      const _exhaustive        = mod.inputKind;
      return _exhaustive;
    }
  }
}

function buildLocalTutorResponse(
  mod                 ,
  payload
)                       {
  const { stepContext, mode, question } = payload;
  const codeLine =
    mod.pseudocode[stepContext.activeLine - 1] ?? mod.pseudocode[0] ?? "";
  const categoryName = CATEGORY_LABELS[mod.category];
  const progressPct =
    stepContext.totalSteps > 1
      ? Math.round(
          (stepContext.stepIndex / (stepContext.totalSteps - 1)) * 100
        )
      : 100;

  if (mode === "generate-input") {
    const generated = synthesizeInputFromPrompt(mod, question);
    return {
      engine: "local-pedagogical",
      answer: `Preparei o cenário **"${generated.label}"** para **${mod.name}**. Clique em *Aplicar entrada gerada* abaixo para carregar o caso diretamente no visualizador e inspecionar o passo a passo.`,
      highlights: [
        `Complexidade no pior caso: ${mod.complexity.worst}`,
        `Invariante monitorada: ${mod.invariant}`,
      ],
      generatedInput: generated,
    };
  }

  if (mode === "quiz") {
    const quizByCategory                                                 = {
      sorting: {
        prompt: `Em ${mod.name}, por que acompanhamos a invariante "${mod.invariant}" a cada passo?`,
        options: [
          "Porque ela garante qual parte do vetor já cumpre a propriedade de ordem antes do término.",
          "Porque elimina a necessidade de qualquer comparação entre elementos.",
          "Porque transforma qualquer algoritmo quadrático em tempo constante O(1).",
        ],
        answerIndex: 0,
        explanation: `${mod.name} opera mantendo "${mod.invariant}". No pior caso custa ${mod.complexity.worst} em tempo e ${mod.complexity.space} em espaço auxiliar.`,
      },
      searching: {
        prompt: `Qual fator define quantas posições ${mod.name} descarta a cada comparação?`,
        options: [
          "O tamanho da memória RAM física da máquina.",
          `A pré-condição estrutural do vetor e a estratégia de avanço (${mod.complexity.worst} no pior caso).`,
          "A cor das células renderizadas na interface.",
        ],
        answerIndex: 1,
        explanation: `Em ${mod.name}, cada verificação na linha "${codeLine.trim()}" usa a estrutura do espaço de busca, resultando em custo ${mod.complexity.worst} no pior caso.`,
      },
      graphs: {
        prompt: `No passo ${stepContext.stepIndex + 1} de ${mod.name}, qual é o papel da fronteira de exploração?`,
        options: [
          "Apagar vértices já visitados para repetir ciclos infinitos.",
          "Ordenar os rótulos alfabeticamente ignorando as arestas.",
          "Controlar a ordem exata em que os próximos vértices alcançáveis serão expandidos.",
        ],
        answerIndex: 2,
        explanation: `A estrutura de fronteira diferencia BFS (fila em camadas), DFS (pilha em profundidade) e Dijkstra (menor distância acumulada), mantendo custo ${mod.complexity.worst}.`,
      },
      dp: {
        prompt: `Por que ${mod.name} preenche uma tabela em vez de recalcular chamadas recursivas puras?`,
        options: [
          "Para reaproveitar subproblemas sobrepostos em O(1) após calculá-los uma única vez.",
          "Porque tabelas consomem zero bytes de memória em qualquer entrada.",
          "Para sortear resultados aproximados sem verificar casos-base.",
        ],
        answerIndex: 0,
        explanation: `A programação dinâmica evita recomputação exponencial memorizando subproblemas na tabela (tempo ${mod.complexity.worst}, espaço ${mod.complexity.space}).`,
      },
    };

    const quiz = quizByCategory[mod.category];
    return {
      engine: "local-pedagogical",
      answer: `Desafio rápido sobre **${mod.name}** no passo ${stepContext.stepIndex + 1}/${stepContext.totalSteps}:`,
      highlights: [
        `Linha ativa (${stepContext.activeLine}): ${codeLine.trim()}`,
        `Operações acumuladas até aqui: ${stepContext.totalOperations}`,
      ],
      quiz,
    };
  }

  if (mode === "counterfactual") {
    return {
      engine: "local-pedagogical",
      answer:
        `Se dobrássemos o tamanho da entrada em **${mod.name}** (${categoryName}), o custo seguiria a curva **${mod.complexity.worst}** no pior caso (médio: ${mod.complexity.average}, melhor: ${mod.complexity.best}). ` +
        `Agora você está em ${progressPct}% da execução com **${stepContext.totalOperations} operações** (${stepContext.comparisons} comparações e ${stepContext.writes} escritas/atualizações). ` +
        `Compare no gráfico logo abaixo como essa taxa cresce frente aos outros algoritmos de ${categoryName.toLowerCase()}.`,
      highlights: [
        `Espaço auxiliar exigido: ${mod.complexity.space}`,
        `Estado atual das variáveis: ${formatVars(stepContext.variables)}`,
        `Invariante preservada: ${mod.invariant}`,
      ],
    };
  }

  // Default mode: "explain" (contextual to user question + live step)
  const lowerQ = question.trim().toLowerCase();
  let customFocus = "";
  if (lowerQ.length > 0) {
    if (
      lowerQ.includes("complexidade") ||
      lowerQ.includes("custo") ||
      lowerQ.includes("big o") ||
      lowerQ.includes("lento") ||
      lowerQ.includes("rápido") ||
      lowerQ.includes("rapido")
    ) {
      customFocus = ` Sobre sua pergunta de custo: **${mod.name}** tem melhor caso **${mod.complexity.best}**, caso médio **${mod.complexity.average}** e pior caso **${mod.complexity.worst}**, usando **${mod.complexity.space}** de memória auxiliar.`;
    } else if (
      lowerQ.includes("espaço") ||
      lowerQ.includes("espaco") ||
      lowerQ.includes("memória") ||
      lowerQ.includes("memoria")
    ) {
      customFocus = ` Quanto à memória: **${mod.name}** opera com complexidade espacial **${mod.complexity.space}**${mod.complexity.stable !== undefined ? ` e é ${mod.complexity.stable ? "estável (preserva ordem relativa de chaves iguais)" : "não-estável"}` : ""}.`;
    } else if (lowerQ.includes("invariante") || lowerQ.includes("prova") || lowerQ.includes("correto")) {
      customFocus = ` A corretude se apoia na invariante: *"${mod.invariant}"*.`;
    } else {
      customFocus = ` O motor pedagógico local não responde perguntas livres como "${question.trim()}"; ele explica o passo atual. Para uma resposta específica, pergunte sobre complexidade, memória ou invariante, ou use os botões acima.`;
    }
  }

  return {
    engine: "local-pedagogical",
    answer:
      `No **passo ${stepContext.stepIndex + 1} de ${stepContext.totalSteps}** (${progressPct}%), **${mod.name}** executa a linha ${stepContext.activeLine} (\`${codeLine.trim()}\`): ${stepContext.narration}` +
      customFocus,
    highlights: [
      `Variáveis no passo: ${formatVars(stepContext.variables)}`,
      `Placar parcial: ${stepContext.comparisons} comparações · ${stepContext.writes} escritas · ${stepContext.totalOperations} ops totais`,
      `Invariante: ${mod.invariant}`,
    ],
  };
}


exports.buildLocalTutorResponse = buildLocalTutorResponse;
};
defs["lib/types"]=function(exports,req){


const CATEGORY_LABELS                                              = {
  sorting: "Ordenação",
  searching: "Busca",
  graphs: "Grafos",
  dp: "Programação Dinâmica",
};













































































































































































































































exports.CATEGORY_LABELS = CATEGORY_LABELS;
};
defs["ajuda"]=function(exports,req){
const R = req('lib/registry'), RUN = req('lib/runner'), P = req('lib/inputParser'), T = req('lib/aiTutorEngine');
const curtos = { 'jump-search': 'Busca por Saltos', 'fibonacci-dp': 'Fibonacci com tabela', 'knapsack-01': 'Mochila 0/1', lcs: 'Maior Subsequência Comum', bfs: 'Busca em Largura', dfs: 'Busca em Profundidade', dijkstra: 'Dijkstra' };
const trilhas = [
  { id: 'sorting', nome: 'Ordenação', pergunta: 'Como colocar em ordem?', cor: '#FFCB52', href: 'Trilha.dc.html', intro: 'Três jeitos de colocar um vetor em ordem. Você começa pelo mais simples e descobre por que os outros dois foram inventados.', antes: ['O que é um vetor e como ler A[i]', 'Como funciona um laço "para"', 'Recursão, só para Merge Sort e Quick Sort'] },
  { id: 'searching', nome: 'Busca', pergunta: 'Como encontrar rápido?', cor: '#8CCBFF', href: 'Trilha-searching.dc.html', intro: 'Três jeitos de achar um valor. A diferença está em quanto do vetor você consegue descartar a cada olhada.', antes: ['O que é um vetor e o que é um índice', 'Como funciona um laço "enquanto"', 'O que significa um vetor estar ordenado'] },
  { id: 'graphs', nome: 'Grafos', pergunta: 'Qual é o caminho?', cor: '#86DDB0', href: 'Trilha-graphs.dc.html', intro: 'Três jeitos de explorar uma rede de pontos e ligações. Cada um usa uma estrutura diferente para decidir quem visitar agora.', antes: ['O que são vértices e arestas', 'Como funcionam fila e pilha', 'O que é uma fila de prioridade, só para Dijkstra'] },
  { id: 'dp', nome: 'Programação Dinâmica', pergunta: 'Como não repetir conta?', cor: '#FFB0CE', href: 'Trilha-dp.dc.html', intro: 'Três problemas resolvidos com uma tabela. Cada célula guarda uma resposta pequena que as próximas células reaproveitam.', antes: ['Como ler uma matriz com linha e coluna', 'O que é um caso base', 'Recursão ajuda, mas não é obrigatória'] },
  { id: 'gulosos', nome: 'Gulosos', pergunta: 'Qual é a melhor escolha agora?', cor: '#FF9F73', href: 'Trilha-gulosos.dc.html', intro: 'A cada passo, o algoritmo pega a opção que parece melhor e não volta atrás. Você descobre quando isso dá certo e quando falha.', antes: ['Como ordenar uma lista', 'Como funciona um laço "para"', 'Conjuntos disjuntos, só para Kruskal'] },
  { id: 'arvores', nome: 'Árvores e caminhos mínimos', pergunta: 'Como ligar tudo gastando pouco?', cor: '#C3E368', href: 'Trilha-arvores.dc.html', intro: 'Dois jeitos de ligar todos os vértices com o menor custo e dois jeitos de achar caminhos mínimos que o Dijkstra não resolve.', antes: ['O que é um grafo com pesos', 'O que é uma árvore', 'Como ler uma matriz, só para Floyd-Warshall'] },
  { id: 'ordem', nome: 'Ordem e cores', pergunta: 'Quem vem antes e quem não pode ficar junto?', cor: '#C9B6FF', href: 'Trilha-ordem.dc.html', intro: 'Coloque tarefas em uma ordem que respeita as dependências e separe vértices vizinhos em cores diferentes.', antes: ['O que é um grafo dirigido', 'Como funcionam fila e pilha', 'O que é o grau de um vértice'] },
  { id: 'fluxo', nome: 'Fluxo e emparelhamento', pergunta: 'Quanto passa e quem combina com quem?', cor: '#6FDDE0', href: 'Trilha-fluxo.dc.html', intro: 'Descubra quanto uma rede consegue transportar e monte pares sem repetir ninguém.', antes: ['O que é um grafo dirigido com pesos', 'Busca em Largura', 'Como ler uma matriz, só para o método húngaro'] },
  { id: 'estrutura', nome: 'Estrutura', pergunta: 'Como este grafo está ligado?', cor: '#E3CDA9', href: 'Trilha-estrutura.dc.html', intro: 'Olhe para a forma do grafo: pedaços separados, ligações frágeis, passeios completos e desenhos sem cruzamento.', antes: ['O que são vértices e arestas', 'Busca em Profundidade', 'O que é o grau de um vértice'] }
];
/* Módulos previstos: só texto de catálogo, sem execução. [slug, nome, trilhas, texto, pior caso, disciplinas] */
const G = ['grafos'], F = ['fpaa'], FG = ['fpaa', 'grafos'];
const previstos = [
  ['maxmin', 'MaxMin', ['searching'], 'Acha o maior e o menor do vetor e compara quatro jeitos de fazer isso.', 'O(n)', F],
  ['troco-minimo', 'Troco mínimo', ['dp'], 'Usa uma tabela para dar o troco com o menor número de moedas.', 'O(m · V)', F],
  ['selecao-atividades', 'Seleção de Atividades', ['gulosos'], 'Escolhe o maior número de atividades que não se sobrepõem.', 'O(n log n)', F],
  ['mochila-fracionaria', 'Mochila Fracionária', ['gulosos'], 'Pega primeiro o item com maior valor por quilo e corta o último.', 'O(n log n)', F],
  ['troco-guloso', 'Troco guloso', ['gulosos'], 'Usa sempre a maior moeda que cabe. Com algumas moedas, isso falha.', 'O(m)', F],
  ['prim', 'Prim', ['arvores'], 'Faz a árvore crescer a partir de um vértice, sempre pela aresta mais barata.', 'O(E log V)', G],
  ['kruskal', 'Kruskal', ['arvores', 'gulosos'], 'Percorre as arestas da mais barata para a mais cara e pula as que fecham ciclo.', 'O(E log E)', FG],
  ['bellman-ford', 'Bellman-Ford', ['arvores'], 'Relaxa todas as arestas várias vezes. Aceita pesos negativos e acusa ciclo negativo.', 'O(V · E)', G],
  ['floyd-warshall', 'Floyd-Warshall', ['arvores'], 'Calcula em uma tabela a menor distância entre todos os pares de vértices.', 'O(V³)', G],
  ['ordenacao-topologica', 'Ordenação Topológica', ['ordem'], 'Ordena tarefas com dependências. Mostra Kahn e busca em profundidade lado a lado.', 'O(V + E)', G],
  ['coloracao-gulosa', 'Coloração gulosa', ['ordem'], 'Dá a cada vértice a primeira cor que nenhum vizinho usa.', 'O(V + E)', G],
  ['welsh-powell', 'Welsh-Powell', ['ordem'], 'Colore primeiro os vértices com mais vizinhos.', 'O(V²)', G],
  ['ford-fulkerson', 'Ford-Fulkerson', ['fluxo'], 'Aumenta o fluxo enquanto houver um caminho com folga até o destino.', 'O(E · f)', G],
  ['edmonds-karp', 'Edmonds-Karp', ['fluxo'], 'Usa busca em largura para escolher sempre o caminho aumentante mais curto.', 'O(V · E²)', G],
  ['emparelhamento-bipartido', 'Emparelhamento bipartido', ['fluxo'], 'Forma o maior número de pares e desfaz escolhas com caminhos aumentantes.', 'O(V · E)', G],
  ['metodo-hungaro', 'Método húngaro', ['fluxo'], 'Distribui tarefas pelo menor custo total usando uma matriz.', 'O(n³)', G],
  ['componentes-pontes', 'Componentes, pontes e articulações', ['estrutura'], 'Encontra os pedaços do grafo e o que, se sumir, separa tudo.', 'O(V + E)', G],
  ['euler-hamilton', 'Euler e Hamilton', ['estrutura'], 'Compara passar por todas as arestas com passar por todos os vértices.', '', G],
  ['planaridade', 'Planaridade', ['estrutura'], 'Desenha sem cruzar arestas e confere V − E + F = 2.', '', G],
  ['representacao', 'Matriz e lista de adjacência', ['estrutura'], 'Guarda o mesmo grafo de dois jeitos e compara memória e tempo.', '', G]
].map((x) => ({ slug: x[0], nome: x[1], trilhas: x[2], texto: x[3], custo: x[4], disciplinas: x[5], href: 'AulaEmConstrucao.dc.html', pronto: false }));
const disciplinas = [{ id: 'fpaa', nome: 'Projeto e Análise de Algoritmos' }, { id: 'grafos', nome: 'Algoritmos em Grafos' }];
const serveGrafos = ['bfs', 'dfs', 'dijkstra'];
/* A Arena junta módulos que resolvem o mesmo problema. Mesma entrada não basta. */
const problemas = [
  { id: 'ordenar', nome: 'Ordenar um vetor', slugs: ['bubble-sort', 'merge-sort', 'quick-sort'] },
  { id: 'buscar', nome: 'Achar um valor', slugs: ['linear-search', 'binary-search', 'jump-search'] },
  { id: 'caminho', nome: 'Chegar a um vértice', slugs: ['bfs', 'dfs', 'dijkstra'] },
  { id: 'caminho-minimo', nome: 'Caminho mínimo', slugs: ['dijkstra', 'bellman-ford'] },
  { id: 'arvore-minima', nome: 'Árvore geradora mínima', slugs: ['prim', 'kruskal'] },
  { id: 'coloracao', nome: 'Colorir um grafo', slugs: ['coloracao-gulosa', 'welsh-powell'] },
  { id: 'fluxo-maximo', nome: 'Fluxo máximo', slugs: ['ford-fulkerson', 'edmonds-karp'] },
  { id: 'troco', nome: 'Dar o troco', slugs: ['troco-guloso', 'troco-minimo'] }
];
const textos = {
  'bubble-sort': 'Compara vizinhos e empurra o maior para o fim a cada passagem.',
  'merge-sort': 'Divide o vetor ao meio até sobrar um item e junta tudo em ordem.',
  'quick-sort': 'Escolhe um pivô e separa os menores de um lado, os maiores do outro.',
  'linear-search': 'Olha item por item, da esquerda para a direita. Funciona em qualquer vetor.',
  'binary-search': 'Olha o meio do vetor ordenado e descarta metade a cada passo.',
  'jump-search': 'Pula em blocos até passar perto do alvo e procura só naquele bloco.',
  bfs: 'Visita o grafo camada por camada, com uma fila. Acha o caminho com menos arestas.',
  dfs: 'Vai até o fim de um ramo, com uma pilha, e só então volta.',
  dijkstra: 'Acha o caminho mais barato quando cada aresta tem um peso não negativo.',
  'fibonacci-dp': 'Guarda cada resultado para não calcular a mesma coisa de novo.',
  'knapsack-01': 'Escolhe os itens de maior valor que cabem no peso permitido.',
  lcs: 'Encontra a maior sequência que aparece em dois textos, na mesma ordem.'
};
const ideias = {
  'bubble-sort': ['Imagine uma fila por altura', 'Você compara duas pessoas vizinhas. Se a da esquerda for mais alta, as duas trocam de lugar. No fim da fila, a pessoa mais alta já está na última posição.', 'Repita com quem sobrou. Se ninguém trocar de lugar, a fila está pronta.', [['Passagem', 'Uma ida completa da esquerda até a parte que já está ordenada.'], ['Estável', 'Números iguais mantêm a ordem em que apareceram.']]],
  'merge-sort': ['Junte duas pilhas que já estão em ordem', 'Você tem duas pilhas de provas em ordem alfabética. Olhe a prova de cima de cada pilha, pegue a que vem antes e repita até acabar.', 'Para chegar a pilhas em ordem, o algoritmo divide o vetor ao meio até sobrar um item. Um item sozinho já está em ordem.', [['Dividir para conquistar', 'Quebrar o problema em partes menores, resolver cada uma e juntar as respostas.'], ['Intercalar', 'Juntar duas listas ordenadas em uma lista ordenada.']]],
  'quick-sort': ['Escolha um e separe os outros', 'Pegue uma carta do baralho. Coloque à esquerda as que não são maiores que ela e à direita as maiores. A carta escolhida já está no lugar certo.', 'Agora faça o mesmo com o grupo da esquerda e com o da direita.', [['Pivô', 'O elemento escolhido para separar os outros. Aqui é o elemento central.'], ['Partição', 'A separação entre menores ou iguais ao pivô e maiores que ele.']]],
  'linear-search': ['Teste uma chave por vez', 'Você tem um molho de chaves e uma porta. Sem nenhuma pista, só resta testar a primeira, depois a segunda, até uma servir.', 'Pode ser a primeira. Pode ser a última. E pode ser que nenhuma sirva.', [['Alvo', 'O valor que você quer encontrar.'], ['Pior caso', 'A situação que dá mais trabalho. Aqui, o alvo está no fim ou não existe.']]],
  'binary-search': ['Adivinhe o número', 'Pense em um número de 1 a 100. Se o chute for 50 e a resposta for "maior", metade das opções some de uma vez.', 'Repita o chute no meio do que sobrou. Só funciona porque os números estão em ordem.', [['Pré-condição', 'Algo que precisa ser verdade antes de começar. Aqui, o vetor ordenado.'], ['Janela', 'O trecho do vetor, de esq até dir, onde o alvo ainda pode estar.']]],
  'jump-search': ['Folheie o livro em blocos', 'Para achar a página 47, você não vira folha por folha. Pula várias de uma vez até passar perto.', 'Quando percebe que passou, volta ao início do último bloco e procura uma por uma.', [['Bloco', 'O trecho que o algoritmo pula de uma vez. Tem tamanho √n.'], ['Por que √n?', 'Blocos grandes demais alongam a procura final. Blocos pequenos demais exigem muitos pulos.']]],
  bfs: ['Como uma notícia se espalha', 'Você conta para seus amigos. Depois eles contam para os amigos deles. A notícia chega primeiro a quem está mais perto.', 'O algoritmo visita primeiro quem está a um passo da origem, depois a dois, depois a três.', [['Fila', 'O primeiro que entra é o primeiro que sai.'], ['Camada', 'Todos os vértices que estão à mesma distância da origem.']]],
  dfs: ['Explore um labirinto', 'Siga um corredor até o fim. Se não houver saída, volte até a última bifurcação e tente o próximo caminho.', 'O algoritmo guarda o caminho de volta em uma pilha.', [['Pilha', 'O último que entra é o primeiro que sai.'], ['Retrocesso', 'Voltar ao ponto anterior quando não há mais para onde ir. Em inglês, backtracking.']]],
  dijkstra: ['Encontre a rota mais barata', 'Cada rua tem um custo. Nem sempre o caminho com menos ruas é o mais barato.', 'O algoritmo sempre expande o vértice com menor custo conhecido e confere se, por ele, fica mais barato chegar aos vizinhos.', [['Peso', 'O custo de passar por uma aresta. Aqui, nunca é negativo.'], ['Relaxar', 'Trocar a distância conhecida por outra menor que acabou de aparecer.']]],
  'fibonacci-dp': ['Anote para não refazer a conta', 'Cada número é a soma dos dois anteriores. Sem anotar, você recalcula os mesmos valores muitas vezes.', 'Com uma tabela, cada valor é calculado uma vez e só consultado depois.', [['Subproblema', 'Uma versão menor do mesmo problema.'], ['Tabulação', 'Preencher a tabela do menor caso até o que você quer.']]],
  'knapsack-01': ['O que cabe na mochila?', 'Cada item tem um peso e um valor. Para cada um, só há duas opções: levar inteiro ou deixar.', 'A tabela responde a mesma pergunta para mochilas menores e usa essas respostas na mochila final.', [['0/1', 'Cada item entra zero ou uma vez. Não dá para levar metade.'], ['dp[i][w]', 'O maior valor possível usando os i primeiros itens e peso até w.']]],
  lcs: ['O que duas palavras têm em comum?', 'Risque letras das duas palavras até sobrarem iguais. A maior sobra possível é a resposta.', 'A tabela compara pedaços do começo de cada palavra, do menor para o maior.', [['Subsequência', 'Letras na mesma ordem, mas não precisam estar grudadas.'], ['Prefixo', 'Um pedaço do começo da palavra.']]]
};
const all = () => R.getAllAlgorithms();
const get = (s) => R.getAlgorithmBySlug(s) || all()[0];
const nome = (s) => curtos[s] || get(s).name;
const href = (s) => (s === 'bubble-sort' ? 'Aula.dc.html' : 'Aula-' + s + '.dc.html');
const exec = (slug, input) => {
  const r = RUN.runAlgorithmSafely(get(slug), input);
  return r.ok ? { ok: true, steps: r.trace.steps, outcome: r.trace.outcome } : { ok: false, error: r.error, steps: [] };
};
const resumo = (o) => {
  if (o.kind === 'sorted') return 'Resultado: ' + o.values.join(', ') + '.';
  if (o.kind === 'search-result') return o.found ? 'Resultado: ' + o.value + ' está no índice ' + o.index + '.' : 'Resultado: o alvo não está no vetor.';
  if (o.kind === 'graph-result') return o.reachable ? 'Resultado: ' + o.path.join(' → ') + (o.totalCost !== null ? ', custo ' + o.totalCost : '') + '.' : 'Resultado: não há caminho até o destino.';
  if (o.kind === 'dp-fib-result') return 'Resultado: F(' + o.n + ') = ' + o.value + '.';
  if (o.kind === 'dp-knapsack-result') return 'Resultado: valor ' + o.maxValue + ', peso ' + o.totalWeight + (o.selectedItems.length ? ', com ' + o.selectedItems.join(', ') : '') + '.';
  return 'Resultado: "' + (o.subsequence || '∅') + '", com ' + o.length + ' letras.';
};
const campos = (x) => {
  const ops = x.nodes ? x.nodes.map((n) => n.id) : [];
  if (x.kind === 'sorting') return [{ id: 'lista', rotulo: 'Vetor', valor: x.values.join(', '), w: 300 }];
  if (x.kind === 'searching') return [{ id: 'lista', rotulo: 'Vetor', valor: x.values.join(', '), w: 270 }, { id: 'alvo', rotulo: 'Alvo', valor: String(x.target), w: 70 }];
  if (x.kind === 'dp-fib') return [{ id: 'n', rotulo: 'n, de 0 a 30', valor: String(x.n), w: 110 }];
  if (x.kind === 'dp-knapsack') return [{ id: 'cap', rotulo: 'Capacidade', valor: String(x.capacity), w: 90 }, { id: 'itens', rotulo: 'Itens, nome:peso:valor', valor: x.items.map((i) => i.name + ':' + i.weight + ':' + i.value).join(', '), w: 280 }];
  if (x.kind === 'dp-lcs') return [{ id: 'a', rotulo: 'Texto A', valor: x.textA, w: 150 }, { id: 'b', rotulo: 'Texto B', valor: x.textB, w: 150 }];
  return [{ id: 'origem', rotulo: 'Origem', valor: x.startNode, opcoes: ops, w: 90 }, { id: 'destino', rotulo: 'Destino', valor: x.targetNode, opcoes: ops, w: 90 }];
};
const aplicar = (x, v) => {
  if (x.kind === 'sorting') return P.parseSortingInput(v.lista);
  if (x.kind === 'searching') return P.parseSearchingInput(v.lista, v.alvo);
  if (x.kind === 'dp-fib') return P.parseFibInput(v.n);
  if (x.kind === 'dp-knapsack') return P.parseKnapsackInput(v.cap, v.itens);
  if (x.kind === 'dp-lcs') return P.parseLcsInput(v.a, v.b);
  return { ok: true, value: Object.assign({}, x, { startNode: v.origem, targetNode: v.destino }) };
};
const limpo = (t) => t.replace(/\*\*/g, '').replace(/`/g, '').replace(/\*/g, '').replace('no gráfico logo abaixo', 'na etapa Custo');
const tutor = (slug, modo, pergunta, steps, i) => {
  const s = steps[i];
  const r = T.buildLocalTutorResponse(get(slug), { slug, mode: modo, question: pergunta, stepContext: { stepIndex: i, totalSteps: steps.length, activeLine: s.activeLine, narration: s.narration, comparisons: s.metrics.comparisons, writes: s.metrics.writes, totalOperations: s.metrics.totalOperations, variables: s.variables } });
  return { texto: limpo(r.answer), pontos: r.highlights.map(limpo), gerado: r.generatedInput || null, quiz: r.quiz || null };
};
/* Perguntas de previsão: a resposta certa é a narração do passo seguinte; as outras vêm de passos próximos. */
const perguntas = (steps) => {
  const n = Math.min(5, Math.max(0, steps.length - 3)), out = [];
  for (let q = 0; q < n; q++) {
    const i = 1 + Math.floor(q * (steps.length - 3) / Math.max(1, n));
    const certa = steps[i + 1];
    const pool = steps.map((s, k) => ({ s, k })).filter((o) => o.k !== i && o.k !== i + 1 && o.s.narration !== certa.narration && o.s.narration !== steps[i].narration);
    pool.sort((a, b) => ((a.s.activeLine === certa.activeLine ? 100 : 0) + Math.abs(a.k - i)) - ((b.s.activeLine === certa.activeLine ? 100 : 0) + Math.abs(b.k - i)));
    const erradas = [];
    pool.forEach((o) => { if (erradas.length < 2 && !erradas.includes(o.s.narration)) erradas.push(o.s.narration); });
    if (erradas.length < 2) continue;
    const ops = [...erradas];
    ops.splice((i + q) % 3, 0, certa.narration);
    out.push({ i, visual: steps[i].visual, depois: certa.visual, agora: steps[i].narration, opcoes: ops, certa: ops.indexOf(certa.narration) });
  }
  return out;
};
const duelaveis = () => all().filter((m) => all().filter((o) => o.inputKind === m.inputKind).length > 1);
const prontos = () => all().map((m) => ({ slug: m.slug, nome: nome(m.slug), trilhas: [m.category], texto: textos[m.slug], custo: m.complexity.worst, disciplinas: serveGrafos.includes(m.slug) ? FG : F, href: href(m.slug), pronto: true }));
const catalogo = (trilha, soProntos) => prontos().concat(soProntos ? [] : previstos).filter((m) => !trilha || m.trilhas.includes(trilha));
const duelos = () => problemas.map((p) => Object.assign({}, p, { slugs: p.slugs.filter((s) => all().some((m) => m.slug === s)) })).filter((p) => p.slugs.length > 1);
exports.api = { catalogo, disciplinas, problemas, duelos, all, get, nome, href, exec, resumo, campos, aplicar, tutor, perguntas, duelaveis, trilhas, textos, ideias, cat: (c) => R.getAlgorithmsByCategory(c), bench: (c) => RUN.computeBenchmarkSeries(R.getAlgorithmsByCategory(c)), trilhaDe: (s) => trilhas.find((t) => t.id === get(s).category) };

};
window.LabMotor=req("ajuda").api;
})();
