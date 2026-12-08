import { requirePermission } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { all } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { uploadImagesAction, deleteMediaAction } from "@/app/admin/actions";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function MediaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  await requirePermission("media.manage");
  const locale = await getLocale();
  const media = await all<{ id: string; url: string; filename: string; mime_type: string; byte_size: number; created_at: string }>(
    "SELECT id, url, filename, mime_type, byte_size, created_at FROM media ORDER BY created_at DESC LIMIT 120"
  );

  return (
    <>
      <div className="admin-head">
        <h1>{t(locale, "admin.media")}</h1>
      </div>
      {sp.ok ? <div className="notice notice-ok" style={{ marginBlockEnd: 14 }}>{t(locale, `admin.${sp.ok}`)}</div> : null}
      {sp.err ? <div className="notice notice-danger" style={{ marginBlockEnd: 14 }}>{t(locale, `admin.${sp.err}`)}</div> : null}

      <div className="panel">
        <form action={uploadImagesAction} className="row" style={{ gap: 10 }} encType="multipart/form-data">
          <input type="file" name="files" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="input" style={{ maxWidth: 340 }} />
          <button type="submit" className="btn btn-outline btn-sm">
            <Icon name="image" size={15} /> {t(locale, "admin.upload")}
          </button>
          <span className="tiny muted">{t(locale, "admin.uploadHint")}</span>
        </form>
        <p className="tiny muted" style={{ marginBlock: "10px 0" }}>
          {t(locale, "admin.mediaHelp")}
        </p>
      </div>

      {media.length === 0 ? (
        <div className="empty-state">{t(locale, "admin.mediaEmpty")}</div>
      ) : (
        <div className="media-grid">
          {media.map((item) => (
            <div className="media-tile" key={item.id}>
              <img src={item.url} alt={item.filename} />
              <div className="media-tile-foot">
                <span className="tiny muted" title={item.filename}>
                  {formatDate(item.created_at, locale)}
                </span>
                <form action={deleteMediaAction}>
                  <input type="hidden" name="mediaId" value={item.id} />
                  <button type="submit" className="btn btn-ghost btn-sm" style={{ color: "var(--danger)" }}>
                    <Icon name="trash" size={14} />
                  </button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
