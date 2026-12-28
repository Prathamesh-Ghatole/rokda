import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { runMessagePipeline, type IngestMessageInput } from "@/lib/messagePipeline";

export async function POST(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const source = body.source === "email" ? "email" : body.source === "sms" ? "sms" : null;
    if (!source) {
      return NextResponse.json({ error: "source must be 'email' or 'sms'" }, { status: 400 });
    }
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return NextResponse.json({ error: "messages array is required" }, { status: 400 });
    }

    const messages: IngestMessageInput[] = body.messages.slice(0, 40).map((m: Record<string, unknown>) => ({
      id: typeof m?.id === "string" ? m.id : undefined,
      sender: typeof m?.sender === "string" ? m.sender : undefined,
      text: String(m?.text || ""),
      receivedAt: typeof m?.receivedAt === "string" ? m.receivedAt : undefined,
    }));

    const result = await runMessagePipeline({ userId, source, messages });
    return NextResponse.json({
      source,
      savedCount: result.saved.length,
      mergedCount: result.merged,
      ignoredCount: result.ignored.length,
      expenses: result.saved,
      ignored: result.ignored,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("ingest POST error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
