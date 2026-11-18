import { MetadataRoute } from "next";
import { listarArtigos, listarTemas } from "@/lib/store";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://danielaihara.com.br";
  const temas = listarTemas(true);
  const artigos = listarArtigos(true);

  const estaticas: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: new Date(), priority: 1.0 },
    { url: `${baseUrl}/temas`, lastModified: new Date(), priority: 0.9 },
    { url: `${baseUrl}/solicitar`, lastModified: new Date(), priority: 0.9 },
    { url: `${baseUrl}/conteudos`, lastModified: new Date(), priority: 0.8 },
    { url: `${baseUrl}/sobre`, lastModified: new Date(), priority: 0.7 },
    { url: `${baseUrl}/contato`, lastModified: new Date(), priority: 0.6 },
  ];

  const rotasTemas: MetadataRoute.Sitemap = temas.map((t) => ({
    url: `${baseUrl}/temas/${t.slug}`,
    lastModified: new Date(),
    priority: 0.8,
  }));

  const rotasArtigos: MetadataRoute.Sitemap = artigos.map((a) => ({
    url: `${baseUrl}/conteudos/${a.slug}`,
    lastModified: new Date(),
    priority: 0.7,
  }));

  return [...estaticas, ...rotasTemas, ...rotasArtigos];
}
