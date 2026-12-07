import { Suspense } from "react";
import { redirect } from "next/navigation";
import DashboardClient, { type DashboardData } from "./dashboard-client";
import prisma from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/rbac";

export default function DashboardPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#0d0e10]" />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/");

  const [
    mobileUsers,
    activeMobileUsers,
    suspendedMobileUsers,
    categoryCount,
    adminUsers,
    categories,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "user" } }),
    prisma.user.count({ where: { role: "user", status: "active" } }),
    prisma.user.count({ where: { role: "user", status: "suspended" } }),
    prisma.category.count({ where: { userId: null } }),
    admin.role === "super_admin"
      ? prisma.user.findMany({
          where: { role: { in: ["manager", "editor", "staff"] } },
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
        })
      : Promise.resolve([]),
    admin.role === "super_admin" || admin.role === "editor"
      ? prisma.category.findMany({
          where: { userId: null },
          orderBy: [{ type: "asc" }, { name: "asc" }],
          select: { id: true, name: true, type: true, icon: true, color: true },
        })
      : Promise.resolve([]),
  ]);

  const mobileUserRows =
    admin.role === "super_admin" || admin.role === "manager" || admin.role === "editor"
      ? await prisma.user.findMany({
          where: { role: "user" },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: { id: true, name: true, email: true, status: true, createdAt: true },
        })
      : [];

  const delegatedAdmins: DashboardData["admins"] = [];
  for (const user of adminUsers) {
    const role =
      user.role === "manager" ? "manager" :
        user.role === "editor" ? "editor" :
          user.role === "staff" ? "staff" : null;
    if (role) delegatedAdmins.push({ ...user, role, createdAt: user.createdAt.toISOString() });
  }

  const data: DashboardData = {
    admin,
    counts: {
      mobileUsers,
      activeMobileUsers,
      suspendedMobileUsers,
      categoryCount,
    },
    admins: delegatedAdmins,
    mobileUsersList: mobileUserRows.map((user) => ({ ...user, createdAt: user.createdAt.toISOString() })),
    categories,
  };

  return <DashboardClient data={data} />;
}
