import { NextResponse } from "next/server";
import { getSarvamKey, stripSensitiveOtps } from "@/lib/sarvam";
import { chargeBudget, checkBudget } from "@/lib/sarvamBudget";
import { parseEvent } from "@/lib/vasooli";
import { MAX_RAMBLE, understandRamble } from "@/lib/vasooli-extract";
import { readBody, withUser } from "@/lib/vasooliStore";

export const maxDuration = 60;

/** Body: { text, event, lang? }. Returns { event, questions } for review. Nothing is saved. */
export const POST = (req: Request) =>
  withUser(async (userId) => {
    const body = await readBody(req);
    const event = parseEvent(body.event);
    const text = typeof body.text === "string" ? stripSensitiveOtps(body.text.trim()) : "";
    if (!text || text.length > MAX_RAMBLE) return NextResponse.json({ error: "invalid_text" }, { status: 400 });
    await checkBudget("reasoning_105b", userId);
    const result = await understandRamble(text, event, getSarvamKey(), typeof body.lang === "string" ? body.lang : undefined);
    await chargeBudget("reasoning_105b");
    return NextResponse.json(result);
  });
