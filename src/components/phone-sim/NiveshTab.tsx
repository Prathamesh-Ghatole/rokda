import { MascotAvatar } from "@/components/MascotAvatar";

export default function NiveshPage() {
  return (
    <section style={{ display: "grid", justifyItems: "center", gap: 10, padding: "56px 12px", textAlign: "center" }}>
      <MascotAvatar mood="proud" size={120} />
      <h1 style={{ fontSize: 26, lineHeight: 1.2 }}>Nivesh jald aa raha hai</h1>
      <p style={{ fontSize: 15, lineHeight: 1.5, color: "var(--ink-2)", maxWidth: 280 }}>
        Pehle paisa bachana seekh. Phir bachat ko kaam pe lagayenge.
      </p>
    </section>
  );
}
