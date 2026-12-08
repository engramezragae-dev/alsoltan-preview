import Link from "next/link";
import { requirePermission } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, dictSubset } from "@/lib/i18n";
import { all } from "@/lib/db";
import { nextPropertyCode } from "@/lib/properties";
import PropertyForm from "@/components/admin/PropertyForm";

export const dynamic = "force-dynamic";

export default async function NewPropertyPage() {
  await requirePermission("properties.manage");
  const locale = await getLocale();
  const dict = dictSubset(locale, ["admin.", "common.", "prop.", "props.", "status.", "finishing.", "furnishing.", "meter.", "ownership.", "home."]);
  const [categories, areas, code] = await Promise.all([
    all<{ id: number; slug: string; name_ar: string; name_en: string }>("SELECT id, slug, name_ar, name_en FROM categories ORDER BY sort_order"),
    all<{ id: number; slug: string; name_ar: string; name_en: string }>("SELECT id, slug, name_ar, name_en FROM areas ORDER BY sort_order"),
    nextPropertyCode(),
  ]);

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.newProperty")}</h1>
        <Link href="/admin/properties" className="btn btn-ghost btn-sm">
          {t(locale, "common.back")}
        </Link>
      </div>
      <PropertyForm dict={dict} categories={categories} areas={areas} suggestedCode={code} arabic={locale === "ar"} />
    </>
  );
}
