// Who gets in while Rokda is closed. Run: node --experimental-strip-types scripts/check-access.ts
import assert from "node:assert/strict";
import { isApproved, isOpen, isPublicPath } from "../src/lib/access.ts";

delete process.env.ROKDA_OPEN;
delete process.env.ROKDA_APPROVED;
assert(!isOpen(), "closed when nothing is set");
assert(!isApproved("a@x.com") && !isApproved("") && !isApproved(undefined), "an empty list lets nobody in");
process.env.ROKDA_APPROVED = " A@x.com, b@x.com ,";
assert(isApproved("a@X.com ") && isApproved("b@x.com"));
for (const no of ["", " ", undefined, null, "c@x.com", "a@x.com.evil", "a@x.com,b@x.com", "x.com"]) assert(!isApproved(no), String(no));
for (const p of ["/", "/api/auth", "/api/auth/google", "/api/auth/google/callback", "/api/auth/native", "/icon.svg", "/manifest.webmanifest"]) assert(isPublicPath(p), p);
for (const p of ["/home", "/bkl", "/install", "/download/rokda.apk", "/api/expenses", "/api/authx", "/api/auth/google/x", "/api/voice", "/api/gmail/sync", "//home", "/icon.svg/../home", "/join"]) assert(!isPublicPath(p), p);
process.env.ROKDA_APPROVED = "*";
assert(isApproved("c@x.com") && !isApproved("") && !isApproved(undefined), "* still needs a Google login");
process.env.ROKDA_OPEN = "1";
assert(isApproved("anyone@x.com"));
console.log("access checks OK");
