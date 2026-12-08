import { redirect } from "next/navigation";
import { userCount } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, dictSubset } from "@/lib/i18n";
import SetupForm from "@/components/admin/SetupForm";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const total = await userCount();
  if (total > 0) redirect("/admin/login");
  const locale = await getLocale();
  const labels = dictSubset(locale, ["admin.", "common.", "form."]);

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>{t(locale, "admin.setup")}</h1>
        <p className="small muted">{t(locale, "admin.setupIntro")}</p>
        <div className="notice" style={{ marginBlock: 12 }}>
          {t(locale, "admin.setupTokenHint")}
        </div>
        <SetupForm labels={labels} />
      </div>
    </div>
  );
}
