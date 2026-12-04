export interface LoopExample {
  readonly id: string;
  readonly nome: string;
  readonly codigo: readonly string[];
  readonly alvo: number;
  readonly formula: string;
  readonly classe: string;
  contar(n: number): number;
}

function inteiroPositivo(n: number, maximo = 128): number {
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(maximo, Math.trunc(n)));
}

function log2Floor(n: number): number {
  return Math.floor(Math.log2(n));
}

export const LOOP_EXAMPLES: readonly LoopExample[] = [
  {
    id: "um-laco",
    nome: "Um laço",
    codigo: ["para i de 1 até n", "  soma = soma + i"],
    alvo: 1,
    formula: "n",
    classe: "Θ(n)",
    contar: (n) => inteiroPositivo(n),
  },
  {
    id: "dois-lacos",
    nome: "Dois laços",
    codigo: [
      "para i de 1 até n",
      "  para j de 1 até n",
      "    soma = soma + i * j",
    ],
    alvo: 2,
    formula: "n²",
    classe: "Θ(n²)",
    contar: (n) => inteiroPositivo(n) ** 2,
  },
  {
    id: "triangulo",
    nome: "Triângulo",
    codigo: [
      "para i de 1 até n",
      "  para j de 1 até i",
      "    soma = soma + i * j",
    ],
    alvo: 2,
    formula: "n(n + 1) / 2",
    classe: "Θ(n²)",
    contar: (n) => {
      const valor = inteiroPositivo(n);
      return (valor * (valor + 1)) / 2;
    },
  },
  {
    id: "divide-por-dois",
    nome: "Divide por 2",
    codigo: ["i = n", "enquanto i > 1", "  i = piso(i / 2)"],
    alvo: 2,
    formula: "⌊log₂ n⌋",
    classe: "Θ(log n)",
    contar: (n) => log2Floor(inteiroPositivo(n)),
  },
  {
    id: "laco-com-divisao",
    nome: "Laço com divisão",
    codigo: [
      "para i de 1 até n",
      "  j = n",
      "  enquanto j > 1",
      "    j = piso(j / 2)",
    ],
    alvo: 3,
    formula: "n · ⌊log₂ n⌋",
    classe: "Θ(n log n)",
    contar: (n) => {
      const valor = inteiroPositivo(n);
      return valor * log2Floor(valor);
    },
  },
];

export function executarLaco(exemplo: LoopExample, n: number): number {
  const limite = inteiroPositivo(n);
  switch (exemplo.id) {
    case "um-laco": {
      let total = 0;
      for (let i = 1; i <= limite; i += 1) total += 1;
      return total;
    }
    case "dois-lacos": {
      let total = 0;
      for (let i = 1; i <= limite; i += 1) {
        for (let j = 1; j <= limite; j += 1) total += 1;
      }
      return total;
    }
    case "triangulo": {
      let total = 0;
      for (let i = 1; i <= limite; i += 1) {
        for (let j = 1; j <= i; j += 1) total += 1;
      }
      return total;
    }
    case "divide-por-dois": {
      let total = 0;
      for (let i = limite; i > 1; i = Math.floor(i / 2)) total += 1;
      return total;
    }
    case "laco-com-divisao": {
      let total = 0;
      for (let i = 1; i <= limite; i += 1) {
        for (let j = limite; j > 1; j = Math.floor(j / 2)) total += 1;
      }
      return total;
    }
    default:
      return exemplo.contar(limite);
  }
}

export interface GrowthClass {
  readonly nome: string;
  readonly operacoes: number;
  readonly largura: number;
  readonly tempo: string;
}

const SUPERSCRIPTOS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

export function numeroGrande(valor: number): string {
  if (!Number.isFinite(valor)) return "∞";
  if (valor < 1e7) {
    return Math.round(valor).toLocaleString("pt-BR");
  }
  const expoente = Math.floor(Math.log10(valor));
  const mantissa = (valor / 10 ** expoente).toFixed(1).replace(".", ",");
  const sinal = String(expoente)
    .split("")
    .map((digito) => (digito === "-" ? "⁻" : SUPERSCRIPTOS[Number(digito)]))
    .join("");
  return `${mantissa} × 10${sinal}`;
}

export function tempoEmUmMilhaoPorSegundo(valor: number): string {
  const segundos = valor / 1e6;
  const unidades: readonly (readonly [number, string])[] = [
    [31_557_600, "anos"],
    [86_400, "dias"],
    [3_600, "horas"],
    [60, "minutos"],
    [1, "segundos"],
  ];
  const unidade = unidades.find(([base]) => segundos >= base * 2);
  if (unidade) {
    return `cerca de ${numeroGrande(segundos / unidade[0])} ${unidade[1]}`;
  }
  if (segundos >= 0.001) {
    return `cerca de ${Math.round(segundos * 1000).toLocaleString("pt-BR")} ms`;
  }
  return "menos de 1 ms";
}

export function classesDeCrescimento(m: number): readonly GrowthClass[] {
  const n = inteiroPositivo(m, 64);
  const escala = Math.log10(2 ** 64);
  const valores: readonly (readonly [string, number])[] = [
    ["n", n],
    ["n log₂ n", n * Math.log2(n)],
    ["n²", n ** 2],
    ["2ⁿ", 2 ** n],
  ];
  return valores.map(([nome, operacoes]) => ({
    nome,
    operacoes,
    largura:
      operacoes <= 1 ? 0 : Math.min(100, (Math.log10(operacoes) / escala) * 100),
    tempo: tempoEmUmMilhaoPorSegundo(operacoes),
  }));
}

