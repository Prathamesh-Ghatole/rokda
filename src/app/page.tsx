import type { Metadata, Viewport } from "next";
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

export default function Page() {
  return <Landing />;
}
