"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { all, one, run, newId, nowIso, tx } from "@/lib/db";
import {
  createSession,
  destroySession,
  currentUser,
  hashPassword,
  verifyPassword,
  requirePermission,
  setupToken,
  safeEqual,
  userCount,
  can,
  ROLES,
  type Role,
  type SessionUser,
} from "@/lib/auth";
import { propertyInput, slugify } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { logActivity } from "@/lib/activity";
import { seedDemoListings, removeDemoListings } from "@/lib/demo";
import { setSettings } from "@/lib/settings";
import { newId as makeId } from "@/lib/db";

export type AdminState = { ok: boolean; message?: string; errors?: Record<string, string>; fieldValues?: Record<string, string> };

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

async function clientKey(prefix: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `${prefix}:${ip}`;
}

/* ------------------------------------------------------------------ auth */

export async function loginAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { ok: false, message: "admin.loginError" };

  const key = await clientKey(`login:${email}`);
  if (!rateLimit(key, 6, 10 * 60 * 1000)) return { ok: false, message: "admin.tooManyAttempts" };

  const user = await one<{ id: string; password_hash: string; active: number; name: string; role: Role }>(
    "SELECT id, password_hash, active, name, role FROM users WHERE email = ?",
    [email]
  );
  if (!user || !verifyPassword(password, user.password_hash) || !user.active) {
    return { ok: false, message: "admin.loginError" };
  }
  await run("UPDATE users SET last_login_at = ? WHERE id = ?", [nowIso(), user.id]);
  await createSession(user.id);
  await logActivity({ actorId: user.id, actorName: user.name, action: "auth.login", entity: "user", entityId: user.id, summary: "Signed in" });
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const user = await currentUser();
  if (user) {
    await logActivity({ actorId: user.id, actorName: user.name, action: "auth.logout", entity: "user", entityId: user.id, summary: "Signed out" });
  }
  await destroySession();
  redirect("/admin/login");
}

export async function setupAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if ((await userCount()) > 0) return { ok: false, message: "admin.setupClosed" };
  const token = String(formData.get("token") ?? "").trim();
  const expected = setupToken();
  if (!expected || !safeEqual(token, expected)) return { ok: false, message: "admin.setupBadToken" };

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (name.length < 2) return { ok: false, errors: { name: "form.errorName" } };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, errors: { email: "admin.loginError" } };
  if (password.length < 12) return { ok: false, errors: { password: "admin.passwordRule" } };

  const id = newId("usr");
  await run(
    "INSERT INTO users (id, email, name, role, password_hash, active, created_at) VALUES (?, ?, ?, 'super_admin', ?, 1, ?)",
    [id, email, name, hashPassword(password), nowIso()]
  );
  await logActivity({ actorId: id, actorName: name, action: "user.create", entity: "user", entityId: id, summary: "Created the first super admin" });
  redirect("/admin/login?ok=setup");
}

/* -------------------------------------------------------------- properties */

function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

