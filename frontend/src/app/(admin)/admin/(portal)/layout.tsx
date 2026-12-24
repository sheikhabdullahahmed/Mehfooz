import { AdminProvider } from "@/components/portal/AdminProvider";

export default function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  return <AdminProvider>{children}</AdminProvider>;
}
