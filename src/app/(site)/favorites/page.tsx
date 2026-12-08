import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getVisitorId } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { all } from "@/lib/db";
import { propertiesByIds, favoriteIds } from "@/lib/properties";
import { toggleFavoriteAction } from "@/app/actions";
import PropertyCard from "@/components/PropertyCard";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: t(locale, "favorites.title") };
}

export default async function FavoritesPage() {
  const locale = await getLocale();
  const visitor = await getVisitorId();
  let items: Awaited<ReturnType<typeof propertiesByIds>> = [];
  if (visitor) {
    const rows = await all<{ property_id: string }>(
      "SELECT property_id FROM favorites WHERE visitor_id = ? ORDER BY created_at DESC",
      [visitor]
    );
    items = await propertiesByIds(rows.map((r) => r.property_id));
  }
  const saved = await favoriteIds(visitor);

  return (
    <div className="container" style={{ paddingBlock: "clamp(28px,5vw,64px)" }}>
      <span className="eyebrow">{t(locale, "nav.favorites")}</span>
      <h1 className="display" style={{ marginBlock: "12px 10px", fontSize: "clamp(1.8rem,3.2vw,2.6rem)" }}>
        {t(locale, "favorites.title")}
      </h1>
      <p className="lede">{t(locale, "favorites.intro")}</p>

      {items.length ? (
        <div className="grid grid-3" style={{ marginBlockStart: 28 }}>
          {items.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              locale={locale}
              saved={saved.has(property.id)}
              toggleFavorite={toggleFavoriteAction}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state" style={{ marginBlockStart: 28 }}>
          <p>{t(locale, "favorites.empty")}</p>
          <Link href="/properties" className="btn btn-outline btn-sm">
            {t(locale, "home.hero.cta")}
          </Link>
        </div>
      )}
    </div>
  );
}
