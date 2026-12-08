import { requirePermission } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { all } from "@/lib/db";
import { saveSettingsAction } from "@/app/admin/actions";
import { waNumber } from "@/lib/settings";

export const dynamic = "force-dynamic";

const GROUPS: Array<{ title: string; keys: string[] }> = [
  { title: "admin.identity", keys: ["company_name_ar", "company_name_en", "brand_short_ar", "brand_short_en", "logo_url", "brand_note"] },
  {
    title: "admin.contactGroup",
    keys: [
      "contact_phone_page",
      "contact_phone_logo",
      "contact_phone_previous",
      "contact_whatsapp_page",
      "contact_whatsapp_previous",
      "contact_email",
      "contact_address_ar",
      "contact_address_en",
      "contact_hours_ar",
      "contact_hours_en",
      "contact_pending_note_ar",
      "contact_pending_note_en",
    ],
  },
  {
    title: "footer.follow",
    keys: [
      "social_facebook_url",
      "social_facebook_username_1",
      "social_facebook_username_2",
      "social_messenger_label",
      "facebook_category",
      "facebook_followers",
      "facebook_reactions",
      "facebook_reviews",
      "facebook_community_name",
      "facebook_community_members",
      "facebook_location_ar",
      "facebook_location_en",
      "social_proof_captured",
    ],
  },
  { title: "admin.seoDefaults", keys: ["seo_title_ar", "seo_title_en", "seo_description_ar", "seo_description_en"] },
  { title: "admin.demoGroup", keys: ["demo_mode", "demo_notice_ar", "demo_notice_en", "contact_confirmation_source"] },
];

const CONFIRMABLE = (key: string) => key.startsWith("contact_") || key.startsWith("social_facebook_username");

