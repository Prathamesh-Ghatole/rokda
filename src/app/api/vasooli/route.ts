import { NextResponse } from "next/server";
import { getUserProfile } from "@/lib/firestoreStore";
import { newId, parseEvent, sameName, YOU } from "@/lib/vasooli";
import { createEvent, listEvents, readBody, withUser } from "@/lib/vasooliStore";

export const GET = () => withUser(async (userId) => NextResponse.json({ events: await listEvents(userId) }));

/** Body: { title, people?: (string | { id?, name })[], expenses? }. */
export const POST = (req: Request) =>
  withUser(async (userId) => {
    const now = new Date().toISOString();
    const event = parseEvent({ ...(await readBody(req)), id: newId("v"), createdAt: now, updatedAt: now });
    const you = event.people.find((p) => p.id === YOU)!;
    if (you.name === "You") {
      // Friends read the settle-up text, so "You" should carry the user's own first name.
      const first = (await getUserProfile(userId))?.name?.trim().split(/\s+/)[0]?.slice(0, 40);
      if (first && !event.people.some((p) => sameName(p.name, first))) you.name = first;
    }
    await createEvent(userId, event);
    return NextResponse.json({ event }, { status: 201 });
  });
