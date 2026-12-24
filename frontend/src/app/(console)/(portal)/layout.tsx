import { StaffProvider } from "@/components/portal/StaffProvider";

export default function StaffPortalLayout({ children }: { children: React.ReactNode }) {
  return <StaffProvider>{children}</StaffProvider>;
}
