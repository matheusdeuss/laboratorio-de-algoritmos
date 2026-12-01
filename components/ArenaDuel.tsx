"use client";

import React, { useEffect, useMemo, useState } from "react";
import { getAllAlgorithms } from "../lib/registry";
import { runAlgorithmSafely } from "../lib/runner";
import { VisualizerCanvas } from "./VisualizerCanvas";

export function ArenaDuel(): React.ReactNode {
  const allModules = useMemo(() => getAllAlgorithms(), []);

  // Group modules that share the same inputKind with >= 2 contenders
  const duelGroups = useMemo(() => {
    const groups = new Map<string, typeof allModules>();
    for (const m of allModules) {
      const existing = groups.get(m.inputKind) ?? [];
      groups.set(m.inputKind, [...existing, m]);
    }
    return Array.from(groups.entries()).filter(([, list]) => list.length >= 2);
  }, [allModules]);

  const [leftSlug, setLeftSlug] = useState<string>(
    duelGroups[0]?.[1][0]?.slug ?? ""
  );
  const [rightSlug, setRightSlug] = useState<string>(
    duelGroups[0]?.[1][1]?.slug ?? ""
  );
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (leftSlug === "" && duelGroups[0]) {
      setLeftSlug(duelGroups[0][1][0]?.slug ?? "");
      setRightSlug(duelGroups[0][1][1]?.slug ?? "");
    }
  }, [duelGroups, leftSlug]);

  const leftMod = allModules.find((m) => m.slug === leftSlug);
  const compatibleRight = allModules.filter(
    (m) => leftMod && m.inputKind === leftMod.inputKind && m.slug !== leftMod.slug
  );
  const rightMod =
    compatibleRight.find((m) => m.slug === rightSlug) ?? compatibleRight[0];

  const sharedInput = leftMod ? leftMod.presets[0].input : null;

  const leftRun = useMemo(
    () => (leftMod && sharedInput ? runAlgorithmSafely(leftMod, sharedInput) : null),
    [leftMod, sharedInput]
  );
  const rightRun = useMemo(
    () => (rightMod && sharedInput ? runAlgorithmSafely(rightMod, sharedInput) : null),
    [rightMod, sharedInput]
  );

  const maxSteps = Math.max(
    leftRun && leftRun.ok ? leftRun.trace.steps.length : 0,
    rightRun && rightRun.ok ? rightRun.trace.steps.length : 0
  );

  useEffect(() => {
    if (!playing || maxSteps <= 1) return;
    if (tick >= maxSteps - 1) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setTick((prev) => Math.min(prev + 1, maxSteps - 1));
    }, 300);
    return () => window.clearTimeout(id);
  }, [playing, tick, maxSteps]);

  if (duelGroups.length === 0 || !leftMod || !rightMod) {
    return null;
  }

  const leftStep =
    leftRun && leftRun.ok
      ? leftRun.trace.steps[Math.min(tick, leftRun.trace.steps.length - 1)]
      : undefined;
  const rightStep =
    rightRun && rightRun.ok
      ? rightRun.trace.steps[Math.min(tick, rightRun.trace.steps.length - 1)]
      : undefined;

  const leftOps = leftStep ? leftStep.metrics.totalOperations : 0;
  const rightOps = rightStep ? rightStep.metrics.totalOperations : 0;
  const isFinished = maxSteps > 0 && tick >= maxSteps - 1;

  let duelVerdict: string | null = null;
  if (isFinished) {
    if (leftOps < rightOps) {
      duelVerdict = `${leftMod.name} venceu o duelo: ${leftOps} × ${rightOps} operações!`;
    } else if (rightOps < leftOps) {
      duelVerdict = `${rightMod.name} venceu o duelo: ${rightOps} × ${leftOps} operações!`;
    } else {
      duelVerdict = `Empate técnico: ambos concluíram com ${leftOps} operações.`;
    }
  }

  return (
    <section
      id="arena"
      className="card"
      style={{ marginTop: 28, scrollMarginTop: 72 }}
      aria-label="Modo Arena: duelo lado a lado entre algoritmos"
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div>
          <span className="badge badge-amber" style={{ marginBottom: 6 }}>
            Extra · Modo Arena
          </span>
          <h2 style={{ margin: 0, fontSize: "1.25rem" }}>
            Duelo Simultâneo na Mesma Entrada
          </h2>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <label style={{ fontSize: "0.82rem" }}>
            Competidor A:{" "}
            <select
              className="input-field"
              style={{ width: "auto" }}
              value={leftMod.slug}
              onChange={(e) => {
                setPlaying(false);
                setTick(0);
                setLeftSlug(e.target.value);
              }}
            >
              {duelGroups
                .flatMap(([, list]) => list)
                .map((m) => (
                  <option key={m.slug} value={m.slug}>
                    {m.name}
                  </option>
                ))}
            </select>
          </label>
          <label style={{ fontSize: "0.82rem" }}>
            Competidor B:{" "}
            <select
              className="input-field"
              style={{ width: "auto" }}
              value={rightMod.slug}
              onChange={(e) => {
                setPlaying(false);
                setTick(0);
                setRightSlug(e.target.value);
              }}
            >
              {compatibleRight.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="primary-btn"
            onClick={() => {
              if (playing) {
                setPlaying(false);
              } else {
                if (tick >= maxSteps - 1) setTick(0);
                setPlaying(true);
              }
            }}
          >
            {playing ? "⏸ Pausar Duelo" : "▶ Iniciar Corrida"}
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              setPlaying(false);
              setTick(0);
            }}
          >
            ⟲ Reiniciar
          </button>
        </div>
      </div>

      {duelVerdict ? (
        <div
          style={{
            marginBottom: 14,
            padding: "10px 14px",
            borderRadius: "var(--radius-sm)",
            background: "rgba(52, 211, 153, 0.16)",
            border: "1px solid rgba(52, 211, 153, 0.5)",
            color: "#a7f3d0",
            fontWeight: 700,
            fontSize: "0.92rem",
          }}
          role="status"
        >
          🏆 {duelVerdict}
        </div>
      ) : null}

      <div className="workbench-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
        <div
          style={{
            padding: 14,
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-surface)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <strong>{leftMod.name}</strong>
            <span className="badge badge-cyan">
              {leftStep ? `${leftStep.metrics.totalOperations} ops` : "—"}
            </span>
          </div>
          {leftStep ? <VisualizerCanvas visual={leftStep.visual} /> : null}
        </div>

        <div
          style={{
            padding: 14,
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-surface)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <strong>{rightMod.name}</strong>
            <span className="badge badge-emerald">
              {rightStep ? `${rightStep.metrics.totalOperations} ops` : "—"}
            </span>
          </div>
          {rightStep ? <VisualizerCanvas visual={rightStep.visual} /> : null}
        </div>
      </div>
    </section>
  );
}
