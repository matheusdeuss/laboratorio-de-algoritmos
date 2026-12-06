import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SEARCH_SUGGESTIONS,
  normalizarBusca,
  podeAtalhoBusca,
  proximoIndiceSugestao,
} from "../lib/busca";
import { buscarAlgoritmos, obterItensBuscaProntos } from "../lib/buscaCatalogo";
import { getCatalog } from "../lib/catalog";

test("obterItensBuscaProntos exposes only the 27 ready lessons and excludes em-construcao", () => {
  const ready = obterItensBuscaProntos();
  const inProgressSlugs = new Set(
    getCatalog()
      .filter((entry) => entry.status === "em-construcao")
      .map((entry) => entry.slug)
  );
  assert.equal(ready.length, 27);
  assert.equal(inProgressSlugs.size, 5);
  for (const item of ready) {
    assert.equal(inProgressSlugs.has(item.slug), false, item.slug);
    assert.ok(item.trilha.length > 0, item.slug);
    assert.equal(item.href, `/aula/${item.slug}`);
  }
});

test("buscarAlgoritmos matches case- and accent-insensitively, caps at 6, and handles empty/missing", () => {
  assert.equal(normalizarBusca("Busca Binária"), "busca binaria");
  assert.deepEqual(buscarAlgoritmos(""), []);
  assert.deepEqual(buscarAlgoritmos("   "), []);

  const merge = buscarAlgoritmos("merge");
  assert.ok(merge.length >= 1);
  assert.equal(merge[0]?.nome, "Merge Sort");
  assert.equal(merge[0]?.href, "/aula/merge-sort");
  assert.equal(merge[0]?.trilha, "Ordenação");

  const binaria = buscarAlgoritmos("busca binaria");
  assert.ok(binaria.some((item) => item.nome === "Busca Binária"));
  assert.equal(binaria[0]?.nome, "Busca Binária");

  const none = buscarAlgoritmos("zzzz");
  assert.deepEqual(none, []);

  const broad = buscarAlgoritmos("a");
  assert.equal(broad.length, MAX_SEARCH_SUGGESTIONS);

  // Never surfaces em-construcao modules
  for (const query of ["hungaro", "componentes", "euleriano", "isomorfismo"]) {
    assert.deepEqual(buscarAlgoritmos(query), [], query);
  }
});

test("podeAtalhoBusca triggers only on plain '/' outside editable elements", () => {
  const plainSlash = { key: "/", ctrlKey: false, metaKey: false, altKey: false };
  assert.equal(podeAtalhoBusca(null, plainSlash), true);
  assert.equal(podeAtalhoBusca({ tagName: "BODY" }, plainSlash), true);
  assert.equal(podeAtalhoBusca({ tagName: "A" }, plainSlash), true);

  assert.equal(podeAtalhoBusca({ tagName: "INPUT" }, plainSlash), false);
  assert.equal(podeAtalhoBusca({ tagName: "textarea" }, plainSlash), false);
  assert.equal(podeAtalhoBusca({ tagName: "SELECT" }, plainSlash), false);
  assert.equal(podeAtalhoBusca({ tagName: "DIV", isContentEditable: true }, plainSlash), false);
  assert.equal(
    podeAtalhoBusca({ tagName: "SPAN", closest: () => ({}) }, plainSlash),
    false
  );

  assert.equal(podeAtalhoBusca({ tagName: "BODY" }, { ...plainSlash, ctrlKey: true }), false);
  assert.equal(podeAtalhoBusca({ tagName: "BODY" }, { ...plainSlash, metaKey: true }), false);
  assert.equal(podeAtalhoBusca({ tagName: "BODY" }, { ...plainSlash, altKey: true }), false);
  assert.equal(podeAtalhoBusca({ tagName: "BODY" }, { ...plainSlash, key: "k" }), false);
});

test("proximoIndiceSugestao cycles up/down and returns -1 for empty list", () => {
  assert.equal(proximoIndiceSugestao(0, 0, "down"), -1);
  assert.equal(proximoIndiceSugestao(0, 3, "down"), 1);
  assert.equal(proximoIndiceSugestao(2, 3, "down"), 0);
  assert.equal(proximoIndiceSugestao(0, 3, "up"), 2);
  assert.equal(proximoIndiceSugestao(1, 3, "up"), 0);
  assert.equal(proximoIndiceSugestao(-1, 3, "down"), 0);
  assert.equal(proximoIndiceSugestao(-1, 3, "up"), 2);
});
