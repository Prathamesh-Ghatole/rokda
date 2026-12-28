"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MascotAvatar } from "@/components/MascotAvatar";
import { OnboardingGate } from "@/components/OnboardingGate";
import RokdaAppContent from "@/components/phone-sim/RokdaAppContent";
import { useRokda } from "@/lib/store";
import { BrandLogo, type BrandKey } from "@/components/phone-sim/BrandLogos";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";
import { ArrowLeft } from "lucide-react";
import {
  ROKDA_APP,
  SHOPPING_APPS,
  getDemoApp,
  getPaymentApp,
  type DemoApp,
  type DemoItem,
  type PaymentApp,
  type PaymentAppId,
} from "@/lib/demo-apps";

type PhoneSimulatorProps = {
  className?: string;
};

type Screen =
  | { kind: "home" }
  | { kind: "rokda-app" }
  | { kind: "app"; appId: string }
  | { kind: "payment-picker"; appId: string; amount: number }
  | {
      kind: "payment-checkout";
      appId: string;
      paymentId: PaymentAppId;
      amount: number;
    }
  | {
      kind: "payment-success";
      appId: string;
      paymentId: PaymentAppId;
      amount: number;
    };

type Overlay =
  | { kind: "none" }
  | { kind: "intervention-on-add"; appId: string; itemIdx: number }
  | {
      kind: "intervention-on-pay";
      appId: string;
      paymentId: PaymentAppId;
      amount: number;
    }
  | {
      kind: "payment-processing";
      appId: string;
      paymentId: PaymentAppId;
      amount: number;
    }
  | { kind: "install-hint" }
  | { kind: "success-toast"; amount: number }
  | { kind: "system-toast"; text: string }
  | { kind: "camera-easter" };

type LoggedTxn = {
  appId: string;
  amount: number;
  merchant: string;
  paymentId: PaymentAppId;
};

type RokdaState = {
  loggedTxns: LoggedTxn[];
};

type CartLine = { appId: string; itemIdx: number };

// --- Tokens -----------------------------------------------------------------

const INK = "#0f1714";
const EMERALD = "#059669";
const EMERALD_BRIGHT = "#10b981";
const SINDOOR = "#dc2626";
const PHONE_BG_TOP = "#1a2332";
const PHONE_BG_BOTTOM = "#0d1521";
const STATUS_BAR_HEIGHT = 24;
const DOCK_HEIGHT = 68;
const NAV_HEIGHT = 40;
const HOME_INDICATOR_STRIP = 8;
// Phone dims are computed dynamically in the component (see usePhoneDims).
// These constants only act as the initial SSR fallback.
const DEFAULT_SCREEN_W = 320;
const DEFAULT_SCREEN_H = 780;

/** Returns phone dimensions that grow with the viewport, clamped to look right. */
function usePhoneDims(): { screenW: number; screenH: number; innerW: number; innerH: number } {
  const [dims, setDims] = React.useState({
    screenW: DEFAULT_SCREEN_W,
    screenH: DEFAULT_SCREEN_H,
    bezel: 10,
  });

  React.useEffect(() => {
    const update = () => {
      if (typeof window === "undefined") return;
      // visualViewport reflects the *actual* usable area after the URL bar
      // hides/shows on mobile and after fullscreen enters/exits. Fall back to
      // window.inner* on browsers without the API.
      const vv = window.visualViewport;
      const vw = Math.round(vv?.width ?? window.innerWidth);
      const vh = Math.round(vv?.height ?? window.innerHeight);
      // Phone viewports (<=560px): fill the entire device screen edge-to-edge.
      // No bezel reserve so the app reads as a native fullscreen app.
      if (vw <= 560) {
        setDims({ screenW: vw, screenH: vh, bezel: 0 });
        return;
      }
      // Desktop / tablet: keep the framed phone look, sized so the whole page
      // fits in the viewport without a scrollbar. Reserve matches the actual
      // vertical padding of /app/page.tsx (16px top + 72px bottom + safety).
      const PAGE_V_RESERVE = 104;
      const PAGE_H_RESERVE = 32; // attribution is position:fixed, doesn't claim flex space
      const availH = Math.max(420, vh - PAGE_V_RESERVE);
      const availW = Math.max(280, vw - PAGE_H_RESERVE);
      const ASPECT = 2.0;
      let h = availH;
      let w = h / ASPECT;
      if (w > availW) {
        w = availW;
        h = w * ASPECT;
      }
      // Hard clamp so tiny viewports don't produce ugly phones — but keep the
      // ceiling low enough that there's no page overflow at common 720p+.
      w = Math.min(Math.max(w, 280), 520);
      h = Math.min(Math.max(h, 420), 1040);
      setDims({ screenW: Math.round(w), screenH: Math.round(h), bezel: 10 });
    };
    // Debounced resize: coalesces the storm of resize events browsers fire
    // around fullscreen toggles + URL-bar collapses, then runs after settle.
    let settleId: number | null = null;
    const scheduleUpdate = () => {
      if (settleId !== null) window.clearTimeout(settleId);
      settleId = window.setTimeout(() => {
        settleId = null;
        update();
      }, 60);
    };
    update();
    window.addEventListener("resize", scheduleUpdate);
    window.addEventListener("orientationchange", scheduleUpdate);
    document.addEventListener("fullscreenchange", scheduleUpdate);
    window.visualViewport?.addEventListener("resize", scheduleUpdate);
    window.visualViewport?.addEventListener("scroll", scheduleUpdate);
    return () => {
      if (settleId !== null) window.clearTimeout(settleId);
      window.removeEventListener("resize", scheduleUpdate);
      window.removeEventListener("orientationchange", scheduleUpdate);
      document.removeEventListener("fullscreenchange", scheduleUpdate);
      window.visualViewport?.removeEventListener("resize", scheduleUpdate);
      window.visualViewport?.removeEventListener("scroll", scheduleUpdate);
    };
  }, []);

  return {
    screenW: dims.screenW,
    screenH: dims.screenH,
    innerW: dims.screenW - dims.bezel * 2,
    innerH: dims.screenH - dims.bezel * 2,
  };
}

// --- System apps (decorative) ----------------------------------------------

type SystemApp = {
  id: string;
  label: string;
  brand: BrandKey;
};

const SYSTEM_APPS: SystemApp[] = [
  { id: "phone", label: "Phone", brand: "phone" },
  { id: "messages", label: "Messages", brand: "messages" },
  { id: "camera", label: "Camera", brand: "camera" },
  { id: "whatsapp", label: "WhatsApp", brand: "whatsapp" },
];

