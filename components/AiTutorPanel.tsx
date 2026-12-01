"use client";

import React, { useState } from "react";
import type { AlgorithmInput, AlgorithmStep } from "../lib/types";
import type { TutorMode, TutorResponsePayload } from "../lib/aiTutorEngine";

function isTutorResponse(val: unknown): val is TutorResponsePayload {
  return (
    typeof val === "object" &&
    val !== null &&
    "answer" in val &&
    typeof val.answer === "string" &&
    "highlights" in val &&
    Array.isArray(val.highlights)
  );
}

function renderFormattedText(raw: string): React.ReactNode {
  const tokens = raw.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          style={{
            padding: "1px 5px",
            borderRadius: 4,
            background: "var(--bg-elevated)",
            color: "var(--accent-cyan)",
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function AiTutorPanel({
  slug,
  algorithmName,
  stepIndex,
  totalSteps,
  currentStep,
  onApplyGeneratedInput,
}: {
  readonly slug: string;
  readonly algorithmName: string;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly currentStep: AlgorithmStep;
  readonly onApplyGeneratedInput: (input: AlgorithmInput, label: string) => void;
}): React.ReactNode {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<TutorResponsePayload | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const askTutor = async (mode: TutorMode, customText?: string): Promise<void> => {
    setLoading(true);
    setError(null);
    setSelectedOption(null);

    try {
      const response = await fetch("/api/ai-tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          mode,
          question: (customText ?? question).slice(0, 280),
          stepContext: {
            stepIndex,
            totalSteps,
            activeLine: currentStep.activeLine,
            narration: currentStep.narration,
            comparisons: currentStep.metrics.comparisons,
            writes: currentStep.metrics.writes,
            totalOperations: currentStep.metrics.totalOperations,
            variables: currentStep.variables,
          },
        }),
      });

      const raw: unknown = await response.json();
      if (!response.ok) {
        const msg =
          typeof raw === "object" &&
          raw !== null &&
          "error" in raw &&
          typeof raw.error === "string"
            ? raw.error
            : "Não foi possível consultar o Tutor agora.";
        setError(msg);
        return;
      }

      if (isTutorResponse(raw)) {
        setReply(raw);
      } else {
        setError("Resposta inesperada do servidor do Tutor.");
      }
    } catch {
      setError(
        "Falha de rede ao contatar o Tutor. A visualização principal segue funcionando normalmente."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault();
    void askTutor("explain");
  };

  return (
    <section
      className="card"
      style={{ marginTop: 20 }}
      aria-label="Tutor Inteligente de Algoritmos"
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>
            Tutor Inteligente · {algorithmName}
          </h2>
          <p
            style={{
              margin: "3px 0 0",
              fontSize: "0.84rem",
              color: "var(--text-muted)",
            }}
          >
            Explica o passo atual, simula crescimento de custo, lança desafios e gera entradas sob medida no servidor.
          </p>
        </div>
        {reply ? (
          <span className="badge badge-cyan">
            {reply.engine === "cloud-llm"
              ? "IA Cloud (Servidor)"
              : "Motor Pedagógico Local (sem API paga)"}
          </span>
        ) : null}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        <button
          type="button"
          className="pill-btn"
          disabled={loading}
          onClick={() => void askTutor("explain", "")}
        >
          Explicar passo atual
        </button>
        <button
          type="button"
          className="pill-btn"
          disabled={loading}
          onClick={() => void askTutor("counterfactual", "")}
        >
          E se dobrar a entrada?
        </button>
        <button
          type="button"
          className="pill-btn"
          disabled={loading}
          onClick={() => void askTutor("quiz", "")}
        >
          Desafio rápido
        </button>
        <button
          type="button"
          className="pill-btn"
          disabled={loading}
          onClick={() =>
            void askTutor("generate-input", question || "pior caso adversário")
          }
        >
          Gerar caso adversário
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
      >
        <label htmlFor="ai-tutor-input" style={{ flex: "1 1 240px" }}>
          <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
            Pergunta ou descrição de caso para o Tutor
          </span>
          <input
            id="ai-tutor-input"
            type="text"
            className="input-field"
            maxLength={280}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Pergunte sobre complexidade/invariante ou peça ex.: 'vetor invertido com negativos'"
          />
        </label>
        <button type="submit" className="primary-btn" disabled={loading}>
          {loading ? "Analisando..." : "Perguntar ao Tutor"}
        </button>
      </form>

      {error ? (
        <div className="alert-error" role="alert" style={{ marginTop: 12 }}>
          {error}
        </div>
      ) : null}

      {reply ? (
        <div
          style={{
            marginTop: 14,
            padding: 14,
            borderRadius: "var(--radius-md)",
            background: "#080d1a",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <p style={{ margin: "0 0 10px", color: "var(--text-primary)" }}>
            {renderFormattedText(reply.answer)}
          </p>

          {reply.quiz ? (
            <div style={{ marginTop: 10 }}>
              <p style={{ fontWeight: 600, marginBottom: 8 }}>
                {reply.quiz.prompt}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {reply.quiz.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isRight = idx === reply.quiz?.answerIndex;
                  return (
                    <button
                      key={`quiz-opt-${idx}`}
                      type="button"
                      className="secondary-btn"
                      style={{
                        justifyContent: "flex-start",
                        textAlign: "left",
                        borderColor:
                          selectedOption === null
                            ? undefined
                            : isRight
                              ? "var(--accent-emerald)"
                              : isPicked
                                ? "var(--accent-rose)"
                                : undefined,
                      }}
                      onClick={() => setSelectedOption(idx)}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selectedOption !== null ? (
                <p
                  style={{
                    marginTop: 8,
                    fontSize: "0.86rem",
                    color:
                      selectedOption === reply.quiz.answerIndex
                        ? "#6ee7b7"
                        : "#fde68a",
                  }}
                >
                  {selectedOption === reply.quiz.answerIndex
                    ? "Correto! "
                    : "Quase! "}
                  {reply.quiz.explanation}
                </p>
              ) : null}
            </div>
          ) : null}

          {reply.generatedInput ? (
            <div style={{ marginTop: 10 }}>
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  if (reply.generatedInput) {
                    onApplyGeneratedInput(
                      reply.generatedInput.input,
                      reply.generatedInput.label
                    );
                  }
                }}
              >
                Aplicar entrada gerada no visualizador
              </button>
            </div>
          ) : null}

          <ul
            style={{
              margin: "10px 0 0",
              paddingLeft: 18,
              fontSize: "0.82rem",
              color: "var(--text-muted)",
            }}
          >
            {reply.highlights.map((h, i) => (
              <li key={`hl-${i}`}>{h}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
