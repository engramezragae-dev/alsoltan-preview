import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getVisitorId } from "@/lib/locale";
import { t, pick, dictSubset } from "@/lib/i18n";
import { formatDate, formatNumber, formatPrice } from "@/lib/format";
import {
  getPropertyBySlug,
  getPropertyImages,
  getPropertyFeatures,
  similarProperties,
  favoriteIds,
  incrementViews,
} from "@/lib/properties";
import { getSettings, publicContacts, whatsappHref } from "@/lib/settings";
import { toggleFavoriteAction, submitAppointmentAction, submitLeadAction } from "@/app/actions";
import Gallery from "@/components/Gallery";
import PropertyCard from "@/components/PropertyCard";
import FavoriteButton from "@/components/FavoriteButton";
import CopyLink from "@/components/CopyLink";
import ContactActions from "@/components/ContactActions";
import AppointmentForm from "@/components/AppointmentForm";
import LeadForm from "@/components/LeadForm";
import PropertyMap from "@/components/PropertyMap";
import Icon from "@/components/Icon";
import {
  DemoBadge,
  PurposeBadge,
  StatusBadge,
  finishingLabel,
  furnishingLabel,
  meterLabel,
  ownershipLabel,
} from "@/components/Badges";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const property = await getPropertyBySlug(slug);
  if (!property) return { title: t(locale, "prop.notFound") };
  const title = pick(locale, property.seo_title_ar, property.seo_title_en) || pick(locale, property.title_ar, property.title_en);
  const description =
    pick(locale, property.seo_description_ar, property.seo_description_en) ||
    pick(locale, property.description_ar, property.description_en).slice(0, 180);
  return {
    title,
    description,
    alternates: { canonical: `/properties/${property.slug}` },
    openGraph: { title, description, images: property.cover ? [property.cover] : undefined, type: "article" },
  };
}

