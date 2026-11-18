import fs from "fs";
import path from "path";
import { ArtigoConteudo } from "./types";

function parseFrontmatter(raw: string): {
  meta: Record<string, string>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw };
  }
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    meta[key] = val;
  }
  return { meta, body: match[2].trim() };
}

function brDateToIso(br: string): string {
  const parts = br.split("/");
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  }
  return br;
}

export function lerArtigosMarkdownDisco(): ArtigoConteudo[] {
  const dir = path.join(process.cwd(), "content", "artigos");
  if (!fs.existsSync(dir)) return [];

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
  const artigos: ArtigoConteudo[] = [];

  for (const file of files) {
    const slug = file.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(dir, file), "utf-8");
    const { meta, body } = parseFrontmatter(raw);
    const dataBr = meta.data || "01/11/2026";
    const publicado =
      meta.publicado === undefined ? true : meta.publicado.toLowerCase() === "true";

    artigos.push({
      slug,
      titulo: meta.titulo || slug,
      resumo: meta.resumo || "",
      data: dataBr,
      dataIso: brDateToIso(dataBr),
      autor: meta.autor || "Daniel Takeo Aihara",
      tempoLeitura: meta.tempo_leitura || "5 min",
      tags: (meta.tags || "Educação Financeira")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      publicado,
      conteudoMarkdown: body,
    });
  }

  return artigos.sort((a, b) => b.dataIso.localeCompare(a.dataIso));
}

/**
 * Renderizador enxuto e semântico de Markdown para HTML seguro.
 */
export function renderizarMarkdownHtml(markdown: string): string {
  const linhas = markdown.split(/\r?\n/);
  const html: string[] = [];
  let emListaUl = false;
  let emListaOl = false;

  const fecharListas = () => {
    if (emListaUl) {
      html.push("</ul>");
      emListaUl = false;
    }
    if (emListaOl) {
      html.push("</ol>");
      emListaOl = false;
    }
  };

  const formatarInline = (texto: string): string => {
    return texto
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/`(.+?)`/g, "<code>$1</code>");
  };

  for (const linhaRaw of linhas) {
    const linha = linhaRaw.trim();

    if (!linha) {
      fecharListas();
      continue;
    }

    if (linha === "---") {
      fecharListas();
      html.push('<hr class="editorial-hr" />');
      continue;
    }

    if (linha.startsWith("### ")) {
      fecharListas();
      html.push(`<h3>${formatarInline(linha.slice(4))}</h3>`);
      continue;
    }

    if (linha.startsWith("## ")) {
      fecharListas();
      html.push(`<h2>${formatarInline(linha.slice(3))}</h2>`);
      continue;
    }

    if (linha.startsWith("> ")) {
      fecharListas();
      html.push(`<blockquote>${formatarInline(linha.slice(2))}</blockquote>`);
      continue;
    }

    if (linha.startsWith("- ")) {
      if (emListaOl) {
        html.push("</ol>");
        emListaOl = false;
      }
      if (!emListaUl) {
        html.push("<ul>");
        emListaUl = true;
      }
      html.push(`<li>${formatarInline(linha.slice(2))}</li>`);
      continue;
    }

    const matchOl = linha.match(/^\d+\.\s+(.+)$/);
    if (matchOl) {
      if (emListaUl) {
        html.push("</ul>");
        emListaUl = false;
      }
      if (!emListaOl) {
        html.push("<ol>");
        emListaOl = true;
      }
      html.push(`<li>${formatarInline(matchOl[1])}</li>`);
      continue;
    }

    fecharListas();
    html.push(`<p>${formatarInline(linha)}</p>`);
  }

  fecharListas();
  return html.join("\n");
}
