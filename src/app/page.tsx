import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { Welcome } from "@/components/shell/Welcome";
import { isOpen } from "@/lib/access";
import { readSession } from "@/lib/session";
import { Landing } from "@/components/landing/Landing";

const title = "Rokda: bolkar kharcha likho";
const description = "Paisa tera, hisaab mera. Say what you spent in your own language and Rokda writes it down, then teases you before you waste more. Runs on Sarvam AI.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", siteName: "Rokda", locale: "en_IN" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#ffffff", maximumScale: 5 };

export const dynamic = "force-dynamic"; // whether Rokda is open is decided when it runs, not when it is built

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  if (isOpen()) return <Landing />;
  const { next } = await searchParams;
  const to = typeof next === "string" && /^\/[a-z]/.test(next) ? next : "/home";
  if (await readSession()) redirect(to);
  return <Welcome closed={to} />;
}
