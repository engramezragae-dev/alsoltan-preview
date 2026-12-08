import { all, one, run, newId, nowIso, tx } from "./db";
import { logActivity } from "./activity";
import type { SessionUser } from "./auth";

type DemoListing = {
  code: string;
  slug: string;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  purpose: "sale" | "rent";
  price: number;
  area_sqm: number;
  category: string;
  area: string;
  bedrooms: number;
  bathrooms: number;
  receptions: number;
  floor: number;
  building_floors: number;
  finishing: string;
  furnishing: string;
  has_elevator: number;
  payment_installment: number;
  installment_terms_ar?: string;
  installment_terms_en?: string;
  featured_order?: number;
  images: string[];
};

const IMG = (n: number) => [`/demo/b${n}.svg`, `/demo/b${((n + 3) % 12) + 1}.svg`, `/demo/b${((n + 7) % 12) + 1}.svg`];

export const DEMO_LISTINGS: DemoListing[] = [
  {
    code: "ALS-D01",
    slug: "demo-apartment-3-bedrooms-new-nozha-145",
    title_ar: "شقة ٣ غرف بمساحة ١٤٥ م² في النزهة الجديدة",
    title_en: "3-bedroom apartment, 145 m², New Nozha",
    description_ar:
      "شقة بمساحة ١٤٥ م² في النزهة الجديدة، ثلاث غرف نوم وحمامان واستقبال واسع. الدور الثالث في مبنى من خمسة أدوار به أسانسير. تشطيب سوبر لوكس.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A 145 m² apartment in New Nozha with three bedrooms, two bathrooms and a wide reception. Third floor of a five-storey building with a lift. Super lux finishing.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "sale",
    price: 4850000,
    area_sqm: 145,
    category: "apartment",
    area: "new-nozha",
    bedrooms: 3,
    bathrooms: 2,
    receptions: 1,
    floor: 3,
    building_floors: 5,
    finishing: "super_lux",
    furnishing: "unfurnished",
    has_elevator: 1,
    payment_installment: 0,
    featured_order: 10,
    images: IMG(1),
  },
  {
    code: "ALS-D02",
    slug: "demo-apartment-2-bedrooms-hisham-barakat-110",
    title_ar: "شقة غرفتين بمساحة ١١٠ م² قرب محطة هشام بركات",
    title_en: "2-bedroom apartment, 110 m², near Hisham Barakat station",
    description_ar:
      "شقة ١١٠ م² في منطقة هشام بركات، غرفتا نوم وحمام واستقبال. الدور الثاني في مبنى من ستة أدوار به أسانسير، تشطيب لوكس.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A 110 m² apartment in Hisham Barakat with two bedrooms, one bathroom and a reception. Second floor of a six-storey building with a lift, lux finishing.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "sale",
    price: 3450000,
    area_sqm: 110,
    category: "apartment",
    area: "hisham-barakat",
    bedrooms: 2,
    bathrooms: 1,
    receptions: 1,
    floor: 2,
    building_floors: 6,
    finishing: "lux",
    furnishing: "unfurnished",
    has_elevator: 1,
    payment_installment: 0,
    featured_order: 20,
    images: IMG(2),
  },
  {
    code: "ALS-D03",
    slug: "demo-duplex-4-bedrooms-east-barakat-240",
    title_ar: "دوبلكس ٤ غرف بمساحة ٢٤٠ م² في شرق بركات",
    title_en: "4-bedroom duplex, 240 m², East Barakat",
    description_ar:
      "دوبلكس بمساحة ٢٤٠ م² في شرق بركات على دورين، أربع غرف نوم وثلاث حمامات واستقبال كبير. نصف تشطيب، مع أسانسير.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A 240 m² duplex in East Barakat over two levels, with four bedrooms, three bathrooms and a large reception. Semi-finished, with a lift.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "sale",
    price: 6400000,
    area_sqm: 240,
    category: "duplex",
    area: "east-barakat",
    bedrooms: 4,
    bathrooms: 3,
    receptions: 1,
    floor: 1,
    building_floors: 4,
    finishing: "semi",
    furnishing: "unfurnished",
    has_elevator: 1,
    payment_installment: 1,
    installment_terms_ar: "٢٠٪ مقدم والباقي على ٣ سنوات.",
    installment_terms_en: "20% down payment, the rest over 3 years.",
    featured_order: 30,
    images: IMG(3),
  },
  {
    code: "ALS-D04",
    slug: "demo-apartment-2-bedrooms-rent-new-nozha-120",
    title_ar: "شقة مفروشة غرفتين للإيجار بمساحة ١٢٠ م²",
    title_en: "Furnished 2-bedroom apartment for rent, 120 m²",
    description_ar:
      "شقة مفروشة بمساحة ١٢٠ م² للإيجار في النزهة الجديدة، غرفتا نوم وحمام واستقبال. الدور الرابع في مبنى من سبعة أدوار به أسانسير.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A furnished 120 m² apartment for rent in New Nozha, two bedrooms, one bathroom and a reception. Fourth floor of a seven-storey building with a lift.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "rent",
    price: 12000,
    area_sqm: 120,
    category: "apartment",
    area: "new-nozha",
    bedrooms: 2,
    bathrooms: 1,
    receptions: 1,
    floor: 4,
    building_floors: 7,
    finishing: "super_lux",
    furnishing: "furnished",
    has_elevator: 1,
    payment_installment: 0,
    images: IMG(4),
  },
  {
    code: "ALS-D05",
    slug: "demo-apartment-3-bedrooms-rent-hisham-barakat-160",
    title_ar: "شقة ٣ غرف للإيجار بمساحة ١٦٠ م²",
    title_en: "3-bedroom apartment for rent, 160 m²",
    description_ar:
      "شقة ١٦٠ م² للإيجار في هشام بركات، ثلاث غرف نوم وحمامان واستقبال. الدور الخامس في مبنى من ثمانية أدوار به أسانسير، نصف مفروشة.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A 160 m² apartment for rent in Hisham Barakat with three bedrooms, two bathrooms and a reception. Fifth floor of an eight-storey building with a lift, semi-furnished.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "rent",
    price: 18000,
    area_sqm: 160,
    category: "apartment",
    area: "hisham-barakat",
    bedrooms: 3,
    bathrooms: 2,
    receptions: 1,
    floor: 5,
    building_floors: 8,
    finishing: "lux",
    furnishing: "semi_furnished",
    has_elevator: 1,
    payment_installment: 0,
    images: IMG(5),
  },
  {
    code: "ALS-D06",
    slug: "demo-studio-rent-new-nozha-55",
    title_ar: "استوديو مفروش للإيجار بمساحة ٥٥ م²",
    title_en: "Furnished studio for rent, 55 m²",
    description_ar:
      "استوديو مفروش بمساحة ٥٥ م² للإيجار في النزهة الجديدة، حمام ومطبخ. الدور الأول في مبنى من أربعة أدوار.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A furnished 55 m² studio for rent in New Nozha with a bathroom and kitchen. First floor of a four-storey building.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "rent",
    price: 9500,
    area_sqm: 55,
    category: "studio",
    area: "new-nozha",
    bedrooms: 1,
    bathrooms: 1,
    receptions: 1,
    floor: 1,
    building_floors: 4,
    finishing: "full",
    furnishing: "furnished",
    has_elevator: 0,
    payment_installment: 0,
    images: IMG(6),
  },
  {
    code: "ALS-D07",
    slug: "demo-apartment-3-bedrooms-east-barakat-130",
    title_ar: "شقة ٣ غرف بمساحة ١٣٠ م² بتقسيط",
    title_en: "3-bedroom apartment, 130 m², with installments",
    description_ar:
      "شقة ١٣٠ م² في شرق بركات، ثلاث غرف نوم وحمام واستقبال، الدور الأرضي في مبنى من أربعة أدوار. تشطيب طوب أحمر مع إمكانية التقسيط.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A 130 m² apartment in East Barakat with three bedrooms, one bathroom and a reception, ground floor of a four-storey building. Red-brick finish, with installment options.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "sale",
    price: 2750000,
    area_sqm: 130,
    category: "apartment",
    area: "east-barakat",
    bedrooms: 3,
    bathrooms: 1,
    receptions: 1,
    floor: 0,
    building_floors: 4,
    finishing: "core",
    furnishing: "unfurnished",
    has_elevator: 0,
    payment_installment: 1,
    installment_terms_ar: "٣٠٪ مقدم والباقي على سنتين.",
    installment_terms_en: "30% down payment, the rest over 2 years.",
    images: IMG(7),
  },
  {
    code: "ALS-D08",
    slug: "demo-commercial-unit-new-nozha-60",
    title_ar: "محل تجاري بمساحة ٦٠ م² على الشارع الرئيسي",
    title_en: "Commercial unit, 60 m², on the main street",
    description_ar:
      "محل تجاري بمساحة ٦٠ م² في النزهة الجديدة على الشارع الرئيسي، واجهة زجاجية وحمام. الدور الأرضي في مبنى من ستة أدوار.\n\nهذا عقار تجريبي لعرض شكل الموقع، وليس عقارًا حقيقيًا.",
    description_en:
      "A 60 m² commercial unit in New Nozha on the main street, with a glass frontage and a bathroom. Ground floor of a six-storey building.\n\nThis is a demo listing showing the finished site, not a real property.",
    purpose: "sale",
    price: 3900000,
    area_sqm: 60,
    category: "commercial",
    area: "new-nozha",
    bedrooms: 0,
    bathrooms: 1,
    receptions: 0,
    floor: 0,
    building_floors: 6,
    finishing: "core",
    furnishing: "unfurnished",
    has_elevator: 1,
    payment_installment: 0,
    images: IMG(8),
  },
];

