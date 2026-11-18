import type { Metadata } from "next";
import { Fraunces, Source_Sans_3, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import EditorialHeader from "@/components/EditorialHeader";
import EditorialFooter from "@/components/EditorialFooter";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: ["600", "700"],
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  display: "swap",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "Daniel Takeo Aihara — Palestras de Educação Financeira & Gestão Orçamentária",
    template: "%s | Daniel Takeo Aihara",
  },
  description:
    "Pauta de palestras de educação financeira, organização orçamentária mensal e investimentos sem especulação para empresas, SIPATs, universidades e instituições.",
  openGraph: {
    title: "Daniel Takeo Aihara — Educação Financeira para Instituições",
    description:
      "Catálogo de ementas, caderno de artigos e requisição estruturada de palestras presenciais e online.",
    locale: "pt_BR",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${fraunces.variable} ${sourceSans.variable} ${plexMono.variable}`}
    >
      <body className="flex flex-col min-h-[100dvh] selection:bg-pine selection:text-white">
        <a
          href="#conteudo-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-pine focus:text-white focus:px-4 focus:py-2"
        >
          Pular para o conteúdo principal
        </a>
        <EditorialHeader />
        <main id="conteudo-principal" className="flex-1">
          {children}
        </main>
        <EditorialFooter />
      </body>
    </html>
  );
}
