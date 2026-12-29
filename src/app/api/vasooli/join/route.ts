import { NextResponse } from "next/server";
import { readSession } from "@/lib/session";
import { joinEvent, previewEvent, readBody, withUser } from "@/lib/vasooliStore";

const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

/** What the invite is for. Works signed out, so people see it before making an account. */
export async function GET(req: Request) {
  try {
    const session = await readSession();
    const invite = await previewEvent(new URL(req.url).searchParams.get("e"), session?.userId);
    return invite ? NextResponse.json({ ...invite, signedIn: !!session }) : notFound();
  } catch (e) {
    console.error("vasooli join preview error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}

/** Body: { e: token, person } for someone on the list, or { e: token, name } for someone new. */
export const POST = (req: Request) =>
  withUser(async (userId) => {
    const { e, person, name } = await readBody(req);
    const id = await joinEvent(userId, e, { person, name });
    return id ? NextResponse.json({ id }) : notFound();
  });
