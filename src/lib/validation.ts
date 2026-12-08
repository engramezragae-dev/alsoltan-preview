import { z } from "zod";

export type FormErrors = Record<string, string>;

export function fieldErrors(error: z.ZodError): FormErrors {
  const out: FormErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

const phone = z
  .string()
  .trim()
  .min(6, "form.errorPhone")
  .max(30, "form.errorPhone")
  .regex(/^[+()\d\s-]+$/, "form.errorPhone");

export const leadInput = z.object({
  name: z.string().trim().min(2, "form.errorName").max(120),
  phone,
  whatsapp: z.string().trim().max(30).optional().default(""),
  message: z.string().trim().max(2000).optional().default(""),
  propertyId: z.string().trim().max(64).optional().default(""),
  consent: z.string().optional().default(""),
});

export const appointmentInput = z.object({
  name: z.string().trim().min(2, "form.errorName").max(120),
  phone,
  propertyId: z.string().trim().max(64).optional().default(""),
  preferredAt: z.string().trim().min(10, "form.errorDate"),
  notes: z.string().trim().max(1000).optional().default(""),
  consent: z.string().optional().default(""),
});

const numOrNull = z
  .union([z.string(), z.number()])
  .optional()
  .transform((v) => {
    if (v === undefined || v === null || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  });

const intOrNull = numOrNull.transform((v) => (v === null ? null : Math.round(v)));

const boolFlag = z
  .union([z.string(), z.boolean(), z.undefined()])
  .transform((v) => (v === "on" || v === "true" || v === true || v === "1" ? 1 : 0));

export const propertyInput = z.object({
  code: z.string().trim().min(2, "admin.error").max(40),
  title_ar: z.string().trim().min(2, "admin.error").max(200),
  title_en: z.string().trim().min(2, "admin.error").max(200),
  description_ar: z.string().trim().max(6000).optional().default(""),
  description_en: z.string().trim().max(6000).optional().default(""),
  purpose: z.enum(["sale", "rent"], { invalid_type_error: "admin.error", required_error: "admin.error" }),
  price: z.coerce.number().int().nonnegative("admin.error"),
  currency: z.string().trim().default("EGP"),
  price_note_ar: z.string().trim().max(200).optional().default(""),
  price_note_en: z.string().trim().max(200).optional().default(""),
  area_sqm: intOrNull,
  category_id: intOrNull,
  area_id: intOrNull,
  location_note_ar: z.string().trim().max(300).optional().default(""),
  location_note_en: z.string().trim().max(300).optional().default(""),
  bedrooms: intOrNull,
  bathrooms: intOrNull,
  receptions: intOrNull,
  floor: intOrNull,
  building_floors: intOrNull,
  finishing: z.string().trim().max(60).optional().default(""),
  furnishing: z.string().trim().max(60).optional().default(""),
  has_elevator: boolFlag,
  electricity_meter: z.string().trim().max(60).optional().default(""),
  water_meter: z.string().trim().max(60).optional().default(""),
  gas_meter: z.string().trim().max(60).optional().default(""),
  ownership_status: z.string().trim().max(120).optional().default(""),
  payment_cash: boolFlag,
  payment_installment: boolFlag,
  installment_terms_ar: z.string().trim().max(500).optional().default(""),
  installment_terms_en: z.string().trim().max(500).optional().default(""),
  status: z.enum(["draft", "available", "reserved", "sold", "rented", "hidden"], { invalid_type_error: "admin.error", required_error: "admin.error" }),
  is_featured: boolFlag,
  featured_order: intOrNull,
  show_on_home: boolFlag,
  seo_title_ar: z.string().trim().max(200).optional().default(""),
  seo_title_en: z.string().trim().max(200).optional().default(""),
  seo_description_ar: z.string().trim().max(400).optional().default(""),
  seo_description_en: z.string().trim().max(400).optional().default(""),
  latitude: numOrNull,
  longitude: numOrNull,
  location_accuracy: z.string().trim().max(30).optional().default(""),
});

export type PropertyInput = z.infer<typeof propertyInput>;

export function slugify(input: string, fallback: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || fallback;
}
