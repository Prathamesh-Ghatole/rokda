"use client";

import React from "react";
import type { PersonaId } from "@/lib/personas";

export type MascotMood =
  | "swagat"
  | "smug"
  | "suspicious"
  | "unhinged"
  | "proud"
  | "dialing_papa"
  | "told_you_so"
  | "smug_papa_dodger";

/** Live-state mood binding: <50% smug, 50-80% suspicious, >=80% unhinged (stepped boil) */
export function getBudgetMood(spentInr: number, budgetInr: number): MascotMood {
  const pct = budgetInr > 0 ? (spentInr / budgetInr) * 100 : 0;
  if (pct >= 80) return "unhinged";
  if (pct >= 50) return "suspicious";
  return "smug";
}

interface MascotAvatarProps {
  persona?: PersonaId | "sabka_bhai";
  mood?: MascotMood;
  size?: number;
}

/**
 * Lightweight (~4 KB, 0ms load) modular 2D SVG Mascot Engine.
 * - Onboarding uses `sabka_bhai` (original 2D cartoon + IP-safe gleaming gold ₹ wrist kada).
 * - Inside the app, each regional persona swaps outfit + headgear + accent color.
 */
export function MascotAvatar({ persona = "vasooli", mood = "smug", size = 96 }: MascotAvatarProps) {
  const isAngry = mood === "unhinged";
  const isSus = mood === "suspicious" || mood === "smug_papa_dodger";
  const isProud = mood === "proud";
  const isSwagat = mood === "swagat";
  const isDialing = mood === "dialing_papa";
  const isToldYouSo = mood === "told_you_so";

  const skin = "#f4b990";
  const ink = "#1a1310";
  const gold = "#f5b82e";

  // Unified Rokda Bhai everywhere: same iconic black street-don kurta + chunky gold ₹ Cuban chain
  const shirt = "#171412";
  const collar = "#292524";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 150 150"
      className={`nyt-svg mood-${mood}`}
      role="img"
      aria-label={`Rokda Bhai (${persona}) ${mood}`}
    >
      {/* Signature Black Street-Don Kurta */}
      <path
        d="M28 146 C26 112 42 98 75 98 C108 98 124 112 122 146 Z"
        fill={shirt}
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M54 99 L75 136 L96 99 Z" fill={skin} stroke={ink} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M54 99 L45 113 L60 116 Z" fill={collar} stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M96 99 L105 113 L90 116 Z" fill={collar} stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />

      {/* Signature Chunky Cuban Gold Chain + ₹ Locket (Consistent across ALL 10 accents) */}
      <g>
        <path d="M53 101 Q75 130 97 101" fill="none" stroke={ink} strokeWidth="10" strokeLinecap="round" />
        <path d="M53 101 Q75 130 97 101" fill="none" stroke={gold} strokeWidth="6" strokeLinecap="round" />
        <polygon
          points="75,114 84,119 84,130 75,135 66,130 66,119"
          fill={gold}
          stroke={ink}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <text x="75" y="128" textAnchor="middle" fill={ink} fontSize="11" fontWeight="900">
          ₹
        </text>
      </g>

      {/* Hair */}
      <path
        d="M35 48 C30 22 50 12 75 14 C100 12 120 22 115 48 C110 34 94 28 75 28 C56 28 40 34 35 48 Z"
        fill={ink}
        stroke={ink}
        strokeWidth="3"
      />

      {/* Head */}
      <ellipse cx="75" cy="64" rx="41" ry="37" fill={skin} stroke={ink} strokeWidth="4.2" />
      <circle cx="34" cy="65" r="6" fill={skin} stroke={ink} strokeWidth="3.5" />
      <circle cx="116" cy="65" r="6" fill={skin} stroke={ink} strokeWidth="3.5" />

      {/* Signature Sindoor Tilak */}
      <rect x="73" y="33" width="4" height="11" rx="2" fill="#dc2626" />

      {/* Eyes / Shades — Drop shades on proud/swagat so celebration feels warm & human */}
      {isAngry ? (
        <g>
          <ellipse cx="56" cy="58" rx="13" ry="12" fill="#fff" stroke={ink} strokeWidth="3.2" />
          <ellipse cx="94" cy="58" rx="13" ry="12" fill="#fff" stroke={ink} strokeWidth="3.2" />
          <circle cx="57" cy="59" r="3" fill={ink} />
          <circle cx="93" cy="59" r="3" fill={ink} />
          <path d="M40 43 L68 50" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M110 43 L82 50" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        </g>
      ) : isSus ? (
        <g>
          <ellipse cx="56" cy="54" rx="11" ry="9" fill="#fff" stroke={ink} strokeWidth="3" />
          <ellipse cx="94" cy="54" rx="11" ry="9" fill="#fff" stroke={ink} strokeWidth="3" />
          <circle cx="61" cy="54" r="3" fill={ink} />
          <circle cx="99" cy="54" r="3" fill={ink} />
          <rect x="41" y="59" width="29" height="15" rx="5" fill="#18181b" stroke={gold} strokeWidth="2.8" />
          <rect x="80" y="59" width="29" height="15" rx="5" fill="#18181b" stroke={gold} strokeWidth="2.8" />
          <line x1="70" y1="65" x2="80" y2="65" stroke={gold} strokeWidth="2.8" />
        </g>
      ) : isProud || isSwagat ? (
        <g>
          <path d="M44 58 Q56 46 68 58" fill="none" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M82 58 Q94 46 106 58" fill="none" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="44" cy="68" r="5" fill="#f87171" opacity="0.4" />
          <circle cx="106" cy="68" r="5" fill="#f87171" opacity="0.4" />
        </g>
      ) : (
        <g>
          <rect x="39" y="48" width="32" height="19" rx="7" fill="#14110f" stroke={gold} strokeWidth="3" />
          <rect x="79" y="48" width="32" height="19" rx="7" fill="#14110f" stroke={gold} strokeWidth="3" />
          <line x1="71" y1="55" x2="79" y2="55" stroke={gold} strokeWidth="3" />
          <line x1="46" y1="53" x2="53" y2="61" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          <line x1="86" y1="53" x2="93" y2="61" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
        </g>
      )}

      {/* Signature Handlebar Moustache */}
      <path
        d="M52 78 Q63 70 75 76 Q87 70 98 78 Q88 81 75 79 Q62 81 52 78 Z"
        fill={ink}
        stroke={ink}
        strokeWidth="1.5"
      />

      {/* Mouth */}
      {isAngry ? (
        <g>
          <path d="M48 84 Q75 78 102 84 Q99 98 75 97 Q51 98 48 84 Z" fill="#fff" stroke={ink} strokeWidth="3.2" />
          <line x1="50" y1="89" x2="100" y2="89" stroke={ink} strokeWidth="2" />
        </g>
      ) : isProud || isSwagat ? (
        <path d="M55 83 Q75 99 95 83 Z" fill="#fff" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <path d="M61 86 Q75 92 90 85" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />
      )}

      {/* Pose Overlay: Dialing Papa (Chalk phone handset held to ear) */}
      {isDialing && (
        <g>
          <rect x="112" y="54" width="22" height="36" rx="5" fill="#ffffff" stroke={ink} strokeWidth="3" transform="rotate(-12 123 72)" />
          <rect x="116" y="60" width="14" height="20" rx="2" fill="#059669" transform="rotate(-12 123 72)" />
          <path d="M132 45 Q140 50 137 59" fill="none" stroke="#dc2626" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}

      {/* Pose Overlay: Told You So ("Dekha?" chalk badge) */}
      {isToldYouSo && (
        <g>
          <rect x="92" y="8" width="54" height="22" rx="4" fill="#ffffff" stroke={ink} strokeWidth="2.5" />
          <text x="119" y="23" textAnchor="middle" fill={ink} fontSize="10.5" fontWeight="900">
            DEKHA?
          </text>
        </g>
      )}
    </svg>
  );
}
