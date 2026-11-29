import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NovaTek AI | Your AI Business Operating System",
  description: "Manage customers, products, orders, quotes, invoices, expenses, and everyday business tasks with multilingual AI from NovaTek Business Solutions.",
  applicationName: "NovaTek AI Business",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
