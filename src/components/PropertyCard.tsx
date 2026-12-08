import Link from "next/link";
import { t, pick, type Locale } from "@/lib/i18n";
import { formatNumber, formatPrice } from "@/lib/format";
import type { Property } from "@/lib/properties";
import Icon from "./Icon";
import { DemoBadge, PurposeBadge, StatusBadge } from "./Badges";
import FavoriteButton from "./FavoriteButton";

function titleOf(property: Property, locale: Locale) {
  return pick(locale, property.title_ar, property.title_en);
}

function areaName(property: Property, locale: Locale) {
  return pick(locale, property.area_ar ?? "", property.area_en ?? "");
}

export default function PropertyCard({
  property,
  locale,
  saved,
  toggleFavorite,
  layout = "grid",
}: {
  property: Property;
  locale: Locale;
  saved: boolean;
  toggleFavorite: (propertyId: string) => Promise<boolean>;
  layout?: "grid" | "list";
}) {
  const price = formatPrice(property.price, property.currency, locale);
  const meta = (
    <div className="card-meta">
      {property.bedrooms ? (
        <span>
          <Icon name="bed" size={15} /> {formatNumber(property.bedrooms, locale)}
        </span>
      ) : null}
      {property.bathrooms ? (
        <span>
          <Icon name="bath" size={15} /> {formatNumber(property.bathrooms, locale)}
        </span>
      ) : null}
      {property.area_sqm ? (
        <span>
          <Icon name="area" size={14} /> {formatNumber(property.area_sqm, locale)} {t(locale, "common.sqm")}
        </span>
      ) : null}
      {areaName(property, locale) ? (
        <span>
          <Icon name="pin" size={14} /> {areaName(property, locale)}
        </span>
      ) : null}
    </div>
  );

  const media = (
    <div className="card-media">
      {property.cover ? (
        <img src={property.cover} alt={titleOf(property, locale)} width={800} height={600} loading="lazy" />
      ) : (
        <div className="skeleton" style={{ width: "100%", height: "100%" }} />
      )}
      <div className="card-media-badges">
        <PurposeBadge purpose={property.purpose} locale={locale} />
        {property.status === "reserved" ? <StatusBadge status="reserved" locale={locale} /> : null}
        {property.is_demo ? <DemoBadge locale={locale} short /> : null}
      </div>
      <div className="card-fav">
        <FavoriteButton
          propertyId={property.id}
          initial={saved}
          labelOn={t(locale, "prop.favorited")}
          labelOff={t(locale, "prop.favorite")}
          action={toggleFavorite}
        />
      </div>
    </div>
  );

  if (layout === "list") {
    return (
      <article className="list-row" style={{ position: "relative" }}>
        {media}
        <div className="card-body">
          <div className="row-between">
            <span className="card-price">
              {price}
              {property.purpose === "rent" ? <span> / {t(locale, "common.month")}</span> : null}
            </span>
            <span className="tiny muted num">{property.code}</span>
          </div>
          <h3 className="card-title">
            <Link href={`/properties/${property.slug}`} className="card-link" style={{ position: "static" }}>
              {titleOf(property, locale)}
            </Link>
          </h3>
          {meta}
        </div>
      </article>
    );
  }

  return (
    <article className="card" style={{ position: "relative" }}>
      {media}
      <div className="card-body">
        <span className="card-price">
          {price}
          {property.purpose === "rent" ? <span> / {t(locale, "common.month")}</span> : null}
        </span>
        <h3 className="card-title">{titleOf(property, locale)}</h3>
        <Link href={`/properties/${property.slug}`} className="card-link" aria-label={titleOf(property, locale)} />
        {meta}
      </div>
    </article>
  );
}
