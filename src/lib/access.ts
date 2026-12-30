/** Rokda is closed unless ROKDA_OPEN=1, so a deployment that forgot its settings lets nobody in. */
export const isOpen = () => process.env.ROKDA_OPEN === "1";

/** Who may come in while it is closed: ROKDA_APPROVED, emails separated by commas. */
export const isApproved = (email: unknown): boolean =>
  isOpen() ||
  (typeof email === "string" &&
    email.trim() !== "" &&
    (process.env.ROKDA_APPROVED ?? "").toLowerCase().split(/[\s,]+/).includes(email.trim().toLowerCase()));

export class NotApproved extends Error {}

const PUBLIC =
  /^\/(?:|icon\.svg|icon-512\.png|apple-icon\.png|manifest\.webmanifest|robots\.txt|api\/auth(?:\/google(?:\/callback)?|\/native|\/logout)?|api\/gmail\/callback|api\/shortcut\/ingest|api\/cron\/.+)$/;
/** What someone signed out can reach: the sign-in screen and its icons, and routes that check their own keys. */
export const isPublicPath = (path: string) => PUBLIC.test(path);
