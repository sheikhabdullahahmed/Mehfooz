import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { template: "%s | Super admin", default: "Super admin" },
  robots: { index: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return children;
}
