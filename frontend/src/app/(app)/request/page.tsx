import type { Metadata } from "next";
import { RequestForm } from "./RequestForm";

export const metadata: Metadata = { title: "Request blood" };

export default function RequestPage() {
  return <RequestForm />;
}