export async function seedDemoListings(actor: SessionUser): Promise<number> {
  const categories = await all<{ id: number; slug: string }>("SELECT id, slug FROM categories");
  const areas = await all<{ id: number; slug: string }>("SELECT id, slug FROM areas");
  const catId = new Map(categories.map((c) => [c.slug, c.id]));
  const areaId = new Map(areas.map((a) => [a.slug, a.id]));
  const stamp = nowIso();
  let created = 0;

  await tx(async (t) => {
    for (const listing of DEMO_LISTINGS) {
      const existing = await t.one<{ id: string }>("SELECT id FROM properties WHERE code = ?", [listing.code]);
      if (existing) continue;
      const id = newId("prp");
      await t.run(
        `INSERT INTO properties (id, code, slug, title_ar, title_en, description_ar, description_en, purpose, price, currency,
          area_sqm, category_id, area_id, location_note_ar, location_note_en, bedrooms, bathrooms, receptions, floor, building_floors,
          finishing, furnishing, has_elevator, electricity_meter, water_meter, gas_meter, ownership_status,
          payment_cash, payment_installment, installment_terms_ar, installment_terms_en, status, is_featured, featured_order,
          show_on_home, is_demo, views, created_at, updated_at, published_at, created_by, updated_by)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [
          id,
          listing.code,
          listing.slug,
          listing.title_ar,
          listing.title_en,
          listing.description_ar,
          listing.description_en,
          listing.purpose,
          listing.price,
          "EGP",
          listing.area_sqm,
          catId.get(listing.category) ?? null,
          areaId.get(listing.area) ?? null,
          "موقع تقريبي على مستوى المنطقة",
          "Approximate location at area level",
          listing.bedrooms,
          listing.bathrooms,
          listing.receptions,
          listing.floor,
          listing.building_floors,
          listing.finishing,
          listing.furnishing,
          listing.has_elevator,
          "meter_independent",
          "meter_independent",
          listing.code === "ALS-D07" ? "meter_none" : "meter_independent",
          "ownership_registered",
          1,
          listing.payment_installment,
          listing.installment_terms_ar ?? "",
          listing.installment_terms_en ?? "",
          "available",
          listing.featured_order ? 1 : 0,
          listing.featured_order ?? 0,
          1,
          1,
          0,
          stamp,
          stamp,
          stamp,
          actor.id,
          actor.id,
        ]
      );
      let order = 0;
      for (const url of listing.images) {
        await t.run(
          "INSERT INTO property_images (id, property_id, url, alt_ar, alt_en, sort_order, is_cover, created_at) VALUES (?,?,?,?,?,?,?,?)",
          [newId("img"), id, url, listing.title_ar, listing.title_en, order, order === 0 ? 1 : 0, stamp]
        );
        order += 1;
      }
      created += 1;
    }
  });

  if (created > 0) {
    await logActivity({
      actorId: actor.id,
      actorName: actor.name,
      action: "demo.seed",
      entity: "properties",
      summary: `Added ${created} demo listings`,
    });
  }
  return created;
}

export async function removeDemoListings(actor: SessionUser): Promise<number> {
  const rows = await all<{ id: string }>("SELECT id FROM properties WHERE is_demo = 1");
  if (!rows.length) return 0;
  await tx(async (t) => {
    await t.run("DELETE FROM properties WHERE is_demo = 1");
  });
  await logActivity({
    actorId: actor.id,
    actorName: actor.name,
    action: "demo.remove",
    entity: "properties",
    summary: `Removed ${rows.length} demo listings`,
  });
  return rows.length;
}

export async function demoListingCount(): Promise<number> {
  const row = await one<{ c: number | string }>("SELECT CAST(COUNT(*) AS INTEGER) AS c FROM properties WHERE is_demo = 1");
  return Number(row?.c ?? 0);
}
