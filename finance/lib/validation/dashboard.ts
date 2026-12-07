import { z } from "zod";

export const manageableAdminRoles = ["manager", "editor", "staff"] as const;
export const adminStatusSchema = z.enum(["active", "suspended"]);
export const adminRoleSchema = z.enum(manageableAdminRoles);
export const targetIdSchema = z.object({ id: z.string().trim().min(1).max(191) });
export const createAdminSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(320),
  role: adminRoleSchema,
});
export const updateAdminSchema = targetIdSchema.extend({
  role: adminRoleSchema,
  status: adminStatusSchema,
});
export const adminUpdateFieldsSchema = z.object({
  role: adminRoleSchema,
  status: adminStatusSchema,
});
export const mobileStatusSchema = targetIdSchema.extend({ status: adminStatusSchema });
export const categorySchema = z.object({
  name: z.string().trim().min(1, "Enter a category name.").max(80),
  type: z.enum(["income", "expense"]),
  icon: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/i),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
export const updateCategorySchema = targetIdSchema.extend(categorySchema.shape);

export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type UpdateAdminInput = z.infer<typeof updateAdminSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
