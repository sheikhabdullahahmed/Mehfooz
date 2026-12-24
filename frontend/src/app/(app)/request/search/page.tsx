import type { Metadata } from "next";
import { SearchScreen } from "./SearchScreen";

export const metadata: Metadata = { title: "Finding a donor" };

export default function SearchPage() {
  return <SearchScreen />;
}
