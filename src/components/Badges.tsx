import { t, type Locale } from "@/lib/i18n";
import type { Property } from "@/lib/properties";

export function PurposeBadge({ purpose, locale }: { purpose: "sale" | "rent"; locale: Locale }) {
  return <span className={`badge ${purpose === "sale" ? "badge-ink" : "badge-gold"}`}>{t(locale, purpose === "sale" ? "common.buy" : "common.rent")}</span>;
}

export function StatusBadge({ status, locale }: { status: Property["status"]; locale: Locale }) {
  const tone =
    status === "available"
      ? "badge-ok"
      : status === "reserved"
        ? "badge-gold"
        : status === "sold" || status === "rented"
          ? "badge-danger"
          : "";
  return <span className={`badge ${tone}`}>{t(locale, `status.${status}`)}</span>;
}

export function DemoBadge({ locale, short = false }: { locale: Locale; short?: boolean }) {
  return (
    <span className="badge badge-demo">
      {t(locale, short ? "demo.short" : "demo.badge")}
    </span>
  );
}

export function finishingLabel(code: string | null, locale: Locale): string {
  if (!code) return "—";
  const key = `finishing.${code}`;
  const label = t(locale, key);
  return label === key ? code : label;
}

export function furnishingLabel(code: string | null, locale: Locale): string {
  if (!code) return "—";
  const key = `furnishing.${code}`;
  const label = t(locale, key);
  return label === key ? code : label;
}

export function meterLabel(code: string | null, locale: Locale): string {
  if (!code) return "—";
  const key = `meter.${code}`;
  const label = t(locale, key);
  return label === key ? code : label;
}

export function ownershipLabel(code: string | null, locale: Locale): string {
  if (!code) return "—";
  const key = `ownership.${code}`;
  const label = t(locale, key);
  return label === key ? code : label;
}