function getSystemApp(id: string): SystemApp | undefined {
  return SYSTEM_APPS.find((a) => a.id === id);
}

// --- Hooks ------------------------------------------------------------------

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}

function useLiveClock(): { time: string; date: string } {
  const [state, setState] = useState<{ time: string; date: string }>(() =>
    formatNow(),
  );
  useEffect(() => {
    const id = window.setInterval(() => setState(formatNow()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return state;
}

function formatNow(): { time: string; date: string } {
  const d = new Date();
  const hh = d.getHours().toString().padStart(2, "0");
  const mm = d.getMinutes().toString().padStart(2, "0");
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const date = `${weekdays[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
  return { time: `${hh}:${mm}`, date };
}

// --- Component --------------------------------------------------------------

export function PhoneSimulator({ className }: PhoneSimulatorProps) {
  const [screen, setScreen] = useState<Screen>({ kind: "home" });
  const [overlay, setOverlay] = useState<Overlay>({ kind: "none" });
  const { state: rokdaStore, logTransaction } = useRokda();
  // Rokda is "installed" iff the user has signed in AND completed onboarding
  // inside the real OnboardingGate rendered on the "rokda-app" screen.
  const rokdaInstalled = rokdaStore.signedIn && rokdaStore.onboarded;
  const [rokda, setRokda] = useState<RokdaState>({
    loggedTxns: [],
  });

  const [cart, setCart] = useState<CartLine[]>([]);

  const [shaking, setShaking] = useState(false);
  const [navFlash, setNavFlash] = useState<
    "back" | "home" | "recents" | null
  >(null);

  const reducedMotion = usePrefersReducedMotion();
  const { time: clock, date: clockDate } = useLiveClock();
  const { screenW: SCREEN_W, screenH: SCREEN_H, innerW: INNER_W, innerH: INNER_H } = usePhoneDims();
  const timers = useRef<number[]>([]);

  // After Google OAuth redirect returns the user to /app (signed in), auto-jump
  // back into the Rokda app view so the user continues the onboarding/dashboard
  // flow where they left off — instead of being dumped on the phone home.
  const autoOpenedRokdaRef = useRef(false);
  useEffect(() => {
    if (autoOpenedRokdaRef.current) return;
    if (rokdaStore.signedIn) {
      autoOpenedRokdaRef.current = true;
      setScreen({ kind: "rokda-app" });
    }
  }, [rokdaStore.signedIn]);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }, []);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  const idleHintArmed = useRef(true);
  useEffect(() => {
    if (!idleHintArmed.current) return;
    if (rokdaInstalled) return;
    const id = window.setTimeout(() => {
      if (!idleHintArmed.current) return;
      if (rokdaInstalled) return;
      setShaking(true);
      window.setTimeout(() => setShaking(false), 500);
      idleHintArmed.current = false;
    }, 3000);
    return () => window.clearTimeout(id);
  }, [rokdaInstalled]);

  // --- Actions --------------------------------------------------------------

  const shakeRokda = useCallback(() => {
    if (reducedMotion) return;
    setShaking(true);
    window.setTimeout(() => setShaking(false), 500);
  }, [reducedMotion]);

  const goHome = useCallback(() => {
    clearAllTimers();
    setOverlay({ kind: "none" });
    setScreen({ kind: "home" });
  }, [clearAllTimers]);

  const openRokda = useCallback(() => {
    idleHintArmed.current = false;
    setScreen({ kind: "rokda-app" });
  }, []);

  const openShoppingApp = useCallback(
    (appId: string) => {
      idleHintArmed.current = false;
      if (!rokdaInstalled) {
        setOverlay({ kind: "install-hint" });
        shakeRokda();
        schedule(() => setOverlay({ kind: "none" }), 1800);
        return;
      }
      setScreen({ kind: "app", appId });
      setOverlay({ kind: "none" });
    },
    [rokdaInstalled, schedule, shakeRokda],
  );

  const openSystemApp = useCallback(
    (id: string) => {
      idleHintArmed.current = false;
      if (!rokdaInstalled) {
        setOverlay({ kind: "install-hint" });
        shakeRokda();
        schedule(() => setOverlay({ kind: "none" }), 1800);
        return;
      }
      // Camera app → monkey selfie easter egg for 2s, then clear.
      if (id === "camera") {
        setOverlay({ kind: "camera-easter" });
        schedule(() => setOverlay({ kind: "none" }), 2000);
        return;
      }
      setOverlay({
        kind: "system-toast",
        text: "Yeh demo mein kaam nahi karta, shopping apps try kar.",
      });
      schedule(() => setOverlay({ kind: "none" }), 1600);
    },
    [rokdaInstalled, schedule, shakeRokda],
  );

  // --- Shopping flow --------------------------------------------------------

  const tapAddItem = useCallback((appId: string, itemIdx: number) => {
    setOverlay({ kind: "intervention-on-add", appId, itemIdx });
  }, []);

  // Intervention #1 → Band kar → close app, back to phone home.
  const addDismiss = useCallback(() => {
    setOverlay({ kind: "none" });
    setScreen({ kind: "home" });
  }, []);

  // Intervention #1 → Phir bhi dunga → close intervention, add to cart.
  const addContinue = useCallback((appId: string, itemIdx: number) => {
    setCart((c) => [...c, { appId, itemIdx }]);
    setOverlay({ kind: "none" });
  }, []);

  const cartTotalFor = useCallback(
    (appId: string) => {
      const app = getDemoApp(appId);
      if (!app) return 0;
      return cart
        .filter((c) => c.appId === appId)
        .reduce((sum, c) => sum + (app.items[c.itemIdx]?.price ?? 0), 0);
    },
    [cart],
  );

  const goToPaymentPicker = useCallback(
    (appId: string) => {
      const amount = cartTotalFor(appId);
      if (amount <= 0) return;
      setScreen({ kind: "payment-picker", appId, amount });
    },
    [cartTotalFor],
  );

  const choosePaymentApp = useCallback(
    (appId: string, paymentId: PaymentAppId, amount: number) => {
      setScreen({ kind: "payment-checkout", appId, paymentId, amount });
    },
    [],
  );

  const tapPay = useCallback(
    (appId: string, paymentId: PaymentAppId, amount: number) => {
      setOverlay({
        kind: "intervention-on-pay",
        appId,
        paymentId,
        amount,
      });
    },
    [],
  );

  // Intervention #2 → Band kar → go home, payment cancelled, clear cart for that app.
  const payDismiss = useCallback(
    (appId: string) => {
      setCart((c) => c.filter((x) => x.appId !== appId));
      setOverlay({ kind: "none" });
      setScreen({ kind: "home" });
    },
    [],
  );

  // Intervention #2 → Phir bhi dunga → proceed with payment.
  const payContinue = useCallback(
    (appId: string, paymentId: PaymentAppId, amount: number) => {
      const app = getDemoApp(appId);
      if (!app) {
        goHome();
        return;
      }
      setOverlay({ kind: "payment-processing", appId, paymentId, amount });
      schedule(() => {
        setScreen({ kind: "payment-success", appId, paymentId, amount });
        setOverlay({ kind: "none" });
      }, 1000);
      schedule(() => {
        setRokda((r) => ({
          ...r,
          loggedTxns: [
            ...r.loggedTxns,
            {
              appId,
              amount,
              merchant: app.label,
              paymentId,
            },
          ],
        }));
        // Also push into the global Rokda store so the Home "Spent this week"
        // card, streak flame, and BKL totals reflect this simulated spend.
        logTransaction({
          upiId: `${appId}@upi`,
          merchant: app.label,
          label: `${app.label} order`,
          amountInr: amount,
          source: `sim_${paymentId}`,
        });
        setCart((c) => c.filter((x) => x.appId !== appId));
        setOverlay({ kind: "success-toast", amount });
      }, 1400);
      schedule(() => {
        setOverlay({ kind: "none" });
        setScreen({ kind: "home" });
      }, 3400);
    },
    [goHome, logTransaction, schedule],
  );

  const resetAll = useCallback(() => {
    clearAllTimers();
    idleHintArmed.current = true;
    setScreen({ kind: "home" });
    setOverlay({ kind: "none" });
    setCart([]);
    setRokda({ loggedTxns: [] });
  }, [clearAllTimers]);

  const flashNav = useCallback((btn: "back" | "home" | "recents") => {
    setNavFlash(btn);
    window.setTimeout(() => setNavFlash(null), 300);
  }, []);

  const onNavBack = useCallback(() => {
    flashNav("back");
    if (overlay.kind !== "none") {
      setOverlay({ kind: "none" });
      return;
    }
    switch (screen.kind) {
      case "home":
        return;
      case "payment-checkout":
        setScreen({
          kind: "payment-picker",
          appId: screen.appId,
          amount: screen.amount,
        });
        return;
      case "payment-picker":
        setScreen({ kind: "app", appId: screen.appId });
        return;
      case "payment-success":
        goHome();
        return;
      default:
        goHome();
    }
  }, [flashNav, goHome, overlay.kind, screen]);

  const onNavHome = useCallback(() => {
    flashNav("home");
    goHome();
  }, [flashNav, goHome]);

  const onNavRecents = useCallback(() => {
    flashNav("recents");
  }, [flashNav]);

  // --- Derived --------------------------------------------------------------

  const currentApp: DemoApp | null = useMemo(() => {
    if (screen.kind === "app") return getDemoApp(screen.appId) ?? null;
    if (screen.kind === "payment-picker") return getDemoApp(screen.appId) ?? null;
    if (screen.kind === "payment-checkout") return getDemoApp(screen.appId) ?? null;
    if (screen.kind === "payment-success") return getDemoApp(screen.appId) ?? null;
    return null;
  }, [screen]);

  const currentCartForApp = useMemo(() => {
    if (screen.kind !== "app") return [];
    return cart.filter((c) => c.appId === screen.appId);
  }, [cart, screen]);

  const currentCartTotal = useMemo(() => {
    if (!currentApp) return 0;
    return currentCartForApp.reduce(
      (sum, c) => sum + (currentApp.items[c.itemIdx]?.price ?? 0),
      0,
    );
  }, [currentApp, currentCartForApp]);

  const txnCount = rokda.loggedTxns.length;

  // --- Render ---------------------------------------------------------------

  return (
    <div
      className={className}
      style={{
        display: "inline-flex",
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 16,
        fontFamily: "var(--font-display, system-ui, sans-serif)",
        position: "relative",
        flexWrap: "wrap",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          display: "inline-flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
        }}
      >
        <style>{`
          .sim-noscroll::-webkit-scrollbar { display: none; width: 0; height: 0; }
          /* On real phones (<=560px) strip the bezel so the app fills the device edge-to-edge like a native install. */
          @media (max-width: 560px) {
            .rokda-phone-frame {
              border-radius: 0 !important;
              padding: 0 !important;
              box-shadow: none !important;
              background: #000 !important;
            }
          }
        `}</style>
        <div
          role="group"
          aria-label="Rokda live demo phone"
          className="rokda-phone-frame"
          style={{
            width: SCREEN_W,
            height: SCREEN_H,
            background: "#0b0b0b",
            borderRadius: 42,
            padding: 10,
            boxShadow: `
              0 2px 0 #1a1a1a inset,
              0 -2px 0 #000 inset,
              0 20px 40px -10px rgba(0,0,0,0.55),
              0 8px 16px -4px rgba(0,0,0,0.45)
            `,
            position: "relative",
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              left: -3,
              top: 110,
              width: 3,
              height: 70,
              background: "#1a1a1a",
              borderRadius: "2px 0 0 2px",
            }}
          />
          <div
            aria-hidden
            style={{
              position: "absolute",
              right: -3,
              top: 140,
              width: 3,
              height: 46,
              background: "#1a1a1a",
              borderRadius: "0 2px 2px 0",
            }}
          />

          {/* Inner screen */}
          <div
            style={{
              width: INNER_W,
              height: INNER_H,
              background: `linear-gradient(180deg, ${PHONE_BG_TOP} 0%, ${PHONE_BG_BOTTOM} 100%)`,
              borderRadius: 32,
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              aria-hidden
              style={{
                position: "absolute",
                top: 10,
                left: "50%",
                transform: "translateX(-50%)",
                width: 9,
                height: 9,
                background: "#000",
                borderRadius: 999,
                border: "1px solid #222",
                zIndex: 40,
              }}
            />

            <StatusBar time={clock} />

            {/* Screen content region. Reserves space for dock ONLY on home,
                so apps get the full height between status bar and nav. */}
            <div
              style={{
                position: "absolute",
                top: STATUS_BAR_HEIGHT,
                left: 0,
                right: 0,
                bottom:
                  (screen.kind === "home" ? DOCK_HEIGHT : 0) +
                  NAV_HEIGHT +
                  HOME_INDICATOR_STRIP,
                overflow: "hidden",
              }}
            >
              {screen.kind === "home" && (
                <HomeScreen
                  clockTime={clock}
                  clockDate={clockDate}
                  shoppingApps={SHOPPING_APPS}
                  rokdaInstalled={rokdaInstalled}
                  txnCount={txnCount}
                  shaking={shaking}
                  reducedMotion={reducedMotion}
                  onTapRokda={openRokda}
                  onTapShopping={openShoppingApp}
                  onTapSystem={openSystemApp}
                />
              )}

              {screen.kind === "rokda-app" && <RokdaAppScreen />}

              {screen.kind === "app" && currentApp && (
                <ShoppingAppScreen
                  app={currentApp}
                  cart={currentCartForApp}
                  cartTotal={currentCartTotal}
                  onBack={goHome}
                  onAdd={(i) => tapAddItem(currentApp.id, i)}
                  onPay={() => goToPaymentPicker(currentApp.id)}
                />
              )}

              {screen.kind === "payment-picker" && currentApp && (
                <PaymentPicker
                  app={currentApp}
                  amount={screen.amount}
                  onPick={(pid) =>
                    choosePaymentApp(currentApp.id, pid, screen.amount)
                  }
                  onBack={() => setScreen({ kind: "app", appId: currentApp.id })}
                />
              )}

              {screen.kind === "payment-checkout" && currentApp && (
                <PaymentCheckout
                  app={currentApp}
                  paymentApp={getPaymentApp(screen.paymentId)!}
                  amount={screen.amount}
                  onBack={() =>
                    setScreen({
                      kind: "payment-picker",
                      appId: currentApp.id,
                      amount: screen.amount,
                    })
                  }
                  onPay={() =>
                    tapPay(currentApp.id, screen.paymentId, screen.amount)
                  }
                />
              )}

              {screen.kind === "payment-success" && currentApp && (
                <PaymentSuccess
                  app={currentApp}
                  paymentApp={getPaymentApp(screen.paymentId)!}
                  amount={screen.amount}
                />
              )}

              {overlay.kind === "intervention-on-add" && (
                <RokdaOverlay
                  reducedMotion={reducedMotion}
                  variant="open"
                  app={getDemoApp(overlay.appId)!}
                  goalName={rokdaStore.goalName}
                  goalAmount={rokdaStore.goalAmountInr}
                  onDismiss={addDismiss}
                  onContinue={() =>
                    addContinue(overlay.appId, overlay.itemIdx)
                  }
                />
              )}

              {overlay.kind === "intervention-on-pay" && (
                <RokdaOverlay
                  reducedMotion={reducedMotion}
                  variant="pay"
                  app={getDemoApp(overlay.appId)!}
                  goalName={rokdaStore.goalName}
                  goalAmount={rokdaStore.goalAmountInr}
                  onDismiss={() => payDismiss(overlay.appId)}
                  onContinue={() =>
                    payContinue(overlay.appId, overlay.paymentId, overlay.amount)
                  }
                />
              )}

              {overlay.kind === "payment-processing" && (
                <PaymentProcessing amount={overlay.amount} />
              )}

              {overlay.kind === "install-hint" && (
                <HintToast
                  reducedMotion={reducedMotion}
                  text="Rokda install kar pehle, phir dekh."
                />
              )}

              {overlay.kind === "success-toast" && (
                <HintToast
                  reducedMotion={reducedMotion}
                  tone="success"
                  text={`₹${overlay.amount.toLocaleString("en-IN")} Rokda mein chadh gaya.`}
                />
              )}

              {overlay.kind === "system-toast" && (
                <HintToast reducedMotion={reducedMotion} text={overlay.text} />
              )}

              {overlay.kind === "camera-easter" && (
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 60,
                    background: "#000",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    animation: reducedMotion
                      ? undefined
                      : "rokdaFadeSlide 240ms ease-out both",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/demo/easter-monkey.jpg"
                    alt=""
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      display: "block",
                    }}
                  />
                </div>
              )}
            </div>

            {/* Dock bar (pinned apps) — only shown on phone home, hidden inside any app */}
            {screen.kind === "home" && (
              <Dock onTapSystem={openSystemApp} disabled={false} />
            )}

            {/* Android 3-button nav bar */}
            <NavBar
              flash={navFlash}
              onBack={onNavBack}
              onHome={onNavHome}
              onRecents={onNavRecents}
            />

            {/* Thin home indicator strip under nav */}
            <div
              aria-hidden
              style={{
                position: "absolute",
                bottom: 2,
                left: "50%",
                transform: "translateX(-50%)",
                width: 92,
                height: 3,
                background: "#9aa0a6",
                borderRadius: 999,
                opacity: 0.55,
                zIndex: 50,
              }}
            />
          </div>
        </div>

      </div>

      <style jsx>{`
        @keyframes rokdaSlideFromTop {
          from { transform: translateY(-100%); }
          to { transform: translateY(0); }
        }
        @keyframes rokdaFadeSlide {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes rokdaShake {
          0%, 100% { transform: translateX(0); }
          15% { transform: translateX(-4px) rotate(-3deg); }
          30% { transform: translateX(4px) rotate(3deg); }
          45% { transform: translateX(-3px) rotate(-2deg); }
          60% { transform: translateX(3px) rotate(2deg); }
          75% { transform: translateX(-2px); }
        }
        @keyframes rokdaScreenIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes rokdaSpin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default PhoneSimulator;

// --- Status bar -------------------------------------------------------------

function StatusBar({ time }: { time: string }) {
  return (
    <div
      style={{
        height: STATUS_BAR_HEIGHT,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 18px",
        color: "#ffffff",
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.02em",
        position: "relative",
        zIndex: 30,
      }}
    >
      <span style={{ fontVariantNumeric: "tabular-nums" }}>{time}</span>
      <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
        <span
          style={{
            fontSize: 8.5,
            fontWeight: 800,
            letterSpacing: "0.04em",
            padding: "1px 4px",
            border: "1px solid #fff",
            borderRadius: 3,
            lineHeight: 1,
          }}
        >
          5G
        </span>
        <SignalIcon />
        <WifiIcon />
        <BatteryIcon />
      </span>
    </div>
  );
}

function SignalIcon() {
  return (
    <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden>
      <rect x="0" y="7" width="2.5" height="3" fill="#fff" />
      <rect x="3.75" y="5" width="2.5" height="5" fill="#fff" />
      <rect x="7.5" y="2.5" width="2.5" height="7.5" fill="#fff" />
      <rect x="11.25" y="0" width="2.5" height="10" fill="#fff" opacity="0.5" />
    </svg>
  );
}

function WifiIcon() {
  return (
    <svg width="13" height="10" viewBox="0 0 13 10" aria-hidden>
      <path d="M6.5 2C3.5 2 1.3 3.8 0.5 4.8l1.2 1.2C2.5 5.2 4.3 3.8 6.5 3.8s4 1.4 4.8 2.2L12.5 4.8C11.7 3.8 9.5 2 6.5 2z" fill="#fff" />
      <path d="M6.5 5C4.9 5 3.6 5.9 2.9 6.6L4.2 7.9c0.5-0.5 1.4-1.1 2.3-1.1s1.8 0.6 2.3 1.1L10.1 6.6C9.4 5.9 8.1 5 6.5 5z" fill="#fff" />
      <circle cx="6.5" cy="9" r="1" fill="#fff" />
    </svg>
  );
}

function BatteryIcon() {
  return (
    <svg width="22" height="11" viewBox="0 0 22 11" aria-hidden>
      <rect x="0.5" y="0.5" width="18" height="10" rx="2" stroke="#fff" strokeWidth="1" fill="none" />
      <rect x="2" y="2" width="14" height="7" rx="1" fill="#fff" />
      <rect x="19.5" y="3.5" width="2" height="4" rx="0.5" fill="#fff" />
    </svg>
  );
}

// --- Home screen (clock widget + 4x3 grid) ----------------------------------

function HomeScreen({
  clockTime,
  clockDate,
  shoppingApps,
  rokdaInstalled,
  txnCount,
  shaking,
  reducedMotion,
  onTapRokda,
  onTapShopping,
  onTapSystem,
}: {
  clockTime: string;
  clockDate: string;
  shoppingApps: DemoApp[];
  rokdaInstalled: boolean;
  txnCount: number;
  shaking: boolean;
  reducedMotion: boolean;
  onTapRokda: () => void;
  onTapShopping: (id: string) => void;
  onTapSystem: (id: string) => void;
}) {
  const phone = getSystemApp("phone")!;
  const messages = getSystemApp("messages")!;
  const camera = getSystemApp("camera")!;
  const whatsapp = getSystemApp("whatsapp")!;

  const findShop = (id: string) => shoppingApps.find((a) => a.id === id)!;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        animation: reducedMotion ? undefined : "rokdaScreenIn 250ms ease",
      }}
    >
      {/* Clock widget */}
      <div style={{ padding: "14px 16px 10px", textAlign: "center" }}>
        <div
          style={{
            fontSize: 44,
            fontWeight: 800,
            color: "#ffffff",
            lineHeight: 1,
            letterSpacing: "-0.03em",
            fontVariantNumeric: "tabular-nums",
            textShadow: "0 2px 6px rgba(0,0,0,0.3)",
          }}
        >
          {clockTime}
        </div>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: "rgba(255,255,255,0.72)",
            marginTop: 4,
            letterSpacing: "0.02em",
          }}
        >
          {clockDate}
        </div>
      </div>

      {/* App grid: 4 cols x 3 rows */}
      <div
        style={{
          padding: "6px 14px 0",
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          rowGap: 10,
          columnGap: 6,
        }}
      >
        {/* Row 1: Rokda, Phone, Messages, WhatsApp */}
        <RokdaTile
          label={ROKDA_APP.label}
          onClick={onTapRokda}
          shaking={shaking && !reducedMotion}
          installed={rokdaInstalled}
          txnCount={txnCount}
        />
        <BrandTile brand={phone.brand} label={phone.label} onClick={() => onTapSystem(phone.id)} />
        <BrandTile brand={messages.brand} label={messages.label} onClick={() => onTapSystem(messages.id)} />
        <BrandTile brand={whatsapp.brand} label={whatsapp.label} onClick={() => onTapSystem(whatsapp.id)} />

        {/* Row 2: Camera, Swiggy, Zomato, Blinkit */}
        <BrandTile brand={camera.brand} label={camera.label} onClick={() => onTapSystem(camera.id)} />
        <BrandTile brand="swiggy" label={findShop("swiggy").label} onClick={() => onTapShopping("swiggy")} />
        <BrandTile brand="zomato" label={findShop("zomato").label} onClick={() => onTapShopping("zomato")} />
        <BrandTile brand="blinkit" label={findShop("blinkit").label} onClick={() => onTapShopping("blinkit")} />

        {/* Row 3: Amazon, Myntra, Meesho, (empty / placeholder slot) */}
        <BrandTile brand="amazon" label={findShop("amazon").label} onClick={() => onTapShopping("amazon")} />
        <BrandTile brand="myntra" label={findShop("myntra").label} onClick={() => onTapShopping("myntra")} />
        <BrandTile brand="meesho" label={findShop("meesho").label} onClick={() => onTapShopping("meesho")} />
        <span />
      </div>

      <div style={{ flex: 1 }} />

      <div
        style={{
          color: "rgba(255,255,255,0.5)",
          fontSize: 9.5,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          fontWeight: 700,
          textAlign: "center",
          fontFamily: "var(--font-mono, ui-monospace, monospace)",
          paddingBottom: 4,
        }}
      >
        {rokdaInstalled
          ? "Koi bhi app khol, Bhai aa jaata hai"
          : "Rokda tap kar, setup ek minute lagta hai"}
      </div>
    </div>
  );
}

// --- Tiles ------------------------------------------------------------------

function BrandTile({
  brand,
  label,
  onClick,
}: {
  brand: BrandKey;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open ${label}`}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 0,
        fontFamily: "inherit",
      }}
    >
      <BrandLogo brand={brand} size={46} />
      <span
        style={{
          fontSize: 9,
          fontWeight: 600,
          color: "#ffffff",
          letterSpacing: "0.01em",
          textShadow: "0 1px 2px rgba(0,0,0,0.5)",
          maxWidth: 58,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </span>
    </button>
  );
}

function RokdaTile({
  label,
  onClick,
  shaking,
  installed,
  txnCount,
}: {
  label: string;
  onClick: () => void;
  shaking?: boolean;
  installed: boolean;
  txnCount: number;
}) {
  const size = 46;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open ${label}`}
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        background: "none",
        border: "none",
        cursor: "pointer",
        padding: 0,
        fontFamily: "inherit",
        animation: shaking ? "rokdaShake 500ms cubic-bezier(.36,.07,.19,.97)" : undefined,
        opacity: installed ? 1 : 0.9,
      }}
    >
      <span
        style={{
          position: "relative",
          width: size,
          height: size,
          background: EMERALD,
          borderRadius: 10,
          boxShadow: "0 6px 14px -4px rgba(16,185,129,0.55), 0 2px 4px rgba(0,0,0,0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          lineHeight: 1,
          overflow: "hidden",
        }}
      >
        <NoteGaddiIcon size={Math.round(size * 0.78)} />
        {installed && (
          <span
            aria-hidden
            style={{
              position: "absolute",
              bottom: -2,
              right: -2,
              width: 12,
              height: 12,
              background: EMERALD_BRIGHT,
              border: "2px solid #0d1521",
              borderRadius: 999,
            }}
          />
        )}
        {installed && txnCount > 0 && (
          <span
            aria-hidden
            style={{
              position: "absolute",
              top: -5,
              right: -5,
              minWidth: 16,
              height: 16,
              padding: "0 4px",
              background: SINDOOR,
              color: "#fff",
              border: "2px solid #0d1521",
              borderRadius: 999,
              fontSize: 9,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 1,
            }}
          >
            {txnCount}
          </span>
        )}
      </span>
      <span
        style={{
          fontSize: 9,
          fontWeight: 700,
          color: "#ffffff",
          letterSpacing: "0.01em",
          textShadow: "0 1px 2px rgba(0,0,0,0.5)",
        }}
      >
        {label}
      </span>
    </button>
  );
}

