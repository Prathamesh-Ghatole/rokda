"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useRokda } from "@/lib/store";
import { Shell } from "./shell/Shell";
import { Welcome } from "./shell/Welcome";

async function initNativeShell() {
  if (typeof window === "undefined") return;
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return;
    const { initNativeGoogle } = await import("@/lib/nativeGoogle");
    await initNativeGoogle();
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: "#ffffff" });
    await StatusBar.setStyle({ style: Style.Light });
  } catch {
    // Capacitor not available in web — safe to ignore.
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, hydrated } = useRokda();

  useEffect(() => {
    initNativeShell();
  }, []);

  if (pathname === "/" || pathname === "/install" || pathname.startsWith("/join")) return <>{children}</>;
  // Saved data loads after the first paint. Waiting avoids flashing sign-in at people who already did it.
  if (!hydrated) return <div className="rk" />;
  if (!state.onboarded) return <Welcome />;
  return <Shell>{children}</Shell>;
}
