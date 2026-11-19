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
  /** Define se a imagem é um diagrama SVG (object-contain sem cortes) ou foto real (object-cover) */
  fit?: "auto" | "cover" | "contain";
}

/**
 * Ilustração / Fotografia editorial em moldura Liquid Glass com enquadramento inteligente.
 * Diagramas SVG usam object-contain automaticamente para nunca cortar textos ou bordas.
 */
export function Figura({
  src,
  alt,
  ratio = "3/2",
  aspectRatio,
  legenda,
  caption,
  numero,
  badge,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority = false,
  className = "",
  zoom = false,
  fit = "auto",
}: FiguraProps) {
  const imageSrc = typeof src === "string" ? src : src.src;
  const imageAlt = alt ?? (typeof src === "string" ? "" : src.alt ?? "");
  const textoLegenda = legenda ?? caption;
  const textoNumero = numero ?? badge;

  const isSvgDiagram =
    fit === "contain" || (fit === "auto" && imageSrc.toLowerCase().endsWith(".svg"));

  return (
    <figure className={className}>
      <div
        className={`photo-frame ${isSvgDiagram ? "diagram-contain" : ""} ${
          zoom ? "zoom-on-hover" : ""
        } ${aspectRatio ?? ""}`}
        style={aspectRatio ? undefined : { aspectRatio: ratio }}
      >
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          sizes={sizes}
          priority={priority}
          className={
            isSvgDiagram
              ? "object-contain object-center p-2"
              : "object-cover object-[center_18%]"
          }
          unoptimized
        />
      </div>
      {(textoLegenda || textoNumero) && (
        <figcaption className="photo-caption mt-2.5 flex flex-wrap items-center gap-2 px-1">
          {textoNumero && (
            <span className="font-semibold text-pine px-2 py-0.5 rounded-full bg-pine/10 border border-pine/20 shrink-0">
              {textoNumero}
            </span>
          )}
          {textoLegenda && <span>{textoLegenda}</span>}
        </figcaption>
      )}
    </figure>
  );
}

export default Figura;