// --- Dock -------------------------------------------------------------------

function Dock({
  onTapSystem,
  disabled,
}: {
  onTapSystem: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: NAV_HEIGHT + HOME_INDICATOR_STRIP,
        left: 0,
        right: 0,
        height: DOCK_HEIGHT,
        background: "rgba(255,255,255,0.08)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        borderTopLeftRadius: 18,
        borderTopRightRadius: 18,
        borderTop: "1px solid rgba(255,255,255,0.12)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
        padding: "0 12px",
        zIndex: 45,
        pointerEvents: disabled ? "none" : "auto",
        opacity: disabled ? 0.55 : 1,
        transition: "opacity 180ms ease",
      }}
    >
      {SYSTEM_APPS.map((app) => (
        <button
          key={app.id}
          type="button"
          onClick={() => onTapSystem(app.id)}
          aria-label={`Open ${app.label}`}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <BrandLogo brand={app.brand} size={48} />
        </button>
      ))}
    </div>
  );
}

// --- Nav bar ----------------------------------------------------------------

function NavBar({
  flash,
  onBack,
  onHome,
  onRecents,
}: {
  flash: "back" | "home" | "recents" | null;
  onBack: () => void;
  onHome: () => void;
  onRecents: () => void;
}) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: HOME_INDICATOR_STRIP,
        left: 0,
        right: 0,
        height: NAV_HEIGHT,
        background: "rgba(0,0,0,0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-around",
        zIndex: 46,
      }}
    >
      <NavBtn kind="back" active={flash === "back"} onClick={onBack} />
      <NavBtn kind="home" active={flash === "home"} onClick={onHome} />
      <NavBtn kind="recents" active={flash === "recents"} onClick={onRecents} />
    </div>
  );
}

