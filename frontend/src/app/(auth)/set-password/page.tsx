import type { Metadata } from "next";
import { SetPassword } from "./SetPassword";

export const metadata: Metadata = { title: "Set your password", robots: { index: false }, referrer: "no-referrer" };

export default function SetPasswordPage() {
  return <SetPassword />;
}
