"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import crypto from "node:crypto";
import { isLocale } from "@/lib/i18n";
import { LANG_COOKIE, VISITOR_COOKIE } from "@/lib/locale";
import { run, newId, nowIso } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { appointmentInput, leadInput } from "@/lib/validation";
import { fromLocalInput } from "@/lib/format";
import { toggleFavorite } from "@/lib/properties";
import { logActivity } from "@/lib/activity";

export type ActionState = { ok: boolean; message?: string; errors?: Record<string, string> };

export async function setLanguage(formData: FormData): Promise<void> {
  const value = String(formData.get("locale") ?? "");
  const jar = await cookies();
  jar.set(LANG_COOKIE, isLocale(value) ? value : "ar", {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
}

export async function toggleFavoriteAction(propertyId: string): Promise<boolean> {
  const jar = await cookies();
  let visitor = jar.get(VISITOR_COOKIE)?.value;
  if (!visitor) {
    visitor = crypto.randomUUID();
    jar.set(VISITOR_COOKIE, visitor, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
      httpOnly: true,
    });
  }
  const saved = await toggleFavorite(visitor, propertyId);
  revalidatePath("/favorites");
  return saved;
}

async function clientKey(prefix: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return `${prefix}:${ip}`;
}

export async function submitLeadAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const key = await clientKey("lead");
  if (!rateLimit(key, 8, 10 * 60 * 1000)) {
    return { ok: false, message: "form.errorGeneric" };
  }
  const parsed = leadInput.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    whatsapp: formData.get("whatsapp") ?? "",
    message: formData.get("message") ?? "",
    propertyId: formData.get("propertyId") ?? "",
    consent: formData.get("consent") ?? "",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
    return { ok: false, errors };
  }
  if (parsed.data.consent !== "on" && parsed.data.consent !== "true") {
    return { ok: false, errors: { consent: "form.errorConsent" } };
  }
  const id = newId("lead");
  const stamp = nowIso();
  await run(
    `INSERT INTO leads (id, name, phone, whatsapp, property_id, message, source, status, consent, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new', 1, ?, ?)`,
    [
      id,
      parsed.data.name,
      parsed.data.phone,
      parsed.data.whatsapp ?? "",
      parsed.data.propertyId || null,
      parsed.data.message ?? "",
      parsed.data.propertyId ? "property_page" : "website",
      stamp,
      stamp,
    ]
  );
  await logActivity({
    action: "lead.created",
    entity: "lead",
    entityId: id,
    summary: "New enquiry from the public site",
  });
  return { ok: true, message: "form.leadSuccess" };
}

export async function submitAppointmentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const key = await clientKey("appt");
  if (!rateLimit(key, 8, 10 * 60 * 1000)) {
    return { ok: false, message: "form.errorGeneric" };
  }
  const parsed = appointmentInput.safeParse({
    name: formData.get("name") ?? "",
    phone: formData.get("phone") ?? "",
    propertyId: formData.get("propertyId") ?? "",
    preferredAt: formData.get("preferredAt") ?? "",
    notes: formData.get("notes") ?? "",
    consent: formData.get("consent") ?? "",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
    return { ok: false, errors };
  }
  if (parsed.data.consent !== "on" && parsed.data.consent !== "true") {
    return { ok: false, errors: { consent: "form.errorConsent" } };
  }
  const iso = fromLocalInput(parsed.data.preferredAt);
  if (!iso) return { ok: false, errors: { preferredAt: "form.errorDate" } };
  const id = newId("apt");
  const stamp = nowIso();
  await run(
    `INSERT INTO appointments (id, name, phone, property_id, preferred_at, status, notes, consent, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'pending', ?, 1, ?, ?)`,
    [id, parsed.data.name, parsed.data.phone, parsed.data.propertyId || null, iso, parsed.data.notes ?? "", stamp, stamp]
  );
  await logActivity({
    action: "appointment.requested",
    entity: "appointment",
    entityId: id,
    summary: "New viewing request from the public site",
  });
  return { ok: true, message: "form.appointmentSuccess" };
}