function NavBtn({
  kind,
  active,
  onClick,
}: {
  kind: "back" | "home" | "recents";
  active: boolean;
  onClick: () => void;
}) {
  const label = kind === "back" ? "Back" : kind === "home" ? "Home" : "Recent apps";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      style={{
        width: 48,
        height: 32,
        background: active ? "rgba(255,255,255,0.22)" : "transparent",
        border: "none",
        borderRadius: 8,
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 0,
        transition: "background 120ms ease",
      }}
    >
      {kind === "back" && (
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden>
          <polygon
            points="13,3 5,10 13,17"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {kind === "home" && (
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden>
          <circle cx="10" cy="10" r="7" fill="none" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      )}
      {kind === "recents" && (
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden>
          <rect x="3" y="3" width="14" height="14" rx="1.5" fill="none" stroke="#ffffff" strokeWidth="1.5" />
        </svg>
      )}
    </button>
  );
}

// --- Rokda app (real OnboardingGate + real content inside phone frame) ------

function RokdaAppScreen() {
  const { state, hydrated } = useRokda();
  const signedIn =
    state.signedIn ||
    (Boolean(state.userEmail) && state.userEmail !== "john.doe@example.com");
  const ready = hydrated && signedIn && state.onboarded;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "var(--bg-canvas, #f5efe1)",
        animation: "rokdaScreenIn 220ms ease",
        overflow: "hidden",
      }}
    >
      {!ready && (
        <div
          className="sim-noscroll"
          style={{
            position: "absolute",
            inset: 0,
            overflowY: "auto",
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
            msOverflowStyle: "none",
          }}
        >
          <OnboardingGate />
        </div>
      )}
      {ready && <RokdaAppContent />}
    </div>
  );
}

