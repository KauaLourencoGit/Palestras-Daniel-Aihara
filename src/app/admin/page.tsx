import React from "react";
import { redirect } from "next/navigation";
import { obterSessaoServidor } from "@/lib/auth-server";
import AdminWorkspace from "@/components/AdminWorkspace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mesa Operacional & Gestão de Palestras",
};

export default async function AdminPage() {
  // RNF-04 / RNF-05: Verificação estrita de sessão no servidor
  const sessao = await obterSessaoServidor();
  if (!sessao) {
    redirect("/admin/login");
  }

  return <AdminWorkspace usuario={sessao} />;
}
