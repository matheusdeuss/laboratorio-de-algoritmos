"use client";

import React from "react";

interface Props {
  readonly moduleName: string;
  readonly children: React.ReactNode;
}

interface State {
  readonly hasError: boolean;
  readonly message: string;
}

export class AlgorithmErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: unknown): State {
    const message =
      error instanceof Error
        ? error.message
        : "Erro inesperado ao renderizar este módulo.";
    return { hasError: true, message };
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: "" });
  };

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="alerta-erro" role="alert">
          <h3 style={{ marginTop: 0 }}>
            Módulo isolado: {this.props.moduleName}
          </h3>
          <p style={{ color: "var(--text-secondary)" }}>
            Ocorreu uma falha neste módulo ({this.state.message}), mas o
            restante do Laboratório continua funcionando normalmente.
          </p>
          <button
            type="button"
            className="botao-contorno"
            onClick={this.handleReset}
          >
            Tentar recarregar módulo
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
