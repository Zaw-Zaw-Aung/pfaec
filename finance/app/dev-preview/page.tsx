"use client";

import DashboardClient from "../dashboard/dashboard-client";

const now = "2026-06-12T00:00:00.000Z";

export default function DevPreviewPage() {
  return (
    <DashboardClient
      data={{
        admin: {
          id: "preview",
          name: "shadcn",
          email: "m@example.com",
          image: null,
          role: "super_admin",
        },
        counts: {
          mobileUsers: 1234,
          activeMobileUsers: 1200,
          suspendedMobileUsers: 34,
          categoryCount: 14,
        },
        admins: [
          {
            id: "a1",
            name: "Eddie Lake",
            email: "eddie@example.com",
            role: "manager",
            status: "active",
            createdAt: now,
          },
        ],
        mobileUsersList: [
          { id: "u1", name: "Cover page", email: "cover@example.com", status: "active", createdAt: "2026-04-03T00:00:00.000Z" },
          { id: "u2", name: "Table of contents", email: "toc@example.com", status: "active", createdAt: "2026-04-09T00:00:00.000Z" },
          { id: "u3", name: "Executive summary", email: "summary@example.com", status: "suspended", createdAt: "2026-04-15T00:00:00.000Z" },
        ],
        categories: [
          { id: "c1", name: "Food", type: "expense", icon: "fast-food-outline", color: "#F97316" },
          { id: "c2", name: "Salary", type: "income", icon: "briefcase-outline", color: "#16A34A" },
        ],
      }}
    />
  );
}
