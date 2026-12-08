import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser, can } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, dictSubset, pick } from "@/lib/i18n";
import { all } from "@/lib/db";
import { getPropertyById, getPropertyImages, nextPropertyCode } from "@/lib/properties";
import {
  propertyStatusAction,
  deletePropertyAction,
  uploadImagesAction,
  deleteImageAction,
  setCoverAction,
} from "@/app/admin/actions";
import PropertyForm from "@/components/admin/PropertyForm";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function EditPropertyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await requireUser();
  const locale = await getLocale();
  const property = await getPropertyById(id);
  if (!property) notFound();
  const canManage = can(user.role, "properties.manage");
  const canMedia = can(user.role, "media.manage");
  const dict = dictSubset(locale, ["admin.", "common.", "prop.", "props.", "status.", "finishing.", "furnishing.", "meter.", "ownership.", "home."]);
  const [images, categories, areas, code] = await Promise.all([
    getPropertyImages(property.id),
    all<{ id: number; slug: string; name_ar: string; name_en: string }>("SELECT id, slug, name_ar, name_en FROM categories ORDER BY sort_order"),
    all<{ id: number; slug: string; name_ar: string; name_en: string }>("SELECT id, slug, name_ar, name_en FROM areas ORDER BY sort_order"),
    nextPropertyCode(),
  ]);

  return (
    <>
      <div className="admin-head">
        <div>
          <h1>{pick(locale, property.title_ar, property.title_en)}</h1>
          <p className="tiny muted" style={{ margin: 0 }}>
            <span className="num">{property.code}</span> · {t(locale, `status.${property.status}`)}
            {property.is_demo ? ` · ${t(locale, "admin.demoData")}` : ""}
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <Link href={`/properties/${property.slug}`} className="btn btn-outline btn-sm" target="_blank">
            <Icon name="eye" size={15} /> {t(locale, "admin.previewProperty")}
          </Link>
          <Link href="/admin/properties" className="btn btn-ghost btn-sm">
            {t(locale, "common.back")}
          </Link>
        </div>
      </div>

      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, `admin.${sp.ok}`)}</div> : null}
      {sp.err ? <div className="notice notice-danger" style={{ marginBlockEnd: 14 }}>{t(locale, `admin.${sp.err}`)}</div> : null}

      <div className="panel">
        <div className="row-between">
          <h2 style={{ margin: 0 }}>{t(locale, "admin.editImages")}</h2>
          <span className="tiny muted">{images.length}</span>
        </div>
        <div className="media-grid" style={{ marginBlock: 14 }}>
          {images.map((image) => (
            <div className="media-tile" key={image.id}>
              <img src={image.url} alt="" />
              <div className="media-tile-foot">
                {image.is_cover ? (
                  <span className="badge badge-gold">{t(locale, "admin.cover")}</span>
                ) : (
                  <span className="tiny muted">#{image.sort_order + 1}</span>
                )}
                <div className="row" style={{ gap: 4 }}>
                  {!image.is_cover && canMedia ? (
                    <form action={setCoverAction}>
                      <input type="hidden" name="imageId" value={image.id} />
                      <input type="hidden" name="propertyId" value={property.id} />
                      <button type="submit" className="btn btn-ghost btn-sm">
                        {t(locale, "admin.setCover")}
                      </button>
                    </form>
                  ) : null}
                  {canMedia ? (
                    <form action={deleteImageAction}>
                      <input type="hidden" name="imageId" value={image.id} />
                      <input type="hidden" name="propertyId" value={property.id} />
                      <button type="submit" className="btn btn-ghost btn-sm" style={{ color: "var(--danger)" }}>
                        <Icon name="trash" size={14} />
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
          {!images.length ? <p className="small muted">{t(locale, "admin.mediaEmpty")}</p> : null}
        </div>
        {canMedia ? (
          <form action={uploadImagesAction} className="row" style={{ gap: 10 }} encType="multipart/form-data">
            <input type="hidden" name="propertyId" value={property.id} />
            <input
              type="file"
              name="files"
              multiple
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="input"
              style={{ maxWidth: 340 }}
            />
            <button type="submit" className="btn btn-outline btn-sm">
              <Icon name="image" size={15} /> {t(locale, "admin.upload")}
            </button>
            <span className="tiny muted">{t(locale, "admin.uploadHint")}</span>
          </form>
        ) : null}
      </div>

      {canManage ? (
        <PropertyForm dict={dict} categories={categories} areas={areas} property={property} suggestedCode={code} arabic={locale === "ar"} />
      ) : (
        <div className="notice">{t(locale, "admin.denied")}</div>
      )}

      {canManage ? (
        <div className="panel" style={{ marginBlockStart: 18 }}>
          <h2>{t(locale, "admin.actions")}</h2>
          <div className="row" style={{ gap: 8 }}>
            <form action={propertyStatusAction}>
              <input type="hidden" name="id" value={property.id} />
              <input type="hidden" name="action" value={property.status === "hidden" ? "publish" : "unpublish"} />
              <button type="submit" className="btn btn-outline btn-sm">
                {property.status === "hidden" ? t(locale, "admin.publish") : t(locale, "admin.unpublish")}
              </button>
            </form>
            <form action={deletePropertyAction}>
              <input type="hidden" name="id" value={property.id} />
              <button type="submit" className="btn btn-sm" style={{ background: "var(--danger)" }}>
                {t(locale, "common.delete")}
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
