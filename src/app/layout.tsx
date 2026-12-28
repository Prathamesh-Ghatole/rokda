import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./rokda.css";
import { RokdaProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Rokda",
  description: "Track your spending by voice, in Indian languages, with a Bhai who calls you out before you overspend.",
  appleWebApp: { capable: true, title: "Rokda", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#0f1714",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning lang="en">
      <body>
        <RokdaProvider>
          <AppShell>{children}</AppShell>
        </RokdaProvider>
      </body>
    </html>
  );
}
