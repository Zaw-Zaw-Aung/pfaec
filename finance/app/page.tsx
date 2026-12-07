import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/rbac";
import LoginForm from "./login-form";

export default function Home() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-white" />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  if (await getCurrentAdmin()) redirect("/dashboard");

  return (
    <main className="flex min-h-screen flex-1 bg-white">
      <section className="relative hidden w-[48%] flex-col justify-between overflow-hidden bg-[#101b36] px-12 py-10 text-white lg:flex xl:px-16">
        <div className="absolute -right-36 -top-32 h-[440px] w-[440px] rounded-full border border-white/[0.07]" />
        <div className="absolute -right-20 -top-16 h-[310px] w-[310px] rounded-full border border-white/[0.08]" />
        <div className="absolute -bottom-48 -left-28 h-[520px] w-[520px] rounded-full bg-blue-600/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <BrandMark />
          <span className="text-lg font-semibold tracking-tight">Finance</span>
          <span className="ml-1 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200">
            Admin
          </span>
        </div>

        <div className="relative my-12 max-w-xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-300/15 bg-blue-300/[0.08] px-3 py-1.5 text-xs font-medium text-blue-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Private workspace
          </div>
          <h2 className="text-4xl font-semibold leading-[1.16] tracking-tight xl:text-[48px]">
            Clarity for every
            <br />
            <span className="text-blue-300">financial decision.</span>
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-7 text-slate-300/75">
            A secure command center for managing users, monitoring activity, and keeping your finance platform running smoothly.
          </p>

          <div className="mt-12 max-w-lg rounded-2xl border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/10 backdrop-blur">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-300/70">Workspace overview</p>
                <p className="mt-1 text-sm font-semibold">Built for confident oversight</p>
              </div>
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-blue-400/10 text-blue-200">
                <ShieldIcon />
              </div>
            </div>
            <OverviewGraphic />
            <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs">
              <span className="text-slate-300/60">Private by design</span>
              <span className="flex items-center gap-1.5 font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Secure access
              </span>
            </div>
          </div>
        </div>

        <div className="relative flex items-center justify-between text-xs text-slate-400/70">
          <span>Finance administration</span>
          <span>Protected with email verification</span>
        </div>
      </section>

      <section className="flex min-h-screen flex-1 items-center justify-center px-6 py-10 sm:px-10 lg:px-12 xl:px-20">
        <LoginForm />
      </section>
    </main>
  );
}

function BrandMark() {
  return (
    <div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-900/20">
      <svg aria-hidden="true" fill="none" height="22" viewBox="0 0 24 24" width="22">
        <path d="M4 17.5 9.2 12l3.6 3.2L20 7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        <path d="M15.5 7H20v4.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      </svg>
    </div>
  );
}

function ShieldIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="19" viewBox="0 0 20 20" width="19">
      <path d="M10 2.5 16 5v4.1c0 3.7-2.5 6.7-6 8.4-3.5-1.7-6-4.7-6-8.4V5l6-2.5Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
      <path d="m7.5 9.7 1.7 1.7 3.5-3.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
    </svg>
  );
}

function OverviewGraphic() {
  return (
    <svg aria-label="Illustration of steady financial growth" className="h-auto w-full" fill="none" role="img" viewBox="0 0 480 156">
      <defs>
        <linearGradient id="chart-fill" x1="240" x2="240" y1="24" y2="140" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" stopOpacity=".3" />
          <stop offset="1" stopColor="#60A5FA" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 128H480M0 88H480M0 48H480" stroke="white" strokeOpacity=".08" />
      <path d="m0 118 48-14 40 7 44-27 43 12 49-46 43 12 42-25 43 8 42-28 46-5v118H0V118Z" fill="url(#chart-fill)" />
      <path d="m0 118 48-14 40 7 44-27 43 12 49-46 43 12 42-25 43 8 42-28 46-5" stroke="#93C5FD" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
      <circle cx="266" cy="62" r="5" fill="#BFDBFE" stroke="#1E3A8A" strokeWidth="3" />
      <circle cx="440" cy="20" r="5" fill="#BFDBFE" stroke="#1E3A8A" strokeWidth="3" />
      <rect x="14" y="12" width="76" height="21" rx="10.5" fill="#ffffff" fillOpacity=".08" />
      <circle cx="27" cy="22.5" r="3" fill="#34D399" />
      <path d="M36 22.5h39" stroke="white" strokeOpacity=".55" strokeLinecap="round" />
    </svg>
  );
}
