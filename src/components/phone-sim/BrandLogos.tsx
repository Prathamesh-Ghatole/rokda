"use client";

import React from "react";
import { Phone, MessageSquare, Camera, MessageCircle } from "lucide-react";
import { NoteGaddiIcon } from "@/components/NoteGaddiIcon";

export type BrandKey =
  | "rokda"
  | "swiggy"
  | "zomato"
  | "blinkit"
  | "amazon"
  | "myntra"
  | "meesho"
  | "phonepe"
  | "gpay"
  | "phone"
  | "messages"
  | "camera"
  | "whatsapp";

type BrandLogoProps = {
  brand: BrandKey;
  size?: number;
  /** When false, no outer rounded tile is drawn (logo only, transparent bg). */
  tile?: boolean;
};

/**
 * Inline stylized app icons for demo use. All marks simplified —
 * not pixel-perfect brand assets. Attribution shown next to the phone bezel.
 */
export function BrandLogo({ brand, size = 48, tile = true }: BrandLogoProps) {
  const radius = Math.round(size * 0.22);
  const bg = TILE_BG[brand];
  const needsDarkBorder = bg === "#ffffff";

  const content = <IconContent brand={brand} size={size} />;

  if (!tile) {
    return (
      <span
        aria-hidden
        style={{
          display: "inline-flex",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {content}
      </span>
    );
  }

  return (
    <span
      aria-hidden
      style={{
        display: "inline-flex",
        width: size,
        height: size,
        background: bg,
        borderRadius: radius,
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 3px 8px -2px rgba(0,0,0,0.45), 0 1px 2px rgba(0,0,0,0.3)",
        border: needsDarkBorder ? "1px solid rgba(0,0,0,0.1)" : undefined,
        overflow: "hidden",
        flexShrink: 0,
        lineHeight: 1,
      }}
    >
      {content}
    </span>
  );
}

export const TILE_BG: Record<BrandKey, string> = {
  rokda: "#059669",
  swiggy: "#fc8019",
  zomato: "#e23744",
  blinkit: "#fff200",
  amazon: "#232f3e",
  myntra: "#ffffff",
  meesho: "#f43397",
  phonepe: "#5f259f",
  gpay: "#ffffff",
  phone: "#1aad48",
  messages: "#1e88e5",
  camera: "#1f1f1f",
  whatsapp: "#25D366",
};

const FG_FOR: Partial<Record<BrandKey, string>> = {
  myntra: "#e94e77",
  gpay: "#4285F4",
  blinkit: "#0f1714",
};

function IconContent({ brand, size }: { brand: BrandKey; size: number }) {
  // System apps → use clean Lucide icons.
  const iconPx = Math.round(size * 0.5);

  switch (brand) {
    case "rokda":
      // Use the real brand mark (pixel-art note gaddi) instead of a generic ₹ glyph.
      return <NoteGaddiIcon size={Math.round(size * 0.78)} />;
    case "phone":
      return <Phone size={iconPx} color="#ffffff" strokeWidth={2.4} fill="#ffffff" />;
    case "messages":
      return <MessageSquare size={iconPx} color="#ffffff" strokeWidth={2.2} fill="#ffffff" />;
    case "camera":
      return <Camera size={iconPx} color="#ffffff" strokeWidth={2.2} />;
    case "whatsapp":
      return <MessageCircle size={iconPx} color="#ffffff" strokeWidth={2.4} fill="#ffffff" />;
    default:
      return <LetterGlyph brand={brand} size={size} />;
  }
}

function LetterGlyph({ brand, size }: { brand: BrandKey; size: number }) {
  const { letter, letterSize, weight, italic, font } = LETTER_SPEC[brand] ?? {
    letter: "?",
    letterSize: 0.5,
    weight: 900,
    italic: false,
    font: "'Inter', system-ui, sans-serif",
  };
  const fg = FG_FOR[brand] ?? "#ffffff";

  return (
    <span
      style={{
        fontFamily: font,
        fontWeight: weight,
        fontSize: Math.round(size * letterSize),
        fontStyle: italic ? "italic" : "normal",
        color: fg,
        letterSpacing: brand === "phonepe" ? "-0.02em" : "-0.04em",
        lineHeight: 1,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        textAlign: "center",
      }}
    >
      {letter}
    </span>
  );
}

type LetterSpec = {
  letter: string;
  letterSize: number; // fraction of tile size
  weight: number;
  italic: boolean;
  font: string;
};

const LETTER_SPEC: Partial<Record<BrandKey, LetterSpec>> = {
  rokda:   { letter: "₹",  letterSize: 0.6,  weight: 900, italic: false, font: "'Inter', system-ui, sans-serif" },
  swiggy:  { letter: "S",  letterSize: 0.58, weight: 900, italic: true,  font: "'Inter', system-ui, sans-serif" },
  zomato:  { letter: "z",  letterSize: 0.62, weight: 900, italic: false, font: "'Inter', system-ui, sans-serif" },
  blinkit: { letter: "b",  letterSize: 0.58, weight: 900, italic: false, font: "'Inter', system-ui, sans-serif" },
  amazon:  { letter: "a",  letterSize: 0.58, weight: 900, italic: false, font: "'Inter', system-ui, sans-serif" },
  myntra:  { letter: "M",  letterSize: 0.58, weight: 900, italic: false, font: "'Inter', system-ui, sans-serif" },
  meesho:  { letter: "m",  letterSize: 0.6,  weight: 900, italic: false, font: "'Inter', system-ui, sans-serif" },
  phonepe: { letter: "Pe", letterSize: 0.38, weight: 900, italic: true,  font: "'Inter', system-ui, sans-serif" },
  gpay:    { letter: "G",  letterSize: 0.58, weight: 900, italic: false, font: "'Inter', system-ui, sans-serif" },
};

export default BrandLogo;
