import { logout } from "@/app/actions/auth";
import type { AppUser } from "@/lib/types";
import { Wordmark } from "@/components/brand";
import { Avatar, Icon } from "@/components/ui";

export function AppHeader({ user }: { user: AppUser }) {
  return (
    <header className="sticky top-0 z-20 border-b border-ink-800 bg-ink-900/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <Wordmark tone="light" />
          <span className="hidden h-6 w-px bg-ink-700 sm:block" />
          <span className="eyebrow hidden rounded-full border border-glacier-500/30 bg-glacier-500/10 px-2.5 py-1 !text-[10px] text-glacier-300 sm:inline-block">
            {user.role === "manager" ? "Manager workspace" : "My growth"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-white">{user.full_name}</p>
            <p className="text-xs text-frost-300/70">
              {user.job_title}
              {user.department ? ` · ${user.department}` : ""}
            </p>
          </div>
          <Avatar name={user.full_name} />
          <form action={logout}>
            <button
              type="submit"
              title="Log out"
              className="flex items-center gap-1.5 rounded-lg border border-ink-700 px-3 py-1.5 text-sm text-frost-200 transition hover:border-glacier-500/50 hover:bg-ink-800 hover:text-white"
            >
              {Icon.logout}
              <span className="hidden sm:inline">Log out</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
