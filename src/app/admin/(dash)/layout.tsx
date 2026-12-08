import Link from "next/link";
import { requireUser, can, type Perm } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { getSettings, demoModeOn } from "@/lib/settings";
import { logoutAction } from "@/app/admin/actions";
import AdminNav from "@/components/admin/AdminNav";
import Icon from "@/components/Icon";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const locale = await getLocale();
  const settings = await getSettings();
  const demo = demoModeOn(settings);

  const items = [
    { href: "/admin", label: t(locale, "admin.overview"), icon: "home", perm: null as Perm | null },
    { href: "/admin/properties", label: t(locale, "admin.properties"), icon: "building", perm: null },
    { href: "/admin/leads", label: t(locale, "admin.leads"), icon: "users", perm: "leads.manage" as Perm },
    { href: "/admin/appointments", label: t(locale, "admin.appointments"), icon: "calendar", perm: "appointments.manage" as Perm },
    { href: "/admin/homepage", label: t(locale, "admin.homepage"), icon: "layers", perm: "homepage.manage" as Perm },
    { href: "/admin/media", label: t(locale, "admin.media"), icon: "image", perm: "media.manage" as Perm },
    { href: "/admin/users", label: t(locale, "admin.users"), icon: "users", perm: "users.manage" as Perm },
    { href: "/admin/settings", label: t(locale, "admin.settings"), icon: "settings", perm: "settings.manage" as Perm },
    { href: "/admin/logs", label: t(locale, "admin.logs"), icon: "log", perm: "logs.view" as Perm },
  ].filter((item) => !item.perm || can(user.role, item.perm));

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="admin-brand">
          <img src="/brand/mark.jpg" alt="" width={40} height={40} />
          <span>{t(locale, "admin.title")}</span>
        </div>
        <AdminNav items={items} />
        <div className="admin-side-foot">
          {demo ? <span className="badge badge-demo">{t(locale, "admin.demoBadge")}</span> : null}
          <div>
            <div style={{ color: "var(--ivory)" }}>{user.name}</div>
            <div className="tiny">{t(locale, `admin.role.${user.role}`)}</div>
          </div>
          <Link href="/" className="btn btn-outline btn-sm" style={{ borderColor: "rgba(247,243,234,.3)", color: "var(--ivory)" }}>
            <Icon name="eye" size={14} /> {t(locale, "admin.viewSite")}
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="btn btn-ghost btn-sm" style={{ color: "rgba(247,243,234,.8)" }}>
              <Icon name="logout" size={14} /> {t(locale, "admin.logout")}
            </button>
          </form>
        </div>
      </aside>
      <main className="admin-main">{children}</main>
    </div>
  );
}
