import type { Metadata } from "next";
import "./globals.css";
import { RokdaProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "ROKDA — Desi Money Guard, BKL & Instant Vasooli",
  description:
    "Pre-spend Indian 1-liner roasts, UPI-ID Bahi-Khata habit memory, and zero-paywall bill splitting powered by Sarvam AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <RokdaProvider>
          <AppShell>{children}</AppShell>
        </RokdaProvider>
      </body>
    </html>
  );
}
