import { all, one, run, newId, nowIso } from "./db";

export type Property = {
  id: string;
  code: string;
  slug: string;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  purpose: "sale" | "rent";
  price: number;
  currency: string;
  price_note_ar: string;
  price_note_en: string;
  area_sqm: number | null;
  category_id: number | null;
  area_id: number | null;
  category_ar?: string | null;
  category_en?: string | null;
  area_ar?: string | null;
  area_en?: string | null;
  location_note_ar: string;
  location_note_en: string;
  bedrooms: number | null;
  bathrooms: number | null;
  receptions: number | null;
  floor: number | null;
  building_floors: number | null;
  finishing: string | null;
  furnishing: string | null;
  has_elevator: number | null;
  electricity_meter: string | null;
  water_meter: string | null;
  gas_meter: string | null;
  ownership_status: string | null;
  payment_cash: number;
  payment_installment: number;
  installment_terms_ar: string;
  installment_terms_en: string;
  status: "draft" | "available" | "reserved" | "sold" | "rented" | "hidden";
  is_featured: number;
  featured_order: number;
  show_on_home: number;
  seo_title_ar: string;
  seo_title_en: string;
  seo_description_ar: string;
  seo_description_en: string;
  latitude: number | null;
  longitude: number | null;
  location_accuracy: string | null;
  is_demo: number;
  views: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  cover?: string | null;
};

export type PropertyImage = { id: string; property_id: string; url: string; alt_ar: string; alt_en: string; sort_order: number; is_cover: number };
export type PropertyFeature = { id: string; label_ar: string; label_en: string };

const SELECT = `SELECT p.*,
  c.name_ar AS category_ar, c.name_en AS category_en,
  a.name_ar AS area_ar, a.name_en AS area_en,
  (SELECT pi.url FROM property_images pi WHERE pi.property_id = p.id ORDER BY pi.is_cover DESC, pi.sort_order ASC LIMIT 1) AS cover
  FROM properties p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN areas a ON a.id = p.area_id`;

export type SearchParams = {
  q?: string;
  purpose?: string;
  category?: string;
  area?: string;
  minPrice?: number;
  maxPrice?: number;
  beds?: number;
  baths?: number;
  minArea?: number;
  finishing?: string;
  furnished?: string;
  payment?: string;
  sort?: string;
  page?: number;
};

export function parseSearchParams(sp: Record<string, string | string[] | undefined>): SearchParams {
  const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const num = (v: string | string[] | undefined) => {
    const raw = str(v);
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };
  return {
    q: str(sp.q)?.trim() || undefined,
    purpose: str(sp.purpose) || undefined,
    category: str(sp.category) || undefined,
    area: str(sp.area) || undefined,
    minPrice: num(sp.minPrice),
    maxPrice: num(sp.maxPrice),
    beds: num(sp.beds),
    baths: num(sp.baths),
    minArea: num(sp.minArea),
    finishing: str(sp.finishing) || undefined,
    furnished: str(sp.furnished) || undefined,
    payment: str(sp.payment) || undefined,
    sort: str(sp.sort) || "newest",
    page: Math.max(1, num(sp.page) ?? 1),
  };
}

