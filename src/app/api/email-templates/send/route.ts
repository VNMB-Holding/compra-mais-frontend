import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import {
  buildWelcomeEmailHtml,
  buildWelcomeEmailSubject,
  WELCOME_ROLE_CAPABILITIES,
  type WelcomeEmailData,
} from "@/lib/emailTemplates";
import type { UserRole } from "@/types/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidRole(role: unknown): role is UserRole {
  return typeof role === "string" && role in WELCOME_ROLE_CAPABILITIES;
}

async function getCompraMaisLogoAttachment() {
  try {
    const logoPath = path.join(
      process.cwd(),
      "public",
      "images",
      "compra-mais-logo.png",
    );
    const buffer = await readFile(logoPath);
    return {
      filename: "compra-mais-logo.png",
      content: buffer.toString("base64"),
      content_id: "compra-mais-logo",
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  let body: Partial<WelcomeEmailData>;
  try {
    body = (await request.json()) as Partial<WelcomeEmailData>;
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 },
    );
  }

  const recipientName = body.recipientName?.trim() || "";
  const email = body.email?.trim() || "";
  const temporaryPassword = body.temporaryPassword?.trim() || "";
  const platformUrl =
    body.platformUrl?.trim() || "https://compra-mais.vnmbholding.com";
  const role: UserRole = isValidRole(body.role) ? body.role : "solicitante";

  if (!recipientName) {
    return NextResponse.json(
      { error: "Informe o nome do destinatário." },
      { status: 400 },
    );
  }

  if (!email || !EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: "Informe um e-mail de destino válido." },
      { status: 400 },
    );
  }

  if (!temporaryPassword) {
    return NextResponse.json(
      { error: "Informe a senha provisória." },
      { status: 400 },
    );
  }

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) {
    return NextResponse.json(
      {
        error:
          "RESEND_API_KEY não configurada. Adicione RESEND_API_KEY e RESEND_FROM no .env.local para enviar e-mails.",
      },
      { status: 503 },
    );
  }

  const from =
    process.env.RESEND_FROM?.trim() ||
    "Compra+ <notificacoes@vnmbholding.com>";

  const payload: WelcomeEmailData = {
    recipientName,
    email,
    temporaryPassword,
    role,
    platformUrl,
  };

  const logoAttachment = await getCompraMaisLogoAttachment();
  const subject = buildWelcomeEmailSubject(payload);
  const html = buildWelcomeEmailHtml(
    payload,
    logoAttachment ? { compraMaisLogoSrc: "cid:compra-mais-logo" } : {},
  );

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject,
        html,
        ...(logoAttachment ? { attachments: [logoAttachment] } : {}),
      }),
    });

    const data = (await resendResponse.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
      error?: { message?: string };
    };

    if (!resendResponse.ok) {
      return NextResponse.json(
        {
          error:
            data.message ||
            data.error?.message ||
            "Falha ao enviar e-mail pelo Resend.",
        },
        { status: resendResponse.status },
      );
    }

    return NextResponse.json({
      success: true,
      id: data.id,
      to: email,
      subject,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Erro inesperado ao enviar e-mail.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
