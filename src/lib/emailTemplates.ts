import type { UserRole } from "@/types/auth";

export type EmailTemplateType =
  | "welcome"
  | "approval_step"
  | "rfq_invite"
  | "new_proposal"
  | "proposal_receipt"
  | "proposal_award"
  | "public_request"
  | "sync_summary"
  | "obra_request"
  | "obra_approved"
  | "obra_rejected";

export type EmailBadgeTone = "brand" | "success" | "warning" | "danger";

export interface EmailTemplateMeta {
  id: EmailTemplateType;
  label: string;
  description: string;
}

export const EMAIL_TEMPLATES_META: EmailTemplateMeta[] = [
  {
    id: "welcome",
    label: "Lançamento / Acesso",
    description: "Boas-vindas com credenciais e permissões do perfil",
  },
  {
    id: "approval_step",
    label: "Aprovação de SC",
    description: "Solicitação aguardando aprovação na alçada",
  },
  {
    id: "rfq_invite",
    label: "Convite Cotação",
    description: "Convite enviado ao fornecedor para cotar (RFQ)",
  },
  {
    id: "new_proposal",
    label: "Nova Proposta",
    description: "Notificação interna quando um fornecedor envia proposta",
  },
  {
    id: "proposal_receipt",
    label: "Comprovante Fornecedor",
    description: "Confirmação e protocolo de envio para o fornecedor",
  },
  {
    id: "proposal_award",
    label: "Proposta Aprovada",
    description: "Proposta vencedora com dados comerciais e bancários",
  },
  {
    id: "public_request",
    label: "Solicitação Externa",
    description: "Nova solicitação aberta pelo portal externo",
  },
  {
    id: "sync_summary",
    label: "Sincronização ERP",
    description: "Resumo de solicitações importadas do ERP",
  },
  {
    id: "obra_request",
    label: "Solicitação de Obra",
    description: "Pedido de abertura de nova obra para análise",
  },
  {
    id: "obra_approved",
    label: "Obra Aprovada",
    description: "Confirmação de obra liberada para receber compras",
  },
  {
    id: "obra_rejected",
    label: "Obra Recusada",
    description: "Retorno de solicitação de obra não aprovada",
  },
];

export interface WelcomeRoleProfile {
  label: string;
  summary: string;
  permissions: string[];
}

export const WELCOME_ROLE_CAPABILITIES: Record<UserRole, WelcomeRoleProfile> = {
  admin: {
    label: "Administrador",
    summary:
      "Você possui acesso administrativo completo à plataforma, configurações, alçadas de aprovação e gestão de usuários.",
    permissions: [
      "Acessar o painel executivo de compras, KPIs e indicadores",
      "Gerenciar solicitações de compra, cotações (RFQs) e pedidos emitidos",
      "Configurar regras e alçadas de aprovação, centros de custo e obras",
      "Gerenciar usuários, perfis de acesso e fornecedores homologados",
      "Acompanhar logs de auditoria e integrações corporativas",
    ],
  },
  diretor: {
    label: "Diretor",
    summary:
      "Você acompanha os indicadores estratégicos de suprimentos e realiza aprovações na alçada executiva.",
    permissions: [
      "Visualizar o Dashboard executivo e relatórios de economia e gastos",
      "Revisar, aprovar ou reprovar solicitações de compra na alçada de Diretoria",
      "Acompanhar cotações, comparativos de propostas e pedidos de compra",
      "Consultar obras, centros de custo e fornecedores cadastrados",
      "Receber notificações por e-mail de solicitações pendentes da sua alçada",
    ],
  },
  gerente: {
    label: "Gerente",
    summary:
      "Você acompanha as demandas da operação, analisa cotações e aprova solicitações na alçada gerencial.",
    permissions: [
      "Visualizar o Dashboard operacional de solicitações, cotações e pedidos",
      "Revisar, aprovar ou reprovar solicitações de compra na alçada de Gerência",
      "Acompanhar o andamento de cotações e propostas de fornecedores",
      "Consultar obras, centros de custo e histórico de compras",
      "Receber notificações por e-mail de aprovações pendentes e atualizações",
    ],
  },
  procurist: {
    label: "Comprador",
    summary:
      "Você conduz cotações, negocia com fornecedores e emite pedidos de compra na plataforma.",
    permissions: [
      "Receber e tratar solicitações de compra aprovadas ou enviadas para cotação",
      "Criar cotações (RFQs), convidar fornecedores e equalizar propostas",
      "Emitir pedidos de compra e acompanhar entregas junto aos fornecedores",
      "Gerenciar o cadastro de fornecedores e consultar obras vinculadas",
      "Receber notificações por e-mail de novas solicitações e propostas enviadas",
    ],
  },
  solicitante: {
    label: "Solicitante",
    summary:
      "Você cria solicitações de compra de materiais ou serviços e acompanha o status até a entrega.",
    permissions: [
      "Abrir novas solicitações de compra com itens, quantidades e justificativa",
      "Acompanhar em tempo real o fluxo de aprovação e cotação dos seus pedidos",
      "Consultar o histórico de solicitações enviadas por você ou sua unidade",
      "Receber notificações por e-mail sobre aprovações, reprovações e atualizações",
    ],
  },
};

