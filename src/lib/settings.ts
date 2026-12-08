import { all, run, nowIso } from "./db";
import { pick, type Locale } from "./i18n";

export type Setting = { key: string; value: string; needs_confirmation: number };

export type ContactItem = {
  key: string;
  kind: "phone" | "whatsapp" | "email" | "facebook" | "address" | "hours";
  labelKey: string;
  value: string;
  href: string | null;
};

export async function getSettings(): Promise<Map<string, Setting>> {
  const rows = await all<Setting>("SELECT key, value, needs_confirmation FROM site_settings");
  return new Map(rows.map((r) => [r.key, r]));
}

export function settingValue(map: Map<string, Setting>, key: string, fallback = ""): string {
  const row = map.get(key);
  return row && row.value ? row.value : fallback;
}

export function isConfirmed(map: Map<string, Setting>, key: string): boolean {
  const row = map.get(key);
  return !!row && !!row.value.trim() && !row.needs_confirmation;
}

export async function setSettings(entries: Array<{ key: string; value: string; needsConfirmation?: boolean }>) {
  const stamp = nowIso();
  for (const entry of entries) {
    await run(
      `INSERT INTO site_settings (key, value, needs_confirmation, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, needs_confirmation = excluded.needs_confirmation, updated_at = excluded.updated_at`,
      [entry.key, entry.value, entry.needsConfirmation ? 1 : 0, stamp]
    );
  }
}

/** Digits only, with an Egyptian country code applied to a leading 0. */
export function waNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("20")) return digits;
  if (digits.startsWith("0")) return `20${digits.slice(1)}`;
  return digits;
}

export function whatsappHref(raw: string, message?: string): string {
  const n = waNumber(raw);
  const base = `https://wa.me/${n}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function telHref(raw: string): string {
  return `tel:${raw.replace(/[^\d+]/g, "")}`;
}

/**
 * Contact rows that may be shown in public. A row appears only when the owner
 * has confirmed it and it has a value; unconfirmed rows stay in the admin only.
 */
export function publicContacts(map: Map<string, Setting>): ContactItem[] {
  const items: ContactItem[] = [];
  const push = (key: string, kind: ContactItem["kind"], labelKey: string, href: (v: string) => string) => {
    if (!isConfirmed(map, key)) return;
    const value = settingValue(map, key);
    if (!value) return;
    items.push({ key, kind, labelKey, value, href: href(value) });
  };
  push("contact_phone_page", "phone", "contact.phone", telHref);
  push("contact_phone_logo", "phone", "contact.phoneSecondary", telHref);
  push("contact_whatsapp_page", "whatsapp", "contact.whatsapp", (v) => whatsappHref(v));
  push("contact_email", "email", "contact.email", (v) => `mailto:${v}`);
  push("contact_address_ar", "address", "contact.address", () => "#");
  push("contact_hours_ar", "hours", "contact.hours", () => "#");
  return items;
}

export function primaryWhatsapp(map: Map<string, Setting>): string | null {
  return isConfirmed(map, "contact_whatsapp_page") ? settingValue(map, "contact_whatsapp_page") : null;
}

export function primaryPhone(map: Map<string, Setting>): string | null {
  return isConfirmed(map, "contact_phone_page") ? settingValue(map, "contact_phone_page") : null;
}

export function facebookUrl(map: Map<string, Setting>): string | null {
  const v = settingValue(map, "social_facebook_url");
  return v || null;
}

export function companyName(map: Map<string, Setting>, locale: Locale): string {
  return pick(locale, settingValue(map, "company_name_ar"), settingValue(map, "company_name_en"));
}

export function brandShort(map: Map<string, Setting>, locale: Locale): string {
  return pick(locale, settingValue(map, "brand_short_ar"), settingValue(map, "brand_short_en"));
}

export function demoModeOn(map: Map<string, Setting>): boolean {
  return settingValue(map, "demo_mode", "1") === "1";
}

export async function unconfirmedContactKeys(map: Map<string, Setting>): Promise<string[]> {
  return Array.from(map.values())
    .filter((s) => s.needs_confirmation === 1 && s.key.startsWith("contact_"))
    .map((s) => s.key);
}
