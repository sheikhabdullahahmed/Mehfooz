import type { Metadata } from "next";
import { TrackScreen } from "./TrackScreen";

export const metadata: Metadata = { title: "Donor on the way" };

export default function TrackPage() {
  return <TrackScreen />;
}
