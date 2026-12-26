"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const ic = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};
const IconMail = () => (
  <svg {...ic}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3.5 7l8.5 6 8.5-6" />
  </svg>
);
const IconLock = () => (
  <svg {...ic}>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
    <path d="M8 10.5V8a4 4 0 018 0v2.5" />
  </svg>
);
const IconEye = () => (
  <svg {...ic}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const IconEyeOff = () => (
  <svg {...ic}>
    <path d="M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6C3.7 8.3 2 12 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 004.2 4.2" />
  </svg>
);
const IconShield = () => (
  <svg {...ic} width={28} height={28}>
    <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
const IconArrowLeft = () => (
  <svg {...ic} width={16} height={16}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

const fieldWrap =
  "flex items-center gap-3 rounded-xl border border-navy-700 bg-navy-950/60 px-4 transition focus-within:border-gold-400 focus-within:ring-2 focus-within:ring-gold-400/30";
const fieldInput =
  "w-full min-w-0 bg-transparent py-3.5 text-base text-white placeholder:text-slate-500 focus:outline-none";
const labelCls = "mb-2 block text-sm font-semibold text-slate-200";

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const fd = new FormData(e.currentTarget);
    try {
      const r = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fd)),
      });
      if (r.ok) {
        router.push("/admin");
        return; // keep the button disabled while redirecting
      }
      const j = await r.json().catch(() => ({}));
      setErr(j.error || "Login failed.");
    } catch {
      setErr("Network error. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_-10%,#1d4380_0%,#0a1a33_50%,#050d1c_100%)] px-4 py-8 sm:px-6">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_10%_0%,rgba(240,196,85,.16),transparent_40%),radial-gradient(ellipse_at_95%_100%,rgba(31,157,85,.14),transparent_45%)]" />

      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-4 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-medium text-slate-300 transition hover:text-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
        >
          <IconArrowLeft />
          MALLA B Premier League
        </Link>

        <form
          onSubmit={submit}
          className="space-y-5 rounded-3xl border border-navy-700 bg-navy-900/90 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8"
        >
          <div>
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gold-500/10 text-gold-400 ring-1 ring-gold-500/30">
              <IconShield />
            </span>
            <h1 className="mt-5 font-display text-3xl font-bold text-white">Committee login</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Sign in to review and verify player registrations.
            </p>
          </div>

          <label className="block">
            <span className={labelCls}>Email</span>
            <span className={fieldWrap}>
              <span className="text-gold-400">
                <IconMail />
              </span>
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
                inputMode="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="committee@example.com"
                className={fieldInput}
              />
            </span>
          </label>

          <label className="block">
            <span className={labelCls}>Password</span>
            <span className={fieldWrap}>
              <span className="text-gold-400">
                <IconLock />
              </span>
              <input
                name="password"
                type={show ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                className={fieldInput}
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? "Hide password" : "Show password"}
                aria-pressed={show}
                className="-mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:text-gold-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400"
              >
                {show ? <IconEyeOff /> : <IconEye />}
              </button>
            </span>
          </label>

          {err && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm leading-relaxed text-red-200"
            >
              {err}
            </p>
          )}

          <button
            disabled={busy}
            className="btn-gold w-full justify-center text-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}