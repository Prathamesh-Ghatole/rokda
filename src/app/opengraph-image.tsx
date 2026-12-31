import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#f7f8f7",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "56px 72px",
          fontFamily: "sans-serif",
          color: "#0f1714",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 620 }}>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#047857", marginBottom: 12 }}>
            ROKDA · BAHI-KHATA &amp; VASOOLI
          </div>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.05, letterSpacing: "-0.03em" }}>
            Pause before you tap Pay.
          </div>
          <div style={{ fontSize: 26, color: "#3d4d46", marginTop: 22, lineHeight: 1.45 }}>
            Pre-spend Indian 1-liner roasts, ruled Bahi-Khata habit memory, and instant WhatsApp Vasooli splits.
          </div>
          <div
            style={{
              marginTop: 28,
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 20,
              fontWeight: 700,
              color: "#047857",
            }}
          >
            <span>Powered by Sarvam AI</span>
            <span>·</span>
            <span>rokda-preview.vercel.app</span>
          </div>
        </div>

        {/* Thermal Receipt Mock */}
        <div
          style={{
            width: 380,
            background: "#ffffff",
            border: "3px solid #0f1714",
            borderTop: "8px solid #059669",
            padding: "28px 26px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 800, textAlign: "center", borderBottom: "2px dashed #0f1714", paddingBottom: 12 }}>
            SUNDAY WRAPPED
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19 }}>
            <span>Tapri (14x)</span>
            <span style={{ fontWeight: 800, color: "#dc2626" }}>₹252</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19 }}>
            <span>Monster Can (6x)</span>
            <span style={{ fontWeight: 800, color: "#dc2626" }}>₹750</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 19 }}>
            <span>Late-night Biryani</span>
            <span style={{ fontWeight: 800, color: "#dc2626" }}>₹420</span>
          </div>
          <div
            style={{
              borderTop: "2px dashed #0f1714",
              paddingTop: 14,
              marginTop: 4,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontSize: 20, fontWeight: 800 }}>SAVED</span>
            <span style={{ fontSize: 32, fontWeight: 800, color: "#059669" }}>₹2,150</span>
          </div>
          <div
            style={{
              marginTop: 8,
              alignSelf: "center",
              border: "3px solid #059669",
              color: "#047857",
              padding: "6px 14px",
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: "0.08em",
            }}
          >
            PAISA VASOOL
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
