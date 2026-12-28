import type { Metadata } from "next";
import { Install } from "@/components/landing/Install";

export const metadata: Metadata = { title: "Get the Rokda app", description: "Install Rokda on Android or iPhone." };

export default function Page() {
  return <Install />;
}