export interface WelcomeEmailData {
  recipientName: string;
  email: string;
  temporaryPassword: string;
  role: UserRole;
  platformUrl: string;
}

export const DEFAULT_WELCOME_EMAIL_DATA: WelcomeEmailData = {
  recipientName: "Carlos Eduardo",
  email: "carlos.eduardo@vnmbholding.com",
  temporaryPassword: "CompraMais@2026",
  role: "gerente",
  platformUrl: "https://compra-mais.vnmbholding.com",
};

export interface WelcomeEmailHtmlOptions {
  compraMaisLogoSrc?: string;
  vnmbLogoSrc?: string;
}

export interface EmailCellItem {
  label: string;
  value: string;
  accent?: boolean;
  monospace?: boolean;
}

export interface EmailTableData {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface EmailAlertBox {
  tone: "danger" | "warning" | "brand";
  label: string;
  text: string;
}

export interface StandardEmailViewModel {
  subject: string;
  badgeText: string;
  badgeTone: EmailBadgeTone;
  codeChip?: string;
  heading: string;
  leadText: string;
  leadHighlight?: string;
  infoRows: EmailCellItem[];
  secondaryInfoBox?: {
    title: string;
    items: string[];
  };
  table?: EmailTableData;
  alertBox?: EmailAlertBox;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}

const COMPRA_MAIS_LOGO_URL =
  "https://compra-mais.vnmbholding.com/images/compra-mais-logo.png";
const VNMB_LOGO_URL = "https://migrate.vnmbholding.com/vnmb-logo.png";

const EMAIL_FONT_STACK =
  "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const BADGE_STYLES: Record<
  EmailBadgeTone,
  { bg: string; color: string; dot: string }
> = {
  brand: { bg: "#E6F5F3", color: "#007D79", dot: "#007D79" },
  success: { bg: "#ECFDF5", color: "#065F46", dot: "#10B981" },
  warning: { bg: "#FFFBEB", color: "#B45309", dot: "#F59E0B" },
  danger: { bg: "#FEF2F2", color: "#991B1B", dot: "#EF4444" },
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHttpUrl(url: string, fallback: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return url;
    }
  } catch {
    // URL inválida
  }
  return fallback;
}

export function buildWelcomeEmailSubject(
  data: WelcomeEmailData = DEFAULT_WELCOME_EMAIL_DATA,
): string {
  const profile =
    WELCOME_ROLE_CAPABILITIES[data.role] ?? WELCOME_ROLE_CAPABILITIES.solicitante;
  return `Bem-vindo ao Compra+ • Seu acesso (${profile.label}) foi liberado`;
}