export async function savePropertyAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const user = await requirePermission("properties.manage");
  const raw = formToObject(formData);
  const id = raw.id || "";
  const parsed = propertyInput.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] = issue.message;
    return { ok: false, errors, fieldValues: raw, message: "admin.error" };
  }
  const data = parsed.data;
  const stamp = nowIso();

  if (id) {
    const existing = await one<{ slug: string; status: string; published_at: string | null }>(
      "SELECT slug, status, published_at FROM properties WHERE id = ?",
      [id]
    );
    if (!existing) return { ok: false, message: "admin.error" };
    const publishedAt = data.status === "available" && !existing.published_at ? stamp : existing.published_at;
    await run(
      `UPDATE properties SET code=?, title_ar=?, title_en=?, description_ar=?, description_en=?, purpose=?, price=?, currency=?,
        price_note_ar=?, price_note_en=?, area_sqm=?, category_id=?, area_id=?, location_note_ar=?, location_note_en=?,
        bedrooms=?, bathrooms=?, receptions=?, floor=?, building_floors=?, finishing=?, furnishing=?, has_elevator=?,
        electricity_meter=?, water_meter=?, gas_meter=?, ownership_status=?, payment_cash=?, payment_installment=?,
        installment_terms_ar=?, installment_terms_en=?, status=?, is_featured=?, featured_order=?, show_on_home=?,
        seo_title_ar=?, seo_title_en=?, seo_description_ar=?, seo_description_en=?, latitude=?, longitude=?, location_accuracy=?,
        updated_at=?, updated_by=?, published_at=?
       WHERE id=?`,
      [
        data.code, data.title_ar, data.title_en, data.description_ar, data.description_en, data.purpose, data.price, data.currency,
        data.price_note_ar, data.price_note_en, data.area_sqm, data.category_id, data.area_id, data.location_note_ar, data.location_note_en,
        data.bedrooms, data.bathrooms, data.receptions, data.floor, data.building_floors, data.finishing, data.furnishing, data.has_elevator,
        data.electricity_meter, data.water_meter, data.gas_meter, data.ownership_status, data.payment_cash, data.payment_installment,
        data.installment_terms_ar, data.installment_terms_en, data.status, data.is_featured, data.featured_order ?? 0, data.show_on_home,
        data.seo_title_ar, data.seo_title_en, data.seo_description_ar, data.seo_description_en, data.latitude, data.longitude, data.location_accuracy,
        stamp, user.id, publishedAt, id,
      ]
    );
    await logActivity({
      actorId: user.id,
      actorName: user.name,
      action: "property.update",
      entity: "property",
      entityId: id,
      summary: `Updated ${data.code} (${data.status})`,
    });
    revalidatePath("/properties");
    redirect(`/admin/properties/${id}?ok=saved`);
  }

  const code = data.code.trim();
  const clash = await one<{ id: string }>("SELECT id FROM properties WHERE code = ?", [code]);
  if (clash) return { ok: false, errors: { code: "admin.error" }, fieldValues: raw, message: "admin.error" };

  const newPropertyId = makeId("prp");
  let slug = slugify(data.title_en || data.title_ar, code.toLowerCase());
  const slugClash = await one<{ id: string }>("SELECT id FROM properties WHERE slug = ?", [slug]);
  if (slugClash) slug = `${slug}-${newPropertyId.slice(-5)}`;

  await run(
    `INSERT INTO properties (id, code, slug, title_ar, title_en, description_ar, description_en, purpose, price, currency,
      price_note_ar, price_note_en, area_sqm, category_id, area_id, location_note_ar, location_note_en, bedrooms, bathrooms, receptions,
      floor, building_floors, finishing, furnishing, has_elevator, electricity_meter, water_meter, gas_meter, ownership_status,
      payment_cash, payment_installment, installment_terms_ar, installment_terms_en, status, is_featured, featured_order, show_on_home,
      seo_title_ar, seo_title_en, seo_description_ar, seo_description_en, latitude, longitude, location_accuracy,
      is_demo, views, created_at, updated_at, published_at, created_by, updated_by)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,0,?,?,?,?,?)`,
    [
      newPropertyId, code, slug, data.title_ar, data.title_en, data.description_ar, data.description_en, data.purpose, data.price, data.currency,
      data.price_note_ar, data.price_note_en, data.area_sqm, data.category_id, data.area_id, data.location_note_ar, data.location_note_en,
      data.bedrooms, data.bathrooms, data.receptions, data.floor, data.building_floors, data.finishing, data.furnishing, data.has_elevator,
      data.electricity_meter, data.water_meter, data.gas_meter, data.ownership_status, data.payment_cash, data.payment_installment,
      data.installment_terms_ar, data.installment_terms_en, data.status, data.is_featured, data.featured_order ?? 0, data.show_on_home,
      data.seo_title_ar, data.seo_title_en, data.seo_description_ar, data.seo_description_en, data.latitude, data.longitude, data.location_accuracy,
      stamp, stamp, data.status === "available" ? stamp : null, user.id, user.id,
    ]
  );
  await logActivity({
    actorId: user.id,
    actorName: user.name,
    action: "property.create",
    entity: "property",
    entityId: newPropertyId,
    summary: `Created ${code}`,
  });
  revalidatePath("/properties");
  redirect(`/admin/properties/${newPropertyId}?ok=created`);
}

