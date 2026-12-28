// node scripts/check-sms.ts
import assert from "node:assert/strict";
import fs from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, ctx, next) {
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      !path.extname(specifier) &&
      ctx.parentURL?.startsWith("file:")
    ) {
      const candidate = path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), `${specifier}.ts`);
      if (fs.existsSync(candidate)) return next(`${specifier}.ts`, ctx);
    }
    return next(specifier, ctx);
  },
});

const { filterAndParseMessage, isDuplicatePayment } = await import("../src/lib/messagePipeline.ts");
import type { Expense } from "../src/lib/expense.ts";

// 1. Flavor isolation guard: main manifest must NEVER request SMS permissions; sms flavor MUST.
const mainManifest = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
assert.ok(!mainManifest.includes("READ_SMS"), "main AndroidManifest must never declare READ_SMS");
assert.ok(!mainManifest.includes("RECEIVE_SMS"), "main AndroidManifest must never declare RECEIVE_SMS");

const smsManifest = fs.readFileSync("android/app/src/sms/AndroidManifest.xml", "utf8");
assert.ok(smsManifest.includes("android.permission.READ_SMS"), "sms flavor manifest must declare READ_SMS");
assert.ok(smsManifest.includes("android.permission.RECEIVE_SMS"), "sms flavor manifest must declare RECEIVE_SMS");

// 2. On-device masked SMS payloads parse cleanly through POST /api/ingest's pipeline
const maskedSmsCases: Array<{
  name: string;
  text: string;
  amountInr: number;
  merchant: string;
  upiId: string | null;
}> = [
  {
    name: "HDFC masked UPI SMS",
    text: "Rs.18.00 debited from a/c [NUMBER] to VPA raju.tapri@okaxis RAJU TAPRI on 28-12-26. Ref [NUMBER].",
    amountInr: 18,
    merchant: "RAJU TAPRI",
    upiId: "raju.tapri@okaxis",
  },
  {
    name: "Kotak masked UPI SMS",
    text: "Sent Rs.125.00 from Kotak Bank AC [NUMBER] to 9876543210@ybl on 28-12-26. UPI Ref [NUMBER].",
    amountInr: 125,
    merchant: "9876543210@ybl",
    upiId: "9876543210@ybl",
  },
  {
    name: "ICICI masked card SMS",
    text: "INR 500.00 spent using ICICI Bank Card [NUMBER] on 28-Dec-26 on AMAZON. Avl Limit: INR 1,00,000.00.",
    amountInr: 500,
    merchant: "AMAZON",
    upiId: null,
  },
];

for (const tc of maskedSmsCases) {
  const res = filterAndParseMessage(tc.text);
  assert.equal(res.action, "parsed", `${tc.name}: expected parsed`);
  if (res.action === "parsed") {
    assert.equal(res.kind, "expense", `${tc.name}: kind`);
    assert.equal(res.amountInr, tc.amountInr, `${tc.name}: amountInr`);
    assert.equal(res.merchant, tc.merchant, `${tc.name}: merchant`);
    assert.equal(res.upiId, tc.upiId, `${tc.name}: upiId`);
  }
}

// 3. Stable SMS ID dedupe & cross-channel merge with Gmail
const smsExp: Expense = {
  id: "exp_sms_1",
  kind: "expense",
  amountInr: 125,
  storeName: "9876543210@ybl",
  upiId: "9876543210@ybl",
  primaryTag: "Other",
  secondaryTags: [],
  source: "sms",
  status: "needs_review",
  occurredAt: "2026-12-28T15:00:00.000Z",
  createdAt: "2026-12-28T15:00:02.000Z",
  sourceMessageId: "sms_a1b2c3d4e5f60708",
};

// Same stable SMS id from BroadcastReceiver + subsequent inbox sync -> deduped
assert.equal(isDuplicatePayment({ ...smsExp, id: "exp_sms_2" }, [smsExp]), true);

// Matching Gmail alert 3 minutes later -> merged
assert.equal(
  isDuplicatePayment(
    {
      ...smsExp,
      id: "exp_mail_1",
      source: "email",
      sourceMessageId: "gmail_999",
      occurredAt: "2026-12-28T15:03:00.000Z",
    },
    [smsExp]
  ),
  true
);

console.log("sms flavor and pipeline checks passed");
