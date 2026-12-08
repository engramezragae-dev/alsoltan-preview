import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser, userCount } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t, dictSubset } from "@/lib/i18n";
import LoginForm from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const user = await currentUser();
  if (user) redirect("/admin");
  const total = await userCount();
  if (total === 0) redirect("/admin/setup");
  const locale = await getLocale();
  const labels = dictSubset(locale, ["admin.", "common.", "form."]);

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="row" style={{ gap: 10, marginBlockEnd: 14 }}>
          <img src="/brand/mark.jpg" alt="" width={40} height={40} style={{ borderRadius: 3 }} />
          <span className="tiny muted">AL SOLTAN</span>
        </div>
        <h1>{t(locale, "admin.login")}</h1>
        <p className="small muted">{t(locale, "admin.loginIntro")}</p>
        {sp.ok === "setup" ? <div className="notice notice-ok" style={{ marginBlock: 12 }}>{t(locale, "admin.setupDone")}</div> : null}
        <LoginForm labels={labels} />
        <p className="tiny muted" style={{ marginBlockStart: 16 }}>
          <Link href="/">← {t(locale, "admin.viewSite")}</Link>
        </p>
      </div>
    </div>
  );
}