export async function propertyStatusAction(formData: FormData): Promise<void> {
  const user = await requirePermission("properties.manage");
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  const property = await one<{ code: string; published_at: string | null; is_featured: number }>(
    "SELECT code, published_at, is_featured FROM properties WHERE id = ?",
    [id]
  );
  if (!property) redirect("/admin/properties");

  if (action === "publish") {
    await run("UPDATE properties SET status = 'available', published_at = ?, updated_at = ?, updated_by = ? WHERE id = ?", [
      property.published_at ?? nowIso(),
      nowIso(),
      user.id,
      id,
    ]);
    await logActivity({ actorId: user.id, actorName: user.name, action: "property.publish", entity: "property", entityId: id, summary: `Published ${property.code}` });
  } else if (action === "unpublish") {
    await run("UPDATE properties SET status = 'hidden', updated_at = ?, updated_by = ? WHERE id = ?", [nowIso(), user.id, id]);
    await logActivity({ actorId: user.id, actorName: user.name, action: "property.unpublish", entity: "property", entityId: id, summary: `Unpublished ${property.code}` });
  } else if (action === "feature") {
    await run("UPDATE properties SET is_featured = 1, show_on_home = 1, updated_at = ? WHERE id = ?", [nowIso(), id]);
    await logActivity({ actorId: user.id, actorName: user.name, action: "property.feature", entity: "property", entityId: id, summary: `Featured ${property.code}` });
  } else if (action === "unfeature") {
    await run("UPDATE properties SET is_featured = 0, updated_at = ? WHERE id = ?", [nowIso(), id]);
    await logActivity({ actorId: user.id, actorName: user.name, action: "property.unfeature", entity: "property", entityId: id, summary: `Unfeatured ${property.code}` });
  }
  revalidatePath("/");
  revalidatePath("/properties");
  redirect(`/admin/properties?ok=${action}`);
}

export async function deletePropertyAction(formData: FormData): Promise<void> {
  const user = await requirePermission("properties.manage");
  const id = String(formData.get("id") ?? "");
  const property = await one<{ code: string }>("SELECT code FROM properties WHERE id = ?", [id]);
  if (!property) redirect("/admin/properties");
  await run("DELETE FROM properties WHERE id = ?", [id]);
  await logActivity({ actorId: user.id, actorName: user.name, action: "property.delete", entity: "property", entityId: id, summary: `Deleted ${property.code}` });
  revalidatePath("/");
  revalidatePath("/properties");
  redirect("/admin/properties?ok=deleted");
}

/* ------------------------------------------------------------------ media */

export async function uploadImagesAction(formData: FormData): Promise<void> {
  const user = await requirePermission("media.manage");
  const propertyId = String(formData.get("propertyId") ?? "");
  const files = formData.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (!files.length) redirect(propertyId ? `/admin/properties/${propertyId}?err=uploadFailed` : "/admin/media?err=uploadFailed");

  let added = 0;
  for (const file of files) {
    if (file.size > MAX_IMAGE_BYTES) redirect(propertyId ? `/admin/properties/${propertyId}?err=fileTooBig` : "/admin/media?err=fileTooBig");
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) redirect(propertyId ? `/admin/properties/${propertyId}?err=badType` : "/admin/media?err=badType");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mediaId = newId("med");
    await run(
      "INSERT INTO media (id, url, filename, mime_type, byte_size, data, created_at, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [mediaId, `/api/media/${mediaId}`, file.name.slice(0, 120), file.type, file.size, bytes, nowIso(), user.id]
    );
    if (propertyId) {
      const count = await one<{ c: number | string }>("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM property_images WHERE property_id = ?", [propertyId]);
      const order = Number(count?.c ?? 0);
      await run(
        "INSERT INTO property_images (id, property_id, url, alt_ar, alt_en, sort_order, is_cover, created_at) VALUES (?, ?, ?, '', '', ?, ?, ?)",
        [newId("img"), propertyId, `/api/media/${mediaId}`, order, order === 0 ? 1 : 0, nowIso()]
      );
    }
    added += 1;
  }
  await logActivity({
    actorId: user.id,
    actorName: user.name,
    action: "media.upload",
    entity: "media",
    entityId: propertyId || null,
    summary: `Uploaded ${added} image(s)`,
  });
  revalidatePath("/");
  redirect(propertyId ? `/admin/properties/${propertyId}?ok=mediaAdded` : "/admin/media?ok=mediaAdded");
}

