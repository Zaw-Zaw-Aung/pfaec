import { z } from "zod";

export const adminEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
});

export const adminOtpSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your email."),
});

export type AdminEmailInput = z.infer<typeof adminEmailSchema>;
export type AdminOtpInput = z.infer<typeof adminOtpSchema>;
