"use client";

import PhoneSimulator from "@/components/PhoneSimulator";

export default function AppPage() {
  return (
    <div
      style={{
        minHeight: "100dvh",
        width: "100%",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding:
          "calc(env(safe-area-inset-top) + 16px) 10px calc(env(safe-area-inset-bottom) + 16px)",
        background:
          "linear-gradient(180deg, rgba(10,14,12,0.96) 0%, rgba(15,23,20,0.94) 100%)",
      }}
    >
      <PhoneSimulator />
    </div>
  );
}
