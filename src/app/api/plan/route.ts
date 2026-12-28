import { NextResponse } from "next/server";
import { savePlan } from "@/lib/firestoreStore";
import { GOALS, type GoalKind, type JarEntry } from "@/lib/plan";
import { AuthError, requireUser } from "@/lib/requireUser";
import { sanitizePromptInput } from "@/lib/sanitize";

const MAX = 1e8;
const rupees = (v: unknown, min: number) => (Number.isFinite(v) && Number(v) >= min && Number(v) <= MAX ? Math.round(Number(v)) : null);

/** Budget, goal and savings of the signed-in account, so they are there on the next device too. */
export async function PUT(req: Request) {
  try {
    const userId = await requireUser();
    const body = await req.json();
    const monthlyBudgetInr = rupees(body.monthlyBudgetInr, 1), goalAmountInr = rupees(body.goalAmountInr, 0);
    if (!monthlyBudgetInr || goalAmountInr === null || !GOALS.includes(body.goalKind as GoalKind) || !Array.isArray(body.jar) || body.jar.length > 300) {
      return NextResponse.json({ error: "invalid_input" }, { status: 400 });
    }
    const jar = (body.jar as JarEntry[]).flatMap((e): JarEntry[] => {
      const inr = rupees(e?.inr, 1);
      if (!inr || Number.isNaN(Date.parse(e.at)) || !["skip", "week", "own"].includes(e.why)) return [];
      return [{ at: new Date(e.at).toISOString(), inr, why: e.why, ...(/^\d{4}-\d{1,2}-\d{1,2}$/.test(e.week ?? "") && { week: e.week }) }];
    });
    await savePlan(userId, { monthlyBudgetInr, goalAmountInr, goalKind: body.goalKind, goalName: sanitizePromptInput(body.goalName, 40), jar });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof AuthError) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    console.error("plan PUT error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
