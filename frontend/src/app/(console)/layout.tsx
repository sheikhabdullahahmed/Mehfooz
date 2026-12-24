import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { template: "%s | Staff portal", default: "Staff portal" },
  robots: { index: false },
};

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return children;
}