export function getStandardEmailViewModel(
  type: Exclude<EmailTemplateType, "welcome">,
): StandardEmailViewModel {
  const baseUrl = DEFAULT_WELCOME_EMAIL_DATA.platformUrl;

  switch (type) {
    case "approval_step":
      return {
        subject:
          "[Compra+] Ação Necessária: Aprovação da Solicitação SC-2026-0145 (Nível 1/2)",
        badgeText: "AÇÃO NECESSÁRIA",
        badgeTone: "warning",
        codeChip: "SC-2026-0145",
        heading: "Solicitação aguardando aprovação",
        leadText:
          "Olá, Roberto Mendes. Uma nova solicitação de compra aguarda a sua análise na esteira de governança:",
        leadHighlight: "SC-2026-0145 • Notebooks para o time de TI",
        infoRows: [
          { label: "Etapa da Alçada", value: "Nível 1 de 2 (Gerente)", accent: true },
          { label: "Empresa / Filial", value: "VB AGRO LTDA" },
          { label: "Obra / Centro de Custo", value: "Sede Corporativa • TI" },
          { label: "Valor Estimado", value: "R$ 14.500,00", accent: true },
        ],
        table: {
          title: "Itens da solicitação",
          headers: ["Item", "Qtd", "Unit. Est.", "Subtotal"],
          rows: [
            ["Notebook Dell Latitude 5450 i7 16GB", "2 UN", "R$ 6.200,00", "R$ 12.400,00"],
            ["Monitor Dell 24\" P2425H IPS", "2 UN", "R$ 1.050,00", "R$ 2.100,00"],
          ],
        },
        ctaLabel: "Analisar e aprovar solicitação",
        ctaUrl: `${baseUrl}/aprovacao/tok-sc-145`,
        footerNote:
          "O próximo aprovador da esteira só será acionado após a sua aprovação.",
      };

    case "rfq_invite":
      return {
        subject:
          "[Compra+] Convite para Cotação: RFQ-2026-0089 - Materiais Elétricos Canteiro Norte",
        badgeText: "CONVITE PARA COTAR",
        badgeTone: "brand",
        codeChip: "RFQ-2026-0089",
        heading: "Você foi convidado para uma cotação",
        leadText:
          "Olá, TechSul Materiais Elétricos. Sua empresa foi convidada a enviar proposta comercial no Compra+ para:",
        leadHighlight: "RFQ-2026-0089 • Materiais Elétricos Canteiro Norte",
        infoRows: [
          { label: "Código da Cotação", value: "RFQ-2026-0089", accent: true },
          { label: "Quantidade de Itens", value: "12 itens" },
          { label: "Prazo para Envio", value: "15/12/2026 às 18:00" },
        ],
        ctaLabel: "Acessar portal e enviar proposta",
        ctaUrl: `${baseUrl}/cotacao/rfq-2026-0089`,
        footerNote:
          "Envie sua proposta diretamente pelo link acima antes do encerramento.",
      };

    case "new_proposal":
      return {
        subject:
          "[Compra+] Nova Proposta Comercial: RFQ-2026-0089 - TechSul Materiais",
        badgeText: "NOVA PROPOSTA",
        badgeTone: "brand",
        codeChip: "RFQ-2026-0089",
        heading: "Proposta recebida na cotação",
        leadText:
          "O fornecedor TechSul Materiais Elétricos submeteu uma proposta comercial para:",
        leadHighlight: "RFQ-2026-0089 • Materiais Elétricos Canteiro Norte",
        infoRows: [
          { label: "Fornecedor", value: "TechSul Materiais Elétricos (12.345.678/0001-90)", accent: true },
          { label: "Contato", value: "Marcos Silva · vendas@techsul.com.br" },
          { label: "Itens Cotados", value: "12 item(ns)", accent: true },
          { label: "Prazo de Entrega", value: "5 dias úteis" },
          { label: "Condição de Pagamento", value: "28 dias DDL" },
          { label: "Frete", value: "CIF (Incluso)" },
        ],
        ctaLabel: "Ver e equalizar propostas",
        ctaUrl: `${baseUrl}/compras/rfqs`,
        footerNote:
          "Notificação gerada automaticamente pelo Compra+.",
      };

    case "proposal_receipt":
      return {
        subject:
          "[Compra+] Comprovante de Envio de Proposta Comercial - RFQ-2026-0089",
        badgeText: "PROPOSTA REGISTRADA",
        badgeTone: "success",
        codeChip: "RFQ-2026-0089",
        heading: "Proposta registrada com sucesso",
        leadText:
          "Olá, TechSul Materiais Elétricos. Confirmamos o recebimento da sua proposta comercial para:",
        leadHighlight: "RFQ-2026-0089 • Materiais Elétricos Canteiro Norte",
        infoRows: [
          { label: "Protocolo de Atendimento", value: "#PROP-2026-0412", monospace: true },
          { label: "Itens Enviados", value: "12 itens" },
          { label: "Prazo Informado", value: "5 dias úteis" },
          { label: "Pagamento", value: "28 dias DDL" },
        ],
        footerNote:
          "Nossa equipe de suprimentos analisará as propostas. Caso selecionada, você receberá a confirmação formal.",
      };

    case "proposal_award":
      return {
        subject:
          "[Compra+] Proposta Aprovada & Dados Cadastrais - RFQ-2026-0089 - TechSul Materiais",
        badgeText: "PROPOSTA APROVADA",
        badgeTone: "success",
        codeChip: "RFQ-2026-0089",
        heading: "Proposta vencedora selecionada",
        leadText:
          "A cotação RFQ-2026-0089 teve sua proposta aprovada. Confira os dados comerciais e bancários para emissão do pedido:",
        infoRows: [
          { label: "Fornecedor", value: "TechSul Materiais Elétricos (12.345.678/0001-90)", accent: true },
          { label: "Valor Total Aprovado", value: "R$ 32.480,00", accent: true },
          { label: "Entrega / Pagamento", value: "5 dias úteis · 28 dias DDL" },
          { label: "Banco / Agência / Conta", value: "Itaú (341) · Ag 0412 · CC 98765-4" },
          { label: "Chave PIX", value: "12.345.678/0001-90", monospace: true },
        ],
        ctaLabel: "Abrir pedidos no Compra+",
        ctaUrl: `${baseUrl}/compras/pedidos`,
        footerNote:
          "Os dados bancários acima foram validados no envio da proposta.",
      };

    case "public_request":
      return {
        subject:
          "[Compra+] Nova Solicitação Externa: EXT-2026-0034 - Obra Residencial Alfa",
        badgeText: "SOLICITAÇÃO EXTERNA",
        badgeTone: "brand",
        codeChip: "EXT-2026-0034",
        heading: "Nova solicitação pelo portal externo",
        leadText:
          "Lucas Almeida enviou uma nova solicitação de compra através do portal externo:",
        leadHighlight: "EXT-2026-0034 • Cimento e ferragens para fundação",
        infoRows: [
          { label: "Solicitante", value: "Lucas Almeida · (11) 98765-4321", accent: true },
          { label: "Empresa / Unidade", value: "Obra Residencial Alfa" },
          { label: "Prioridade", value: "Alta" },
          { label: "Valor Estimado", value: "R$ 8.950,00", accent: true },
        ],
        table: {
          title: "Itens solicitados",
          headers: ["Descrição", "Qtd", "Unidade", "Est. Unit."],
          rows: [
            ["Cimento CP II-E-32 Saco 50kg", "120", "SC", "R$ 34,50"],
            ["Vergalhão CA-50 10mm Barra 12m", "90", "BR", "R$ 53,44"],
          ],
        },
        ctaLabel: "Visualizar solicitação no Compra+",
        ctaUrl: `${baseUrl}/compras/solicitacoes`,
        footerNote:
          "Acesse a plataforma para revisar os itens e iniciar a aprovação.",
      };

    case "sync_summary":
      return {
        subject:
          "[Compra+] 3 novas solicitações sincronizadas do ERP",
        badgeText: "SINCRONIZAÇÃO ERP",
        badgeTone: "brand",
        codeChip: "3 SCs",
        heading: "Novas solicitações sincronizadas",
        leadText:
          "A integração automática importou 3 solicitações de compra (14 itens no total) às 14:30.",
        infoRows: [
          { label: "Total Importado", value: "3 solicitações · 14 itens", accent: true },
          { label: "Origem", value: "ERP Corporativo (Protheus / Sienge)" },
        ],
        table: {
          title: "Solicitações importadas",
          headers: ["Código ERP", "Descrição", "Solicitante", "Itens"],
          rows: [
            ["ERP-009412", "Compra de EPIs para equipe de campo", "Mariana Costa", "6"],
            ["ERP-009413", "Locação de andaimes tubulares", "Rafael Souza", "3"],
            ["ERP-009414", "Cabos de rede Cat6 e patch panels", "Tiago Lima", "5"],
          ],
        },
        ctaLabel: "Abrir solicitações no Compra+",
        ctaUrl: `${baseUrl}/compras/solicitacoes`,
        footerNote:
          "Sincronização automática concluída com sucesso.",
      };

    case "obra_request":
      return {
        subject:
          "[Compra+] Nova Solicitação de Obra: Residencial Parque Sul (OBR-REQ-018)",
        badgeText: "APROVAÇÃO DE OBRA",
        badgeTone: "warning",
        codeChip: "OBR-REQ-018",
        heading: "Nova solicitação de criação de obra",
        leadText:
          "Fernanda Oliveira solicitou a abertura da obra Residencial Parque Sul para receber compras:",
        infoRows: [
          { label: "Protocolo", value: "OBR-REQ-018", monospace: true },
          { label: "Nome Sugerido", value: "Residencial Parque Sul", accent: true },
          { label: "Empresa / Filial", value: "VNMB Construtora LTDA" },
          { label: "Endereço do Canteiro", value: "Av. das Nações Unidas, 4500 - São Paulo/SP" },
          { label: "Gestor Indicado", value: "Eng. Marcos Paulo" },
          { label: "Solicitante", value: "Fernanda Oliveira (fernanda@vnmb.com.br)" },
        ],
        ctaLabel: "Revisar e aprovar obra",
        ctaUrl: `${baseUrl}/obras?tab=pendentes`,
        footerNote:
          "Acesse o Compra+ com perfil de compradora/admin para aprovar e definir os aprovadores.",
      };

    case "obra_approved":
      return {
        subject:
          "[Compra+] Obra Aprovada: Residencial Parque Sul (OBR-2026-018)",
        badgeText: "OBRA LIBERADA",
        badgeTone: "success",
        codeChip: "OBR-2026-018",
        heading: "Obra aprovada e liberada!",
        leadText:
          "A obra Residencial Parque Sul (OBR-2026-018) foi aprovada pela equipe de compras e já pode receber solicitações:",
        infoRows: [
          { label: "Código da Obra", value: "OBR-2026-018", monospace: true },
          { label: "Nome Oficial", value: "Residencial Parque Sul", accent: true },
          { label: "Empresa / Filial", value: "VNMB Construtora LTDA" },
          { label: "Gestor Responsável", value: "Eng. Marcos Paulo" },
        ],
        ctaLabel: "Abrir solicitação de compra",
        ctaUrl: `${baseUrl}/solicitacao-externa`,
        footerNote:
          "Mensagem automática de confirmação do Compra+.",
      };

    case "obra_rejected":
      return {
        subject:
          "[Compra+] Solicitação de Obra não aprovada: Galpão Logístico B (OBR-REQ-019)",
        badgeText: "NÃO APROVADA",
        badgeTone: "danger",
        codeChip: "OBR-REQ-019",
        heading: "Solicitação de obra não aprovada",
        leadText:
          "Olá, Fernanda Oliveira. Sua solicitação para criar a obra Galpão Logístico B (OBR-REQ-019) não foi aprovada:",
        infoRows: [
          { label: "Protocolo", value: "OBR-REQ-019", monospace: true },
          { label: "Obra Solicitada", value: "Galpão Logístico B" },
        ],
        alertBox: {
          tone: "danger",
          label: "Motivo informado",
          text: "Obra já cadastrada no sistema sob o código OBR-2026-012 (Galpão B - Barueri). Utilize o centro de custo existente.",
        },
        footerNote:
          "Em caso de dúvidas, entre em contato com o setor de compras.",
      };
  }
}

