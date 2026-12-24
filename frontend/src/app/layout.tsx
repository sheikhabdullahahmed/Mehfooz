import type { Metadata } from "next";
import type { CSSProperties } from "react";
import localFont from "next/font/local";
import { client } from "@/config/client";
import { readableOn } from "@/lib/color";
import "./globals.css";

const geist = localFont({
  src: "./fonts/Geist.woff2",
  weight: "100 900",
  variable: "--font-geist",
});

export const metadata: Metadata = {
  title: { default: client.name, template: `%s | ${client.name}` },
  description: `${client.name} gets a blood donor to the hospital.`,
};

const brandVars = {
  "--accent": client.accent,
  "--accent-dark": client.accentDark,
  "--on-accent": readableOn(client.accent),
} as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} antialiased`} style={brandVars}>
      <body className="min-h-screen">
        {children}
      </body>
    </html>
  );
}
