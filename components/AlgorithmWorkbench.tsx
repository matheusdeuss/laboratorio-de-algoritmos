"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getAlgorithmBySlug,
  getAlgorithmsByCategory,
} from "../lib/registry";
import {
  computeBenchmarkSeries,
  runAlgorithmSafely,
} from "../lib/runner";
import {
  parseFibInput,
  parseKnapsackInput,
  parseLcsInput,
  parseSearchingInput,
  parseSortingInput,
} from "../lib/inputParser";
import { CATEGORY_LABELS } from "../lib/types";
import type { AlgorithmInput, AlgorithmOutcome } from "../lib/types";
import { AlgorithmErrorBoundary } from "./AlgorithmErrorBoundary";
import { VisualizerCanvas } from "./VisualizerCanvas";
import { ComplexityChart } from "./ComplexityChart";
import { AiTutorPanel } from "./AiTutorPanel";

function formatOutcomeSummary(outcome: AlgorithmOutcome): string {
  switch (outcome.kind) {
    case "sorted":
      return `Resultado final ordenado (${outcome.values.length} itens): [${outcome.values.join(", ")}]`;
    case "search-result":
      return outcome.found
        ? `Elemento ${outcome.value} encontrado no índice ${outcome.index}.`
        : "Alvo não encontrado no vetor.";
    case "graph-result":
      return outcome.reachable
        ? `Caminho encontrado: ${outcome.path.join(" → ")}${outcome.totalCost !== null ? ` (custo total: ${outcome.totalCost})` : ""}`
        : `Sem caminho alcançável até o destino (visitados: ${outcome.visitOrder.join(", ") || "nenhum"}).`;
    case "dp-fib-result":
      return `Resultado ótimo calculado: F(${outcome.n}) = ${outcome.value}`;
    case "dp-knapsack-result":
      return `Valor máximo = ${outcome.maxValue} (peso usado: ${outcome.totalWeight}) · Itens: ${outcome.selectedItems.length > 0 ? outcome.selectedItems.join(", ") : "nenhum"}`;
    case "dp-lcs-result":
      return `Maior subsequência comum de tamanho ${outcome.length}: "${outcome.subsequence || "∅"}"`;
    default: {
      const _exhaustive: never = outcome;
      return _exhaustive;
    }
  }
}

