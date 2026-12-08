import Link from "next/link";
import type { Metadata } from "next";
import { all } from "@/lib/db";
import { getLocale, getVisitorId } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { formatNumber } from "@/lib/format";
import { parseSearchParams, searchProperties, favoriteIds, distinctFinishingValues } from "@/lib/properties";
import { toggleFavoriteAction } from "@/app/actions";
import PropertyCard from "@/components/PropertyCard";
import Filters from "@/components/Filters";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { title: t(locale, "props.title"), description: t(locale, "props.subtitle") };
}

function buildQuery(params: Record<string, string | undefined>, overrides: Record<string, string | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, ...overrides })) {
    if (value !== undefined && value !== "") search.set(key, value);
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locale = await getLocale();
  const params = parseSearchParams(sp);
  const view = sp.view === "list" ? "list" : "grid";

  const [result, categories, areas, finishings, saved] = await Promise.all([
    searchProperties(params, 9),
    all<{ slug: string; name_ar: string; name_en: string }>("SELECT slug, name_ar, name_en FROM categories ORDER BY sort_order"),
    all<{ slug: string; name_ar: string; name_en: string }>("SELECT slug, name_ar, name_en FROM areas ORDER BY sort_order"),
    distinctFinishingValues(),
    favoriteIds(await getVisitorId()),
  ]);

  const flat: Record<string, string | undefined> = {
    q: params.q,
    purpose: params.purpose,
    category: params.category,
    area: params.area,
    minPrice: params.minPrice?.toString(),
    maxPrice: params.maxPrice?.toString(),
    beds: params.beds?.toString(),
    baths: params.baths?.toString(),
    minArea: params.minArea?.toString(),
    finishing: params.finishing,
    furnished: params.furnished,
    payment: params.payment,
    sort: params.sort,
    view,
  };

  const sorts: Array<{ key: string; label: string }> = [
    { key: "newest", label: t(locale, "props.sort.newest") },
    { key: "price_asc", label: t(locale, "props.sort.priceAsc") },
    { key: "price_desc", label: t(locale, "props.sort.priceDesc") },
    { key: "area_desc", label: t(locale, "props.sort.areaDesc") },
  ];

  const pageLinks: number[] = [];
  const start = Math.max(1, result.page - 2);
  const end = Math.min(result.pages, start + 4);
  for (let i = start; i <= end; i++) pageLinks.push(i);

  return (
    <div className="container" style={{ paddingBlock: "clamp(24px,4vw,48px)" }}>
      <div className="section-head">
        <div>
          <span className="eyebrow">{t(locale, "props.title")}</span>
          <h1 className="h2" style={{ marginBlockStart: 8 }}>
            {t(locale, "props.subtitle")}
          </h1>
        </div>
        <span className="chip num">{t(locale, "props.resultsCount", { count: formatNumber(result.total, locale) })}</span>
      </div>

      <div className="search-layout">
        <Filters locale={locale} params={params} categories={categories} areas={areas} finishings={finishings} />

        <div>
          <div className="toolbar">
            <div className="seg" role="group" aria-label={t(locale, "props.sort")}>
              {sorts.map((sort) => (
                <Link
                  key={sort.key}
                  href={`/properties${buildQuery(flat, { sort: sort.key, page: undefined })}`}
                  aria-pressed={(params.sort ?? "newest") === sort.key}
                >
                  {sort.label}
                </Link>
              ))}
            </div>
            <div className="row" style={{ gap: 6 }}>
              <Link
                href={`/properties${buildQuery(flat, { view: "grid" })}`}
                className={`btn btn-sm ${view === "grid" ? "" : "btn-outline"}`}
                aria-label={t(locale, "props.viewGrid")}
              >
                <Icon name="grid" size={15} />
              </Link>
              <Link
                href={`/properties${buildQuery(flat, { view: "list" })}`}
                className={`btn btn-sm ${view === "list" ? "" : "btn-outline"}`}
                aria-label={t(locale, "props.viewList")}
              >
                <Icon name="list" size={15} />
              </Link>
              <Link href="/properties" className="btn btn-ghost btn-sm">
                {t(locale, "common.clear")}
              </Link>
            </div>
          </div>

          {result.items.length === 0 ? (
            <div className="empty-state">
              <h2 className="h3" style={{ marginBlockEnd: 6 }}>
                {t(locale, "props.empty")}
              </h2>
              <p>{t(locale, "props.emptyHint")}</p>
              <Link href="/properties" className="btn btn-outline btn-sm">
                {t(locale, "common.clear")}
              </Link>
            </div>
          ) : view === "list" ? (
            <div className="stack" style={{ gap: 16 }}>
              {result.items.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  locale={locale}
                  saved={saved.has(property.id)}
                  toggleFavorite={toggleFavoriteAction}
                  layout="list"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-3">
              {result.items.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  locale={locale}
                  saved={saved.has(property.id)}
                  toggleFavorite={toggleFavoriteAction}
                />
              ))}
            </div>
          )}

          {result.pages > 1 ? (
            <nav className="pagination" aria-label="Pagination">
              {result.page > 1 ? (
                <Link href={`/properties${buildQuery(flat, { page: String(result.page - 1) })}`}>{t(locale, "common.previous")}</Link>
              ) : null}
              {pageLinks.map((n) => (
                <Link
                  key={n}
                  href={`/properties${buildQuery(flat, { page: String(n) })}`}
                  aria-current={n === result.page ? "page" : undefined}
                >
                  {formatNumber(n, locale)}
                </Link>
              ))}
              {result.page < result.pages ? (
                <Link href={`/properties${buildQuery(flat, { page: String(result.page + 1) })}`}>{t(locale, "common.next")}</Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}
