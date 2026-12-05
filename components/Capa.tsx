import React from "react";
import capas from "../lib/capas.json";

interface TracadoCapa {
  readonly bg: string;
  readonly p1: string;
  readonly p2: string;
  readonly p3: string;
  readonly p4: string;
  readonly p5: string;
}

const TRACADOS = capas as Readonly<Record<string, TracadoCapa>>;

export function getCapaBg(slug: string): string {
  return TRACADOS[slug]?.bg ?? "#D8DEEB";
}

export function Capa({
  slug,
  titulo,
}: {
  readonly slug: string;
  readonly titulo?: string;
}): React.ReactNode {
  const t = TRACADOS[slug];
  return (
    <div
      className="capa"
      style={{ background: t?.bg ?? "#D8DEEB" }}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet">
        <path d={t?.p1 ?? ""} fill="#10182F" fillOpacity="0.14" />
        <path
          d={t?.p2 ?? ""}
          fill="none"
          stroke="#10182F"
          strokeOpacity="0.38"
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d={t?.p3 ?? ""} fill="#FFFFFF" />
        <path
          d={t?.p4 ?? ""}
          fill="none"
          stroke="#10182F"
          strokeWidth="3.6"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d={t?.p5 ?? ""} fill="#10182F" />
      </svg>
    </div>
  );
}