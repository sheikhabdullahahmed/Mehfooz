import type { Metadata } from "next";
import { PageShell } from "@/components/PageShell";
import { DonorProfile } from "./DonorProfile";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <PageShell
      active="profile"
      appHeader={null}
      mainClassName="flex flex-1 flex-col gap-3 px-3 pt-3 pb-[110px] md:flex-row md:flex-wrap md:gap-[18px] md:p-0"
    >
      <DonorProfile />
    </PageShell>
  );
}