function buildWhere(f: SearchParams, publicOnly: boolean): { sql: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (publicOnly) {
    clauses.push("p.status IN ('available','reserved')");
  }
  if (f.purpose === "sale" || f.purpose === "rent") {
    clauses.push("p.purpose = ?");
    params.push(f.purpose);
  }
  if (f.category) {
    clauses.push("c.slug = ?");
    params.push(f.category);
  }
  if (f.area) {
    clauses.push("a.slug = ?");
    params.push(f.area);
  }
  if (f.q) {
    clauses.push("(LOWER(p.title_ar) LIKE LOWER(?) OR LOWER(p.title_en) LIKE LOWER(?) OR LOWER(p.code) LIKE LOWER(?) OR LOWER(p.description_ar) LIKE LOWER(?) OR LOWER(p.description_en) LIKE LOWER(?))");
    const like = `%${f.q}%`;
    params.push(like, like, like, like, like);
  }
  if (f.minPrice !== undefined) {
    clauses.push("p.price >= ?");
    params.push(f.minPrice);
  }
  if (f.maxPrice !== undefined) {
    clauses.push("p.price <= ?");
    params.push(f.maxPrice);
  }
  if (f.beds !== undefined) {
    clauses.push("p.bedrooms >= ?");
    params.push(f.beds);
  }
  if (f.baths !== undefined) {
    clauses.push("p.bathrooms >= ?");
    params.push(f.baths);
  }
  if (f.minArea !== undefined) {
    clauses.push("p.area_sqm >= ?");
    params.push(f.minArea);
  }
  if (f.finishing) {
    clauses.push("p.finishing = ?");
    params.push(f.finishing);
  }
  if (f.furnished === "1") clauses.push("LOWER(COALESCE(p.furnishing,'')) NOT IN ('', 'unfurnished', 'غير مفروش')");
  if (f.furnished === "0") clauses.push("LOWER(COALESCE(p.furnishing,'')) IN ('', 'unfurnished', 'غير مفروش')");
  if (f.payment === "cash") clauses.push("p.payment_cash = 1");
  if (f.payment === "installment") clauses.push("p.payment_installment = 1");
  return { sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", params };
}

function orderBy(sort: string | undefined): string {
  switch (sort) {
    case "price_asc":
      return "ORDER BY p.price ASC";
    case "price_desc":
      return "ORDER BY p.price DESC";
    case "area_desc":
      return "ORDER BY p.area_sqm DESC";
    default:
      return "ORDER BY COALESCE(p.published_at, p.created_at) DESC";
  }
}

export async function searchProperties(f: SearchParams, perPage = 9): Promise<{ items: Property[]; total: number; page: number; pages: number }> {
  const page = Math.max(1, f.page ?? 1);
  const where = buildWhere(f, true);
  const totalRow = await one<{ c: number | string }>(
    `SELECT CAST(COUNT(*) AS INTEGER) AS c FROM properties p
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN areas a ON a.id = p.area_id ${where.sql}`,
    where.params
  );
  const total = Number(totalRow?.c ?? 0);
  const pages = Math.max(1, Math.ceil(total / perPage));
  const items = await all<Property>(
    `${SELECT} ${where.sql} ${orderBy(f.sort)} LIMIT ? OFFSET ?`,
    [...where.params, perPage, (page - 1) * perPage]
  );
  return { items, total, page, pages };
}

export async function adminPropertyList(status?: string, q?: string): Promise<Property[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (status && status !== "all") {
    clauses.push("p.status = ?");
    params.push(status);
  }
  if (q) {
    clauses.push("(LOWER(p.title_ar) LIKE LOWER(?) OR LOWER(p.title_en) LIKE LOWER(?) OR LOWER(p.code) LIKE LOWER(?))");
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  return all<Property>(`${SELECT} ${where} ORDER BY p.updated_at DESC LIMIT 200`, params);
}

export async function getPropertyBySlug(slug: string): Promise<Property | undefined> {
  return one<Property>(`${SELECT} WHERE p.slug = ?`, [slug]);
}

export async function getPropertyById(id: string): Promise<Property | undefined> {
  return one<Property>(`${SELECT} WHERE p.id = ?`, [id]);
}

export async function getPropertyImages(propertyId: string): Promise<PropertyImage[]> {
  return all<PropertyImage>(
    "SELECT * FROM property_images WHERE property_id = ? ORDER BY is_cover DESC, sort_order ASC",
    [propertyId]
  );
}

export async function getPropertyFeatures(propertyId: string): Promise<PropertyFeature[]> {
  return all<PropertyFeature>("SELECT * FROM property_features WHERE property_id = ? ORDER BY sort_order ASC", [propertyId]);
}

export async function featuredProperties(limit = 6): Promise<Property[]> {
  return all<Property>(
    `${SELECT} WHERE p.status IN ('available','reserved') AND p.is_featured = 1 AND p.show_on_home = 1
     ORDER BY p.featured_order ASC, COALESCE(p.published_at, p.created_at) DESC LIMIT ?`,
    [limit]
  );
}

export async function latestProperties(limit = 6): Promise<Property[]> {
  return all<Property>(
    `${SELECT} WHERE p.status IN ('available','reserved') AND p.show_on_home = 1
     ORDER BY COALESCE(p.published_at, p.created_at) DESC LIMIT ?`,
    [limit]
  );
}

export async function similarProperties(property: Property, limit = 3): Promise<Property[]> {
  return all<Property>(
    `${SELECT} WHERE p.status IN ('available','reserved') AND p.id <> ?
     AND (p.purpose = ? OR p.area_id = ?)
     ORDER BY ABS(COALESCE(p.price,0) - ?) ASC LIMIT ?`,
    [property.id, property.purpose, property.area_id ?? -1, property.price, limit]
  );
}

export async function propertiesByIds(ids: string[]): Promise<Property[]> {
  if (!ids.length) return [];
  const placeholders = ids.map(() => "?").join(",");
  return all<Property>(`${SELECT} WHERE p.id IN (${placeholders}) AND p.status IN ('available','reserved')`, ids);
}

export async function favoriteIds(visitorId: string | null): Promise<Set<string>> {
  if (!visitorId) return new Set();
  const rows = await all<{ property_id: string }>("SELECT property_id FROM favorites WHERE visitor_id = ?", [visitorId]);
  return new Set(rows.map((r) => r.property_id));
}

export async function toggleFavorite(visitorId: string, propertyId: string): Promise<boolean> {
  const existing = await one<{ id: string }>("SELECT id FROM favorites WHERE visitor_id = ? AND property_id = ?", [visitorId, propertyId]);
  if (existing) {
    await run("DELETE FROM favorites WHERE id = ?", [existing.id]);
    return false;
  }
  await run("INSERT INTO favorites (id, visitor_id, property_id, created_at) VALUES (?, ?, ?, ?)", [
    newId("fav"),
    visitorId,
    propertyId,
    nowIso(),
  ]);
  return true;
}

export async function incrementViews(id: string): Promise<void> {
  await run("UPDATE properties SET views = views + 1 WHERE id = ?", [id]);
}

export async function nextPropertyCode(): Promise<string> {
  const row = await one<{ c: number | string }>("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM properties");
  const n = Number(row?.c ?? 0) + 1;
  return `ALS-${String(n).padStart(4, "0")}`;
}

export type StatusCounts = {
  total: number;
  available: number;
  reserved: number;
  sold: number;
  rented: number;
  hidden: number;
  draft: number;
  demo: number;
  availableReal: number;
};

export async function statusCounts(): Promise<StatusCounts> {
  const row = await one<Record<string, number | string>>(
    `SELECT
      CAST(COUNT(*) AS INTEGER) AS total,
      CAST(SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS INTEGER) AS available,
      CAST(SUM(CASE WHEN status = 'reserved' THEN 1 ELSE 0 END) AS INTEGER) AS reserved,
      CAST(SUM(CASE WHEN status = 'sold' THEN 1 ELSE 0 END) AS INTEGER) AS sold,
      CAST(SUM(CASE WHEN status = 'rented' THEN 1 ELSE 0 END) AS INTEGER) AS rented,
      CAST(SUM(CASE WHEN status = 'hidden' THEN 1 ELSE 0 END) AS INTEGER) AS hidden,
      CAST(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS INTEGER) AS draft,
      CAST(SUM(CASE WHEN is_demo = 1 THEN 1 ELSE 0 END) AS INTEGER) AS demo,
      CAST(SUM(CASE WHEN status = 'available' AND is_demo = 0 THEN 1 ELSE 0 END) AS INTEGER) AS available_real
     FROM properties`
  );
  const n = (k: string) => Number(row?.[k] ?? 0);
  return {
    total: n("total"),
    available: n("available"),
    reserved: n("reserved"),
    sold: n("sold"),
    rented: n("rented"),
    hidden: n("hidden"),
    draft: n("draft"),
    demo: n("demo"),
    availableReal: n("available_real"),
  };
}

export async function distinctFinishingValues(): Promise<string[]> {
  const rows = await all<{ finishing: string }>(
    "SELECT DISTINCT finishing FROM properties WHERE finishing IS NOT NULL AND finishing <> '' ORDER BY finishing"
  );
  return rows.map((r) => r.finishing);
}
