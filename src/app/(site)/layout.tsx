import { getLocale } from "@/lib/locale";
import { getSettings } from "@/lib/settings";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const settings = await getSettings();

  return (
    <>
      <SiteHeader locale={locale} settings={settings} />
      <main id="main">{children}</main>
      <SiteFooter locale={locale} settings={settings} />
    </>
  );
}
