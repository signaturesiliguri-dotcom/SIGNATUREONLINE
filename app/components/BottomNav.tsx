"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "../providers";

export default function BottomNav() {
  const pathname = usePathname();
  const { isOwner } = useApp();

  const items = [
    { href: "/board", label: "Work Board", icon: "🗂️" },
    // Manage Team is owner-only.
    ...(isOwner ? [{ href: "/team", label: "Manage Team", icon: "👥" }] : []),
    { href: "/updates", label: "Daily Updates", icon: "📝" },
  ];

  return (
    <nav className="bottomnav">
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link key={item.href} href={item.href} className={active ? "active" : ""}>
            <span className="icon" aria-hidden>
              {item.icon}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
