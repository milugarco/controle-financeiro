import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finanças a Dois",
  description: "Controle financeiro compartilhado para o casal."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