export function AlgorithmWorkbench({
  slug,
}: {
  readonly slug: string;
}): React.ReactNode {
  const mod = useMemo(() => getAlgorithmBySlug(slug), [slug]);

  const defaultInput = mod ? mod.presets[0].input : null;

  const [activePresetId, setActivePresetId] = useState<string>(
    mod ? mod.presets[0].id : ""
  );
  const [currentInput, setCurrentInput] = useState<AlgorithmInput | null>(
    defaultInput
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [inputError, setInputError] = useState<string | null>(null);
  const [inputWarning, setInputWarning] = useState<string | null>(null);

  // Custom editor local fields
  const [rawArrayText, setRawArrayText] = useState("");
  const [rawTargetText, setRawTargetText] = useState("");
  const [rawFibN, setRawFibN] = useState("8");
  const [rawKnapsackCap, setRawKnapsackCap] = useState("7");
  const [rawKnapsackItems, setRawKnapsackItems] = useState("");
  const [rawLcsA, setRawLcsA] = useState("");
  const [rawLcsB, setRawLcsB] = useState("");

  // Sync editor fields whenever preset/module changes
  useEffect(() => {
    if (!mod) return;
    const preset = mod.presets[0];
    setActivePresetId(preset.id);
    setCurrentInput(preset.input);
    setStepIndex(0);
    setIsPlaying(false);
    setInputError(null);
    setInputWarning(null);
    syncEditorFields(preset.input);
  }, [mod]);

  function syncEditorFields(input: AlgorithmInput): void {
    switch (input.kind) {
      case "sorting":
        setRawArrayText(input.values.join(", "));
        break;
      case "searching":
        setRawArrayText(input.values.join(", "));
        setRawTargetText(String(input.target));
        break;
      case "dp-fib":
        setRawFibN(String(input.n));
        break;
      case "dp-knapsack":
        setRawKnapsackCap(String(input.capacity));
        setRawKnapsackItems(
          input.items.map((i) => `${i.name}:${i.weight}:${i.value}`).join(", ")
        );
        break;
      case "dp-lcs":
        setRawLcsA(input.textA);
        setRawLcsB(input.textB);
        break;
      case "graph":
        break;
      default: {
        const _exhaustive: never = input;
        return _exhaustive;
      }
    }
  }

  const runResult = useMemo(() => {
    if (!mod || !currentInput) return null;
    return runAlgorithmSafely(mod, currentInput);
  }, [mod, currentInput]);

  const peerModules = useMemo(
    () => (mod ? getAlgorithmsByCategory(mod.category) : []),
    [mod]
  );

  const benchmarkSeries = useMemo(
    () => computeBenchmarkSeries(peerModules),
    [peerModules]
  );

  const totalSteps =
    runResult && runResult.ok ? runResult.trace.steps.length : 0;
  const boundedIndex =
    totalSteps > 0 ? Math.min(Math.max(0, stepIndex), totalSteps - 1) : 0;

  // Playback timer with clean teardown
  useEffect(() => {
    if (!isPlaying || totalSteps <= 1) return;
    if (boundedIndex >= totalSteps - 1) {
      setIsPlaying(false);
      return;
    }

    const delayMs = Math.max(90, Math.round(520 / speedMultiplier));
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => {
        const next = Math.min(prev + 1, totalSteps - 1);
        if (next >= totalSteps - 1) {
          setIsPlaying(false);
        }
        return next;
      });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, boundedIndex, totalSteps, speedMultiplier]);

  // Keyboard shortcuts when not focused on interactive controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        target.closest(
          "button, a, input, textarea, select, [role='tab'], [role='button']"
        )
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setIsPlaying((prev) => {
          if (!prev && boundedIndex >= totalSteps - 1 && totalSteps > 1) {
            setStepIndex(0);
          }
          return !prev;
        });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((prev) => Math.min(prev + 1, Math.max(0, totalSteps - 1)));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex(0);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [boundedIndex, totalSteps]);

  if (!mod) {
    return (
      <div className="card" role="alert">
        <h2>Algoritmo não encontrado</h2>
        <p style={{ color: "var(--text-secondary)" }}>
          O módulo solicitado não está registrado no catálogo.
        </p>
        <Link href="/" className="primary-btn">
          Voltar ao Catálogo
        </Link>
      </div>
    );
  }

  const applyNewInput = (
    nextInput: AlgorithmInput,
    presetId: string,
    warning?: string
  ): void => {
    setIsPlaying(false);
    setStepIndex(0);
    setActivePresetId(presetId);
    setCurrentInput(nextInput);
    setInputError(null);
    setInputWarning(warning ?? null);
    syncEditorFields(nextInput);
  };

  const handleCustomSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    switch (mod.inputKind) {
      case "sorting": {
        const res = parseSortingInput(rawArrayText);
        if (!res.ok) {
          setInputError(res.error);
          return;
        }
        applyNewInput(res.value, "custom", res.warning);
        return;
      }
      case "searching": {
        const res = parseSearchingInput(rawArrayText, rawTargetText);
        if (!res.ok) {
          setInputError(res.error);
          return;
        }
        applyNewInput(res.value, "custom", res.warning);
        return;
      }
      case "dp-fib": {
        const res = parseFibInput(rawFibN);
        if (!res.ok) {
          setInputError(res.error);
          return;
        }
        applyNewInput(res.value, "custom", res.warning);
        return;
      }
      case "dp-knapsack": {
        const res = parseKnapsackInput(rawKnapsackCap, rawKnapsackItems);
        if (!res.ok) {
          setInputError(res.error);
          return;
        }
        applyNewInput(res.value, "custom", res.warning);
        return;
      }
      case "dp-lcs": {
        const res = parseLcsInput(rawLcsA, rawLcsB);
        if (!res.ok) {
          setInputError(res.error);
          return;
        }
        applyNewInput(res.value, "custom", res.warning);
        return;
      }
      case "graph":
        return;
      default: {
        const _exhaustive: never = mod.inputKind;
        return _exhaustive;
      }
    }
  };

  const handleGraphEndpointChange = (
    newStart: string,
    newTarget: string
  ): void => {
    if (!currentInput || currentInput.kind !== "graph") return;
    applyNewInput(
      {
        ...currentInput,
        startNode: newStart,
        targetNode: newTarget,
      },
      "custom"
    );
  };

  const currentStep =
    runResult && runResult.ok ? runResult.trace.steps[boundedIndex] : undefined;

  return (
    <div>
      {/* Category peer tabs */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Link href="/" className="pill-btn">
            ← Catálogo
          </Link>
          {peerModules.map((peer) => (
            <Link
              key={peer.slug}
              href={`/algoritmos/${peer.slug}`}
              className="pill-btn"
              data-active={peer.slug === mod.slug ? "true" : "false"}
            >
              {peer.name}
            </Link>
          ))}
        </div>
        <span className="badge badge-cyan">
          {CATEGORY_LABELS[mod.category]} · Pior caso {mod.complexity.worst} · Espaço{" "}
          {mod.complexity.space}
        </span>
      </div>

      {/* Header card */}
      <section className="card" style={{ marginBottom: 18 }}>
        <h1 style={{ margin: "0 0 6px", fontSize: "1.6rem" }}>{mod.name}</h1>
        <p style={{ margin: "0 0 10px", color: "var(--text-secondary)" }}>
          {mod.summary}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <span className="badge">Melhor: {mod.complexity.best}</span>
          <span className="badge">Médio: {mod.complexity.average}</span>
          <span className="badge badge-amber">Pior: {mod.complexity.worst}</span>
          <span className="badge">Espaço: {mod.complexity.space}</span>
          {mod.complexity.stable !== undefined ? (
            <span className="badge">
              {mod.complexity.stable ? "Estável" : "Não estável"}
            </span>
          ) : null}
        </div>
        <p
          style={{
            margin: "10px 0 0",
            fontSize: "0.84rem",
            color: "var(--text-muted)",
          }}
        >
          <strong>Invariante:</strong> {mod.invariant}
        </p>
      </section>

      {/* Presets + Custom Input */}
      <section className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            marginBottom: 12,
          }}
        >
          {mod.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="pill-btn"
              data-active={activePresetId === preset.id ? "true" : "false"}
              onClick={() => applyNewInput(preset.input, preset.id)}
              title={preset.description}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {mod.inputKind === "graph" &&
        currentInput &&
        currentInput.kind === "graph" ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.88rem" }}>
              Origem:
              <select
                className="input-field"
                style={{ width: "auto" }}
                value={currentInput.startNode}
                onChange={(e) =>
                  handleGraphEndpointChange(
                    e.target.value,
                    currentInput.targetNode
                  )
                }
              >
                {currentInput.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.88rem" }}>
              Destino:
              <select
                className="input-field"
                style={{ width: "auto" }}
                value={currentInput.targetNode}
                onChange={(e) =>
                  handleGraphEndpointChange(
                    currentInput.startNode,
                    e.target.value
                  )
                }
              >
                {currentInput.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <form
            onSubmit={handleCustomSubmit}
            style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}
          >
            {(mod.inputKind === "sorting" || mod.inputKind === "searching") ? (
              <label style={{ flex: "1 1 240px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Vetor (números separados por vírgula; aceita vazio, negativos e repetidos)
                <input
                  type="text"
                  className="input-field"
                  value={rawArrayText}
                  onChange={(e) => setRawArrayText(e.target.value)}
                  placeholder="Ex.: 18, -5, 42, 0, 18, 7"
                />
              </label>
            ) : null}

            {mod.inputKind === "searching" ? (
              <label style={{ flex: "0 1 130px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Alvo
                <input
                  type="text"
                  className="input-field"
                  value={rawTargetText}
                  onChange={(e) => setRawTargetText(e.target.value)}
                  placeholder="Ex.: 42"
                />
              </label>
            ) : null}

            {mod.inputKind === "dp-fib" ? (
              <label style={{ flex: "0 1 180px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                Índice n (0 a 30)
                <input
                  type="text"
                  className="input-field"
                  value={rawFibN}
                  onChange={(e) => setRawFibN(e.target.value)}
                />
              </label>
            ) : null}

            {mod.inputKind === "dp-knapsack" ? (
              <>
                <label style={{ flex: "0 1 130px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  Capacidade W
                  <input
                    type="text"
                    className="input-field"
                    value={rawKnapsackCap}
                    onChange={(e) => setRawKnapsackCap(e.target.value)}
                  />
                </label>
                <label style={{ flex: "1 1 260px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  Itens (Nome:peso:valor)
                  <input
                    type="text"
                    className="input-field"
                    value={rawKnapsackItems}
                    onChange={(e) => setRawKnapsackItems(e.target.value)}
                    placeholder="Câmera:3:12, Livro:2:7"
                  />
                </label>
              </>
            ) : null}

            {mod.inputKind === "dp-lcs" ? (
              <>
                <label style={{ flex: "1 1 160px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  Sequência A
                  <input
                    type="text"
                    className="input-field"
                    value={rawLcsA}
                    onChange={(e) => setRawLcsA(e.target.value)}
                    placeholder="Ex.: ABCBDAB"
                  />
                </label>
                <label style={{ flex: "1 1 160px", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  Sequência B
                  <input
                    type="text"
                    className="input-field"
                    value={rawLcsB}
                    onChange={(e) => setRawLcsB(e.target.value)}
                    placeholder="Ex.: BDCABA"
                  />
                </label>
              </>
            ) : null}

            <button type="submit" className="secondary-btn">
              Aplicar entrada
            </button>
          </form>
        )}

        {inputError ? (
          <div className="alert-error" role="alert" style={{ marginTop: 10 }}>
            {inputError}
          </div>
        ) : null}

        {inputWarning ? (
          <div className="alert-warning" role="status" style={{ marginTop: 10 }}>
            {inputWarning}
          </div>
        ) : null}
      </section>

      {/* Main Workbench */}
      <AlgorithmErrorBoundary key={mod.slug} moduleName={mod.name}>
        {!runResult || !runResult.ok || !currentStep ? (
          <div className="alert-error" role="alert">
            {runResult && !runResult.ok
              ? runResult.error
              : "Não foi possível gerar os passos deste algoritmo."}
          </div>
        ) : (
          <>
            <div className="workbench-grid">
              {/* Left: Animation Canvas + Transport */}
              <div className="card">
                <VisualizerCanvas visual={currentStep.visual} />

                {/* Narration box + inline active pseudocode line for compact screens */}
                <div
                  style={{
                    marginTop: 12,
                    padding: "10px 12px",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--bg-elevated)",
                    border: "1px solid var(--border-subtle)",
                    fontSize: "0.9rem",
                  }}
                  aria-live="polite"
                >
                  <div>
                    <strong style={{ color: "var(--accent-cyan)" }}>
                      Passo {boundedIndex + 1}/{totalSteps}:
                    </strong>{" "}
                    {currentStep.narration}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: "0.78rem",
                      color: "var(--text-secondary)",
                      fontFamily:
                        'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace',
                    }}
                  >
                    Linha {currentStep.activeLine}:{" "}
                    <span style={{ color: "#ffffff", fontWeight: 600 }}>
                      {(mod.pseudocode[currentStep.activeLine - 1] ?? "").trim()}
                    </span>
                  </div>
                </div>

                {boundedIndex === totalSteps - 1 ? (
                  <div
                    style={{
                      marginTop: 10,
                      padding: "10px 12px",
                      borderRadius: "var(--radius-sm)",
                      background: "rgba(52, 211, 153, 0.14)",
                      border: "1px solid rgba(52, 211, 153, 0.45)",
                      color: "#a7f3d0",
                      fontSize: "0.88rem",
                      fontWeight: 600,
                    }}
                    data-testid="final-outcome"
                  >
                    {formatOutcomeSummary(runResult.trace.outcome)}
                  </div>
                ) : null}

                {runResult.trace.truncated ? (
                  <div className="alert-warning" style={{ marginTop: 10 }}>
                    Animação limitada aos primeiros {totalSteps} passos para evitar travamento do navegador; o estado final exibido está completo.
                  </div>
                ) : null}

                {/* Transport controls */}
                <div className="transport-bar">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex(0);
                    }}
                    disabled={boundedIndex === 0 && !isPlaying}
                    aria-label="Reiniciar animação"
                  >
                    ⟲ Reiniciar
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((prev) => Math.max(0, prev - 1));
                    }}
                    disabled={boundedIndex === 0}
                    aria-label="Passo anterior"
                  >
                    ◀ Anterior
                  </button>
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => {
                      if (isPlaying) {
                        setIsPlaying(false);
                      } else {
                        if (boundedIndex >= totalSteps - 1 && totalSteps > 1) {
                          setStepIndex(0);
                        }
                        setIsPlaying(true);
                      }
                    }}
                    disabled={totalSteps <= 1}
                    aria-label={isPlaying ? "Pausar" : "Reproduzir"}
                  >
                    {isPlaying ? "⏸ Pausar" : "▶ Play"}
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex((prev) =>
                        Math.min(totalSteps - 1, prev + 1)
                      );
                    }}
                    disabled={boundedIndex >= totalSteps - 1}
                    aria-label="Próximo passo"
                  >
                    Próximo ▶
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => {
                      setIsPlaying(false);
                      setStepIndex(Math.max(0, totalSteps - 1));
                    }}
                    disabled={boundedIndex >= totalSteps - 1}
                    aria-label="Ir para o último passo"
                  >
                    Fim ⏭
                  </button>

                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      marginLeft: "auto",
                      fontSize: "0.82rem",
                      color: "var(--text-muted)",
                    }}
                  >
                    Velocidade:
                    <select
                      className="input-field"
                      style={{ width: "auto", minHeight: 36, padding: "4px 8px" }}
                      value={speedMultiplier}
                      onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                    >
                      <option value={0.5}>0.5x</option>
                      <option value={1}>1x</option>
                      <option value={2}>2x</option>
                      <option value={4}>4x</option>
                    </select>
                  </label>
                </div>

                {/* Progress slider */}
                <div style={{ marginTop: 12 }}>
                  <label
                    htmlFor="step-scrubber"
                    style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}
                  >
                    Linha do tempo (atalhos: Espaço = Play/Pausa, ←/→ = Passo, R = Reiniciar)
                  </label>
                  <input
                    id="step-scrubber"
                    type="range"
                    min={0}
                    max={Math.max(0, totalSteps - 1)}
                    value={boundedIndex}
                    onChange={(e) => {
                      setIsPlaying(false);
                      setStepIndex(Number(e.target.value));
                    }}
                    style={{ width: "100%", marginTop: 4 }}
                  />
                </div>

                {/* Metrics */}
                <div className="metrics-strip">
                  <div className="metric-box">
                    <div className="metric-label">Comparações</div>
                    <div className="metric-value">
                      {currentStep.metrics.comparisons}
                    </div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-label">Escritas / Trocas</div>
                    <div className="metric-value">
                      {currentStep.metrics.writes}
                    </div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-label">Operações Totais</div>
                    <div className="metric-value" style={{ color: "var(--accent-cyan)" }}>
                      {currentStep.metrics.totalOperations}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Synchronized Pseudocode + Variable Watch */}
              <div className="card">
                <h2 style={{ margin: "0 0 10px", fontSize: "1.05rem" }}>
                  Pseudocódigo Sincronizado
                </h2>
                <ol
                  className="pseudocode-list"
                  aria-label="Pseudocódigo com destaque da linha atual"
                >
                  {mod.pseudocode.map((lineText, idx) => {
                    const lineNumber = idx + 1;
                    const isActive = currentStep.activeLine === lineNumber;
                    return (
                      <li
                        key={`line-${lineNumber}`}
                        className="pseudocode-line"
                        data-active={isActive ? "true" : "false"}
                        aria-current={isActive ? "step" : undefined}
                      >
                        <span className="line-num">{lineNumber}</span>
                        <span>{lineText}</span>
                      </li>
                    );
                  })}
                </ol>

                <h3 style={{ margin: "16px 0 8px", fontSize: "0.95rem" }}>
                  Variáveis do Passo Atual
                </h3>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  {Object.entries(currentStep.variables).length === 0 ? (
                    <span style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                      Nenhuma variável auxiliar neste passo.
                    </span>
                  ) : (
                    Object.entries(currentStep.variables).map(([k, v]) => (
                      <span key={k} className="badge">
                        <code style={{ color: "var(--accent-cyan)" }}>{k}</code>
                        &nbsp;=&nbsp;
                        <strong>{v === null ? "∞" : String(v)}</strong>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* AI Tutor */}
            <AiTutorPanel
              slug={mod.slug}
              algorithmName={mod.name}
              stepIndex={boundedIndex}
              totalSteps={totalSteps}
              currentStep={currentStep}
              onApplyGeneratedInput={(genInput, label) =>
                applyNewInput(genInput, "ai-generated", `Cenário aplicado: ${label}`)
              }
            />

            {/* Complexity Chart */}
            <ComplexityChart
              series={benchmarkSeries}
              activeSlug={mod.slug}
              categoryLabel={CATEGORY_LABELS[mod.category]}
            />
          </>
        )}
      </AlgorithmErrorBoundary>
    </div>
  );
}
