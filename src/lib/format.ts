import type { Locale } from "./i18n";

const nf = (locale: Locale, opts: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en-EG", opts);

export function formatNumber(value: number | null | undefined, locale: Locale): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return nf(locale, { maximumFractionDigits: 0 }).format(value);
}

export function formatPrice(price: number | null | undefined, currency: string, locale: Locale): string {
  if (price === null || price === undefined) return "—";
  const amount = nf(locale, { maximumFractionDigits: 0 }).format(price);
  return locale === "ar" ? `${amount} ${currency === "EGP" ? "ج.م" : currency}` : `${amount} ${currency}`;
}

export function formatDate(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Africa/Cairo",
  }).format(d);
}

export function formatDateTime(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(d);
}

/** Value for an <input type="datetime-local"> in Cairo time. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
  return parts.replace(" ", "T");
}

export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  // Cairo is UTC+2 (no DST since 2015), so a naive local value maps to UTC by subtracting 2h.
  const withOffset = `${value.length === 16 ? value : value.slice(0, 16)}:00+02:00`;
  const d = new Date(withOffset);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