const LABELS: Record<string, { ar: string; en: string }> = {
  company_name_ar: { ar: "اسم الشركة (عربي)", en: "Company name (Arabic)" },
  company_name_en: { ar: "اسم الشركة (إنجليزي)", en: "Company name (English)" },
  brand_short_ar: { ar: "الاسم المختصر (عربي)", en: "Short brand (Arabic)" },
  brand_short_en: { ar: "الاسم المختصر (إنجليزي)", en: "Short brand (English)" },
  logo_url: { ar: "رابط الشعار", en: "Logo URL" },
  brand_note: { ar: "ملاحظة عن الشعار", en: "Note about the logo" },
  contact_phone_page: { ar: "هاتف (صفحة فيسبوك)", en: "Phone (Facebook panel)" },
  contact_phone_logo: { ar: "هاتف (على الشعار)", en: "Phone (printed on logo)" },
  contact_phone_previous: { ar: "هاتف (بيانات سابقة)", en: "Phone (earlier information)" },
  contact_whatsapp_page: { ar: "واتساب (صفحة فيسبوك)", en: "WhatsApp (Facebook panel)" },
  contact_whatsapp_previous: { ar: "واتساب (بيانات سابقة)", en: "WhatsApp (earlier information)" },
  contact_email: { ar: "البريد الإلكتروني", en: "Email" },
  contact_address_ar: { ar: "العنوان (عربي)", en: "Address (Arabic)" },
  contact_address_en: { ar: "العنوان (إنجليزي)", en: "Address (English)" },
  contact_hours_ar: { ar: "مواعيد العمل (عربي)", en: "Working hours (Arabic)" },
  contact_hours_en: { ar: "مواعيد العمل (إنجليزي)", en: "Working hours (English)" },
  contact_pending_note_ar: { ar: "ملاحظة البيانات غير المؤكدة (عربي)", en: "Unconfirmed notice (Arabic)" },
  contact_pending_note_en: { ar: "ملاحظة البيانات غير المؤكدة (إنجليزي)", en: "Unconfirmed notice (English)" },
  contact_confirmation_source: { ar: "مصدر التأكيد", en: "Confirmation source" },
  social_facebook_url: { ar: "رابط صفحة فيسبوك", en: "Facebook page URL" },
  social_facebook_username_1: { ar: "اسم المستخدم ١", en: "Username 1" },
  social_facebook_username_2: { ar: "اسم المستخدم ٢", en: "Username 2" },
  social_messenger_label: { ar: "اسم ماسنجر", en: "Messenger label" },
  facebook_category: { ar: "نشاط الصفحة", en: "Page category" },
  facebook_followers: { ar: "عدد المتابعين", en: "Followers" },
  facebook_reactions: { ar: "عدد التفاعلات", en: "Reactions" },
  facebook_reviews: { ar: "عدد التقييمات", en: "Reviews" },
  facebook_community_name: { ar: "اسم قناة المجتمع", en: "Community channel name" },
  facebook_community_members: { ar: "أعضاء القناة", en: "Channel members" },
  facebook_location_ar: { ar: "الموقع (عربي)", en: "Location (Arabic)" },
  facebook_location_en: { ar: "الموقع (إنجليزي)", en: "Location (English)" },
  social_proof_captured: { ar: "تاريخ رصد الأرقام", en: "Figures captured" },
  seo_title_ar: { ar: "عنوان SEO (عربي)", en: "SEO title (Arabic)" },
  seo_title_en: { ar: "عنوان SEO (إنجليزي)", en: "SEO title (English)" },
  seo_description_ar: { ar: "وصف SEO (عربي)", en: "SEO description (Arabic)" },
  seo_description_en: { ar: "وصف SEO (إنجليزي)", en: "SEO description (English)" },
  demo_mode: { ar: "وضع العرض التجريبي (1 أو 0)", en: "Demo mode (1 or 0)" },
  demo_notice_ar: { ar: "تنبيه النسخة التجريبية (عربي)", en: "Demo notice (Arabic)" },
  demo_notice_en: { ar: "تنبيه النسخة التجريبية (إنجليزي)", en: "Demo notice (English)" },
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  await requirePermission("settings.manage");
  const locale = await getLocale();
  const rows = await all<{ key: string; value: string; needs_confirmation: number }>(
    "SELECT key, value, needs_confirmation FROM site_settings"
  );
  const map = new Map(rows.map((row) => [row.key, row]));

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.settings")}</h1>
      </div>
      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, "admin.settingsSaved")}</div> : null}
      <div className="notice" style={{ marginBlockEnd: 16 }}>
        {t(locale, "admin.settingsHelp")}
      </div>

      <form action={saveSettingsAction} className="stack" style={{ gap: 16 }}>
        {GROUPS.map((group) => (
          <div className="panel" key={group.title} style={{ margin: 0 }}>
            <h2>{t(locale, group.title)}</h2>
            <div className="stack" style={{ gap: 12 }}>
              {group.keys.map((key) => {
                const row = map.get(key);
                const confirmed = row ? row.needs_confirmation === 0 : true;
                const label = LABELS[key]?.[locale === "ar" ? "ar" : "en"] ?? key;
                const isWa = key.includes("whatsapp");
                return (
                  <div className="field" key={key}>
                    <input type="hidden" name="settingKey" value={key} />
                    <label htmlFor={`v-${key}`}>{label}</label>
                    <div className="row" style={{ gap: 10, alignItems: "center" }}>
                      <input
                        id={`v-${key}`}
                        name={`value_${key}`}
                        className="input"
                        defaultValue={row?.value ?? ""}
                        dir={/^[a-z_]+$/.test(key) || key.includes("email") || key.includes("url") ? "ltr" : undefined}
                        style={{ maxWidth: 520 }}
                      />
                      {CONFIRMABLE(key) ? (
                        <label className="check" style={{ whiteSpace: "nowrap" }}>
                          <input type="checkbox" name={`confirm_${key}`} defaultChecked={confirmed} />
                          <span className="tiny">{t(locale, "admin.confirmedContact")}</span>
                        </label>
                      ) : (
                        <input type="hidden" name={`confirm_${key}`} value="on" />
                      )}
                      {CONFIRMABLE(key) ? (
                        <span className={`badge ${confirmed ? "badge-ok" : "badge-danger"}`}>
                          {confirmed ? t(locale, "admin.visibleToPublic") : t(locale, "admin.hiddenFromPublic")}
                        </span>
                      ) : null}
                    </div>
                    {isWa && row?.value ? (
                      <span className="tiny muted">
                        {t(locale, "admin.derivedWa")}: <span dir="ltr">https://wa.me/{waNumber(row.value)}</span>
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="submit" className="btn btn-gold">
            {t(locale, "admin.save")}
          </button>
        </div>
      </form>
    </>
  );
}
