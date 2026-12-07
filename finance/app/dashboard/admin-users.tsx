"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import {
  createAdminAccount,
  deleteAdminAccount,
  updateAdminAccount,
} from "./actions";
import {
  adminUpdateFieldsSchema,
  adminRoleSchema,
  adminStatusSchema,
  createAdminSchema,
  type CreateAdminInput,
} from "@/lib/validation/dashboard";

export type AdminRow = {
  id: string;
  name: string;
  email: string;
  role: "manager" | "editor" | "staff";
  status: "active" | "suspended";
  createdAt: string;
};

const roleOptions = adminRoleSchema.options;
const statusOptions = adminStatusSchema.options;

export default function AdminUsersPanel({ initialAdmins }: { initialAdmins: AdminRow[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-[#fafafa]">Team</h2>
          <p className="text-xs text-[#a1a1aa]">Manager, editor, and staff accounts.</p>
        </div>
        <span className="rounded-md border border-[#27272a] px-2 py-1 text-xs text-[#a1a1aa]">
          {initialAdmins.length}
        </span>
      </div>

      <CreateAdminForm
        onCreated={() => {
          setMessage("Admin account created. It can sign in with its email verification code.");
          router.refresh();
        }}
        onError={setMessage}
      />

      {message ? <Notice message={message} /> : null}

      <section className="overflow-hidden rounded-lg border border-[#27272a] bg-[#09090b]">
        <div className="flex items-center justify-between border-b border-[#27272a] px-4 py-3">
          <div>
            <h3 className="text-sm font-medium text-[#fafafa]">Dashboard accounts</h3>
            <p className="text-xs text-[#a1a1aa]">Super Admin accounts stay protected.</p>
          </div>
          <span className="hidden rounded-md border border-[#27272a] px-2 py-1 text-xs text-[#a1a1aa] sm:inline-flex">
            Super Admin only
          </span>
        </div>
        {initialAdmins.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#222326] text-[#b8b9bc]">
              <UsersIcon />
            </div>
            <p className="mt-4 text-[12px] font-semibold text-[#e2e2e3]">No delegated admin accounts</p>
            <p className="mt-1 text-[10px] text-[#85868b]">Create a manager, editor, or staff account to delegate access.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#27272a]">
            {initialAdmins.map((admin) => (
              <AdminAccountRow
                admin={admin}
                key={admin.id}
                onDeleted={() => {
                  setMessage("Admin account deleted.");
                  router.refresh();
                }}
                onError={setMessage}
                onUpdated={() => {
                  setMessage("Admin access updated.");
                  router.refresh();
                }}
              />
            ))}
          </div>
        )}
      </section>

      <p className="text-[10px] leading-5 text-[#77797e]">
        Changes are audited. Admin deletion preserves existing audit history, and you cannot change or delete your own account.
      </p>
    </div>
  );
}

function CreateAdminForm({
  onCreated,
  onError,
}: {
  onCreated: () => void;
  onError: (message: string) => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateAdminInput>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { name: "", email: "", role: "manager" },
  });

  async function submit(values: CreateAdminInput) {
    try {
      const result = await createAdminAccount(values);
      if (!result.ok) {
        onError(result.error);
        return;
      }
      reset({ name: "", email: "", role: "manager" });
      onCreated();
    } catch {
      onError("Unable to create the account. Check your access and try again.");
    }
  }

  return (
    <form className="rounded-xl border border-[#333437] bg-[#18191b] p-5 shadow-sm shadow-black/20 sm:p-6" noValidate onSubmit={handleSubmit(submit)}>
      <div className="mb-5 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-900/15"><PlusIcon /></span>
        <div>
          <h3 className="text-[12px] font-semibold text-[#ececed]">Add an admin account</h3>
          <p className="mt-0.5 text-[10px] text-[#85868b]">New account starts active and verifies email at first sign-in.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_180px_auto] xl:items-end">
        <Field label="Full name" error={errors.name?.message}>
          <input {...register("name")} autoComplete="name" className={inputClass} placeholder="Alex Morgan" />
        </Field>
        <Field label="Email address" error={errors.email?.message}>
          <input {...register("email")} autoComplete="email" className={inputClass} placeholder="alex@company.com" type="email" />
        </Field>
        <Field label="Dashboard role" error={errors.role?.message}>
          <select {...register("role")} className={inputClass}>
            {roleOptions.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
          </select>
        </Field>
        <button className={primaryButtonClass} disabled={isSubmitting} type="submit">
          {isSubmitting ? "Creating…" : "Create account"}
        </button>
      </div>
    </form>
  );
}