// --- Shopping app screen (multi-item) ---------------------------------------

function ShoppingAppScreen({
  app,
  cart,
  cartTotal,
  onBack,
  onAdd,
  onPay,
}: {
  app: DemoApp;
  cart: CartLine[];
  cartTotal: number;
  onBack: () => void;
  onAdd: (itemIdx: number) => void;
  onPay: () => void;
}) {
  const hasCart = cart.length > 0;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#ffffff",
        display: "flex",
        flexDirection: "column",
        animation: "rokdaScreenIn 250ms ease",
      }}
    >
      <div
        style={{
          background: app.appBarBg,
          color: app.appBarFg,
          padding: "12px 14px",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to home"
          style={{
            background: "none",
            border: "none",
            color: app.appBarFg,
            fontSize: 18,
            cursor: "pointer",
            padding: 0,
            fontWeight: 800,
          }}
        >
          <ArrowLeft size={18} />
        </button>
        <BrandLogo brand={app.id as BrandKey} size={28} />
        <div style={{ fontWeight: 900, fontSize: 15, letterSpacing: "0.01em" }}>
          {app.label}
        </div>
      </div>

      <div
        className="sim-noscroll"
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "12px 12px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
          paddingBottom: hasCart ? 60 : 12,
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        <div
          style={{
            fontSize: 9.5,
            fontWeight: 700,
            color: "#666",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            fontFamily: "var(--font-mono, ui-monospace, monospace)",
          }}
        >
          Recommended for you
        </div>

        {app.items.map((item, idx) => (
          <ItemCard
            key={idx}
            brand={app.id as BrandKey}
            item={item}
            onAdd={() => onAdd(idx)}
          />
        ))}
      </div>

      {hasCart && (
        <button
          type="button"
          onClick={onPay}
          style={{
            position: "absolute",
            left: 12,
            right: 12,
            bottom: 10,
            background: INK,
            color: "#ffffff",
            border: `2px solid ${INK}`,
            borderRadius: 2,
            boxShadow: `3px 3px 0 ${EMERALD}`,
            padding: "11px 12px",
            fontFamily: "var(--font-display)",
            fontWeight: 900,
            fontSize: 13,
            cursor: "pointer",
            letterSpacing: "0.04em",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            zIndex: 20,
          }}
        >
          <span>Cart · {cart.length} item{cart.length > 1 ? "s" : ""}</span>
          <span>Pay ₹{cartTotal.toLocaleString("en-IN")}</span>
        </button>
      )}
    </div>
  );
}

