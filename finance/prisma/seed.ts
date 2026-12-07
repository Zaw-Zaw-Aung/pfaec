import "dotenv/config";
import prisma from "../lib/prisma";

const adminEmail = "mgzawaung13@gmail.com";
const adminId = "admin-mgzawaung13";

const defaultCategories = [
  { id: "seed-expense-food", name: "Food", type: "expense", icon: "fast-food-outline", color: "#F97316" },
  { id: "seed-expense-transport", name: "Transport", type: "expense", icon: "car-outline", color: "#3B82F6" },
  { id: "seed-expense-housing", name: "Housing", type: "expense", icon: "home-outline", color: "#8B5CF6" },
  { id: "seed-expense-shopping", name: "Shopping", type: "expense", icon: "cart-outline", color: "#EC4899" },
  { id: "seed-expense-health", name: "Health", type: "expense", icon: "heart-outline", color: "#EF4444" },
  { id: "seed-expense-education", name: "Education", type: "expense", icon: "school-outline", color: "#06B6D4" },
  { id: "seed-expense-entertainment", name: "Entertainment", type: "expense", icon: "game-controller-outline", color: "#A855F7" },
  { id: "seed-expense-bills", name: "Bills", type: "expense", icon: "receipt-outline", color: "#64748B" },
  { id: "seed-expense-other", name: "Other", type: "expense", icon: "ellipsis-horizontal-circle-outline", color: "#78716C" },
  { id: "seed-income-salary", name: "Salary", type: "income", icon: "briefcase-outline", color: "#16A34A" },
  { id: "seed-income-business", name: "Business", type: "income", icon: "storefront-outline", color: "#0D9488" },
  { id: "seed-income-investment", name: "Investment", type: "income", icon: "trending-up-outline", color: "#2563EB" },
  { id: "seed-income-gift", name: "Gift", type: "income", icon: "gift-outline", color: "#D946EF" },
  { id: "seed-income-other", name: "Other", type: "income", icon: "ellipsis-horizontal-circle-outline", color: "#78716C" },
] as const;

async function seed() {
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: "super_admin",
      status: "active",
    },
    create: {
      id: adminId,
      name: "Finance Admin",
      email: adminEmail,
      role: "super_admin",
      status: "active",
      emailVerified: false,
    },
    select: { email: true, role: true, status: true },
  });

  for (const category of defaultCategories) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {
        name: category.name,
        type: category.type,
        icon: category.icon,
        color: category.color,
        userId: null,
      },
      create: category,
    });
  }

  console.log(`Seeded admin ${admin.email} with role ${admin.role} and status ${admin.status}.`);
  console.log(`Seeded ${defaultCategories.length} global finance categories.`);
}

seed()
  .catch((error: unknown) => {
    console.error("Database seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
