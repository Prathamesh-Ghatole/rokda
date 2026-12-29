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

/** Body: the whole event, and `seen`: the updatedAt it was changed from. 409 with the newer event if someone else changed it since. */
export const PUT = (req: Request, { params }: Context) =>
  withUser(async (userId) => {
    const { id } = await params;
    if (!validEventId(id)) return notFound();
    const { seen, ...body } = await readBody(req);
    const done = await updateEvent(userId, parseEvent({ ...body, id }), typeof seen === "string" ? seen : undefined);
    return done ? NextResponse.json(done, { status: "newer" in done ? 409 : 200 }) : notFound();
  });

export const DELETE = (_req: Request, { params }: Context) =>
  withUser(async (userId) => {
    const { id } = await params;
    if (!validEventId(id)) return notFound();
    await deleteEvent(userId, id);
    return NextResponse.json({ ok: true, id });
  });
