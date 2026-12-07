"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/app/generated/prisma/client";
import prisma from "@/lib/prisma";
import { isDelegatedAdminRole, requireDashboardRole } from "@/lib/rbac";
import {
  categorySchema,
  createAdminSchema,
  manageableAdminRoles,
  mobileStatusSchema,
  targetIdSchema,
  updateAdminSchema,
  updateCategorySchema,
} from "@/lib/validation/dashboard";

function invalidInput() {
  return { ok: false as const, error: "Please check the submitted information and try again." };
}

async function writeAudit(
  tx: Prisma.TransactionClient,
  admin: { id: string; email: string },
  action: string,
  entity: string,
  entityId: string | null,
  metadata?: Record<string, string>,
) {
  await tx.adminAuditLog.create({
    data: {
      adminUserId: admin.id,
      adminEmail: admin.email,
      action,
      entity,
      entityId,
      metadata,
    },
  });
}

export async function createAdminAccount(input: unknown) {
  const admin = await requireDashboardRole("super_admin");
  const parsed = createAdminSchema.safeParse(input);
  if (!parsed.success) return invalidInput();

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });
  if (existing) return { ok: false as const, error: "An account with this email already exists." };

  await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        id: crypto.randomUUID(),
        name: parsed.data.name,
        email: parsed.data.email,
        role: parsed.data.role,
        status: "active",
        emailVerified: false,
      },
      select: { id: true, email: true, role: true },
    });
    await writeAudit(tx, admin, "admin.create", "user", created.id, {
      email: created.email,
      role: created.role,
    });
  });
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function updateAdminAccount(input: unknown) {
  const admin = await requireDashboardRole("super_admin");
  const parsed = updateAdminSchema.safeParse(input);
  if (!parsed.success) return invalidInput();
  if (parsed.data.id === admin.id) {
    return { ok: false as const, error: "You cannot change your own role or status." };
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, email: true, role: true },
  });
  if (!target || !isDelegatedAdminRole(target.role)) {
    return { ok: false as const, error: "Only manager, editor, or staff accounts can be changed here." };
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.user.updateMany({
      where: { id: target.id, role: { in: [...manageableAdminRoles] } },
      data: { role: parsed.data.role, status: parsed.data.status },
    });
    if (updated.count !== 1) throw new Error("This account changed while you were editing it. Refresh and retry.");
    await writeAudit(tx, admin, "admin.update", "user", target.id, {
      email: target.email,
      role: parsed.data.role,
      status: parsed.data.status,
    });
  });

  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function deleteAdminAccount(input: unknown) {
  const admin = await requireDashboardRole("super_admin");
  const parsed = targetIdSchema.safeParse(input);
  if (!parsed.success) return invalidInput();
  if (parsed.data.id === admin.id) {
    return { ok: false as const, error: "You cannot delete your own account." };
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, email: true, role: true },
  });
  if (!target || !isDelegatedAdminRole(target.role)) {
    return { ok: false as const, error: "Only manager, editor, or staff accounts can be deleted here." };
  }

  await prisma.$transaction(async (tx) => {
    await writeAudit(tx, admin, "admin.delete", "user", target.id, { email: target.email });
    const deleted = await tx.user.deleteMany({
      where: { id: target.id, role: { in: [...manageableAdminRoles] } },
    });
    if (deleted.count !== 1) throw new Error("This account changed while you were editing it. Refresh and retry.");
  });

  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function updateMobileUserStatus(input: unknown) {
  const admin = await requireDashboardRole("super_admin", "manager", "editor");
  const parsed = mobileStatusSchema.safeParse(input);
  if (!parsed.success) return invalidInput();

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: { id: parsed.data.id, role: "user" },
      data: { status: parsed.data.status },
    });
    if (result.count !== 1) return false;
    await writeAudit(tx, admin, "mobile_user.status", "user", parsed.data.id, {
      status: parsed.data.status,
    });
    return true;
  });
  if (!updated) return { ok: false as const, error: "Mobile user not found." };
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function createDefaultCategory(input: unknown) {
  const admin = await requireDashboardRole("super_admin", "editor");
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return invalidInput();

  const duplicate = await prisma.category.findFirst({
    where: { userId: null, name: parsed.data.name, type: parsed.data.type },
    select: { id: true },
  });
  if (duplicate) return { ok: false as const, error: "A default category with this name and type already exists." };

  await prisma.$transaction(async (tx) => {
    const category = await tx.category.create({
      data: { ...parsed.data, userId: null },
      select: { id: true },
    });
    await writeAudit(tx, admin, "category.create", "category", category.id);
  });
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function updateDefaultCategory(input: unknown) {
  const admin = await requireDashboardRole("super_admin", "editor");
  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) return invalidInput();

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.category.updateMany({
      where: { id: parsed.data.id, userId: null },
      data: {
        name: parsed.data.name,
        type: parsed.data.type,
        icon: parsed.data.icon,
        color: parsed.data.color,
      },
    });
    if (result.count !== 1) return false;
    await writeAudit(tx, admin, "category.update", "category", parsed.data.id);
    return true;
  });
  if (!updated) return { ok: false as const, error: "Default category not found." };
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export async function deleteDefaultCategory(input: unknown) {
  const admin = await requireDashboardRole("super_admin", "editor");
  const parsed = targetIdSchema.safeParse(input);
  if (!parsed.success) return invalidInput();

  const deleted = await prisma.$transaction(async (tx) => {
    const result = await tx.category.deleteMany({
      where: { id: parsed.data.id, userId: null },
    });
    if (result.count !== 1) return false;
    await writeAudit(tx, admin, "category.delete", "category", parsed.data.id);
    return true;
  });
  if (!deleted) return { ok: false as const, error: "Default category not found." };
  revalidatePath("/dashboard");
  return { ok: true as const };
}
