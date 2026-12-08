import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { one, run, newId, nowIso, dataDir, count } from "./db";

export const SESSION_COOKIE = "als_session";
const SESSION_DAYS = 7;

export type Role = "super_admin" | "admin" | "property_manager" | "sales_employee";

export type SessionUser = { id: string; email: string; name: string; role: Role };

export const ROLES: Role[] = ["super_admin", "admin", "property_manager", "sales_employee"];

export type Perm =
  | "properties.manage"
  | "leads.manage"
  | "appointments.manage"
  | "homepage.manage"
  | "media.manage"
  | "users.manage"
  | "settings.manage"
  | "logs.view"
  | "demo.manage";

const ROLE_PERMISSIONS: Record<Role, Perm[]> = {
  super_admin: [
    "properties.manage",
    "leads.manage",
    "appointments.manage",
    "homepage.manage",
    "media.manage",
    "users.manage",
    "settings.manage",
    "logs.view",
    "demo.manage",
  ],
  admin: [
    "properties.manage",
    "leads.manage",
    "appointments.manage",
    "homepage.manage",
    "media.manage",
    "settings.manage",
    "logs.view",
    "demo.manage",
  ],
  property_manager: ["properties.manage", "homepage.manage", "media.manage", "demo.manage"],
  sales_employee: ["leads.manage", "appointments.manage"],
};

export function can(role: Role, perm: Perm): boolean {
  return ROLE_PERMISSIONS[role]?.includes(perm) ?? false;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 4 || parts[0] !== "scrypt") return false;
  const [, nRaw, saltHex, hashHex] = parts;
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length, { N: Number(nRaw), r: 8, p: 1 });
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function tokenHash(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await run("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)", [
    tokenHash(token),
    userId,
    nowIso(),
    expires.toISOString(),
  ]);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token_hash = ?", [tokenHash(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const row = await one<SessionUser & { expires_at: string; active: number }>(
    `SELECT u.id, u.email, u.name, u.role, u.active, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`,
    [tokenHash(token)]
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await run("DELETE FROM sessions WHERE token_hash = ?", [tokenHash(token)]);
    return null;
  }
  if (!row.active) return null;
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requirePermission(perm: Perm): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user.role, perm)) redirect("/admin/denied");
  return user;
}

export async function userCount(): Promise<number> {
  return count("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM users");
}

/**
 * The one-time setup token. It comes from ADMIN_SETUP_TOKEN when set, otherwise
 * a random token is generated once and written to .data/setup-token.txt (0600).
 */
export function setupToken(): string {
  const fromEnv = process.env.ADMIN_SETUP_TOKEN?.trim();
  if (fromEnv) return fromEnv;
  const file = path.join(dataDir(), "setup-token.txt");
  try {
    if (fs.existsSync(file)) {
      const existing = fs.readFileSync(file, "utf8").trim();
      if (existing) return existing;
    }
    const token = crypto.randomBytes(24).toString("hex");
    fs.writeFileSync(file, token, { mode: 0o600 });
    return token;
  } catch {
    return "";
  }
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function newUserId(): string {
  return newId("usr");
}
