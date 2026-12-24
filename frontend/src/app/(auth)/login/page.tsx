import type { Metadata } from "next";
import { AuthLayout } from "@/components/portal/AuthLayout";
import { SignInForm } from "@/components/portal/SignInForm";
import { client } from "@/config/client";

export const metadata: Metadata = { title: "Login", robots: { index: false } };

// Sab ka ek hi login: backend batata hai ke is email ka kaunsa portal hai.
export default function LoginPage() {
  return (
    <AuthLayout label="Login" title="Welcome back." text={`For blood bank staff and the ${client.name} team.`}>
      <SignInForm />
    </AuthLayout>
  );
}
