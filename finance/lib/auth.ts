import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins";
import prisma from "@/lib/prisma";

async function requireActiveAdmin(email: unknown) {
  if (typeof email !== "string" || !email.trim()) {
    throw new APIError("FORBIDDEN", { message: "Unable to complete sign-in." });
  }

  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { role: true, status: true },
  });

  if (!user || user.role === "user" || user.status !== "active") {
    throw new APIError("FORBIDDEN", { message: "Unable to complete sign-in." });
  }
}

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        input: false,
        defaultValue: "user",
      },
      status: {
        type: "string",
        required: false,
        input: false,
        defaultValue: "active",
      },
    },
  },
  emailAndPassword: {
    enabled: false,
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 5 * 60,
      storeOTP: "hashed",
      disableSignUp: true,
      sendVerificationOTP: async ({ email, otp }) => {
        const apiKey = process.env.RESEND_API_KEY;
        const from = process.env.RESEND_FROM_EMAIL;
        if (!apiKey || !from) {
          throw new Error("Email OTP delivery is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.");
        }

        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [email],
            subject: "Your Finance admin sign-in code",
            text: `Your Finance admin sign-in code is ${otp}. It expires in 5 minutes. If you did not request this code, you can ignore this message.`,
            html: `<div style="background:#f4f7fb;padding:40px 16px;font-family:Arial,sans-serif"><div style="max-width:480px;margin:auto;background:#fff;border:1px solid #e5eaf1;border-radius:20px;padding:32px"><div style="color:#2563eb;font-size:13px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase">Finance Admin</div><h1 style="color:#111827;font-size:24px;margin:20px 0 8px">Your sign-in code</h1><p style="color:#4b5563;font-size:15px;line-height:1.6">Enter this one-time code to securely access your admin account.</p><div style="background:#eff6ff;border-radius:14px;color:#1d4ed8;font-size:34px;font-weight:700;letter-spacing:10px;margin:24px 0;padding:18px;text-align:center">${otp}</div><p style="color:#6b7280;font-size:13px;line-height:1.6">This code expires in 5 minutes. If you did not request it, you can ignore this email.</p></div></div>`,
          }),
          signal: AbortSignal.timeout(10_000),
        });

        if (!response.ok) {
          throw new Error(`Email delivery failed with status ${response.status}.`);
        }
      },
    }),
  ],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/email-otp/send-verification-otp" && ctx.body.type === "sign-in") {
        await requireActiveAdmin(ctx.body.email);
      }

      if (ctx.path === "/sign-in/email-otp") {
        await requireActiveAdmin(ctx.body.email);
      }
    }),
  },
});
