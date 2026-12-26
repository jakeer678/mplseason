"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LanguageToggle, useLanguage } from "@/components/language";

const ROLES = ["Batsman", "Bowler", "All-Rounder", "Wicket Keeper"];

const copy = {
  en: {
    back: "MALLA B Premier League",
    title: "Player registration",
    subtitle: "Season 2 · It takes about a minute.",
    fullName: "Full name",
    mobile: "Mobile number",
    role: "Player role",
    village: "Village / location",
    optional: "Optional",
    photo: "Player photo",
    photoHint: "JPG, PNG or WEBP, up to 3 MB. It is compressed to 200 KB or less.",
    choosePhoto: "Tap to upload a photo",
    changePhoto: "Change photo",
    photoType: "Photo must be JPG, PNG or WEBP.",
    photoSize: "Photo must be 3 MB or smaller.",
    photoRequired: "Upload your photo.",
    mobileInvalid: "Enter a valid 10-digit mobile number.",
    photoPreview: "Photo preview",
    submitting: "Submitting…",
    submit: "Submit registration",
    submitted: "Registration submitted",
    success:
      "Congratulations! Your registration for MALLA B Premier League – Season 2 has been submitted successfully. The committee will verify your details.",
    registrationId: "Your Registration ID",
    registeredOn: "Registered on",
    saveId: "Save this ID.",
    copyId: "Copy ID",
    copied: "Copied",
    backHome: "Back to home",
    network: "Network error. Check your connection and try again.",
    failed: "Registration failed.",
    roles: ["Batsman", "Bowler", "All-Rounder", "Wicket Keeper"],
    namePh: "e.g. Ravi Kumar",
    mobilePh: "10-digit number",
    villagePh: "e.g. Malla B",
  },
  kn: {
    back: "ಮಲ್ಲಾ ಬಿ ಕ್ರಿಕೆಟ್ ಲೀಗ್",
    title: "ಆಟಗಾರರ ನೋಂದಣಿ",
    subtitle: "ಸೀಸನ್ 2 · ಒಂದು ನಿಮಿಷ ಸಾಕು.",
    fullName: "ಪೂರ್ಣ ಹೆಸರು",
    mobile: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
    role: "ಆಟದ ಪಾತ್ರ",
    village: "ಗ್ರಾಮ / ಸ್ಥಳ",
    optional: "ಐಚ್ಛಿಕ",
    photo: "ಆಟಗಾರರ ಫೋಟೋ",
    photoHint: "JPG, PNG ಅಥವಾ WEBP, ಗರಿಷ್ಠ 3 MB. 200 KB ಅಥವಾ ಕಡಿಮೆಗೆ ಸಂಕುಚಿತಗೊಳ್ಳುತ್ತದೆ.",
    choosePhoto: "ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಒತ್ತಿ",
    changePhoto: "ಫೋಟೋ ಬದಲಿಸಿ",
    photoType: "ಫೋಟೋ JPG, PNG ಅಥವಾ WEBP ಆಗಿರಬೇಕು.",
    photoSize: "ಫೋಟೋ 3 MB ಅಥವಾ ಕಡಿಮೆ ಇರಬೇಕು.",
    photoRequired: "ನಿಮ್ಮ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
    mobileInvalid: "ಮಾನ್ಯವಾದ 10 ಅಂಕಿಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.",
    photoPreview: "ಫೋಟೋ ಪೂರ್ವವೀಕ್ಷಣೆ",
    submitting: "ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ…",
    submit: "ನೋಂದಣಿ ಸಲ್ಲಿಸಿ",
    submitted: "ನೋಂದಣಿ ಸಲ್ಲಿಸಲಾಗಿದೆ",
    success:
      "ಮಲ್ಲಾ ಬಿ ಕ್ರಿಕೆಟ್ ಲೀಗ್ – ಸೀಸನ್ 2ಕ್ಕೆ ನಿಮ್ಮ ನೋಂದಣಿ ಯಶಸ್ವಿಯಾಗಿ ಸಲ್ಲಿಸಲಾಗಿದೆ. ಸಮಿತಿಯು ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತದೆ.",
    registrationId: "ನಿಮ್ಮ ನೋಂದಣಿ ಸಂಖ್ಯೆ",
    registeredOn: "ನೋಂದಣಿ ದಿನಾಂಕ",
    saveId: "ಈ ಸಂಖ್ಯೆಯನ್ನು ಉಳಿಸಿಕೊಳ್ಳಿ.",
    copyId: "ಸಂಖ್ಯೆ ನಕಲಿಸಿ",
    copied: "ನಕಲಿಸಲಾಗಿದೆ",
    backHome: "ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ",
    network: "ನೆಟ್‌ವರ್ಕ್ ಸಮಸ್ಯೆ. ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    failed: "ನೋಂದಣಿ ವಿಫಲವಾಗಿದೆ.",
    roles: ["ಬ್ಯಾಟ್ಸ್‌ಮನ್", "ಬೌಲರ್", "ಆಲ್‌ರೌಂಡರ್", "ವಿಕೆಟ್ ಕೀಪರ್"],
    namePh: "ಉದಾ: ರವಿ ಕುಮಾರ್",
    mobilePh: "10 ಅಂಕಿಗಳ ಸಂಖ್ಯೆ",
    villagePh: "ಉದಾ: ಮಲ್ಲಾ ಬಿ",
  },
};