export async function deleteImageAction(formData: FormData): Promise<void> {
  const user = await requirePermission("media.manage");
  const imageId = String(formData.get("imageId") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  const image = await one<{ url: string; is_cover: number }>("SELECT url, is_cover FROM property_images WHERE id = ?", [imageId]);
  if (image) {
    await run("DELETE FROM property_images WHERE id = ?", [imageId]);
    if (image.is_cover) {
      const next = await one<{ id: string }>("SELECT id FROM property_images WHERE property_id = ? ORDER BY sort_order ASC LIMIT 1", [propertyId]);
      if (next) await run("UPDATE property_images SET is_cover = 1 WHERE id = ?", [next.id]);
    }
    await logActivity({ actorId: user.id, actorName: user.name, action: "media.remove", entity: "property", entityId: propertyId, summary: "Removed a property image" });
  }
  revalidatePath("/");
  redirect(`/admin/properties/${propertyId}?ok=imageRemoved`);
}

export async function setCoverAction(formData: FormData): Promise<void> {
  await requirePermission("media.manage");
  const imageId = String(formData.get("imageId") ?? "");
  const propertyId = String(formData.get("propertyId") ?? "");
  await tx(async (t) => {
    await t.run("UPDATE property_images SET is_cover = 0 WHERE property_id = ?", [propertyId]);
    await t.run("UPDATE property_images SET is_cover = 1 WHERE id = ?", [imageId]);
  });
  revalidatePath("/");
  redirect(`/admin/properties/${propertyId}?ok=coverSet`);
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
  const user = await requirePermission("media.manage");
  const mediaId = String(formData.get("mediaId") ?? "");
  const url = `/api/media/${mediaId}`;
  const used = await one<{ c: number | string }>("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM property_images WHERE url = ?", [url]);
  if (Number(used?.c ?? 0) > 0) redirect("/admin/media?err=mediaInUse");
  await run("DELETE FROM media WHERE id = ?", [mediaId]);
  await logActivity({ actorId: user.id, actorName: user.name, action: "media.delete", entity: "media", entityId: mediaId, summary: "Deleted a media file" });
  redirect("/admin/media?ok=deleted");
}

/* ------------------------------------------------------------------ leads */

export async function updateLeadAction(formData: FormData): Promise<void> {
  const user = await requirePermission("leads.manage");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "new");
  const assignedTo = String(formData.get("assigned_to") ?? "");
  const notes = String(formData.get("internal_notes") ?? "").slice(0, 4000);
  const followUp = String(formData.get("follow_up_at") ?? "");
  await run("UPDATE leads SET status = ?, assigned_to = ?, internal_notes = ?, follow_up_at = ?, updated_at = ? WHERE id = ?", [
    status,
    assignedTo || null,
    notes,
    followUp || null,
    nowIso(),
    id,
  ]);
  await logActivity({ actorId: user.id, actorName: user.name, action: "lead.update", entity: "lead", entityId: id, summary: `Lead set to ${status}` });
  redirect("/admin/leads?ok=saved");
}

/* ----------------------------------------------------------- appointments */

export async function updateAppointmentAction(formData: FormData): Promise<void> {
  const user = await requirePermission("appointments.manage");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "pending");
  const assignedTo = String(formData.get("assigned_to") ?? "");
  const notes = String(formData.get("notes") ?? "").slice(0, 2000);
  const preferredAt = String(formData.get("preferred_at") ?? "");
  await run("UPDATE appointments SET status = ?, assigned_to = ?, notes = ?, preferred_at = COALESCE(?, preferred_at), updated_at = ? WHERE id = ?", [
    status,
    assignedTo || null,
    notes,
    preferredAt || null,
    nowIso(),
    id,
  ]);
  await logActivity({
    actorId: user.id,
    actorName: user.name,
    action: "appointment.update",
    entity: "appointment",
    entityId: id,
    summary: `Appointment ${status}`,
  });
  redirect("/admin/appointments?ok=saved");
}

/* --------------------------------------------------------------- homepage */

export async function saveHomepageAction(formData: FormData): Promise<void> {
  const user = await requirePermission("homepage.manage");
  const keys = formData.getAll("sectionKey").map(String);
  const stamp = nowIso();
  for (const key of keys) {
    const visible = formData.get(`visible_${key}`) === "on" ? 1 : 0;
    const order = Number(formData.get(`order_${key}`) ?? 0) || 0;
    await run(
      `UPDATE homepage_sections SET visible=?, sort_order=?, title_ar=?, title_en=?, subtitle_ar=?, subtitle_en=?, body_ar=?, body_en=?, image_url=?, updated_at=? WHERE key=?`,
      [
        visible,
        order,
        String(formData.get(`title_ar_${key}`) ?? ""),
        String(formData.get(`title_en_${key}`) ?? ""),
        String(formData.get(`subtitle_ar_${key}`) ?? ""),
        String(formData.get(`subtitle_en_${key}`) ?? ""),
        String(formData.get(`body_ar_${key}`) ?? ""),
        String(formData.get(`body_en_${key}`) ?? ""),
        String(formData.get(`image_url_${key}`) ?? ""),
        stamp,
        key,
      ]
    );
  }
  await logActivity({ actorId: user.id, actorName: user.name, action: "homepage.update", entity: "homepage", summary: "Updated homepage content" });
  revalidatePath("/");
  redirect("/admin/homepage?ok=saved");
}