function AdminAccountRow({
  admin,
  onDeleted,
  onError,
  onUpdated,
}: {
  admin: AdminRow;
  onDeleted: () => void;
  onError: (message: string) => void;
  onUpdated: () => void;
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<{ role: AdminRow["role"]; status: AdminRow["status"] }>({
    resolver: zodResolver(adminUpdateFieldsSchema),
    defaultValues: { role: admin.role, status: admin.status },
  });

  useEffect(() => reset({ role: admin.role, status: admin.status }), [admin, reset]);

  async function submit(values: { role: AdminRow["role"]; status: AdminRow["status"] }) {
    try {
      const result = await updateAdminAccount({ id: admin.id, ...values });
      if (!result.ok) {
        onError(result.error);
        return;
      }
      onUpdated();
    } catch {
      onError("Unable to update this account. Check your access and try again.");
    }
  }

  async function remove() {
    try {
      const result = await deleteAdminAccount({ id: admin.id });
      if (!result.ok) {
        onError(result.error);
        return;
      }
      setConfirmingDelete(false);
      onDeleted();
    } catch {
      onError("Unable to delete this account. Check your access and try again.");
    }
  }

  return (
    <div className="flex flex-col gap-4 px-5 py-4 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-bold ${admin.status === "active" ? "bg-indigo-300/10 text-indigo-200" : "bg-[#292a2d] text-[#919297]"}`}>
          {admin.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[12px] font-semibold text-[#e8e8e9]">{admin.name}</span>
            <StatusBadge status={admin.status} />
          </span>
          <span className="mt-1 block truncate text-[10px] text-[#85868b]">{admin.email}</span>
        </span>
      </div>
      <form className="flex flex-wrap items-end gap-2" noValidate onSubmit={handleSubmit(submit)}>
        <label className="grid gap-1 text-[9px] font-semibold uppercase tracking-wide text-[#85868b]">
          Role
          <select {...register("role")} className={compactInputClass}>
            {roleOptions.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-[9px] font-semibold uppercase tracking-wide text-[#85868b]">
          Status
          <select {...register("status")} className={compactInputClass}>
            {statusOptions.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
          </select>
        </label>
        <button className={secondaryButtonClass} disabled={isSubmitting} type="submit">
          {isSubmitting ? "Saving…" : "Save"}
        </button>
        {confirmingDelete ? (
          <span className="flex items-center gap-1.5">
            <span className="text-[10px] font-medium text-rose-300">Delete account?</span>
            <button className="rounded-md bg-rose-900/70 px-3 py-2 text-[10px] font-semibold text-rose-100 hover:bg-rose-800" disabled={isSubmitting} onClick={() => void remove()} type="button">Confirm</button>
            <button className="rounded-md border border-[#38393c] px-3 py-2 text-[10px] font-semibold text-[#b8b9bc] hover:bg-[#252629]" onClick={() => setConfirmingDelete(false)} type="button">Cancel</button>
          </span>
        ) : (
          <button className="rounded-md border border-rose-900/70 px-3 py-2 text-[10px] font-semibold text-rose-300 transition hover:bg-rose-950/50" onClick={() => setConfirmingDelete(true)} type="button">
            Delete
          </button>
        )}
      </form>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-[10px] font-semibold text-[#b8b9bc]">
      {label}
      {children}
      {error ? <span className="text-[10px] font-medium text-rose-300">{error}</span> : null}
    </label>
  );
}

function Notice({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-emerald-900/60 bg-emerald-950/35 px-4 py-3 text-[11px] text-emerald-200" role="status">
      <span className="mt-0.5 font-bold" aria-hidden="true">i</span>{message}
    </div>
  );
}

function StatusBadge({ status }: { status: AdminRow["status"] }) {
  return (
    <span className={`rounded-md px-2 py-0.5 text-[9px] font-semibold ${status === "active" ? "bg-emerald-400/10 text-emerald-300" : "bg-rose-400/10 text-rose-300"}`}>
      {statusLabel(status)}
    </span>
  );
}

function roleLabel(role: AdminRow["role"] | "super_admin") {
  return role === "super_admin" ? "Super Admin" : role.charAt(0).toUpperCase() + role.slice(1);
}

function statusLabel(status: AdminRow["status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function UsersIcon() {
  return <svg aria-hidden="true" fill="none" height="21" viewBox="0 0 20 20" width="21"><circle cx="7" cy="6.3" r="3" stroke="currentColor" strokeWidth="1.5" /><path d="M1.8 16.8c.3-3 2.2-4.7 5.2-4.7s4.9 1.7 5.2 4.7M13 4a3 3 0 0 1 0 4.8m1.3 3c2.4.4 3.7 1.9 3.9 4.6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" /></svg>;
}

function PlusIcon() {
  return <svg aria-hidden="true" fill="none" height="17" viewBox="0 0 20 20" width="17"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></svg>;
}

const inputClass = "h-10 w-full rounded-lg border border-[#3b3c3f] bg-[#101113] px-3 text-[11px] font-medium text-[#ededee] outline-none transition placeholder:text-[#686a6f] focus:border-[#77797e] focus:ring-2 focus:ring-white/10";
const compactInputClass = "h-9 min-w-[118px] rounded-lg border border-[#3b3c3f] bg-[#101113] px-2.5 text-[10px] font-medium text-[#dedee0] outline-none focus:border-[#77797e] focus:ring-2 focus:ring-white/10";
const primaryButtonClass = "h-10 rounded-lg bg-[#e6e6e7] px-4 text-[11px] font-semibold text-[#17181a] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButtonClass = "h-9 rounded-lg border border-[#3b3c3f] bg-[#202124] px-3 text-[10px] font-semibold text-[#d3d3d5] transition hover:bg-[#292a2d] disabled:opacity-60";
