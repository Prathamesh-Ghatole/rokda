import Link from "next/link";
import { MascotAvatar } from "@/components/MascotAvatar";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        background: "var(--bg-canvas)",
      }}
    >
      <div
        className="card-receipt"
        style={{
          width: "100%",
          maxWidth: 340,
          textAlign: "center",
          borderTop: "3px solid var(--accent-sindoor)",
          padding: "24px 20px",
          fontFamily: "var(--font-mono)",
        }}
      >
        <div className="devanagari-eyebrow" style={{ color: "var(--accent-sindoor)" }}>
          पन्ना नहीं मिला
        </div>
        <div style={{ fontSize: 36, fontWeight: 800, marginTop: 4, color: "var(--ink)" }}>404</div>
        <div style={{ display: "flex", justifyContent: "center", margin: "12px 0" }}>
          <MascotAvatar mood="suspicious" size={92} />
        </div>
        <p style={{ fontFamily: "var(--font-body)", fontSize: 13.5, color: "var(--ink-2)", lineHeight: 1.55, marginBottom: 18 }}>
          Yeh receipt bahi-khata mein nahi mili. Wapas khata khol.
        </p>
        <Link href="/bkl" className="duo-btn" style={{ width: "100%" }}>
          Back to Bahi-Khata →
        </Link>
      </div>
    </div>
  );
}
