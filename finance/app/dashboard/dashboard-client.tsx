"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { DashboardRole } from "@/lib/rbac";
import { authClient } from "@/lib/auth-client";
import AdminUsersPanel, { type AdminRow } from "./admin-users";
import CategoriesPanel, { type CategoryRow } from "./categories-panel";
import MobileUsersPanel, { type MobileUserRow } from "./mobile-users";

export type DashboardData = {
  admin: { id: string; name: string; email: string; image: string | null; role: DashboardRole };
  counts: {
    mobileUsers: number;
    activeMobileUsers: number;
    suspendedMobileUsers: number;
    categoryCount: number;
  };
  admins: AdminRow[];
  mobileUsersList: MobileUserRow[];
  categories: CategoryRow[];
};

type View = "overview" | "admin-management" | "user-management";

const roleLabels: Record<DashboardRole, string> = {
  super_admin: "Super Admin",
  manager: "Manager",
  editor: "Editor",
  staff: "Staff",
};

export default function DashboardClient({ data }: { data: DashboardData }) {
  const router = useRouter();
  const [view, setView] = useState<View>(() => defaultView());
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const canManageAdmins = data.admin.role === "super_admin";
  const canManageMobileUsers =
    data.admin.role === "super_admin" || data.admin.role === "manager" || data.admin.role === "editor";
  const canManageCategories = data.admin.role === "super_admin" || data.admin.role === "editor";

  const primaryNav = useMemo(
    () =>
      [
        { id: "overview" as const, label: "Dashboard", visible: true, icon: "dashboard" },
        { id: "admin-management" as const, label: "Admin Management", visible: canManageAdmins || canManageCategories, icon: "team" },
        { id: "user-management" as const, label: "User Management", visible: canManageMobileUsers, icon: "users" },
      ].filter((item) => item.visible),
    [canManageAdmins, canManageCategories, canManageMobileUsers],
  );

  const activeView = primaryNav.some((item) => item.id === view) ? view : defaultView();
  const currentNav = primaryNav.find((item) => item.id === activeView) ?? { label: "Dashboard" };

  async function logout() {
    setLogoutError("");
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setLogoutError("Could not sign out. Please try again.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setLogoutError("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  function openView(next: View) {
    setView(next);
    setSidebarOpen(false);
  }

  const initials = data.admin.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa]">
      {sidebarOpen ? (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[240px] flex-col border-r border-[#27272a] bg-[#09090b] transition-transform lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 border-b border-[#27272a] px-3 py-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[#27272a] text-[#fafafa]">
            <NavIcon name="dashboard" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-[#fafafa]">Finance</span>
            <span className="block text-[10px] text-[#a1a1aa]">Admin dashboard</span>
          </span>
          <button
            aria-label={signingOut ? "Signing out" : "Log out"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[#27272a] text-[#a1a1aa] transition hover:bg-[#18181b] hover:text-[#fafafa] disabled:opacity-50"
            disabled={signingOut}
            onClick={() => void logout()}
            type="button"
          >
            <LogoutIcon />
          </button>
        </div>

        <nav aria-label="Dashboard navigation" className="mt-3 flex flex-1 flex-col overflow-y-auto px-3 pb-3">
          <div className="space-y-0.5">
            {primaryNav.map((item) => (
              <SidebarLink
                active={activeView === item.id}
                icon={item.icon}
                key={item.id}
                label={item.label}
                onClick={() => openView(item.id)}
              />
            ))}
          </div>
          <div className="mt-auto space-y-0.5 pt-4">
            <SidebarLink active={false} icon="logout" label={signingOut ? "Signing out…" : "Log out"} onClick={() => void logout()} />
          </div>
        </nav>

        <div className="border-t border-[#27272a] p-3">
          <div className="flex items-center gap-2 rounded-md px-1 py-1">
            <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[#27272a] text-[11px] font-semibold text-[#fafafa]">
              {initials || "A"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium leading-4 text-[#fafafa]">{data.admin.name}</span>
              <span className="block truncate text-[11px] leading-4 text-[#a1a1aa]">{data.admin.email}</span>
            </span>
            <span className="sr-only">{roleLabels[data.admin.role]}</span>
            <button
              aria-label="Account menu"
              className="grid h-7 w-7 place-items-center rounded-md text-[#a1a1aa] hover:bg-[#18181b] hover:text-[#fafafa]"
              onClick={() => void logout()}
              type="button"
            >
              <KebabIcon />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[240px]">
        <header className="flex h-12 items-center gap-3 border-b border-[#27272a] px-4 lg:hidden">
          <button
            aria-label="Open navigation"
            className="grid h-8 w-8 place-items-center rounded-md border border-[#27272a] text-[#a1a1aa]"
            onClick={() => setSidebarOpen(true)}
            type="button"
          >
            <MenuIcon />
          </button>
          <p className="text-sm font-medium">{currentNav.label}</p>
        </header>

        {logoutError ? (
          <div className="border-b border-rose-900/60 bg-[#2a1719] px-4 py-2 text-sm text-rose-200" role="alert">
            {logoutError}
          </div>
        ) : null}

        <main className="flex flex-col gap-5 p-4 md:gap-6 md:p-6">
          {activeView === "overview" ? (
            <DashboardOverview
              role={data.admin.role}
              users={canManageMobileUsers ? data.mobileUsersList : []}
            />
          ) : null}
          {activeView === "admin-management" ? (
            <AdminManagement
              admins={data.admins}
              canManageAdmins={canManageAdmins}
              canManageCategories={canManageCategories}
              categories={data.categories}
              categoryCount={data.counts.categoryCount}
            />
          ) : null}
          {activeView === "user-management" && canManageMobileUsers ? (
            <MobileUsersPanel
              activeUserCount={data.counts.activeMobileUsers}
              initialUsers={data.mobileUsersList}
              suspendedUserCount={data.counts.suspendedMobileUsers}
              totalUserCount={data.counts.mobileUsers}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

function defaultView(): View {
  return "overview";
}

function DashboardOverview({ role, users }: { role: DashboardRole; users: MobileUserRow[] }) {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#fafafa]">Dashboard</h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">A read-only overview of recent app accounts.</p>
      </div>
      <OutlineTable role={role} users={users} />
    </div>
  );
}

function AdminManagement({
  admins,
  canManageAdmins,
  canManageCategories,
  categories,
  categoryCount,
}: {
  admins: AdminRow[];
  canManageAdmins: boolean;
  canManageCategories: boolean;
  categories: CategoryRow[];
  categoryCount: number;
}) {
  const [section, setSection] = useState<"accounts" | "categories">(canManageAdmins ? "accounts" : "categories");
  const showAccounts = canManageAdmins && section === "accounts";
  const accountMetrics = [
    { label: "Admin accounts", value: admins.length.toLocaleString(), caption: "Delegated dashboard team", detail: "Super admins are excluded" },
    { label: "Active", value: admins.filter((admin) => admin.status === "active").length.toLocaleString(), caption: "Can sign in", detail: "Current account status" },
    { label: "Suspended", value: admins.filter((admin) => admin.status === "suspended").length.toLocaleString(), caption: "Access disabled", detail: "Can be reactivated" },
    { label: "Shared categories", value: categoryCount.toLocaleString(), caption: "Default app categories", detail: "Available to mobile users" },
  ];
  const categoryMetrics = [
    { label: "Shared categories", value: categoryCount.toLocaleString(), caption: "Default app categories", detail: "Available to mobile users" },
    { label: "Expense", value: categories.filter((category) => category.type === "expense").length.toLocaleString(), caption: "Expense categories", detail: "Shared defaults" },
    { label: "Income", value: categories.filter((category) => category.type === "income").length.toLocaleString(), caption: "Income categories", detail: "Shared defaults" },
    { label: "Category scope", value: "Shared", caption: "Default content", detail: "User-created categories remain separate" },
  ];
  const metrics = showAccounts ? accountMetrics : categoryMetrics;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#fafafa]">Admin Management</h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">Manage dashboard accounts and shared app categories.</p>
      </div>

      {canManageAdmins && canManageCategories ? (
        <div aria-label="Admin management sections" className="flex w-fit gap-1 rounded-lg bg-[#18181b] p-1" role="group">
          <ManagementTab active={section === "accounts"} label="Admin accounts" onClick={() => setSection("accounts")} />
          <ManagementTab active={section === "categories"} label="Categories" onClick={() => setSection("categories")} />
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </section>

      {showAccounts ? <AdminUsersPanel initialAdmins={admins} /> : null}
      {!showAccounts && canManageCategories ? <CategoriesPanel initialCategories={categories} /> : null}
    </div>
  );
}

function ManagementTab({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      aria-pressed={active}
      className={`h-8 rounded-md px-3 text-[13px] font-medium transition ${
        active ? "bg-[#09090b] text-[#fafafa] shadow-sm" : "text-[#a1a1aa] hover:text-[#fafafa]"
      }`}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

function MetricCard({
  label,
  value,
  caption,
  detail,
}: {
  label: string;
  value: string;
  caption: string;
  detail: string;
}) {
  return (
    <article className="rounded-xl border border-[#27272a] bg-[#18181b] px-5 py-[18px] shadow-sm shadow-black/30">
      <p className="text-sm text-[#a1a1aa]">{label}</p>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-tight text-[#fafafa]">{value}</p>
      <p className="mt-4 text-sm font-medium text-[#fafafa]">{caption}</p>
      <p className="text-xs text-[#a1a1aa]">{detail}</p>
    </article>
  );
}

function formatJoined(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-");
  if (!year || !month || !day) return iso;
  return `${Number(month)}/${Number(day)}/${year}`;
}

function OutlineTable({ users, role }: { users: MobileUserRow[]; role: DashboardRole }) {
  const rows = users.slice(0, 8);
  return (
    <div className="overflow-hidden rounded-lg border border-[#27272a] bg-[#09090b]">
      <div className="flex items-center justify-between border-b border-[#27272a] px-4 py-3">
        <div>
          <h2 className="text-sm font-medium text-[#fafafa]">Recent accounts</h2>
          <p className="text-xs text-[#a1a1aa]">{roleLabels[role]} workspace</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-[#a1a1aa]">No app accounts to show for this role.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-[#a1a1aa]">
              <tr className="border-b border-[#27272a]">
                <th className="px-4 py-2.5 font-medium">User</th>
                <th className="px-4 py-2.5 font-medium">Account</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Joined</th>
                <th className="px-4 py-2.5 font-medium">Email</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((user) => (
                <tr className="border-b border-[#27272a] last:border-0 hover:bg-white/[0.03]" key={user.id}>
                  <td className="px-4 py-3 font-medium text-[#fafafa]">{user.name}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-md border border-[#27272a] px-2 py-0.5 text-xs text-[#a1a1aa]">App user</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-[#fafafa]">
                      <span className={`h-2 w-2 rounded-full ${user.status === "active" ? "bg-emerald-500" : "bg-[#71717a]"}`} />
                      {user.status === "active" ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#fafafa]">{formatJoined(user.createdAt)}</td>
                  <td className="px-4 py-3 text-[#a1a1aa]">{user.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SidebarLink({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-current={active ? "page" : undefined}
      className={`flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] font-medium transition ${
        active ? "bg-[#27272a] text-[#fafafa]" : "text-[#a1a1aa] hover:bg-[#18181b] hover:text-[#fafafa]"
      }`}
      onClick={onClick}
      type="button"
    >
      <NavIcon name={icon} />
      <span className="truncate">{label}</span>
    </button>
  );
}

function NavIcon({ name }: { name: string }) {
  const common = {
    "aria-hidden": true as const,
    fill: "none",
    height: "16",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: "1.7",
    viewBox: "0 0 24 24",
    width: "16",
  };
  return (
    <svg className="shrink-0" {...common}>
      {name === "dashboard" ? (
        <>
          <rect height="7" rx="1" width="7" x="3" y="3" />
          <rect height="7" rx="1" width="7" x="14" y="3" />
          <rect height="7" rx="1" width="7" x="14" y="14" />
          <rect height="7" rx="1" width="7" x="3" y="14" />
        </>
      ) : null}
      {name === "users" ? (
        <>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      ) : null}
      {name === "team" ? (
        <>
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </>
      ) : null}
      {name === "folder" ? (
        <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      ) : null}
      {name === "library" ? (
        <>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        </>
      ) : null}
      {name === "report" ? (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6" />
          <path d="M8 13h8M8 17h8" />
        </>
      ) : null}
      {name === "doc" ? (
        <>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6" />
        </>
      ) : null}
      {name === "logout" ? (
        <>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
        </>
      ) : null}
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" viewBox="0 0 24 24" width="15">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
      <path d="m16 17 5-5-5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
      <path d="M21 12H9" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}

function KebabIcon() {
  return (
    <svg aria-hidden="true" fill="currentColor" height="16" viewBox="0 0 24 24" width="16">
      <circle cx="12" cy="5" r="1.4" />
      <circle cx="12" cy="12" r="1.4" />
      <circle cx="12" cy="19" r="1.4" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 24 24" width="16">
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  );
}
