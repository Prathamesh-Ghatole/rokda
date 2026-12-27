import type { Metadata } from "next";
import "./globals.css";
import { RokdaProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Rokda",
  description: "The Rokda App",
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
