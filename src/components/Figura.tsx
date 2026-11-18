import React from "react";
import Image from "next/image";

export interface FiguraProps {
  src: string | { src: string; alt?: string };
  alt?: string;
  /** Proporção CSS, ex.: "16/9", "4/3", "3/4" */
  ratio?: string;
  /** Classe Tailwind de aspect-ratio ou proporção alternativa */
  aspectRatio?: string;
  legenda?: string;
  caption?: string;
  numero?: string;
  badge?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  zoom?: boolean;
}

/**
 * Ilustração / Fotografia editorial com moldura de caderno e legenda de figura (FIG. 01 — ...).
 */
export function Figura({
  src,
  alt,
  ratio = "4/3",
  aspectRatio,
  legenda,
  caption,
  numero,
  badge,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority = false,
  className = "",
  zoom = false,
}: FiguraProps) {
  const imageSrc = typeof src === "string" ? src : src.src;
  const imageAlt = alt ?? (typeof src === "string" ? "" : src.alt ?? "");
  const textoLegenda = legenda ?? caption;
  const textoNumero = numero ?? badge;

  return (
    <figure className={className}>
      <div
        className={`photo-frame ${zoom ? "zoom-on-hover" : ""} ${aspectRatio ?? ""}`}
        style={aspectRatio ? undefined : { aspectRatio: ratio }}
      >
        <Image src={imageSrc} alt={imageAlt} fill sizes={sizes} priority={priority} unoptimized />
      </div>
      {(textoLegenda || textoNumero) && (
        <figcaption className="photo-caption mt-2 flex flex-wrap gap-2 px-1">
          {textoNumero && (
            <span className="font-semibold text-pine shrink-0">{textoNumero}</span>
          )}
          {textoLegenda && <span>{textoLegenda}</span>}
        </figcaption>
      )}
    </figure>
  );
}

export default Figura;
