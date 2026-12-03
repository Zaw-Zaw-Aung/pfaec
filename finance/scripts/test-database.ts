import "dotenv/config";
import prisma from "../lib/prisma";

async function testDatabase() {
  console.log("Testing Prisma PostgreSQL schema connection...\n");
  try {
    const [users, sessions, accounts, verifications, wallets, categories, transactions, budgets, auditLogs] =
      await Promise.all([
        prisma.user.count(),
        prisma.session.count(),
        prisma.account.count(),
        prisma.verification.count(),
        prisma.wallet.count(),
        prisma.category.count(),
        prisma.transaction.count(),
        prisma.budget.count(),
        prisma.adminAuditLog.count(),
      ]);

    console.log("Connected; all schema tables are queryable.");
    console.log({
      users,
      sessions,
      accounts,
      verifications,
      wallets,
      categories,
      transactions,
      budgets,
      auditLogs,
    });
  } catch (error) {
    console.error("Database schema check failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

testDatabase();