const kannadaErrors: Record<string, string> = {
  "Enter the player's full name.": "ಆಟಗಾರರ ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.",
  "Enter a valid 10-digit Indian mobile number.": "ಮಾನ್ಯವಾದ 10 ಅಂಕಿಗಳ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.",
  "Select a player role.": "ಆಟದ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
  "Registration is closed.": "ನೋಂದಣಿ ಮುಚ್ಚಲಾಗಿದೆ.",
  "Upload a JPG, PNG or WEBP photo.": "JPG, PNG ಅಥವಾ WEBP ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
  "Photo must be 3 MB or smaller.": "ಫೋಟೋ 3 MB ಅಥವಾ ಕಡಿಮೆ ಇರಬೇಕು.",
  "That file is not a valid image.": "ಈ ಫೈಲ್ ಮಾನ್ಯವಾದ ಚಿತ್ರವಲ್ಲ.",
  "That file is not a valid image or exceeds the image dimensions limit.":
    "ಈ ಚಿತ್ರ ಮಾನ್ಯವಾಗಿಲ್ಲ ಅಥವಾ ಅನುಮತಿಸಿದ ಗಾತ್ರಕ್ಕಿಂತ ದೊಡ್ಡದಾಗಿದೆ.",
  "Could not compress this photo to the maximum stored size of 200 KB. Try a simpler or smaller image.":
    "ಫೋಟೋವನ್ನು 200 KB ಒಳಗೆ ಸಂಕುಚಿತಗೊಳಿಸಲಾಗಲಿಲ್ಲ. ಸರಳವಾದ ಅಥವಾ ಚಿಕ್ಕದಾದ ಚಿತ್ರವನ್ನು ಪ್ರಯತ್ನಿಸಿ.",
  "This mobile number is already registered.": "ಈ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಈಗಾಗಲೇ ನೋಂದಾಯಿಸಲಾಗಿದೆ.",
  "Something went wrong. Please try again.": "ಸಮಸ್ಯೆ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
};

