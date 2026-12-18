import Link from "next/link";
import { logout } from "@/app/actions/auth";
import type { AppUser } from "@/lib/types";
import { Wordmark } from "@/components/brand";
import { Avatar, Icon } from "@/components/ui";

export interface NavTab {
  href: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
}

const TABS: Record<AppUser["role"], NavTab[]> = {
  manager: [
    { href: "/manager", label: "Dashboard", icon: Icon.gauge },
    { href: "/manager#team", label: "Team", icon: Icon.users },
    { href: "/manager#activity", label: "Activity", icon: Icon.calendar },
  ],
  employee: [
    { href: "/employee", label: "My growth", icon: Icon.trendUp },
    { href: "/employee#timeline", label: "Timeline", icon: Icon.calendar },
  ],
};

export function AppHeader({ user, active = 0 }: { user: AppUser; active?: number }) {
  const links = TABS[user.role].map((t, i) => (
    <Link
      key={t.href}
      href={t.href}
      className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition md:flex-none ${
        i === active
          ? "border-glacier-500/30 bg-glacier-500/5 text-glacier-700"
          : "border-transparent text-ink-600 hover:bg-frost-50 hover:text-ink-900"
      }`}
    >
      <span className="[&_svg]:h-[18px] [&_svg]:w-[18px]">{t.icon}</span>
      {t.label}
    </Link>
  ));
  return (
    <header className="sticky top-0 z-20 border-b border-frost-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="Home">
          <Wordmark />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-right lg:block">
            <p className="text-sm font-medium text-ink-900">{user.full_name}</p>
            <p className="text-xs capitalize text-muted">
              {user.role} · {user.department}
            </p>
          </div>
          <Avatar name={user.full_name} />
          <form action={logout}>
            <button
              type="submit"
              title="Log out"
              aria-label="Log out"
              className="flex min-h-10 items-center gap-1.5 rounded-xl border border-frost-200 px-3 py-2 text-sm text-ink-600 transition hover:border-frost-300 hover:bg-frost-50 hover:text-ink-900"
            >
              {Icon.logout}
              <span className="hidden sm:inline">Log out</span>
            </button>
          </form>
        </div>
      </div>
      <nav aria-label="Main" className="flex gap-1 px-4 pb-2 md:hidden">
        {links}
      </nav>
    </header>
  );
}
