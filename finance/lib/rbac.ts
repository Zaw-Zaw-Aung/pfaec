import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import type { UserRole } from "@/app/generated/prisma/client";

export const dashboardRoles = ["super_admin", "manager", "editor", "staff"] as const;
export type DashboardRole = (typeof dashboardRoles)[number];

export type CurrentAdmin = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: DashboardRole;
};

export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, image: true, role: true, status: true },
  });

  if (!user || user.status !== "active" || !isDashboardRole(user.role)) return null;
  return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role };
}

export async function requireDashboardRole(...allowedRoles: DashboardRole[]) {
  const admin = await getCurrentAdmin();
  if (!admin) throw new Error("You must be signed in with an active dashboard account.");
  if (!allowedRoles.includes(admin.role)) throw new Error("You do not have permission to perform this action.");
  return admin;
}

export function isDashboardRole(role: UserRole): role is DashboardRole {
  return role === "super_admin" || role === "manager" || role === "editor" || role === "staff";
}

export function isDelegatedAdminRole(role: UserRole): role is "manager" | "editor" | "staff" {
  return role === "manager" || role === "editor" || role === "staff";
}