function ItemCard({
  brand,
  item,
  onAdd,
}: {
  brand: BrandKey;
  item: DemoItem;
  onAdd: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        border: "1.5px solid #e5e7eb",
        borderRadius: 8,
        padding: "8px 10px",
        background: "#ffffff",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}
    >
      <span
        style={{
          width: 48,
          height: 48,
          flexShrink: 0,
          borderRadius: 6,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: `linear-gradient(135deg, #f5f5f5 0%, #ececec 100%)`,
          border: "1px solid #e5e7eb",
        }}
      >
        <BrandLogo brand={brand} size={36} />
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 800,
            color: INK,
            lineHeight: 1.2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={item.name}
        >
          {item.name}
        </div>
        {item.vendor && (
          <div style={{ fontSize: 10, color: "#666", fontWeight: 600, marginTop: 1 }}>
            {item.vendor}
          </div>
        )}
        <div style={{ fontSize: 13, fontWeight: 900, color: INK, marginTop: 2 }}>
          ₹{item.price.toLocaleString("en-IN")}
        </div>
      </div>
      <button
        type="button"
        onClick={onAdd}
        style={{
          background: EMERALD,
          color: "#ffffff",
          border: `1.5px solid ${INK}`,
          borderRadius: 2,
          boxShadow: `2px 2px 0 ${INK}`,
          padding: "5px 9px",
          fontFamily: "var(--font-display)",
          fontWeight: 900,
          fontSize: 10.5,
          cursor: "pointer",
          letterSpacing: "0.05em",
          flexShrink: 0,
        }}
      >
        + Add
      </button>
    </div>
  );
}

