import { readSession } from "./session";

export class AuthError extends Error {
  status = 401;
  constructor(message = "unauthenticated") {
    super(message);
    this.name = "AuthError";
  }
}

export async function requireUser(): Promise<string> {
  const s = await readSession();
  if (!s) throw new AuthError("unauthenticated");
  return s.userId;
}
