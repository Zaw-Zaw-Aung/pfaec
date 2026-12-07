"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import {
  adminEmailSchema,
  adminOtpSchema,
  type AdminEmailInput,
  type AdminOtpInput,
} from "@/lib/validation/auth";

type LoginStep = "email" | "otp";

function getErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "Something went wrong. Please try again.";
}

export default function LoginForm() {
  const router = useRouter();
  const otpInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<LoginStep>("email");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const {
    register: registerEmail,
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors },
  } = useForm<AdminEmailInput>({
    resolver: zodResolver(adminEmailSchema),
    defaultValues: { email: "" },
  });
  const {
    register: registerOtp,
    handleSubmit: handleOtpSubmit,
    setValue: setOtpValue,
    formState: { errors: otpErrors },
    reset: resetOtp,
  } = useForm<AdminOtpInput>({
    resolver: zodResolver(adminOtpSchema),
    defaultValues: { otp: "" },
  });
  const otpRegistration = registerOtp("otp");

  useEffect(() => {
    if (resendSeconds === 0) return;
    const timer = window.setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  useEffect(() => {
    if (step !== "otp") return;
    const timer = window.setTimeout(() => otpInput.current?.focus(), 100);
    return () => window.clearTimeout(timer);
  }, [step]);

  async function sendCode(values: AdminEmailInput) {
    setError("");
    setBusy(true);
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({
        email: values.email,
        type: "sign-in",
      });

      if (result.error) {
        setError("We couldn’t send a sign-in code. Check the email and try again.");
        return;
      }

      setEmail(values.email);
      setStep("otp");
      resetOtp();
      setResendSeconds(30);
    } catch (sendError) {
      setError(getErrorMessage(sendError));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(values: AdminOtpInput) {
    setError("");
    setBusy(true);
    try {
      const result = await authClient.signIn.emailOtp({ email, otp: values.otp });
      if (result.error) {
        setError("That code is invalid or expired. Request a new code and try again.");
        return;
      }

      const session = await authClient.getSession();
      if (session.error || !session.data?.user) {
        setError("Your code was accepted, but no active session was created. Please try signing in again.");
        return;
      }

      router.replace("/dashboard");
    } catch (verificationError) {
      setError(getErrorMessage(verificationError));
    } finally {
      setBusy(false);
    }
  }

  function changeEmail() {
    setError("");
    resetOtp();
    setStep("email");
  }

  return (
    <div className="w-full max-w-[440px]">
      <div className="mb-9 flex items-center gap-3 lg:hidden">
        <BrandMark />
        <span className="text-lg font-semibold tracking-tight text-slate-950">Finance</span>
      </div>

      <div className="mb-9">
        <div className="mb-5 flex items-center gap-2">
          <span className={`h-1.5 flex-1 rounded-full ${step === "email" ? "bg-blue-600" : "bg-blue-600"}`} />
          <span className={`h-1.5 flex-1 rounded-full ${step === "otp" ? "bg-blue-600" : "bg-slate-200"}`} />
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
          Admin portal <span className="mx-1.5 text-slate-300">/</span> Step {step === "email" ? "1" : "2"} of 2
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-[34px]">
          {step === "email" ? "Welcome back" : "Check your email"}
        </h1>
        <p className="mt-2 max-w-sm text-[15px] leading-6 text-slate-500">
          {step === "email"
            ? "Enter your admin email and we’ll send you a secure one-time code."
            : "We sent a 6-digit sign-in code to your inbox. It expires in 5 minutes."}
        </p>
      </div>

      {step === "email" ? (
        <form noValidate onSubmit={handleEmailSubmit(sendCode)} className="space-y-5">
          <div>
            <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              {...registerEmail("email")}
              autoComplete="email"
              autoFocus
              className="h-[54px] w-full rounded-xl border border-slate-200 bg-white px-4 text-[15px] text-slate-950 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              id="admin-email"
              name="email"
              placeholder="admin@company.com"
              type="email"
            />
            {emailErrors.email ? (
              <p className="mt-2 text-sm text-rose-700" role="alert">
                {emailErrors.email.message}
              </p>
            ) : null}
          </div>
          {error ? <InlineError message={error} /> : null}
          <button
            className="flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white shadow-sm shadow-blue-900/15 transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={busy}
            type="submit"
          >
            {busy ? <Spinner /> : null}
            {busy ? "Sending secure code…" : "Continue with email"}
            {!busy ? <ArrowRightIcon /> : null}
          </button>
        </form>
      ) : step === "otp" ? (
        <form noValidate onSubmit={handleOtpSubmit(verifyCode)} className="space-y-5">
          <div>
            <label htmlFor="admin-otp" className="mb-2 block text-sm font-medium text-slate-700">
              Verification code
            </label>
            <input
              {...otpRegistration}
              ref={(element) => {
                otpRegistration.ref(element);
                otpInput.current = element;
              }}
              autoComplete="one-time-code"
              className="h-[60px] w-full rounded-xl border border-slate-200 bg-white px-4 text-center font-mono text-2xl font-semibold tracking-[0.45em] text-slate-950 outline-none transition placeholder:text-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              id="admin-otp"
              inputMode="numeric"
              maxLength={6}
              onChange={(event) => {
                const value = event.currentTarget.value.replace(/\D/g, "").slice(0, 6);
                event.currentTarget.value = value;
                setOtpValue("otp", value, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
              }}
              placeholder="••••••"
            />
            {otpErrors.otp ? (
              <p className="mt-2 text-sm text-rose-700" role="alert">
                {otpErrors.otp.message}
              </p>
            ) : null}
            <p className="mt-2 text-sm text-slate-500">
              Sent to <span className="font-medium text-slate-700">{email}</span>
            </p>
          </div>
          {error ? <InlineError message={error} /> : null}
          <button
            className="flex h-[54px] w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white shadow-sm shadow-blue-900/15 transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={busy}
            type="submit"
          >
            {busy ? <Spinner /> : null}
            {busy ? "Verifying code…" : "Verify and sign in"}
            {!busy ? <ArrowRightIcon /> : null}
          </button>
          <div className="flex items-center justify-between gap-3 text-sm">
            <button
              className="font-medium text-slate-500 transition hover:text-slate-800"
              onClick={changeEmail}
              type="button"
            >
              Use a different email
            </button>
            <button
              className="font-semibold text-blue-700 transition hover:text-blue-900 disabled:cursor-not-allowed disabled:text-slate-400"
              disabled={busy || resendSeconds > 0}
              onClick={() => void handleEmailSubmit(sendCode)()}
              type="button"
            >
              {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend code"}
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-9 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <ShieldIcon />
        <p className="text-xs leading-5 text-slate-500">
          Protected admin access. Codes are single-use, expire after 5 minutes, and are never shared with anyone.
        </p>
      </div>

      <p className="mt-8 text-center text-xs text-slate-400">
        Finance · Secure administration.
      </p>
    </div>
  );
}

function InlineError({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800" role="alert">
      <span className="mt-0.5 font-bold" aria-hidden="true">!</span>
      <p>{message}</p>
    </div>
  );
}

function BrandMark() {
  return (
    <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-700 text-white shadow-lg shadow-blue-900/15">
      <svg aria-hidden="true" fill="none" height="22" viewBox="0 0 24 24" width="22">
        <path d="M4 17.5 9.2 12l3.6 3.2L20 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        <path d="M15.5 7H20v4.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    </div>
  );
}

function ArrowRightIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="17" viewBox="0 0 20 20" width="17">
      <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg aria-hidden="true" className="mt-0.5 shrink-0 text-blue-700" fill="none" height="18" viewBox="0 0 20 20" width="18">
      <path d="M10 2.5 16 5v4.1c0 3.7-2.5 6.7-6 8.4-3.5-1.7-6-4.7-6-8.4V5l6-2.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
      <path d="m7.5 9.7 1.7 1.7 3.5-3.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function Spinner() {
  return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />;
}
