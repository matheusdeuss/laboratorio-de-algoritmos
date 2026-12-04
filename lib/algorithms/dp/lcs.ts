import type {
  AlgorithmInput,
  AlgorithmModule,
  AlgorithmStep,
  DpCell,
  DpCellState,
} from "../../types";

const PATTERN_A = "ABCBDA";
const PATTERN_B = "BDCABA";

function cellKey(r: number, c: number): string {
  return `${r}:${c}`;
}

function readCell(
  matrix: readonly (readonly (number | null)[])[],
  r: number,
  c: number
): number {
  const val = matrix[r]?.[c];
  return typeof val === "number" ? val : 0;
}

function writeCell(
  matrix: (number | null)[][],
  r: number,
  c: number,
  val: number
): void {
  const row = matrix[r];
  if (row && c >= 0 && c < row.length) {
    row[c] = val;
  }
}

function buildLcsCells(
  matrix: readonly (readonly (number | null)[])[],
  highlights: Readonly<Record<string, DpCellState>>
): readonly (readonly DpCell[])[] {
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

function deterministicString(pattern: string, length: number): string {
  const safeLen = Math.max(0, Math.trunc(length));
  return Array.from(
    { length: safeLen },
    (_, idx) => pattern[idx % pattern.length] ?? "A"
  ).join("");
}

export const lcsModule: AlgorithmModule = {
  slug: "lcs",
  name: "Maior Subsequência Comum (LCS)",
  category: "dp",
  status: "pronto",
  disciplines: ["fpaa"],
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
  createBenchmarkInput(size: number): AlgorithmInput {
    const cleanSize = Math.max(1, Math.trunc(size));
    return {
      kind: "dp-lcs",
      textA: deterministicString(PATTERN_A, cleanSize),
      textB: deterministicString(PATTERN_B, cleanSize),
    };
  },
  run(input: AlgorithmInput) {
    if (input.kind !== "dp-lcs") {
      throw new Error(
        `Entrada inválida para LCS: esperado "dp-lcs", recebido "${input.kind}".`
      );
    }

    const textA = input.textA;
    const textB = input.textB;
    const m = textA.length;
    const n = textB.length;

    const rowHeaders: string[] = [
      "0: ∅",
      ...Array.from({ length: m }, (_, idx) => `${idx + 1}: ${textA[idx] ?? ""}`),
    ];
    const colHeaders: string[] = [
      "0: ∅",
      ...Array.from({ length: n }, (_, idx) => `${idx + 1}: ${textB[idx] ?? ""}`),
    ];
    const title = `Matriz LCS ("${textA || "∅"}" × "${textB || "∅"}")`;

    const dp: (number | null)[][] = Array.from({ length: m + 1 }, () =>
      Array.from({ length: n + 1 }, () => null)
    );

    const steps: AlgorithmStep[] = [];
    let comparisons = 0;
    let writes = 0;

    const borderHighlights: Record<string, DpCellState> = {};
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

    const optimalHighlights: Record<string, DpCellState> = {};
    const matchedReversed: string[] = [];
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
