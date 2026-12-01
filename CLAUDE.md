# Laboratório de Algoritmos — Guia de Engenharia

## Stack
- **Next.js 16 (App Router)** + **React 19** + **TypeScript estrito** (`strict: true`, `noUncheckedIndexedAccess: true`).
- Zero banco de dados, zero login, zero dependências desnecessárias.
- Testes automatizados nativos com `node:test` compilados via `tsc -p tsconfig.test.json`.

## Comandos
- `npm ci` — instala dependências exatas do `package-lock.json`
- `npm run dev` — servidor de desenvolvimento
- `npm run lint` — checagem estrita de tipos (`tsc --noEmit`)
- `npm test` — compila e executa toda a suíte em `tests/*.test.ts`
- `npm run build` — build otimizado de produção

## Convenções de Arquitetura
1. **Isolamento de módulos:** Cada algoritmo vive isolado em `lib/algorithms/<categoria>/<slug>.ts` e implementa `AlgorithmModule` (`lib/types.ts`), registrado apenas no barrel da própria categoria (`lib/algorithms/<categoria>/index.ts`).
2. **Imutabilidade:** Nenhum módulo pode mutar o objeto de entrada recebido. Sempre copie vetores/estruturas internamente.
3. **Imports relativos em `lib/` e `app/api/`:** Use imports relativos (`../types`, `../../types`) dentro de `lib/`, `app/api/` e `tests/` para compatibilidade direta com `tsconfig.test.json` sem shims de path alias.
4. **Limites e Segurança:** Valide toda entrada externa nas bordas (`lib/inputParser.ts` e `app/api/ai-tutor/route.ts`). Chaves de API nunca usam `NEXT_PUBLIC_` nem vão ao cliente; o Tutor de IA deve sempre funcionar sem chave externa via motor pedagógico local no servidor.
5. **Pseudocódigo sincronizado:** `step.activeLine` é 1-indexado (`1 <= activeLine <= module.pseudocode.length`).