export default async function PropertyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getLocale();
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();
  if (property.status === "draft" || property.status === "hidden") notFound();

  const [images, features, similar, saved, settings] = await Promise.all([
    getPropertyImages(property.id),
    getPropertyFeatures(property.id),
    similarProperties(property, 3),
    favoriteIds(await getVisitorId()),
    getSettings(),
  ]);
  await incrementViews(property.id);

  const title = pick(locale, property.title_ar, property.title_en);
  const description = pick(locale, property.description_ar, property.description_en);
  const areaName = pick(locale, property.area_ar ?? "", property.area_en ?? "");
  const categoryName = pick(locale, property.category_ar ?? "", property.category_en ?? "");
  const locationNote = pick(locale, property.location_note_ar, property.location_note_en);
  const installments = pick(locale, property.installment_terms_ar, property.installment_terms_en);
  const price = formatPrice(property.price, property.currency, locale);
  const isUnavailable = property.status === "sold" || property.status === "rented";
  const formDict = dictSubset(locale, ["form.", "common."]);
  const contacts = publicContacts(settings);
  const wa = contacts.find((c) => c.kind === "whatsapp");
  const waMessage = wa ? `${title} (${property.code})` : "";
  const shareUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/properties/${property.slug}`;

  const specs: Array<{ label: string; value: string }> = [
    { label: t(locale, "prop.code"), value: property.code },
    {
      label: t(locale, "prop.area"),
      value: property.area_sqm ? `${formatNumber(property.area_sqm, locale)} ${t(locale, "common.sqm")}` : "—",
    },
    { label: t(locale, "prop.bedrooms"), value: property.bedrooms !== null ? formatNumber(property.bedrooms, locale) : "—" },
    { label: t(locale, "prop.bathrooms"), value: property.bathrooms !== null ? formatNumber(property.bathrooms, locale) : "—" },
    { label: t(locale, "prop.receptions"), value: property.receptions !== null ? formatNumber(property.receptions, locale) : "—" },
    { label: t(locale, "prop.floor"), value: property.floor !== null ? formatNumber(property.floor, locale) : "—" },
    {
      label: t(locale, "prop.buildingFloors"),
      value: property.building_floors !== null ? formatNumber(property.building_floors, locale) : "—",
    },
    { label: t(locale, "prop.finishing"), value: finishingLabel(property.finishing, locale) },
    { label: t(locale, "prop.furnishing"), value: furnishingLabel(property.furnishing, locale) },
    {
      label: t(locale, "prop.elevator"),
      value: property.has_elevator === null ? "—" : property.has_elevator ? t(locale, "common.yes") : t(locale, "common.no"),
    },
    {
      label: t(locale, "prop.payment"),
      value:
        [property.payment_cash ? t(locale, "props.payment.cash") : "", property.payment_installment ? t(locale, "props.payment.installment") : ""]
          .filter(Boolean)
          .join(" / ") || "—",
    },
    { label: t(locale, "prop.electricity"), value: meterLabel(property.electricity_meter, locale) },
    { label: t(locale, "prop.water"), value: meterLabel(property.water_meter, locale) },
    { label: t(locale, "prop.gas"), value: meterLabel(property.gas_meter, locale) },
    { label: t(locale, "prop.ownership"), value: ownershipLabel(property.ownership_status, locale) },
    { label: t(locale, "prop.views"), value: formatNumber(property.views + 1, locale) },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Residence",
    name: title,
    description,
    numberOfRooms: property.bedrooms ?? undefined,
    floorSize: property.area_sqm
      ? { "@type": "QuantitativeValue", value: property.area_sqm, unitCode: "MTK" }
      : undefined,
    address: { "@type": "PostalAddress", addressLocality: areaName || "New Nozha", addressCountry: "EG" },
    offers: {
      "@type": "Offer",
      price: property.price,
      priceCurrency: property.currency,
      availability: isUnavailable ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
    },
  };

  return (
    <div className="container" style={{ paddingBlock: "clamp(20px,3vw,36px)" }}>
      <nav className="tiny muted" style={{ marginBlockEnd: 14 }} aria-label="Breadcrumb">
        <Link href="/">{t(locale, "nav.home")}</Link>
        {" / "}
        <Link href="/properties">{t(locale, "nav.properties")}</Link>
        {" / "}
        <span>{property.code}</span>
      </nav>

      {property.is_demo ? (
        <div className="notice" style={{ marginBlockEnd: 16 }}>
          <div>
            <DemoBadge locale={locale} /> <span>{t(locale, "prop.demoNotice")}</span>
          </div>
        </div>
      ) : null}
      {isUnavailable ? (
        <div className="notice notice-danger" style={{ marginBlockEnd: 16 }}>
          {t(locale, "prop.soldNotice")}
        </div>
      ) : null}

      <div className="detail-layout">
        <div className="stack" style={{ gap: 26 }}>
          <Gallery
            images={images.map((image) => ({
              id: image.id,
              url: image.url,
              alt: pick(locale, image.alt_ar, image.alt_en) || title,
            }))}
            demoLabel={property.is_demo ? t(locale, "demo.badge") : undefined}
          />

          <div>
            <div className="row" style={{ gap: 8, marginBlockEnd: 10 }}>
              <PurposeBadge purpose={property.purpose} locale={locale} />
              <StatusBadge status={property.status} locale={locale} />
              {categoryName ? <span className="badge">{categoryName}</span> : null}
              {areaName ? (
                <span className="badge">
                  <Icon name="pin" size={13} /> {areaName}
                </span>
              ) : null}
            </div>
            <h1 className="h2">{title}</h1>
            <p className="tiny muted" style={{ marginBlock: "6px 0" }}>
              {t(locale, "prop.code")}: <span className="num">{property.code}</span>
              {property.published_at ? ` · ${formatDate(property.published_at, locale)}` : ""}
            </p>
          </div>

          <div>
            <h2 className="h3" style={{ marginBlockEnd: 10 }}>
              {t(locale, "prop.description")}
            </h2>
            <div className="prose">
              {description
                .split("\n")
                .filter(Boolean)
                .map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
            </div>
          </div>

          <div>
            <h2 className="h3" style={{ marginBlockEnd: 10 }}>
              {t(locale, "common.details")}
            </h2>
            <dl className="spec-grid">
              {specs.map((spec) => (
                <div className="spec" key={spec.label}>
                  <dt>{spec.label}</dt>
                  <dd className="num">{spec.value}</dd>
                </div>
              ))}
            </dl>
            {installments ? (
              <p className="small" style={{ marginBlockStart: 12 }}>
                <strong>{t(locale, "prop.installments")}:</strong> {installments}
              </p>
            ) : null}
            {features.length ? (
              <div className="pill-row" style={{ marginBlockStart: 14 }}>
                {features.map((feature) => (
                  <span className="chip" key={feature.id}>
                    {pick(locale, feature.label_ar, feature.label_en)}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

          <div>
            <h2 className="h3" style={{ marginBlockEnd: 10 }}>
              {t(locale, "prop.location")}
            </h2>
            {locationNote ? <p className="small muted">{locationNote}</p> : null}
            {property.latitude !== null && property.longitude !== null ? (
              <>
                {property.location_accuracy === "approximate" ? <p className="tiny muted">{t(locale, "prop.mapApprox")}</p> : null}
                <PropertyMap
                  latitude={property.latitude}
                  longitude={property.longitude}
                  label={title}
                  approximate={property.location_accuracy !== "exact"}
                />
              </>
            ) : (
              <div className="empty-state" style={{ padding: 24 }}>
                {t(locale, "prop.mapNone")}
              </div>
            )}
          </div>
        </div>

        <aside className="aside-card">
          <div>
            <span className="tiny muted">{t(locale, "prop.price")}</span>
            <div className="price-block num">
              {price}
              {property.purpose === "rent" ? <small>{t(locale, "common.month")}</small> : null}
            </div>
          </div>

          <div className="row" style={{ gap: 8 }}>
            <FavoriteButton
              propertyId={property.id}
              initial={saved.has(property.id)}
              labelOn={t(locale, "prop.favorited")}
              labelOff={t(locale, "prop.favorite")}
              action={toggleFavoriteAction}
            />
            <CopyLink label={t(locale, "prop.share")} copiedLabel={t(locale, "common.copied")} value={shareUrl} />
          </div>

          <ContactActions locale={locale} settings={settings} message={waMessage} />

          {wa ? (
            <a href={whatsappHref(wa.value, waMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-gold btn-block">
              <Icon name="whatsapp" size={16} />
              {t(locale, "prop.whatsapp")}
            </a>
          ) : null}

          <details>
            <summary className="btn btn-outline btn-block" style={{ cursor: "pointer", listStyle: "none" }}>
              {t(locale, "prop.request")}
            </summary>
            <div style={{ marginBlockStart: 14 }}>
              <AppointmentForm action={submitAppointmentAction} dict={formDict} propertyId={property.id} />
            </div>
          </details>

          <details>
            <summary className="btn btn-ghost btn-block" style={{ cursor: "pointer", listStyle: "none" }}>
              {t(locale, "form.leadTitle")}
            </summary>
            <div style={{ marginBlockStart: 14 }}>
              <LeadForm action={submitLeadAction} dict={formDict} propertyId={property.id} propertyLabel={`${property.code} · ${title}`} />
            </div>
          </details>
        </aside>
      </div>

      {similar.length ? (
        <section style={{ marginBlockStart: "clamp(36px,5vw,64px)" }}>
          <div className="section-head">
            <h2 className="h2">{t(locale, "prop.similar")}</h2>
          </div>
          <div className="grid grid-3">
            {similar.map((item) => (
              <PropertyCard
                key={item.id}
                property={item}
                locale={locale}
                saved={saved.has(item.id)}
                toggleFavorite={toggleFavoriteAction}
              />
            ))}
          </div>
        </section>
      ) : null}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  );
}