/* ---------- icons ---------- */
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
const IconUser = () => (
  <svg {...ic}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
  </svg>
);
const IconPhone = () => (
  <svg {...ic}>
    <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
    <path d="M11 18.5h2" />
  </svg>
);
const IconPin = () => (
  <svg {...ic}>
    <path d="M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
const IconCamera = () => (
  <svg {...ic} width={28} height={28}>
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" />
    <circle cx="12" cy="13.5" r="3.5" />
  </svg>
);
const IconCheck = () => (
  <svg {...ic} width={36} height={36} strokeWidth={2.2}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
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
const labelCls = "mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold text-slate-200";
const creditStripCss = `
@keyframes ac-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
@keyframes ac-shine { from { background-position: 0% 50% } to { background-position: 200% 50% } }
.ac-track { animation: ac-marquee 28s linear infinite; will-change: transform }
.ac-strip:hover .ac-track, .ac-strip:focus-within .ac-track { animation-play-state: paused }
.ac-name {
  background: linear-gradient(90deg, #facc15, #fff7d1, #facc15, #fff7d1, #facc15);
  background-size: 200% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: ac-shine 4s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .ac-track, .ac-name { animation: none !important }
  .ac-name { color: #facc15; background: none }
}
`;

function Credit() {
  return (
    <span className="flex shrink-0 items-center gap-3 px-5 text-[10px] sm:text-sm">
      <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0 text-gold-400" aria-hidden>
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path d="M3 4c3 2 3 6 0 8M13 4c-3 2-3 6 0 8" stroke="#0b1220" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </svg>
      <span className="text-slate-300">Developed by</span>
      <span className="ac-name font-display font-bold tracking-wide">Jakeer Sasanoor</span>
    </span>
  );
}

export default function Register() {
  const { language } = useLanguage();
  const t = copy[language];
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [noticeExpanded, setNoticeExpanded] = useState(false);
  const [done, setDone] = useState<{ registrationId: string; createdAt: string } | null>(null);

  // free the object URL when it changes or the page unmounts
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function pick(f?: File) {
    setErr("");
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      setFile(null);
      setPreview("");
      return setErr(t.photoType);
    }
    if (f.size > 3 * 1024 * 1024) {
      setFile(null);
      setPreview("");
      return setErr(t.photoSize);
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const fd = new FormData(e.currentTarget);
    if (!file) return setErr(t.photoRequired);
    if (!/^[6-9]\d{9}$/.test(String(fd.get("mobileNumber")))) return setErr(t.mobileInvalid);
    fd.set("photo", file);
    setBusy(true);
    try {
      const r = await fetch("/api/register", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) setErr(language === "kn" ? kannadaErrors[j.error] || j.error || t.failed : j.error || t.failed);
      else {
        setDone(j);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setErr(t.network);
    }
    setBusy(false);
  }

  async function copyId() {
    if (!done) return;
    try {
      await navigator.clipboard.writeText(done.registrationId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: the ID is still visible on screen */
    }
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_50%_-10%,#1d4380_0%,#0a1a33_50%,#050d1c_100%)] px-4 pb-12 pt-5 sm:px-6 sm:py-10">
      <style>{creditStripCss}</style>
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_10%_0%,rgba(240,196,85,.16),transparent_40%),radial-gradient(ellipse_at_95%_100%,rgba(31,157,85,.14),transparent_45%)]" />

      <div
        className="ac-strip -mx-4 -mt-5 mb-5 relative h-6 overflow-hidden border-b border-gold-400/20 bg-gradient-to-r from-gold-400/10 via-gold-400/5 to-gold-400/10 sm:-mx-6 sm:-mt-10 sm:mb-8"
        aria-label="Developed by Jakeer Sasanoor"
      >
        <div className="ac-track absolute inset-y-0 left-0 flex w-max items-center" aria-hidden>
          {Array.from({ length: 10}).map((_, i) => (
            <Credit key={i} />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-navy-950 to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-navy-950 to-transparent" />
      </div>

      <div className="mx-auto w-full max-w-lg">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-medium text-slate-300 transition hover:text-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
          >
            <IconArrowLeft />
            <span className="truncate">{t.back}</span>
          </Link>
          <LanguageToggle />
        </div>

        {done ? (
          /* ================= SUCCESS ================= */
          <div className="mt-6 overflow-hidden rounded-3xl border border-pitch-500/60 bg-navy-900/90 text-center shadow-2xl shadow-black/40 backdrop-blur">
            <div className="bg-gradient-to-b from-pitch-500/20 to-transparent px-6 pb-2 pt-8 sm:px-8">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-pitch-500 text-white shadow-lg shadow-pitch-500/30">
                <IconCheck />
              </span>
              <h1 className="mt-5 text-balance font-display text-2xl font-bold text-gold-400 sm:text-3xl">
                {t.submitted}
              </h1>
              <p className="mt-3 leading-relaxed text-slate-200">{t.success}</p>
            </div>

            <div className="mx-4 my-6 rounded-2xl border border-dashed border-gold-500/50 bg-navy-950/70 px-4 py-5 sm:mx-8">
              <p className="text-sm text-slate-400">{t.registrationId}</p>
              <p className="mt-1 break-all font-display text-3xl font-bold tracking-wider text-white sm:text-4xl">
                {done.registrationId}
              </p>
              <button
                type="button"
                onClick={copyId}
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/10 px-5 text-sm font-semibold text-gold-300 transition hover:bg-gold-500 hover:text-navy-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
              >
                {copied ? t.copied : t.copyId}
              </button>
            </div>

            <p className="px-6 text-sm text-slate-400 sm:px-8">
              {t.registeredOn}{" "}
              {new Date(done.createdAt).toLocaleString(language === "kn" ? "kn-IN" : "en-IN")}.{" "}
              <b className="text-slate-200">{t.saveId}</b>
            </p>

            <div className="px-6 pb-8 pt-6 sm:px-8">
              <Link href="/" className="btn-gold w-full justify-center">
                {t.backHome}
              </Link>
            </div>
          </div>
        ) : (
          /* ================= FORM ================= */
          <form
            onSubmit={submit}
            className="mt-6 space-y-6 rounded-3xl border border-navy-700 bg-navy-900/90 p-5 shadow-2xl shadow-black/40 backdrop-blur sm:p-8"
          >
            <div>
              <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">{t.title}</h1>
              <p className="mt-2 text-sm text-slate-400">{t.subtitle}</p>
            </div>

            {/* Name */}
            <label className="block">
              <span className={labelCls}>{t.fullName}</span>
              <span className={fieldWrap}>
                <span className="text-gold-400">
                  <IconUser />
                </span>
                <input
                  name="fullName"
                  required
                  maxLength={80}
                  autoComplete="name"
                  className={fieldInput}
                  placeholder={t.namePh}
                />
              </span>
            </label>

            {/* Mobile */}
            <label className="block">
              <span className={labelCls}>{t.mobile}</span>
              <span className={fieldWrap}>
                <span className="text-gold-400">
                  <IconPhone />
                </span>
                <span className="shrink-0 border-r border-navy-700 pr-3 text-base text-slate-300">+91</span>
                <input
                  name="mobileNumber"
                  required
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  onInput={(e) => {
                    e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "");
                  }}
                  className={fieldInput}
                  placeholder={t.mobilePh}
                />
              </span>
            </label>

            {/* Role: tappable chips (radio group, still submitted as "role") */}
            <fieldset>
              <legend className={labelCls}>{t.role}</legend>
              <div className="grid grid-cols-2 gap-3">
                {ROLES.map((r, i) => (
                  <label key={r} className="block cursor-pointer">
                    <input type="radio" name="role" value={r} required className="peer sr-only" />
                    <span className="flex min-h-12 items-center justify-center rounded-xl border border-navy-700 bg-navy-950/60 px-3 py-3 text-center text-sm font-semibold text-slate-200 transition peer-checked:border-gold-400 peer-checked:bg-gold-500/15 peer-checked:text-gold-300 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-400 hover:border-slate-500 sm:text-base">
                      {t.roles[i]}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* Village */}
            <label className="block">
              <span className={labelCls}>
                {t.village}
                <span className="text-xs font-normal text-slate-500">{t.optional}</span>
              </span>
              <span className={fieldWrap}>
                <span className="text-gold-400">
                  <IconPin />
                </span>
                <input name="village" maxLength={80} className={fieldInput} placeholder={t.villagePh} />
              </span>
            </label>

            {/* Photo */}
            <div>
              <span className={labelCls}>{t.photo}</span>
              <label className="group flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-navy-700 bg-navy-950/50 p-4 transition focus-within:border-gold-400 hover:border-gold-500/60">
                <span className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-navy-700 bg-navy-950 text-gold-400 sm:h-28 sm:w-28">
                  {preview ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={preview} alt={t.photoPreview} className="h-full w-full object-cover" />
                  ) : (
                    <IconCamera />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-white">{preview ? t.changePhoto : t.choosePhoto}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-400">{t.photoHint}</span>
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => pick(e.target.files?.[0])}
                  className="sr-only"
                />
              </label>
            </div>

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
              {busy ? t.submitting : t.submit}
            </button>

            <aside
              aria-label="Player auction notice"
              className="rounded-2xl border border-gold-500/30 bg-gold-500/[0.07] p-4 sm:p-5"
            >
              <p className="text-sm font-bold text-gold-300">Special notice · ವಿಶೇಷ ಸೂಚನೆ</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                Registration does not guarantee a team place; players are selected through the auction.
              </p>
              <p lang="kn" className="mt-1 text-sm leading-relaxed text-slate-200">
                ನೋಂದಣಿ ಮಾಡಿಕೊಂಡ ಮಾತ್ರಕ್ಕೆ ತಂಡದಲ್ಲಿ ಸ್ಥಾನ ಖಚಿತವಲ್ಲ; ಹರಾಜಿನ ಮೂಲಕವೇ ಆಟಗಾರರ ಆಯ್ಕೆ.
              </p>
              <div id="auction-registration-notice" hidden={!noticeExpanded}>
                <p className="mt-3 border-t border-gold-500/20 pt-3 text-sm leading-relaxed text-slate-200">
                  Registration only makes you eligible to participate in the player auction. A place on a team is confirmed only if a team owner buys you during the auction.
                </p>
                <p lang="kn" className="mt-3 text-sm leading-relaxed text-slate-200">
                  MPL ಸೀಸನ್–2ರಲ್ಲಿ ನೋಂದಣಿ ಮಾಡಿಕೊಂಡ ಮಾತ್ರಕ್ಕೆ ಯಾವುದೇ ತಂಡದಲ್ಲಿ ಸ್ಥಾನ ಖಚಿತವಾಗುವುದಿಲ್ಲ. ಹರಾಜಿನಲ್ಲಿ ತಂಡದ ಮಾಲೀಕರು ಆಟಗಾರರನ್ನು ಖರೀದಿಸಿದರೆ ಮಾತ್ರ ಆ ತಂಡದಲ್ಲಿ ಸ್ಥಾನ ದೊರೆಯುತ್ತದೆ. ನೋಂದಣಿ ಎಂದರೆ ಹರಾಜಿನಲ್ಲಿ ಭಾಗವಹಿಸಲು ಅರ್ಹತೆ ಮಾತ್ರ.
                </p>
                <p className="mt-3 text-[11px] font-semibold tracking-wide text-slate-400">
                  MALLA B PREMIER LEAGUE – SEASON 02 (2027)
                </p>
              </div>
              <button
                type="button"
                aria-expanded={noticeExpanded}
                aria-controls="auction-registration-notice"
                onClick={() => setNoticeExpanded((expanded) => !expanded)}
                className="mt-3 min-h-10 rounded-lg px-2 text-sm font-semibold text-gold-300 underline decoration-gold-500/50 underline-offset-4 hover:text-gold-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
              >
                {noticeExpanded ? "Show less · ಕಡಿಮೆ ಓದಿ" : "Show more · ಇನ್ನಷ್ಟು ಓದಿ"}
              </button>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}