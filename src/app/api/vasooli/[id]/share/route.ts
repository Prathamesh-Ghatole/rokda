import { NextResponse } from "next/server";
import { shareEvent, unshareEvent, validEventId, withUser } from "@/lib/vasooliStore";

type Context = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

/** Turns the invite link on, or returns the one that is already on. */
export const POST = (_req: Request, { params }: Context) =>
  withUser(async (userId) => {
    const { id } = await params;
    const token = validEventId(id) ? await shareEvent(userId, id) : null;
    return token ? NextResponse.json({ token }) : notFound();
  });

export const DELETE = (_req: Request, { params }: Context) =>
  withUser(async (userId) => {
    const { id } = await params;
    return validEventId(id) && (await unshareEvent(userId, id)) ? NextResponse.json({ ok: true }) : notFound();
  });