/* --------------------------------------------------------------- settings */

export async function saveSettingsAction(formData: FormData): Promise<void> {
  const user = await requirePermission("settings.manage");
  const keys = formData.getAll("settingKey").map(String);
  const entries = keys.map((key) => ({
    key,
    value: String(formData.get(`value_${key}`) ?? ""),
    needsConfirmation: formData.get(`confirm_${key}`) === "on" ? false : true,
  }));
  await setSettings(entries);
  await logActivity({ actorId: user.id, actorName: user.name, action: "settings.update", entity: "settings", summary: `Updated ${entries.length} settings` });
  revalidatePath("/", "layout");
  redirect("/admin/settings?ok=saved");
}

/* ------------------------------------------------------------------ users */

export async function createUserAction(formData: FormData): Promise<void> {
  const actor = await requirePermission("users.manage");
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "sales_employee") as Role;
  const password = String(formData.get("password") ?? "");
  if (name.length < 2) redirect("/admin/users?err=name");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/admin/users?err=email");
  if (password.length < 12) redirect("/admin/users?err=password");
  if (!ROLES.includes(role)) redirect("/admin/users?err=role");
  const existing = await one<{ id: string }>("SELECT id FROM users WHERE email = ?", [email]);
  if (existing) redirect("/admin/users?err=emailTaken");
  const id = newId("usr");
  await run("INSERT INTO users (id, email, name, role, password_hash, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)", [
    id,
    email,
    name,
    role,
    hashPassword(password),
    nowIso(),
  ]);
  await logActivity({ actorId: actor.id, actorName: actor.name, action: "user.create", entity: "user", entityId: id, summary: `Created ${email} as ${role}` });
  redirect("/admin/users?ok=created");
}

export async function updateUserAction(formData: FormData): Promise<void> {
  const actor = await requirePermission("users.manage");
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "") as Role;
  const active = formData.get("active") === "on" ? 1 : 0;
  const password = String(formData.get("password") ?? "");
  const target = await one<{ email: string }>("SELECT email FROM users WHERE id = ?", [id]);
  if (!target) redirect("/admin/users");
  if (ROLES.includes(role)) {
    await run("UPDATE users SET role = ? WHERE id = ?", [role, id]);
  }
  await run("UPDATE users SET active = ? WHERE id = ?", [active, id]);
  if (password) {
    if (password.length < 12) redirect("/admin/users?err=password");
    await run("UPDATE users SET password_hash = ? WHERE id = ?", [hashPassword(password), id]);
  }
  await logActivity({ actorId: actor.id, actorName: actor.name, action: "user.update", entity: "user", entityId: id, summary: `Updated ${target.email}` });
  redirect("/admin/users?ok=saved");
}

export async function deleteUserAction(formData: FormData): Promise<void> {
  const actor = await requirePermission("users.manage");
  const id = String(formData.get("id") ?? "");
  if (id === actor.id) redirect("/admin/users?err=self");
  const target = await one<{ email: string }>("SELECT email FROM users WHERE id = ?", [id]);
  if (!target) redirect("/admin/users");
  await run("DELETE FROM users WHERE id = ?", [id]);
  await logActivity({ actorId: actor.id, actorName: actor.name, action: "user.delete", entity: "user", entityId: id, summary: `Deleted ${target.email}` });
  redirect("/admin/users?ok=deleted");
}

/* ------------------------------------------------------------------- demo */

export async function seedDemoAction(): Promise<void> {
  const user = await requirePermission("demo.manage");
  const created = await seedDemoListings(user);
  revalidatePath("/");
  revalidatePath("/properties");
  redirect(`/admin?ok=demoSeeded&n=${created}`);
}

export async function removeDemoAction(): Promise<void> {
  const user = await requirePermission("demo.manage");
  const removed = await removeDemoListings(user);
  revalidatePath("/");
  revalidatePath("/properties");
  redirect(`/admin?ok=demoRemoved&n=${removed}`);
}
