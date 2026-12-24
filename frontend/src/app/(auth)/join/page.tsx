import type { Metadata } from "next";
import { AuthLayout } from "@/components/portal/AuthLayout";
import { JoinFlow } from "./JoinFlow";

export const metadata: Metadata = { title: "Join" };

// Donor aur family ka login: phone par code. Naya number ho to donor bannay ka form.
export default function JoinPage() {
  return (
    <AuthLayout label="Donors and families" title="One message can save a life." text="Sign in with your mobile number. No password needed.">
      <JoinFlow />
    </AuthLayout>
  );
}
