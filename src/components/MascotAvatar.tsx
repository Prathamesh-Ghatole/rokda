"use client";

import React from "react";
import type { PersonaId } from "@/lib/personas";

export type MascotMood = "swagat" | "smug" | "suspicious" | "unhinged" | "proud";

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
  const isSus = mood === "suspicious";
  const isProud = mood === "proud";
  const isSwagat = mood === "swagat" || persona === "sabka_bhai";
  const isSabkaBhai = persona === "sabka_bhai";

  const skin = "#f4b990";
  const ink = "#1a1310";
  const gold = "#f5b82e";

  const outfitMap: Record<string, { shirt: string; collar: string; headgear: "none" | "pheta" | "pagdi" | "gamcha" | "hoodie" }> = {
    sabka_bhai: { shirt: "#ffffff", collar: "#e7e5e4", headgear: "none" },
    vasooli: { shirt: "#171412", collar: "#292524", headgear: "none" },
    maganlal: { shirt: "#f59e0b", collar: "#b45309", headgear: "none" },
    babua: { shirt: "#fef2f2", collar: "#dc2626", headgear: "gamcha" },
    paaji: { shirt: "#1e293b", collar: "#ea580c", headgear: "pagdi" },
    nawab: { shirt: "#0f766e", collar: "#115e59", headgear: "none" },
    anna: { shirt: "#ffffff", collar: "#d97706", headgear: "none" },
    dada: { shirt: "#fffbeb", collar: "#b45309", headgear: "none" },
    macha: { shirt: "#14532d", collar: "#22c55e", headgear: "none" },
    chettan: { shirt: "#ffffff", collar: "#047857", headgear: "none" },
    bhaina: { shirt: "#0284c7", collar: "#0369a1", headgear: "none" },
  };

  const outfit = outfitMap[persona] ?? outfitMap.vasooli;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 150 150"
      className={`nyt-svg mood-${mood}`}
      role="img"
      aria-label={`${persona} mascot ${mood}`}
    >
      {/* Body / Kurta / Open Swagat Shirt */}
      <path
        d="M28 146 C26 112 42 98 75 98 C108 98 124 112 122 146 Z"
        fill={outfit.shirt}
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M54 99 L75 136 L96 99 Z" fill={skin} stroke={ink} strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M54 99 L45 113 L60 116 Z" fill={outfit.collar} stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M96 99 L105 113 L90 116 Z" fill={outfit.collar} stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />

      {/* Chunky Cuban Gold Chain + ₹ Locket for Vasooli Bhayy */}
      {persona === "vasooli" && (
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
      )}

      {/* Gamcha scarf for Babua Don */}
      {outfit.headgear === "gamcha" && (
        <path d="M46 102 Q75 126 104 102 L109 138 L94 138 L88 116 Q75 124 62 116 L56 138 L41 138 Z" fill="#dc2626" stroke={ink} strokeWidth="3" />
      )}

      {/* Sabka Bhai raised welcoming hand (clean outer comic ink border, zero inner line) */}
      {isSwagat && (
        <g>
          <path d="M28 118 Q10 105 14 82" fill="none" stroke={ink} strokeWidth="19" strokeLinecap="round" />
          <path d="M28 118 Q10 105 14 82" fill="none" stroke={skin} strokeWidth="12" strokeLinecap="round" />
          <circle cx="15" cy="78" r="8" fill={skin} stroke={ink} strokeWidth="3.2" />
        </g>
      )}

      {/* Hair */}
      {isSabkaBhai ? (
        <path
          d="M36 47 C34 22 50 13 75 15 C98 13 116 22 114 47 C106 32 92 27 75 27 C58 27 44 32 36 47 Z"
          fill={ink}
          stroke={ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M35 48 C30 22 50 12 75 14 C100 12 120 22 115 48 C110 34 94 28 75 28 C56 28 40 34 35 48 Z"
          fill={ink}
          stroke={ink}
          strokeWidth="3"
        />
      )}

      {/* Head — Strong square Bollywood jawline for Sabka Bhai; squishy round NYT head for in-app mascots */}
      {isSabkaBhai ? (
        <path
          d="M38 44 C38 28 52 24 75 24 C98 24 112 28 112 44 L111 72 C110 85 96 97 84 101 L66 101 C54 97 40 85 39 72 Z"
          fill={skin}
          stroke={ink}
          strokeWidth="4.2"
          strokeLinejoin="round"
        />
      ) : (
        <ellipse cx="75" cy="64" rx="41" ry="37" fill={skin} stroke={ink} strokeWidth="4.2" />
      )}
      <circle cx="34" cy="65" r="6" fill={skin} stroke={ink} strokeWidth="3.5" />
      <circle cx="116" cy="65" r="6" fill={skin} stroke={ink} strokeWidth="3.5" />

      {/* Regional Headgear: Pheta (Marathi) / Pagdi (Punjabi) */}
      {outfit.headgear === "pheta" && (
        <path d="M32 45 C32 14 118 14 118 45 C100 33 50 33 32 45 Z" fill="#f97316" stroke={ink} strokeWidth="3.8" />
      )}
      {outfit.headgear === "pagdi" && (
        <path d="M30 46 C34 10 116 10 120 46 L75 34 Z" fill="#ea580c" stroke={ink} strokeWidth="3.8" />
      )}

      {/* Tilak / Vibhuti */}
      {persona === "anna" && (
        <g stroke="#ffffff" strokeWidth="2.2">
          <line x1="65" y1="36" x2="85" y2="36" />
          <line x1="65" y1="40" x2="85" y2="40" />
        </g>
      )}
      {persona === "vasooli" && <rect x="73" y="33" width="4" height="11" rx="2" fill="#dc2626" />}

      {/* Eyes / Shades */}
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
      ) : (
        <g>
          <rect x="39" y="48" width="32" height="19" rx="7" fill="#14110f" stroke={gold} strokeWidth="3" />
          <rect x="79" y="48" width="32" height="19" rx="7" fill="#14110f" stroke={gold} strokeWidth="3" />
          <line x1="71" y1="55" x2="79" y2="55" stroke={gold} strokeWidth="3" />
          <line x1="46" y1="53" x2="53" y2="61" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          <line x1="86" y1="53" x2="93" y2="61" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
        </g>
      )}

      {/* Handlebar Moustache (removed for Sabka Bhai) */}
      {!isSabkaBhai && (
        <path
          d="M52 78 Q63 70 75 76 Q87 70 98 78 Q88 81 75 79 Q62 81 52 78 Z"
          fill={ink}
          stroke={ink}
          strokeWidth="1.5"
        />
      )}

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
    </svg>
  );
}
