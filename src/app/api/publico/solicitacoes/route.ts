import { NextRequest, NextResponse } from "next/server";
import { criarSolicitacao, getStore, persistStore } from "@/lib/store";
import { responderErroApi } from "@/lib/auth-server";
import { BusinessRuleError } from "@/lib/state-machine";
import {
  enviarAvisoNovaSolicitacaoEmail,
  validarCloudflareTurnstile,
} from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

    // Validação opcional do Cloudflare Turnstile (ativa automaticamente se TURNSTILE_SECRET_KEY estiver configurada)
    const turnstileOk = await validarCloudflareTurnstile(
      body.turnstileToken,
      ip
    );
    if (!turnstileOk) {
      throw new BusinessRuleError(
        "VERIFICACAO_SEGURANCA",
        "Não foi possível validar o desafio anti-robô. Atualize a página e tente novamente.",
        422
      );
    }

    const resultado = await criarSolicitacao(
      {
        organizacao: body.organizacao,
        nomeContato: body.nomeContato ?? body.nome_contato,
        email: body.email,
        telefone: body.telefone,
        dataDesejada: body.dataDesejada ?? body.data_desejada,
        dataAlternativa: body.dataAlternativa ?? body.data_alternativa,
        cidade: body.cidade,
        estado: body.estado,
        formato: body.formato || "PRESENCIAL",
        perfilPublico: body.perfilPublico ?? body.perfil_publico,
        publicoEstimado: body.publicoEstimado ?? body.publico_estimado,
        temaId: body.temaId ?? body.tema_id,
        temaLivre: body.temaLivre ?? body.tema_livre,
        mensagem: body.mensagem,
        consentimento: Boolean(body.consentimento),
        website: body.website,
      },
      ip
    );

    // RF-12 / RNF-10: Envia aviso por e-mail fora da transação de criação; falha não desfaz o pedido
    if (!resultado.duplicada) {
      const store = getStore();
      const emailOk = await enviarAvisoNovaSolicitacaoEmail(
        resultado.solicitacao,
        store.configuracao.emailAvisos
      );
      if (!emailOk) {
        resultado.solicitacao.avisoEmailEnviado = false;
        persistStore();
      }
    }

    // RN-15: Resposta pública retorna apenas protocolo e resumo seguro sem revelar ocupação da agenda
    return NextResponse.json(
      {
        protocolo: resultado.solicitacao.protocolo,
        duplicada: resultado.duplicada,
        organizacao: resultado.solicitacao.organizacao,
        temaTitulo: resultado.solicitacao.temaTitulo,
        dataDesejada: resultado.solicitacao.dataDesejada,
        formato: resultado.solicitacao.formato,
        mensagem: resultado.duplicada
          ? `Já recebemos este pedido nas últimas 24 horas. Protocolo: ${resultado.solicitacao.protocolo}.`
          : `Recebemos sua solicitação! Protocolo ${resultado.solicitacao.protocolo}. O Daniel vai analisar e responder pelo e-mail informado. A data só fica garantida depois da confirmação.`,
      },
      { status: resultado.duplicada ? 200 : 201 }
    );
  } catch (err) {
    return responderErroApi(err);
  }
}