// --- Payment picker ---------------------------------------------------------

function PaymentPicker({
  app,
  amount,
  onPick,
  onBack,
}: {
  app: DemoApp;
  amount: number;
  onPick: (id: PaymentAppId) => void;
  onBack: () => void;
}) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "#ffffff",
        display: "flex",
        flexDirection: "column",
        animation: "rokdaScreenIn 250ms ease",
      }}
    >
      <div
        style={{
          background: "#f7f8f7",
          padding: "12px 14px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          style={{
            background: "none",
            border: "none",
            color: INK,
            fontSize: 18,
            cursor: "pointer",
            padding: 0,
            fontWeight: 800,
          }}
        >
          <ArrowLeft size={18} />
        </button>
        <div style={{ fontWeight: 900, fontSize: 14, color: INK }}>Payment</div>
      </div>

      <div style={{ padding: "16px 14px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#666",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          Paying {app.label}
        </div>
        <div style={{ fontSize: 28, fontWeight: 900, color: INK }}>
          ₹{amount.toLocaleString("en-IN")}
        </div>

        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            color: INK,
            marginTop: 8,
          }}
        >
          Payment kaise karega?
        </div>

        <PaymentTile
          brand="phonepe"
          label="PhonePe"
          subtitle="UPI · linked bank account"
          onClick={() => onPick("phonepe")}
        />
        <PaymentTile
          brand="gpay"
          label="Google Pay"
          subtitle="UPI · linked bank account"
          onClick={() => onPick("gpay")}
        />
      </div>
    </div>
  );
}

function PaymentTile({
  brand,
  label,
  subtitle,
  onClick,
}: {
  brand: BrandKey;
  label: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: "#ffffff",
        border: `2px solid ${INK}`,
        borderRadius: 2,
        boxShadow: `3px 3px 0 ${INK}`,
        padding: "11px 12px",
        cursor: "pointer",
        fontFamily: "inherit",
        textAlign: "left",
      }}
    >
      <BrandLogo brand={brand} size={42} />
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 900, color: INK }}>{label}</div>
        <div style={{ fontSize: 10.5, fontWeight: 600, color: "#666", marginTop: 1 }}>
          {subtitle}
        </div>
      </div>
      <span style={{ color: "#666", fontSize: 16, fontWeight: 900 }}>›</span>
    </button>
  );
}

// --- Payment checkout -------------------------------------------------------

function PaymentCheckout({
  app,
  paymentApp,
  amount,
  onBack,
  onPay,
}: {
  app: DemoApp;
  paymentApp: PaymentApp;
  amount: number;
  onBack: () => void;
  onPay: () => void;
}) {
  const isPhonePe = paymentApp.id === "phonepe";
  const headerBg = isPhonePe ? paymentApp.brandBg : "#ffffff";
  const headerFg = isPhonePe ? "#ffffff" : INK;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: paymentApp.checkoutBg,
        display: "flex",
        flexDirection: "column",
        animation: "rokdaScreenIn 250ms ease",
      }}
    >
      <div
        style={{
          background: headerBg,
          color: headerFg,
          padding: "12px 14px",
          display: "flex",
          alignItems: "center",
          gap: 10,
          borderBottom: isPhonePe ? "none" : "1px solid #e5e7eb",
        }}
      >
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          style={{
            background: "none",
            border: "none",
            color: headerFg,
            fontSize: 18,
            cursor: "pointer",
            padding: 0,
            fontWeight: 800,
          }}
        >
          <ArrowLeft size={18} />
        </button>
        <BrandLogo brand={paymentApp.id as BrandKey} size={26} />
        <div style={{ fontWeight: 900, fontSize: 14 }}>{paymentApp.label}</div>
      </div>

      <div
        style={{
          flex: 1,
          background: isPhonePe ? "#ffffff" : "#ffffff",
          margin: 12,
          borderRadius: 10,
          border: "1.5px solid #e5e7eb",
          padding: "16px 14px",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ fontSize: 10, fontWeight: 700, color: "#666", letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Paying to
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <BrandLogo brand={app.id as BrandKey} size={40} />
          <div>
            <div style={{ fontSize: 14, fontWeight: 900, color: INK }}>{app.label}</div>
            <div style={{ fontSize: 10.5, fontWeight: 600, color: "#666" }}>
              {app.label.toLowerCase()}@upi
            </div>
          </div>
        </div>

        <div
          style={{
            background: "#f7f8f7",
            border: "1px dashed #d4d4d4",
            borderRadius: 6,
            padding: "10px 12px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 700, color: "#666", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Amount
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: INK, marginTop: 2 }}>
            ₹{amount.toLocaleString("en-IN")}
          </div>
        </div>

        <div style={{ fontSize: 11, fontWeight: 700, color: INK, marginTop: 4 }}>
          Enter UPI PIN
          <div
            style={{
              display: "flex",
              gap: 6,
              marginTop: 6,
              justifyContent: "center",
            }}
          >
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                style={{
                  width: 28,
                  height: 32,
                  border: "1.5px solid #d4d4d4",
                  borderRadius: 4,
                  background: "#ffffff",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                  fontWeight: 900,
                  color: "#999",
                }}
              >
                {i < 4 ? "•" : ""}
              </span>
            ))}
          </div>
        </div>

        <div style={{ flex: 1 }} />
        <button
          type="button"
          onClick={onPay}
          style={{
            background: isPhonePe ? paymentApp.brandBg : "#1a73e8",
            color: "#ffffff",
            border: `2px solid ${INK}`,
            borderRadius: 2,
            boxShadow: `3px 3px 0 ${INK}`,
            padding: "12px 14px",
            fontFamily: "var(--font-display)",
            fontWeight: 900,
            fontSize: 14,
            cursor: "pointer",
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        >
          Pay ₹{amount.toLocaleString("en-IN")}
        </button>
      </div>
    </div>
  );
}

