This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Database setup

The finance schema uses PostgreSQL and Prisma 7. Copy `.env.example` to `.env`, then set `DATABASE_URL` and the credentials for Better Auth, Google OAuth, and Resend. Keep real credentials out of source control.

Apply migrations to a local development database and generate the Prisma Client:

```bash
pnpm db:migrate
pnpm db:generate
pnpm db:seed
```

For deployment, apply committed migrations with `pnpm db:deploy`. The seed script is safe to rerun: it ensures the configured initial admin account and creates the shared default income and expense categories. It does not create demo users or financial records.

The schema includes Better Auth-compatible `User`, `Session`, `Account`, and `Verification` models, user role/status, wallets, categories, transactions, budgets, and admin audit logs. Better Auth is configured for the admin email-OTP flow; Google OAuth remains a placeholder and is not enabled.

## Admin sign-in

The root page provides an admin-only email OTP sign-in. Configure `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` in `.env` before sending codes. Only existing users with `role = admin` and `status = active` can request or verify a code; self-service sign-up and password sign-in are disabled. OTPs expire after five minutes and are stored hashed.

The seed creates or promotes `mgzawaung13@gmail.com` as the initial active admin account. Email verification remains incomplete until the account owner signs in with a valid email OTP.

## Admin dashboard and roles

Apply the committed role migration with `pnpm db:deploy`, then use `pnpm db:seed` to ensure the seeded account is a `super_admin`. Dashboard roles are `super_admin`, `manager`, `editor`, and `staff`; mobile accounts use `user`. Super admins manage delegated dashboard accounts, managers can view analytics, editors manage shared default categories, and every dashboard role except staff can temporarily suspend or reactivate mobile accounts. Staff have read-only overview access. Mutations validate input and re-check the active role on the server; administrative changes are written to the audit log.

## Form validation

Client forms use React Hook Form with Zod schemas from `lib/validation`. Any future Server Action that accepts `FormData` must parse and validate every submitted field with Zod on the server before performing work. The current login flow calls Better Auth directly and does not use Server Actions.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
