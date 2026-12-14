"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "후보 접수" },
  { href: "/admin/roster", label: "유권자 명부" },
  { href: "/admin/results", label: "선거 집계" },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label="관리자 메뉴">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={path === t.href ? "active" : undefined} aria-current={path === t.href ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
