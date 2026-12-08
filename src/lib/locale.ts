import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./i18n";

export const LANG_COOKIE = "als_lang";
export const VISITOR_COOKIE = "als_visitor";

export async function getLocale(): Promise<Locale> {
  const jar = await cookies();
  const value = jar.get(LANG_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getVisitorId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(VISITOR_COOKIE)?.value ?? null;
}
