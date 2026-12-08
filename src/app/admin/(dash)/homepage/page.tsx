import { requirePermission } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { all } from "@/lib/db";
import { saveHomepageAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

type Section = {
  key: string;
  visible: number;
  sort_order: number;
  title_ar: string;
  title_en: string;
  subtitle_ar: string;
  subtitle_en: string;
  body_ar: string;
  body_en: string;
  image_url: string;
};

export default async function HomepageAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  await requirePermission("homepage.manage");
  const locale = await getLocale();
  const sections = await all<Section>("SELECT * FROM homepage_sections ORDER BY sort_order ASC");

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.homepage")}</h1>
      </div>
      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, "admin.settingsSaved")}</div> : null}

      <form action={saveHomepageAction} className="stack" style={{ gap: 14 }}>
        {sections.map((section) => (
          <div className="panel" key={section.key} style={{ margin: 0 }}>
            <input type="hidden" name="sectionKey" value={section.key} />
            <div className="row-between" style={{ marginBlockEnd: 10 }}>
              <h2 style={{ margin: 0 }}>
                {section.key} <span className="tiny muted">({t(locale, "admin.sectionKey")})</span>
              </h2>
              <div className="row" style={{ gap: 12 }}>
                <label className="check">
                  <input type="checkbox" name={`visible_${section.key}`} defaultChecked={!!section.visible} />
                  <span>{t(locale, "admin.visible")}</span>
                </label>
                <div className="field" style={{ width: 90 }}>
                  <label htmlFor={`order_${section.key}`}>{t(locale, "admin.sectionOrder")}</label>
                  <input
                    id={`order_${section.key}`}
                    name={`order_${section.key}`}
                    type="number"
                    className="input"
                    defaultValue={section.sort_order}
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor={`title_ar_${section.key}`}>العنوان (عربي)</label>
                <input id={`title_ar_${section.key}`} name={`title_ar_${section.key}`} className="input" defaultValue={section.title_ar} dir="rtl" />
              </div>
              <div className="field">
                <label htmlFor={`title_en_${section.key}`}>Title (English)</label>
                <input id={`title_en_${section.key}`} name={`title_en_${section.key}`} className="input" defaultValue={section.title_en} dir="ltr" />
              </div>
              <div className="field">
                <label htmlFor={`subtitle_ar_${section.key}`}>العنوان الفرعي (عربي)</label>
                <input id={`subtitle_ar_${section.key}`} name={`subtitle_ar_${section.key}`} className="input" defaultValue={section.subtitle_ar} dir="rtl" />
              </div>
              <div className="field">
                <label htmlFor={`subtitle_en_${section.key}`}>Subtitle (English)</label>
                <input id={`subtitle_en_${section.key}`} name={`subtitle_en_${section.key}`} className="input" defaultValue={section.subtitle_en} dir="ltr" />
              </div>
              <div className="field full">
                <label htmlFor={`body_ar_${section.key}`}>النص (عربي)</label>
                <textarea id={`body_ar_${section.key}`} name={`body_ar_${section.key}`} className="textarea" defaultValue={section.body_ar} dir="rtl" />
              </div>
              <div className="field full">
                <label htmlFor={`body_en_${section.key}`}>Body (English)</label>
                <textarea id={`body_en_${section.key}`} name={`body_en_${section.key}`} className="textarea" defaultValue={section.body_en} dir="ltr" />
              </div>
              <div className="field full">
                <label htmlFor={`image_url_${section.key}`}>{t(locale, "admin.heroImage")}</label>
                <input id={`image_url_${section.key}`} name={`image_url_${section.key}`} className="input" defaultValue={section.image_url} dir="ltr" />
                <span className="tiny muted">{t(locale, "admin.heroImageHint")}</span>
              </div>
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
