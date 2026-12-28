"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Welcome } from "@/components/shell/Welcome";

function Join() {
  return <Welcome invitedBy={useSearchParams().get("ref") || "johndoe"} />;
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <Join />
    </Suspense>
  );
}
