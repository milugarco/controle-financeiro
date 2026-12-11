import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finanças a Dois",
  description: "Controle financeiro compartilhado para o casal.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body><ThemeProvider>{children}</ThemeProvider></body></html>;
}
