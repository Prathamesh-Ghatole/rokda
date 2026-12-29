"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { JoinEvent } from "@/components/shell/vasooli/JoinEvent";
import { Welcome } from "@/components/shell/Welcome";

function Join() {
  const query = useSearchParams();
  const by = query.get("ref") || "johndoe", token = query.get("e");
  return token ? <JoinEvent by={by} token={token} /> : <Welcome invitedBy={by} />;
}

export default function JoinPage() {
  return (
    <Suspense fallback={null}>
      <Join />
    </Suspense>
  );
}
