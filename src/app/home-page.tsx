"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { LanguageToggle, useLanguage } from "@/components/language";
import { isRegistrationClosed, registrationDeadline } from "@/lib/registration";
import kannadaPoster from "@/assets/Cinematic Kannada Cricket League Poster.png";
import englishArtwork from "@/assets/Malla B Cricket League Season 2.png";
import season1Champion from "@/assets/season1-gallery/champion.png";
import season1RunnerUp from "@/assets/season1-gallery/runnerup.png";
import memory1 from "@/assets/memories/m1.png";
import memory2 from "@/assets/memories/m2.png";
import memory3 from "@/assets/memories/m3.png";
import memory4 from "@/assets/memories/m4.png";
import memory5 from "@/assets/memories/m5.png";
import memory6 from "@/assets/memories/m6.png";
import memory7 from "@/assets/memories/m7.png";
import memory8 from "@/assets/memories/m8.png";

const seasonOneMemories = [memory1, memory2, memory3, memory4, memory5, memory6, memory7, memory8];
const SHOW_SEASON_ONE_MEMORIES = false;

const PHONE = "8197285843";

const content = {
  en: {
    brand: "MALLA B Premier League",
    brandShort: "MPL SEASON 2",
    season: "Season 2",
    open: "Player registration is open",
    closed: "Registration is closed",
    headline: "Your village. Your team. Your moment.",
    intro: "Step onto the pitch and represent your village in MALLA B Premier League Season 2.",
    register: "Register as a player",
    approvedPlayers: "View approved players",
    liveAuction: "Live auction",
    auctionDate: "Auction date",
    close: "Registration closes",
    highlightsTitle: "A league built for local talent",
    highlights: [
      ["A real stage for local talent", "Players from every village get a chance to join a squad and compete."],
      ["Committee-verified entries", "The committee reviews every registration before confirming a player."],
      ["Every role matters", "Batsmen, bowlers, all-rounders and wicket keepers are welcome."],
    ],
    stepsTitle: "Your path to the pitch",
    steps: [
      "Enter your name, mobile number and playing role.",
      "Upload a clear photo so the committee can identify you.",
      "Submit the form and save your Registration ID.",
      "The committee verifies your entry and confirms your place.",
    ],
    contactTitle: "Need help?",
    contact: "For registration questions, contact the tournament committee.",
    call: "Call the committee",
    footer: "Organised by the MALLA B Tournament Committee.",
    login: "Committee login",
    galleryTag: "Malla B · Season 1",
    galleryTitle: "Season 1 champions",
    galleryText: "Celebrate the teams who made the first season unforgettable.",
    galleryChampion: "Season 1 Champions",
    galleryRunnerUp: "Season 1 Runner-up",
    memoriesTitle: "Season 1 memories",
    memoriesText: "A look back at the people, moments and celebrations that brought our first season to life.",
    memoryCaptions: [
      "Trophy celebration",
      "Prize distribution",
      "Match moments",
      "Team gathering",
      "Behind the scenes",
      "Together as a team",
      "Season 1 champions",
      "A season to remember",
    ],
    imageAlt: "MALLA B Premier League Season 2 artwork",
    championAlt: "Season 1 champion team",
    runnerUpAlt: "Season 1 runner-up team",
  },
  kn: {
    brand: "ಮಲ್ಲಾ ಬಿ ಕ್ರಿಕೆಟ್ ಲೀಗ್",
    brandShort: "ಮಲ್ಲಾ ಬಿ ಕ್ರಿಕೆಟ್ ಲೀಗ್",
    season: "ಸೀಸನ್ 2",
    open: "ಆಟಗಾರರ ನೋಂದಣಿ ಪ್ರಾರಂಭವಾಗಿದೆ",
    closed: "ನೋಂದಣಿ ಮುಚ್ಚಲಾಗಿದೆ",
    headline: "ನಿಮ್ಮ ಗ್ರಾಮ. ನಿಮ್ಮ ತಂಡ. ನಿಮ್ಮ ಆಟ.",
    intro: "ಮಲ್ಲಾ ಬಿ ಕ್ರಿಕೆಟ್ ಲೀಗ್ ಸೀಸನ್ 2ರಲ್ಲಿ ನಿಮ್ಮ ಗ್ರಾಮದ ಪರವಾಗಿ ಮೈದಾನಕ್ಕಿಳಿಯಿರಿ.",
    register: "ಆಟಗಾರರಾಗಿ ನೋಂದಾಯಿಸಿ",
    approvedPlayers: "ಅನುಮೋದಿತ ಆಟಗಾರರನ್ನು ವೀಕ್ಷಿಸಿ",
    liveAuction: "ಲೈವ್ ಹರಾಜು",
    auctionDate: "ಹರಾಜು ದಿನಾಂಕ",
    close: "ನೋಂದಣಿ ಮುಕ್ತಾಯ ದಿನಾಂಕ",
    highlightsTitle: "ಸ್ಥಳೀಯ ಪ್ರತಿಭೆಗೆ ನಮ್ಮ ಲೀಗ್",
    highlights: [
      ["ಸ್ಥಳೀಯ ಪ್ರತಿಭೆಗೆ ವೇದಿಕೆ", "ಪ್ರತಿ ಗ್ರಾಮದ ಆಟಗಾರರಿಗೂ ತಂಡ ಸೇರಿ ಸ್ಪರ್ಧಿಸಲು ಅವಕಾಶ."],
      ["ಸಮಿತಿಯಿಂದ ಪರಿಶೀಲನೆ", "ಆಟಗಾರರ ಪ್ರವೇಶವನ್ನು ಖಚಿತಪಡಿಸುವ ಮೊದಲು ಸಮಿತಿ ಪರಿಶೀಲಿಸುತ್ತದೆ."],
      ["ಪ್ರತಿ ಪಾತ್ರವೂ ಮುಖ್ಯ", "ಬ್ಯಾಟ್ಸ್‌ಮನ್, ಬೌಲರ್, ಆಲ್‌ರೌಂಡರ್ ಮತ್ತು ವಿಕೆಟ್ ಕೀಪರ್‌ಗಳಿಗೆ ಸ್ವಾಗತ."],
    ],
    stepsTitle: "ನೋಂದಣಿ ಮಾಡುವ ವಿಧಾನ",
    steps: [
      "ನಿಮ್ಮ ಹೆಸರು, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ಆಟದ ಪಾತ್ರ ನಮೂದಿಸಿ.",
      "ಸಮಿತಿ ನಿಮ್ಮನ್ನು ಗುರುತಿಸಲು ಸ್ಪಷ್ಟವಾದ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
      "ಫಾರ್ಮ್ ಸಲ್ಲಿಸಿ ಮತ್ತು ನೋಂದಣಿ ಸಂಖ್ಯೆಯನ್ನು ಉಳಿಸಿಕೊಳ್ಳಿ.",
      "ಸಮಿತಿ ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಪ್ರವೇಶವನ್ನು ಖಚಿತಪಡಿಸುತ್ತದೆ.",
    ],
    contactTitle: "ಸಹಾಯ ಬೇಕೆ?",
    contact: "ನೋಂದಣಿ ಕುರಿತು ಪ್ರಶ್ನೆಗಳಿದ್ದರೆ ಟೂರ್ನಮೆಂಟ್ ಸಮಿತಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    call: "ಸಮಿತಿಗೆ ಕರೆ ಮಾಡಿ",
    footer: "ಮಲ್ಲಾ ಬಿ ಟೂರ್ನಮೆಂಟ್ ಸಮಿತಿಯಿಂದ ಆಯೋಜಿಸಲಾಗಿದೆ.",
    login: "ಸಮಿತಿ ಲಾಗಿನ್",
    galleryTag: "ಮಲ್ಲಾ ಬಿ · ಸೀಸನ್ 1",
    galleryTitle: "ಸೀಸನ್ 1ರ ಚಾಂಪಿಯನ್‌ಗಳು",
    galleryText: "ಮೊದಲ ಸೀಸನ್ ಅನ್ನು ಸ್ಮರಣೀಯವಾಗಿಸಿದ ತಂಡಗಳನ್ನು ಸಂಭ್ರಮಿಸೋಣ.",
    galleryChampion: "ಸೀಸನ್ 1ರ ವಿಜೇತರು",
    galleryRunnerUp: "ಸೀಸನ್ 1ರ ರನ್ನರ್-ಅಪ್",
    memoriesTitle: "ಸೀಸನ್ 1ರ ನೆನಪುಗಳು",
    memoriesText: "ನಮ್ಮ ಮೊದಲ ಸೀಸನ್‌ಗೆ ಜೀವ ತುಂಬಿದ ಜನರು, ಕ್ಷಣಗಳು ಮತ್ತು ಸಂಭ್ರಮಗಳ ಒಂದು ನೋಟ.",
    memoryCaptions: [
      "ಟ್ರೋಫಿ ಸಂಭ್ರಮ",
      "ಪ್ರಶಸ್ತಿ ಪ್ರದಾನ",
      "ಪಂದ್ಯದ ಕ್ಷಣಗಳು",
      "ತಂಡದ ಸಮಾಗಮ",
      "ಹಿಂಬದಿಯ ಸಿದ್ಧತೆ",
      "ತಂಡವಾಗಿ ಒಟ್ಟಿಗೆ",
      "ಸೀಸನ್ 1ರ ಚಾಂಪಿಯನ್‌ಗಳು",
      "ಸ್ಮರಣೀಯ ಸೀಸನ್",
    ],
    imageAlt: "ಮಲ್ಲಾ ಬಿ ಕ್ರಿಕೆಟ್ ಲೀಗ್ ಸೀಸನ್ 2 ಚಿತ್ರ",
    championAlt: "ಸೀಸನ್ 1ರ ವಿಜೇತ ತಂಡ",
    runnerUpAlt: "ಸೀಸನ್ 1ರ ರನ್ನರ್-ಅಪ್ ತಂಡ",
  },
};
const css = `
@keyframes ac-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
@keyframes ac-shine   { from { background-position: 0% 50% } to { background-position: 200% 50% } }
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
/* ---------- small inline icons (no extra dependency) ---------- */
const iconProps = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const IconStage = () => (
  <svg {...iconProps}>
    <path d="M3 21h18M5 21V10l7-6 7 6v11M9 21v-6h6v6" />
  </svg>
);
const IconShield = () => (
  <svg {...iconProps}>
    <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6l8-3z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
const IconUsers = () => (
  <svg {...iconProps}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
    <path d="M16 5.2a3.2 3.2 0 010 5.6M18 14.8c1.8.7 3 2.4 3 5.2" />
  </svg>
);
const IconPhone = () => (
  <svg {...iconProps}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
  </svg>
);
const IconCalendar = () => (
  <svg {...iconProps} width={18} height={18}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
);

const highlightIcons: ReactNode[] = [<IconStage key="s" />, <IconShield key="h" />, <IconUsers key="u" />];

export default function HomePage({ closingDate, initialRegistrationClosed }: { closingDate: string | null; initialRegistrationClosed: boolean }) {
  const { language } = useLanguage();
  const t = content[language];
  const [registrationClosed, setRegistrationClosed] = useState(initialRegistrationClosed);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      if (timer) clearTimeout(timer);
      const now = Date.now();
      const deadline = registrationDeadline(closingDate);
      setRegistrationClosed(isRegistrationClosed(closingDate, now));
      if (deadline !== null && deadline >= now) {
        timer = setTimeout(update, Math.min(deadline - now + 1, 2147483647));
      }
    };
    update();
    window.addEventListener("focus", update);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("focus", update);
    };
  }, [closingDate]);

  const registrationButton = (className: string, label = t.register) =>
    registrationClosed ? (
      <button type="button" disabled className={`inline-flex cursor-not-allowed items-center justify-center rounded-lg border border-slate-600 bg-slate-800 px-6 py-3 font-display tracking-wide text-slate-300 ${className}`}>
        {t.closed}
      </button>
    ) : (
      <Link href="/register" className={`btn-gold ${className}`}>
        {label}
      </Link>
    );
  const date = closingDate
    ? new Date(closingDate).toLocaleDateString(language === "kn" ? "kn-IN" : "en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;
  const heroArtwork = language === "kn" ? kannadaPoster : englishArtwork;

  const ui =
    language === "kn"
      ? { view: "ಫೋಟೋ ವೀಕ್ಷಿಸಿ", close: "ಮುಚ್ಚಿ", prev: "ಹಿಂದಿನ ಫೋಟೋ", next: "ಮುಂದಿನ ಫೋಟೋ" }
      : { view: "View photo", close: "Close", prev: "Previous photo", next: "Next photo" };

  const [lightbox, setLightbox] = useState<number | null>(null);
  const step = useCallback(
    (dir: 1 | -1) =>
      setLightbox((i) => (i === null ? i : (i + dir + seasonOneMemories.length) % seasonOneMemories.length)),
    []
  );

  // keyboard controls + lock page scroll while the lightbox is open
  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightbox, step]);

  const gallery = [
    { image: season1Champion, title: t.galleryChampion, alt: t.championAlt, badge: "★", gold: true },
    { image: season1RunnerUp, title: t.galleryRunnerUp, alt: t.runnerUpAlt, badge: "II", gold: false },
  ];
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

  return (
    <main className="overflow-x-clip pb-24 lg:pb-0">
      {/* ================= HEADER ================= */}
   
      <style>{css}</style>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        {/* Scrolling credit strip */}
        <div
          className="ac-strip relative h-6 pb-[10px] overflow-hidden border-b border-gold-400/20 bg-gradient-to-r from-gold-400/10 via-gold-400/5 to-gold-400/10"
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

        {/* Brand + actions */}
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <span className="min-w-0 truncate font-display text-base font-bold tracking-wide text-white sm:text-xl">
              <span className="sm:hidden">{t.brandShort}</span>
              <span className="hidden sm:inline">{t.brand}</span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <LanguageToggle />

            <Link
              href="/auction/live"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 text-xs font-semibold text-red-200 transition-all duration-200 hover:bg-red-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 active:scale-95 sm:text-sm"
            >
              <span className="relative flex h-2 w-2" aria-hidden>
                <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-70 motion-safe:animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400" />
              </span>
              {t.liveAuction}
            </Link>

            {/* Login: icon-only on phones so it stays reachable, full button from sm up */}
         
          </div>
        </div>
      </header>


      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_-10%,#2a5aa0_0%,#0a1a33_55%,#050d1c_100%)]">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_0%,rgba(240,196,85,.2),transparent_45%),radial-gradient(ellipse_at_90%_95%,rgba(31,157,85,.16),transparent_45%)]" />
        {/* subtle pitch stripes */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-24 bg-[repeating-linear-gradient(90deg,rgba(31,157,85,.10)_0_48px,transparent_48px_96px)] [mask-image:linear-gradient(to_top,black,transparent)]" />

        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:py-20">
          {/* Text first on mobile so the call to action is seen immediately */}
           <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="absolute -inset-3 -z-10 rounded-[2rem] bg-gradient-to-tr from-gold-500/30 via-transparent to-pitch-500/25 blur-2xl" />
            <div className="overflow-hidden rounded-2xl border border-white/15 bg-navy-900 shadow-2xl shadow-black/50 ring-1 ring-gold-500/20">
              <Image
                src={heroArtwork}
                alt={t.imageAlt}
                priority
                className="h-auto w-full object-cover"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
            </div>
          </div>
          <div className="text-center lg:text-left">
            <p className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold sm:text-sm ${registrationClosed ? "border-slate-500/40 bg-slate-500/10 text-slate-300" : "border-pitch-500/40 bg-pitch-500/10 text-green-300"}`}>
              {!registrationClosed && (
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pitch-500 opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-pitch-500" />
                </span>
              )}
              {registrationClosed ? t.closed : t.open}
            </p>

            <p className="mt-5 font-display text-lg font-bold text-gold-400 sm:text-xl">
              {t.brand} · {t.season}
            </p>

            <h1 className="mt-3 text-balance font-display text-4xl font-bold leading-[1.15] text-white sm:text-5xl xl:text-6xl">
              {t.headline}
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg lg:mx-0">
              {t.intro}
            </p>

            <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
              {registrationButton("w-full justify-center text-lg sm:w-auto")}
              <Link
                href="/players"
                className="inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/10 px-6 font-display text-lg text-gold-300 transition hover:border-gold-400 hover:bg-gold-500 hover:text-navy-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 sm:w-auto"
              >
                {t.approvedPlayers}
              </Link>
              <Link href="/auction/live" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-6 font-display text-lg text-red-200 transition hover:bg-red-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 sm:w-auto">
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-70 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400" />
                </span>
                {t.liveAuction}
              </Link>
              {/* {date && (
                <p className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-slate-200">
                  <span className="text-gold-400">
                    <IconCalendar />
                  </span>
                  {t.close}: <b className="text-gold-300">{date}</b>
                </p>
              )} */}
            </div>

            {/* <div className="mx-auto mt-6 flex w-fit items-center gap-3 rounded-2xl border border-gold-400/30 bg-gradient-to-r from-gold-400/15 via-gold-400/5 to-transparent px-4 py-3 text-left shadow-lg shadow-gold-950/20 ring-1 ring-white/5 lg:mx-0">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-400/15 text-gold-300 ring-1 ring-gold-400/25">
                <IconCalendar />
              </span>
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">{t.auctionDate}</span>
                <time dateTime="2026-12-26" className="mt-0.5 block font-display text-lg font-bold text-white sm:text-xl">
                  26 December 2026
                </time>
              </span>
            </div> */}
          </div>

         
        </div>
      </section>

      {/* ================= HIGHLIGHTS ================= */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="max-w-2xl text-balance font-display text-3xl font-bold text-white sm:text-4xl">
          {t.highlightsTitle}
        </h2>
        <div className="mt-8 grid gap-4 sm:gap-5 md:grid-cols-3">
          {t.highlights.map(([title, description], index) => (
            <article
              key={title}
              className="group rounded-2xl border border-navy-700 bg-gradient-to-b from-navy-900 to-navy-950 p-6 transition-colors hover:border-pitch-500 sm:p-7"
            >
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-500/10 text-gold-400 ring-1 ring-gold-500/30 transition-colors group-hover:bg-gold-500 group-hover:text-navy-950">
                {highlightIcons[index]}
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-white">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-300">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ================= STEPS ================= */}
      <section className="border-y border-navy-800 bg-navy-900 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">{t.stepsTitle}</h2>

          <ol className="relative mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {/* connecting line on desktop */}
            <span
              aria-hidden
              className="pointer-events-none absolute left-[12%] right-[12%] top-6 hidden h-px bg-gradient-to-r from-transparent via-gold-500/40 to-transparent lg:block"
            />
            {t.steps.map((step, index) => (
              <li
                key={step}
                className="relative rounded-2xl border border-navy-700 bg-navy-950/70 p-5 pt-6 sm:p-6"
              >
                <span className="relative z-10 grid h-12 w-12 place-items-center rounded-full bg-gold-400 font-display text-xl font-bold text-navy-950 shadow-lg shadow-gold-500/20">
                  {index + 1}
                </span>
                <p className="mt-4 leading-relaxed text-slate-200">{step}</p>
              </li>
            ))}
          </ol>

          {registrationButton("mt-10 w-full justify-center text-lg sm:w-auto")}
        </div>
      </section>

      {/* ================= SEASON 1 CHAMPIONS ================= */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <div
          id="season-1-gallery"
          className="rounded-3xl border border-gold-500/25 bg-gradient-to-br from-navy-900 via-navy-900 to-navy-950 p-5 sm:p-8 lg:p-10"
        >
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold text-gold-400">{t.galleryTag}</p>
            <h2 className="mt-2 text-balance font-display text-3xl font-bold text-white sm:text-4xl">
              {t.galleryTitle}
            </h2>
            <p className="mt-3 leading-relaxed text-slate-300">{t.galleryText}</p>
          </div>

          <div className="mt-8 grid gap-5 sm:gap-6 lg:grid-cols-2">
            {gallery.map((team, index) => (
              <article
                key={team.title}
                className="overflow-hidden rounded-2xl border border-white/10 bg-black/30 shadow-xl"
              >
                <div className="relative aspect-[4/3] bg-black/40">
                  <Image
                    src={team.image}
                    alt={team.alt}
                    fill
                    priority={index === 0}
                    className="object-contain p-2 sm:p-4"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/10 p-4 sm:p-5">
                  <h3 className="font-display text-lg font-semibold text-white sm:text-2xl">{team.title}</h3>
                  <span
                    aria-hidden
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${
                      team.gold
                        ? "bg-gold-400 text-navy-950"
                        : "border border-slate-400/50 text-slate-200"
                    }`}
                  >
                    {team.badge}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ================= MEMORIES ================= */}
      {SHOW_SEASON_ONE_MEMORIES && (
      <section className="border-y border-navy-800 bg-navy-900 py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold text-gold-400">{t.galleryTag}</p>
            <h2 className="mt-2 text-balance font-display text-3xl font-bold text-white sm:text-4xl">
              {t.memoriesTitle}
            </h2>
            <p className="mt-3 leading-relaxed text-slate-300">{t.memoriesText}</p>
          </div>

          {/* Bento grid: first photo is featured (2x2), the rest are squares */}
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {seasonOneMemories.map((image, index) => {
              const caption = t.memoryCaptions[index];
              const featured = index === 0;
              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => setLightbox(index)}
                  aria-label={`${ui.view}: ${caption}`}
                  className={`group relative isolate overflow-hidden rounded-xl border border-gold-500/20 bg-navy-950 text-left shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 sm:rounded-2xl ${
                    featured ? "col-span-2 row-span-2" : ""
                  }`}
                >
                  <span className="relative block aspect-square">
                    <Image
                      src={image}
                      alt={caption}
                      fill
                      priority={featured}
                      className="object-cover transition duration-500 motion-safe:group-hover:scale-105"
                      sizes={
                        featured
                          ? "(max-width: 640px) 100vw, (max-width: 1024px) 66vw, 50vw"
                          : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      }
                    />
                  </span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-2.5 pt-10 text-xs font-semibold text-white sm:px-4 sm:pb-3.5 sm:text-sm">
                    {caption}
                  </span>
                  <span
                    aria-hidden
                    className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/50 text-white opacity-90 backdrop-blur-sm sm:opacity-0 sm:transition sm:group-hover:opacity-100"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* ================= LIGHTBOX ================= */}
      {SHOW_SEASON_ONE_MEMORIES && lightbox !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.memoriesTitle}
          className="fixed inset-0 z-[60] flex flex-col bg-black/95 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div className="flex items-center justify-between px-4 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
            <span className="text-sm font-semibold text-slate-300">
              {lightbox + 1} / {seasonOneMemories.length}
            </span>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label={ui.close}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/10 transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className="relative min-h-0 flex-1 px-2 sm:px-16" onClick={(e) => e.stopPropagation()}>
            <Image
              key={lightbox}
              src={seasonOneMemories[lightbox]}
              alt={t.memoryCaptions[lightbox]}
              fill
              className="object-contain"
              sizes="100vw"
            />
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={ui.prev}
              className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/20 transition hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 sm:left-4"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label={ui.next}
              className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white ring-1 ring-white/20 transition hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 sm:right-4"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          <p className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 text-center font-semibold text-white">
            {t.memoryCaptions[lightbox]}
          </p>
        </div>
      )}

      {/* ================= CONTACT ================= */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
        <div className="flex flex-col items-start gap-6 rounded-3xl border border-navy-700 bg-gradient-to-br from-navy-900 to-navy-950 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">{t.contactTitle}</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-slate-300">{t.contact}</p>
            <Link
              href="/admin/login"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-500/10 px-5 text-sm font-semibold text-gold-300 transition hover:border-gold-400 hover:bg-gold-500 hover:text-navy-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
            >
              {t.login}
            </Link>
          </div>
          <a
            href={`tel:+91${PHONE}`}
            className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-gold-500/40 bg-gold-500/10 px-6 py-4 font-display text-lg font-semibold text-gold-300 transition hover:bg-gold-500 hover:text-navy-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 sm:w-auto"
            aria-label={`${t.call}: ${PHONE}`}
          >
            <IconPhone />
            {PHONE}
          </a>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-navy-800 px-4 py-8 text-center text-sm text-slate-400">
        <p>
          © {new Date().getFullYear()} {t.brand} – {t.season}. {t.footer}
        </p>
        <a
          href="https://roshanscape.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-xs font-semibold text-gold-400 hover:underline"
        >
          Developed by Jakeer Sasanoor
        </a>
      </footer>

      {/* ================= STICKY MOBILE CTA ================= */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-navy-950/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2">
          {registrationButton("min-h-12 w-full justify-center text-base", "Register")}
          <Link
            href="/auction/live"
            className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-red-500/40 bg-red-500/10 px-2 text-xs font-semibold text-red-200 transition-all duration-200 hover:bg-red-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 active:scale-95"
          >
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-red-400" />
            </span>
            {t.liveAuction}
          </Link>
        </div>
      </div>
    </main>
  );
}