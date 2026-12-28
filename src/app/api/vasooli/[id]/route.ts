import { NextResponse } from "next/server";
import { parseEvent } from "@/lib/vasooli";
import { deleteEvent, getEvent, readBody, updateEvent, validEventId, withUser } from "@/lib/vasooliStore";

type Context = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

export const GET = (_req: Request, { params }: Context) =>
  withUser(async (userId) => {
    const { id } = await params;
    const event = validEventId(id) ? await getEvent(userId, id) : null;
    return event ? NextResponse.json({ event }) : notFound();
  });

/** Body: the whole event. The id in the URL wins. */
export const PUT = (req: Request, { params }: Context) =>
  withUser(async (userId) => {
    const { id } = await params;
    if (!validEventId(id)) return notFound();
    const event = parseEvent({ ...(await readBody(req)), id, updatedAt: new Date().toISOString() });
    return (await updateEvent(userId, event)) ? NextResponse.json({ event }) : notFound();
  });

export const DELETE = (_req: Request, { params }: Context) =>
  withUser(async (userId) => {
    const { id } = await params;
    if (!validEventId(id)) return notFound();
    await deleteEvent(userId, id);
    return NextResponse.json({ ok: true, id });
  });
