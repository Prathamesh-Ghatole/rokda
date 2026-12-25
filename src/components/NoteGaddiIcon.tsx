"use client";

import React from "react";

/** Crisp 16x16 pixel-art green ₹ note gaddi icon */
export function NoteGaddiIcon({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: "block", imageRendering: "pixelated" }}
    >
      <rect x="2" y="3" width="12" height="10" fill="#14110f" />
      <rect x="1" y="4" width="14" height="8" fill="#14110f" />
      <rect x="2" y="10" width="12" height="2" fill="#166534" />
      <rect x="3" y="11" width="10" height="1" fill="#14532d" />
      <rect x="2" y="4" width="12" height="6" fill="#22c55e" />
      <rect x="3" y="5" width="10" height="4" fill="#4ade80" />
      <rect x="2" y="4" width="1" height="1" fill="#16a34a" />
      <rect x="13" y="4" width="1" height="1" fill="#16a34a" />
      <rect x="2" y="9" width="1" height="1" fill="#16a34a" />
      <rect x="13" y="9" width="1" height="1" fill="#16a34a" />
      <rect x="6" y="3" width="4" height="10" fill="#14110f" />
      <rect x="7" y="4" width="2" height="8" fill="#f5b82e" />
      <rect x="7" y="4" width="2" height="1" fill="#fef08a" />
      <rect x="7" y="10" width="2" height="2" fill="#d97706" />
      <rect x="4" y="6" width="1" height="2" fill="#15803d" />
      <rect x="11" y="6" width="1" height="2" fill="#15803d" />
    </svg>
  );
}
