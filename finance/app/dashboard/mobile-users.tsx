"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateMobileUserStatus } from "./actions";

export type MobileUserRow = {
  id: string;
  name: string;
  email: string;
  status: "active" | "suspended";
  createdAt: string;
};

export default function MobileUsersPanel({
  initialUsers,
  totalUserCount,
  activeUserCount,
  suspendedUserCount,
}: {
  initialUsers: MobileUserRow[];
  totalUserCount: number;
  activeUserCount: number;
  suspendedUserCount: number;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function toggleStatus(user: MobileUserRow) {
    setError("");
    setMessage("");
    const status = user.status === "active" ? "suspended" : "active";
    setUpdatingId(user.id);
    try {
      const result = await updateMobileUserStatus({ id: user.id, status });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(status === "suspended" ? "User temporarily banned." : "User unbanned and reactivated.");
      router.refresh();
    } catch {
      setError("Unable to update this app user. Check your access and try again.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#fafafa]">User Management</h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">Manage mobile app access. New accounts are created in the app.</p>
      </div>

      <section aria-label="App user summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <UserMetricCard
          caption="Registered accounts"
          detail={`Showing ${initialUsers.length} most recent`}
          label="App users"
          value={totalUserCount.toLocaleString()}
        />
        <UserMetricCard
          caption="Can access the app"
          detail="Current account status"
          label="Active"
          value={activeUserCount.toLocaleString()}
        />
        <UserMetricCard
          caption="Temporarily blocked"
          detail="Can be unbanned below"
          label="Suspended"
          value={suspendedUserCount.toLocaleString()}
        />
      </section>

      {error ? <div className="rounded-lg border border-rose-900/60 bg-[#2a1719] px-4 py-3 text-[11px] text-rose-200" role="alert">{error}</div> : null}
      {message ? <div className="rounded-lg border border-emerald-900/60 bg-emerald-950/35 px-4 py-3 text-[11px] text-emerald-200" role="status">{message}</div> : null}

      <section className="overflow-hidden rounded-lg border border-[#27272a] bg-[#09090b]">
        <div className="border-b border-[#27272a] px-4 py-3">
          <h2 className="text-sm font-medium text-[#fafafa]">Mobile accounts</h2>
          <p className="text-xs text-[#a1a1aa]">Showing {initialUsers.length} of {totalUserCount.toLocaleString()} newest registrations.</p>
        </div>
        {initialUsers.length === 0 ? (
          <div className="px-6 py-14 text-center text-[11px] text-[#85868b]">No mobile app accounts found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="text-[#a1a1aa]">
                <tr className="border-b border-[#27272a]">
                  <th className="px-4 py-2.5 font-medium">User</th>
                  <th className="px-4 py-2.5 font-medium">Joined</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Access</th>
                </tr>
              </thead>
              <tbody>
                {initialUsers.map((user) => (
                  <tr className="border-b border-[#27272a] last:border-0 hover:bg-white/[0.03]" key={user.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#fafafa]">{user.name}</p>
                      <p className="text-xs text-[#a1a1aa]">{user.email}</p>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-[#fafafa]">{formatJoined(user.createdAt)}</td>
                    <td className="px-4 py-3"><Status status={user.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                          user.status === "active"
                            ? "border border-rose-900/70 text-rose-300 hover:bg-rose-950/50"
                            : "bg-emerald-800 text-emerald-50 hover:bg-emerald-700"
                        }`}
                        disabled={updatingId === user.id}
                        onClick={() => void toggleStatus(user)}
                        type="button"
                      >
                        {updatingId === user.id
                          ? "Updating…"
                          : user.status === "active" ? "Ban temporarily" : "Unban"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="text-[10px] leading-5 text-[#77797e]">Mobile user status changes are audited. Admin accounts are not accessible from this module.</p>
    </div>
  );
}

function UserMetricCard({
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

function Status({ status }: { status: MobileUserRow["status"] }) {
  const label = status === "active" ? "Active" : "Suspended";
  return (
    <span className="inline-flex items-center gap-1.5 text-[#fafafa]">
      <span className={`h-2 w-2 rounded-full ${status === "active" ? "bg-emerald-500" : "bg-[#71717a]"}`} />
      {label}
    </span>
  );
}
