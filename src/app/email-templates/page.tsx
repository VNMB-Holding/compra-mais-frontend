import React from "react";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { EmailTemplatesView } from "@/components/email/EmailTemplatesView";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Templates de E-mail | Compra+",
  description:
    "Pré-visualização e geração de HTML do template de boas-vindas e envio de credenciais do Compra+.",
};

export default function EmailTemplatesPage() {
  return (
    <div className={plusJakarta.className}>
      <EmailTemplatesView />
    </div>
  );
}