export type RecurrenceKind = "dividir" | "diminuir";

export interface DivideRecurrence {
  readonly tipo: "dividir";
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly k: number;
}

export interface DecreaseRecurrence {
  readonly tipo: "diminuir";
  readonly a: number;
  readonly c: number;
}

export type RecurrenceInput = DivideRecurrence | DecreaseRecurrence;

export interface RecurrenceSolution {
  readonly passos: readonly string[];
  readonly resposta: string;
  readonly recorrencia: string;
}

function potencia(base: string, expoente: number): string {
  if (expoente === 0) return "1";
  if (expoente === 1) return base;
  const sobrescrito = String(expoente)
    .split("")
    .map((digito) => SUPERSCRIPTOS[Number(digito)])
    .join("");
  return `${base}${sobrescrito}`;
}

function logComExpoente(k: number): string {
  if (k === 0) return "";
  if (k === 1) return "log n";
  return `log${SUPERSCRIPTOS[k] ?? String(k)} n`;
}

function termo(c: number, k: number): string {
  if (c === 0 && k > 0) return logComExpoente(k);
  return `${potencia("n", c)}${k > 0 ? ` ${logComExpoente(k)}` : ""}`;
}

function decimal(valor: number): string {
  return valor
    .toFixed(2)
    .replace(".", ",")
    .replace(/,?0+$/, "");
}

function valido(valor: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

export function resolverRecorrencia(
  entrada: RecurrenceInput
): RecurrenceSolution | null {
  if (entrada.tipo === "dividir") {
    const { a, b, c, k } = entrada;
    if (
      !valido(a, 1, 16) ||
      !valido(b, 2, 8) ||
      !valido(c, 0, 4) ||
      !valido(k, 0, 2)
    ) {
      return null;
    }
    const divisor = b ** c;
    const expoente = Math.log(a) / Math.log(b);
    const inteiro = Math.abs(expoente - Math.round(expoente)) < 1e-9;
    const expoenteArredondado = Math.round(expoente);
    const logaritmo = `log${String(b)
      .split("")
      .map((digito) => "₀₁₂₃₄₅₆₇₈₉"[Number(digito)])
      .join("")} ${a}`;
    const folhas = inteiro
      ? potencia("n", expoenteArredondado)
      : `n^(${logaritmo})`;
    const fora = termo(c, k);
    const caso = a > divisor ? 1 : a === divisor ? 2 : 3;
    const resposta =
      caso === 1
        ? folhas
        : caso === 2
          ? termo(c, k + 1)
          : fora;
    const coeficiente = a === 1 ? "" : `${a} `;
    const recorrencia = `T(n) = ${coeficiente}T(n/${b}) + ${fora}`;
    return {
      recorrencia,
      resposta: `Θ(${resposta})`,
      passos: [
        `Leia os valores: a = ${a} ${
          a === 1 ? "chamada com n/" : "chamadas, cada uma com n/"
        }${b} dos dados, e custo ${fora} fora ${
          a === 1 ? "da chamada." : "das chamadas."
        }`,
        `Calcule ${logaritmo}${
          inteiro
            ? ` = ${expoenteArredondado}`
            : ` ≈ ${decimal(expoente)}`
        }. As folhas da recursão custam ${folhas}.`,
        `Compare o expoente de f(n), que é ${c}, com ${
          inteiro ? expoenteArredondado : decimal(expoente)
        }. Cada nível custa cerca de ${a}/${divisor} do anterior.`,
        caso === 1
          ? "Caso 1: o expoente de f(n) é menor. As folhas dominam."
          : caso === 2
            ? "Caso 2: os expoentes são iguais. Cada nível pesa o mesmo e surge mais um log n."
            : `Caso 3: o expoente de f(n) é maior. A raiz domina, e a regularidade vale porque ${a}/${divisor} < 1.`,
      ],
    };
  }

  const { a, c } = entrada;
  if (!valido(a, 1, 4) || !valido(c, 0, 3)) return null;
  const fora = potencia("n", c);
  const coeficiente = a === 1 ? "" : `${a} `;
  if (a === 1) {
    return {
      recorrencia: `T(n) = T(n − 1) + ${fora}`,
      resposta: `Θ(${potencia("n", c + 1)})`,
      passos: [
        `Leia os valores: uma chamada com n − 1 e custo ${fora} fora dela.`,
        `Expanda: T(n) = T(n − 2) + ${
          c === 0 ? "1 + 1" : `${potencia("(n − 1)", c)} + ${fora}`
        }, e assim até T(0).`,
        `Some os n termos: ${
          c === 0
            ? "1 + 1 + … + 1 = n."
            : `1 + ${potencia("2", c)} + … + ${fora}${
                c === 1
                  ? " = n(n + 1) / 2."
                  : `, que cresce como ${potencia("n", c + 1)}.`
              }`
        }`,
      ],
    };
  }
  return {
    recorrencia: `T(n) = ${coeficiente}T(n − 1) + ${fora}`,
    resposta: `Θ(${a}ⁿ)`,
    passos: [
      `Leia os valores: ${a} chamadas com n − 1 e custo ${fora} fora delas.`,
      `Conte as chamadas por nível: 1, ${a}, ${a * a}, ${a ** 3} e assim por n níveis.`,
      `O último nível tem ${a}ⁿ chamadas e custa mais que todos os outros juntos, até um fator constante.`,
      `O custo ${fora} fora das chamadas cresce devagar demais para mudar a classe.`,
    ],
  };
}