// --- Rokda overlay (notification-style sliding from top) --------------------

function RokdaOverlay({
  app,
  variant,
  goalName,
  goalAmount,
  onDismiss,
  onContinue,
  reducedMotion,
}: {
  app: DemoApp;
  variant: "open" | "pay";
  goalName: string;
  goalAmount: number;
  onDismiss: () => void;
  onContinue: () => void;
  reducedMotion: boolean;
}) {
  const safeGoalName = goalName && goalName.trim() ? goalName : "Goa Trip";
  const safeGoalAmount = goalAmount > 0 ? goalAmount : 50000;

  const title =
    variant === "open"
      ? `${app.label.toUpperCase()} OPENED`
      : "LAST CHANCE BHAI";

  const line =
    variant === "open"
      ? app.bhaiLineOnOpen
      : `Tera goal '${safeGoalName}' nahi hoga pura. ₹${safeGoalAmount.toLocaleString("en-IN")} kab bachayega?`;

  const continueLabel = "Phir bhi dunga";
  const dismissLabel = "Band kar";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rokda Bhai intervention"
      style={{
        position: "absolute",
        top: 0,
        left: 10,
        right: 10,
        marginTop: 8,
        background: INK,
        color: "#ffffff",
        border: "2.5px solid #000",
        borderRadius: 10,
        boxShadow: `6px 6px 0 rgba(0,0,0,0.5)`,
        padding: "14px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        zIndex: 60,
        animation: reducedMotion
          ? undefined
          : "rokdaSlideFromTop 300ms cubic-bezier(.2,.9,.3,1)",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <MascotAvatar mood={variant === "open" ? "suspicious" : "unhinged"} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: SINDOOR,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              fontFamily: "var(--font-mono, ui-monospace, monospace)",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 800,
              color: "#ffffff",
              lineHeight: 1.3,
              marginTop: 4,
              letterSpacing: "-0.005em",
            }}
          >
            &ldquo;{line}&rdquo;
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginTop: 2 }}>
        <button
          type="button"
          onClick={onDismiss}
          style={{
            flex: 1,
            background: EMERALD,
            color: "#ffffff",
            border: "2px solid #000",
            borderRadius: 2,
            boxShadow: "3px 3px 0 rgba(0,0,0,0.5)",
            padding: "9px 10px",
            fontFamily: "var(--font-display)",
            fontWeight: 900,
            fontSize: 12,
            cursor: "pointer",
            letterSpacing: "0.02em",
          }}
        >
          {dismissLabel}
        </button>
        <button
          type="button"
          onClick={onContinue}
          style={{
            flex: 1,
            background: "transparent",
            color: "#ffffff",
            border: "2px solid rgba(255,255,255,0.4)",
            borderRadius: 2,
            padding: "9px 10px",
            fontFamily: "var(--font-display)",
            fontWeight: 700,
            fontSize: 12,
            cursor: "pointer",
            letterSpacing: "0.02em",
          }}
        >
          {continueLabel}
        </button>
      </div>
    </div>
  );
}

// --- Payment processing + success -------------------------------------------

function PaymentProcessing({ amount }: { amount: number }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(255,255,255,0.97)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 14,
        zIndex: 70,
        animation: "rokdaScreenIn 180ms ease",
      }}
    >
      <div
        style={{
          width: 42,
          height: 42,
          border: `3px solid ${INK}`,
          borderTopColor: "transparent",
          borderRadius: 999,
          animation: "rokdaSpin 800ms linear infinite",
        }}
      />
      <div style={{ fontSize: 13, fontWeight: 800, color: INK }}>
        Processing ₹{amount.toLocaleString("en-IN")}…
      </div>
    </div>
  );
}

function PaymentSuccess({
  app,
  paymentApp,
  amount,
}: {
  app: DemoApp;
  paymentApp: PaymentApp;
  amount: number;
}) {
  const bg =
    paymentApp.id === "phonepe" ? paymentApp.brandBg : "#ffffff";
  const fg = paymentApp.id === "phonepe" ? "#ffffff" : INK;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: bg,
        color: fg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        padding: 20,
        animation: "rokdaScreenIn 220ms ease",
      }}
    >
      <div
        style={{
          width: 72,
          height: 72,
          background: EMERALD,
          color: "#fff",
          borderRadius: 999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 38,
          fontWeight: 900,
          boxShadow: "0 8px 20px -6px rgba(5,150,105,0.5)",
        }}
      >
        âœ“
      </div>
      <div style={{ fontSize: 18, fontWeight: 900 }}>Payment successful</div>
      <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.8 }}>
        ₹{amount.toLocaleString("en-IN")} · {app.label}
      </div>
      <div style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.6, letterSpacing: "0.1em", textTransform: "uppercase" }}>
        via {paymentApp.label}
      </div>
    </div>
  );
}

// --- Hint / success toast ---------------------------------------------------

function HintToast({
  text,
  tone,
  reducedMotion,
}: {
  text: string;
  tone?: "success";
  reducedMotion: boolean;
}) {
  return (
    <div
      role="status"
      style={{
        position: "absolute",
        left: 14,
        right: 14,
        bottom: 18,
        background: tone === "success" ? EMERALD : INK,
        color: "#ffffff",
        border: "2px solid #000",
        borderRadius: 2,
        boxShadow: "3px 3px 0 rgba(0,0,0,0.4)",
        padding: "10px 12px",
        fontSize: 12,
        fontWeight: 800,
        zIndex: 55,
        textAlign: "center",
        animation: reducedMotion ? undefined : "rokdaFadeSlide 220ms ease",
      }}
    >
      {text}
    </div>
  );
}