function buildCompraMaisEmailShell(params: {
  subject: string;
  badgeText: string;
  badgeTone: EmailBadgeTone;
  codeChip?: string;
  heading: string;
  leadHtml: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
  logoOptions?: WelcomeEmailHtmlOptions;
}): string {
  const compraMaisLogoImg = `<img src="${escapeHtml(params.logoOptions?.compraMaisLogoSrc || COMPRA_MAIS_LOGO_URL)}" alt="Compra+" height="24" style="display:inline-block;vertical-align:middle;height:24px;width:auto;border:0;" />`;
  const vnmbLogoImg = `<img src="${escapeHtml(params.logoOptions?.vnmbLogoSrc || VNMB_LOGO_URL)}" alt="VNMB" height="14" style="display:inline-block;vertical-align:middle;height:14px;width:auto;border:0;" />`;

  const badge = BADGE_STYLES[params.badgeTone];
  const codeChipHtml = params.codeChip
    ? `<span style="display: inline-block; font-size: 11.5px; font-weight: 700; color: #171717; background-color: #F5F3F3; padding: 4px 10px; border-radius: 9999px; margin-right: 6px; vertical-align: middle;">${escapeHtml(params.codeChip)}</span>`
    : "";

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td align="left" style="vertical-align: middle;">
              <a href="${escapeHtml(sanitizeHttpUrl(params.ctaUrl, DEFAULT_WELCOME_EMAIL_DATA.platformUrl))}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 11px 22px; border-radius: 9999px; background-color: #007D79; color: #FFFFFF; font-size: 13px; font-weight: 600; text-decoration: none;">
                ${escapeHtml(params.ctaLabel)}
              </a>
            </td>
          </tr>
          ${
            params.footerNote
              ? `<tr><td align="left" style="padding-top: 12px; font-size: 11.5px; color: #737373; line-height: 1.5;">${escapeHtml(params.footerNote)}</td></tr>`
              : ""
          }
        </table>`
      : params.footerNote
        ? `<p style="margin: 0; font-size: 11.5px; color: #737373; line-height: 1.5;">${escapeHtml(params.footerNote)}</p>`
        : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.subject)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    body, table, td, p, h1, span, div, a, li, th {
      font-family: ${EMAIL_FONT_STACK} !important;
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFFFF; font-family: ${EMAIL_FONT_STACK}; color: #171717; -webkit-font-smoothing: antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #FFFFFF; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #FFFFFF;">
          <tr>
            <td style="padding: 0 0 20px 0; border-bottom: 1px solid #F3F4F6;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="left" style="vertical-align: middle;">
                    ${compraMaisLogoImg}
                    <span style="display: inline-block; width: 1px; height: 14px; background-color: #E5E7EB; margin: 0 10px; vertical-align: middle;"></span>
                    ${vnmbLogoImg}
                  </td>
                  <td align="right" style="vertical-align: middle;">
                    ${codeChipHtml}
                    <span style="display: inline-block; padding: 3px 9px; border-radius: 9999px; background-color: ${badge.bg}; color: ${badge.color}; font-size: 10px; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; vertical-align: middle;">
                      ${escapeHtml(params.badgeText)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding: 24px 0 0 0;">
              <h1 style="margin: 0 0 6px 0; font-size: 20px; font-weight: 700; color: #171717; letter-spacing: -0.02em;">
                ${escapeHtml(params.heading)}
              </h1>
              <p style="margin: 0 0 20px 0; font-size: 13.5px; color: #525252; line-height: 1.5;">
                ${params.leadHtml}
              </p>

              ${params.bodyHtml}
              ${ctaHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderInfoBoxHtml(rows: EmailCellItem[]): string {
  const rowsHtml = rows
    .map((row, idx) => {
      const border = idx < rows.length - 1 ? "border-bottom: 1px solid #F3F4F6;" : "";
      const valueHtml = row.monospace
        ? `<div style="display: inline-block; padding: 4px 10px; border-radius: 6px; background-color: #F4F4F5; border: 1px solid #E4E4E7; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; font-weight: 700; color: #171717; letter-spacing: 0.02em;">${escapeHtml(row.value)}</div>`
        : `<div style="font-size: 13.5px; font-weight: ${row.accent ? "700" : "600"}; color: ${row.accent ? "#007D79" : "#171717"};">${escapeHtml(row.value)}</div>`;

      return `<tr>
        <td style="padding: 12px 16px; ${border}">
          <div style="font-size: 10px; font-weight: 600; color: #737373; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 3px;">
            ${escapeHtml(row.label)}
          </div>
          ${valueHtml}
        </td>
      </tr>`;
    })
    .join("");

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #E5E7EB; border-radius: 12px; border-collapse: separate; overflow: hidden; margin-bottom: 20px;">
    ${rowsHtml}
  </table>`;
}

export function buildWelcomeEmailHtml(
  data: WelcomeEmailData = DEFAULT_WELCOME_EMAIL_DATA,
  options: WelcomeEmailHtmlOptions = {},
): string {
  const profile =
    WELCOME_ROLE_CAPABILITIES[data.role] ?? WELCOME_ROLE_CAPABILITIES.solicitante;
  const permissionsHtml = profile.permissions
    .map(
      (item) =>
        `<li style="margin: 0 0 6px 0; font-size: 13px; color: #262626; line-height: 1.5;">${escapeHtml(item)}</li>`,
    )
    .join("");

  const credentialsBox = renderInfoBoxHtml([
    { label: "Perfil de Acesso", value: profile.label, accent: true },
    { label: "E-mail de Acesso", value: data.email },
    { label: "Senha Provisória", value: data.temporaryPassword, monospace: true },
  ]);

  const permissionsBox = `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #E5E7EB; border-radius: 12px; border-collapse: separate; overflow: hidden; margin-bottom: 24px;">
    <tr>
      <td style="padding: 14px 16px;">
        <div style="font-size: 10px; font-weight: 600; color: #737373; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">
          O que você pode fazer no Compra+
        </div>
        <ul style="margin: 0; padding: 0 0 0 18px;">
          ${permissionsHtml}
        </ul>
      </td>
    </tr>
  </table>`;

  return buildCompraMaisEmailShell({
    subject: buildWelcomeEmailSubject(data),
    badgeText: "ACESSO LIBERADO",
    badgeTone: "brand",
    heading: `Bem-vindo ao Compra+, ${data.recipientName}`,
    leadHtml: `Sua conta na plataforma de gestão de compras e suprimentos foi criada com o perfil <strong style="color: #171717; font-weight: 600;">${escapeHtml(profile.label)}</strong>. ${escapeHtml(profile.summary)}`,
    bodyHtml: credentialsBox + permissionsBox,
    ctaLabel: "Acessar o Compra+",
    ctaUrl: data.platformUrl,
    logoOptions: options,
  });
}

export function buildStandardEmailHtml(
  type: Exclude<EmailTemplateType, "welcome">,
  options: WelcomeEmailHtmlOptions = {},
): string {
  const vm = getStandardEmailViewModel(type);

  const infoBox = renderInfoBoxHtml(vm.infoRows);

  const tableHtml = vm.table
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #E5E7EB; border-radius: 12px; border-collapse: separate; overflow: hidden; margin-bottom: 24px;">
        <tr>
          <td colspan="${vm.table.headers.length}" style="padding: 12px 16px 8px 16px; border-bottom: 1px solid #F3F4F6;">
            <div style="font-size: 10px; font-weight: 600; color: #737373; text-transform: uppercase; letter-spacing: 0.05em;">
              ${escapeHtml(vm.table.title)}
            </div>
          </td>
        </tr>
        <tr>
          ${vm.table.headers
            .map(
              (h) =>
                `<th align="left" style="padding: 9px 12px; font-size: 11px; font-weight: 600; color: #737373; background-color: #FAFAFA; border-bottom: 1px solid #E5E7EB;">${escapeHtml(h)}</th>`,
            )
            .join("")}
        </tr>
        ${vm.table.rows
          .map(
            (row, rIdx) => `<tr>
              ${row
                .map(
                  (cell, cIdx) =>
                    `<td style="padding: 10px 12px; font-size: 12.5px; color: ${cIdx === 0 ? "#171717" : "#525252"}; font-weight: ${cIdx === 0 ? "600" : "500"}; ${rIdx < vm.table!.rows.length - 1 ? "border-bottom: 1px solid #F3F4F6;" : ""}">${escapeHtml(cell)}</td>`,
                )
                .join("")}
            </tr>`,
          )
          .join("")}
      </table>`
    : "";

  const alertHtml = vm.alertBox
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border: 1px solid #FECACA; background-color: #FEF2F2; border-radius: 12px; border-collapse: separate; overflow: hidden; margin-bottom: 24px;">
        <tr>
          <td style="padding: 12px 16px;">
            <div style="font-size: 10px; font-weight: 700; color: #991B1B; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">
              ${escapeHtml(vm.alertBox.label)}
            </div>
            <div style="font-size: 13px; color: #7F1D1D; line-height: 1.5;">
              ${escapeHtml(vm.alertBox.text)}
            </div>
          </td>
        </tr>
      </table>`
    : "";

  const leadHtml = vm.leadHighlight
    ? `${escapeHtml(vm.leadText)} <strong style="color: #171717; font-weight: 600;">${escapeHtml(vm.leadHighlight)}</strong>`
    : escapeHtml(vm.leadText);

  return buildCompraMaisEmailShell({
    subject: vm.subject,
    badgeText: vm.badgeText,
    badgeTone: vm.badgeTone,
    codeChip: vm.codeChip,
    heading: vm.heading,
    leadHtml,
    bodyHtml: infoBox + tableHtml + alertHtml,
    ctaLabel: vm.ctaLabel,
    ctaUrl: vm.ctaUrl,
    footerNote: vm.footerNote,
    logoOptions: options,
  });
}
