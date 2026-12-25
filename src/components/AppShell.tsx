"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, IndianRupee, User, X } from "lucide-react";
import { useRokda } from "@/lib/store";
import { MascotAvatar } from "./MascotAvatar";
import { NoteGaddiIcon } from "./NoteGaddiIcon";
import { OnboardingGate } from "./OnboardingGate";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { state, persona, t, popup, dismissPopup, recordBackOut, recordPayAnyway, addHabit } = useRokda();
  const [customOpen, setCustomOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("");

  // Root "/" and "/join" render full-width pages without the mobile app nav shell
  if (pathname === "/" || pathname.startsWith("/join")) {
    return <>{children}</>;
  }

  // Dynamic post-spend chips: user's top BKL habits + amount-aware suggestions (zero hardcoded list)
  const dynamicChips = React.useMemo(() => {
    const fromHistory = [...state.habits]
      .sort((a, b) => b.count - a.count)
      .map((h) => h.label)
      .filter(Boolean);
    const amt = popup?.amountInr ?? 100;
    const contextual =
      amt <= 40
        ? ["Chai", "Snacks", "Auto"]
        : amt <= 200
          ? ["Snacks", "Cold Drink", "Auto", "Food"]
          : ["Food", "Shopping", "Outing", "Bills"];
    return Array.from(new Set([...fromHistory, ...contextual])).slice(0, 4);
  }, [state.habits, popup?.amountInr]);

  if (!state.onboarded) {
    return (
      <div className="app-shell">
        <OnboardingGate />
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Top Bar — Brand + User Profile (Settings live inside Profile) */}
      <header className="topbar">
        <Link href="/app" className="brand-mark">
          <NoteGaddiIcon size={26} />
          {t.brand}
        </Link>
        <Link href="/settings" className="icon-btn" aria-label="Profile">
          <User size={14} />
          {state.signedIn ? state.userName.split(" ")[0] : "Profile"}
        </Link>
      </header>

      {/* Main Page View */}
      <main className="page-body">{children}</main>

      {/* Clean 3-Tab Bottom Navigation: Home · BKL · Vasooli */}
      <nav className="bottom-nav" aria-label="Primary Navigation">
        <Link href="/app" className={`nav-item ${pathname === "/app" ? "active" : ""}`}>
          <Home size={18} />
          <span>{t.navHome}</span>
        </Link>
        <Link href="/bkl" className={`nav-item ${pathname === "/bkl" ? "active" : ""}`}>
          <BookOpen size={18} />
          <span>{t.navBkl}</span>
        </Link>
        <Link href="/vasooli" className={`nav-item ${pathname === "/vasooli" ? "active" : ""}`}>
          <IndianRupee size={18} />
          <span>{t.navVasooli}</span>
        </Link>
      </nav>

      {/* Floating Pre-Spend / Post-Spend Heads-Up Popup */}
      {popup && popup.open && (
        <div
          style={{
            position: "fixed",
            top: 14,
            left: "50%",
            transform: "translateX(-50%)",
            width: "calc(100% - 24px)",
            maxWidth: 416,
            zIndex: 60,
            background: "#171412",
            color: "#f8f4ea",
            border: "2.5px solid #f5b82e",
            borderRadius: 16,
            padding: 14,
            boxShadow: "0 16px 36px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: "50%",
                background: "var(--bg-canvas)",
                border: "2px solid #f5b82e",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              <MascotAvatar persona={state.personaId} mood={popup.mood} size={54} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 10.5, fontWeight: 800, color: "#f5b82e", letterSpacing: "0.05em" }}>
                  ● {popup.sourceTag}
                </span>
                <button
                  onClick={dismissPopup}
                  aria-label="Close popup"
                  style={{ background: "none", border: "none", color: "#a8a29e", cursor: "pointer" }}
                >
                  <X size={16} />
                </button>
              </div>
              <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.3, marginTop: 4 }}>
                “{popup.roastLine}”
              </div>
            </div>
          </div>

          {popup.type === "post_spend" ? (
            <div style={{ marginTop: 12 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {dynamicChips.map((chip) => (
                  <button
                    key={chip}
                    className="duo-btn"
                    style={{ padding: "7px 11px", fontSize: 11.5 }}
                    onClick={() => {
                      addHabit({
                        upiId: popup.upiId || "merchant@upi",
                        label: chip,
                        amountInr: popup.amountInr,
                        count: 1,
                        source: "popup",
                      });
                      setCustomOpen(false);
                      dismissPopup();
                    }}
                  >
                    {chip}
                  </button>
                ))}
                <button
                  className="duo-btn ghost"
                  style={{ padding: "7px 11px", fontSize: 11.5 }}
                  onClick={() => setCustomOpen((o) => !o)}
                >
                  + Other
                </button>
              </div>
              {customOpen && (
                <form
                  style={{ display: "flex", gap: 6, marginTop: 8 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = customLabel.trim();
                    if (!clean) return;
                    addHabit({
                      upiId: popup.upiId || "merchant@upi",
                      label: clean,
                      amountInr: popup.amountInr,
                      count: 1,
                      source: "popup",
                    });
                    setCustomLabel("");
                    setCustomOpen(false);
                    dismissPopup();
                  }}
                >
                  <input
                    className="input-box"
                    style={{ padding: "7px 10px", fontSize: 12 }}
                    placeholder="What was it for?"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="duo-btn" style={{ padding: "7px 12px", fontSize: 11.5 }}>
                    Save
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button
                className="duo-btn"
                style={{ flex: 1, padding: "9px 10px", fontSize: 12 }}
                onClick={() => {
                  recordBackOut(popup.amountInr > 0 ? popup.amountInr : 150);
                  dismissPopup();
                }}
              >
                {popup.amountInr > 0 ? `${persona.backOutLabel} (+₹${popup.amountInr})` : persona.backOutLabel}
              </button>
              <button
                className="duo-btn danger"
                style={{ padding: "9px 12px", fontSize: 12 }}
                onClick={() => {
                  recordPayAnyway();
                  dismissPopup();
                }}
              >
                {persona.payAnywayLabel}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
