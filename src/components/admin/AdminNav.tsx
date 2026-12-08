"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "../Icon";

type Item = { href: string; label: string; icon: string };

export default function AdminNav({ items }: { items: Item[] }) {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin">
      {items.map((item) => {
        const current = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} aria-current={current ? "page" : undefined}>
            <span className="row" style={{ gap: 8 }}>
              <Icon name={item.icon as never} size={16} />
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
