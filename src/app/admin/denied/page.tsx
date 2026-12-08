import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function DeniedPage() {
  const locale = await getLocale();
  return (
    <div className="login-wrap">
      <div className="login-card" style={{ textAlign: "center" }}>
        <h1>{t(locale, "admin.deniedTitle")}</h1>
        <p className="small muted">{t(locale, "admin.noPermission")}</p>
        <Link href="/admin" className="btn btn-gold btn-sm">
          {t(locale, "admin.overview")}
        </Link>
      </div>
    </div>
  );
}
