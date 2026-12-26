"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLanguage } from "@/components/language";

type Player = { fullName: string; role: string; photoSrc: string | null };
const PAGE_SIZE = 20;

const text = {
  en: {
    title: "Approved players",
    description: "Players confirmed by the MALLA B Premier League committee.",
    back: "Back to home",
    count: "approved players",
    loading: "Loading players…",
    empty: "No players have been approved yet.",
    error: "Could not load the approved player list. Please try again.",
    retry: "Try again",
    name: "Player",
    role: "Playing role",
    photoAlt: "Photo of",
    search: "Search by player name",
    clear: "Clear search",
    all: "All",
    showing: "Showing",
    of: "of",
    noMatch: "No players match your search.",
    reset: "Reset filters",
    previous: "Previous",
    next: "Next",
    page: "Page",
  },
  kn: {
    title: "ಅನುಮೋದಿತ ಆಟಗಾರರು",
    description: "ಮಲ್ಲಾ ಬಿ ಕ್ರಿಕೆಟ್ ಲೀಗ್ ಸಮಿತಿಯಿಂದ ದೃಢೀಕರಿಸಲಾದ ಆಟಗಾರರು.",
    back: "ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ",
    count: "ಅನುಮೋದಿತ ಆಟಗಾರರು",
    loading: "ಆಟಗಾರರನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…",
    empty: "ಇನ್ನೂ ಯಾವುದೇ ಆಟಗಾರರನ್ನು ಅನುಮೋದಿಸಲಾಗಿಲ್ಲ.",
    error: "ಅನುಮೋದಿತ ಆಟಗಾರರ ಪಟ್ಟಿಯನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    name: "ಆಟಗಾರ",
    role: "ಆಟದ ಪಾತ್ರ",
    photoAlt: "ಆಟಗಾರರ ಫೋಟೋ",
    search: "ಆಟಗಾರರ ಹೆಸರಿನಿಂದ ಹುಡುಕಿ",
    clear: "ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ",
    all: "ಎಲ್ಲಾ",
    showing: "ತೋರಿಸಲಾಗುತ್ತಿದೆ",
    of: "ರಲ್ಲಿ",
    noMatch: "ನಿಮ್ಮ ಹುಡುಕಾಟಕ್ಕೆ ಹೊಂದುವ ಆಟಗಾರರು ಇಲ್ಲ.",
    reset: "ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ",
    previous: "ಹಿಂದಿನದು",
    next: "ಮುಂದಿನದು",
    page: "ಪುಟ",
  },
};

function Avatar({ player, alt, eager = false }: { player: Player; alt: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const base =
    "h-14 w-14 shrink-0 rounded-full ring-2 ring-gold-500/30 sm:h-16 sm:w-16";

  if (player.photoSrc && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={player.photoSrc}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className={`${base} object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${base} grid place-items-center bg-gradient-to-br from-gold-500/20 to-gold-500/5 font-display text-xl font-bold text-gold-300 sm:text-2xl`}
    >
      {player.fullName.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function SkeletonCard() {
  return (
    <li className="flex items-center gap-4 rounded-2xl border border-navy-700 bg-navy-900 p-4">
      <div className="h-14 w-14 shrink-0 rounded-full bg-navy-700 motion-safe:animate-pulse sm:h-16 sm:w-16" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-2/3 rounded bg-navy-700 motion-safe:animate-pulse" />
        <div className="h-3 w-1/3 rounded bg-navy-800 motion-safe:animate-pulse" />
      </div>
    </li>
  );
}

export default function ApprovedPlayersPage() {
  const { language } = useLanguage();
  const t = text[language];

  const [players, setPlayers] = useState<Player[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [activeRole, setActiveRole] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setHasError(false);

    async function loadPlayers() {
      try {
        const response = await fetch("/api/players/approved");
        if (!response.ok) throw new Error("Could not load approved players.");
        const data: { count: number; players: Player[] } = await response.json();
        if (active) {
          setPlayers(data.players);
          setCount(data.count);
        }
      } catch {
        if (active) setHasError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPlayers();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const roles = useMemo(
    () => Array.from(new Set(players.map((p) => p.role).filter(Boolean))).sort(),
    [players]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players.filter(
      (p) =>
        (!activeRole || p.role === activeRole) &&
        (!q || p.fullName.toLowerCase().includes(q))
    );
  }, [players, query, activeRole]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visiblePlayers = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const isFiltered = query.trim() !== "" || activeRole !== null;
  const showControls = !loading && !hasError && players.length > 0;

  useEffect(() => {
    setPage(1);
  }, [query, activeRole]);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  function resetFilters() {
    setQuery("");
    setActiveRole(null);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-navy-900 to-navy-950 pb-16">
      {/* Top bar */}
      <div className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 sm:pt-8">
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-slate-300 transition hover:text-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5l-5 5 5 5" />
          </svg>
          {t.back}
        </Link>

        {/* Header */}
        <header className="relative mt-4 overflow-hidden rounded-3xl border border-navy-700 bg-navy-900 p-5 sm:mt-6 sm:p-8">
          {/* Decorative cricket-ball seam */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 text-gold-500/10 sm:-right-6 sm:-top-6 sm:h-48 sm:w-48"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <circle cx="60" cy="60" r="54" />
            <path d="M22 22c14 14 14 62 0 76M98 22c-14 14-14 62 0 76" strokeDasharray="3 6" />
          </svg>

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-gold-400 sm:text-sm">
                MALLA B · SEASON 2
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
                {t.title}
              </h1>
              <p className="mt-2 max-w-prose text-sm text-slate-300 sm:text-base">
                {t.description}
              </p>
            </div>

            {!loading && !hasError && (
              <p className="inline-flex w-fit shrink-0 items-center gap-2.5 rounded-full border border-pitch-500/40 bg-pitch-500/10 py-1.5 pl-4 pr-5 text-sm font-semibold text-green-300">
                <span className="font-display text-2xl leading-none">{count}</span>
                {t.count}
              </p>
            )}
          </div>
        </header>
      </div>

      {/* Sticky search + role filters */}
      {showControls && (
        <div className="sticky top-0 z-10 mt-4 border-y border-navy-700/60 bg-navy-950/85 backdrop-blur supports-[backdrop-filter]:bg-navy-950/70">
          <div className="mx-auto max-w-5xl space-y-3 px-4 py-3 sm:px-6">
            <div className="relative">
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="9" cy="9" r="5.5" />
                <path d="M13.5 13.5L17 17" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                aria-label={t.search}
                className="h-12 w-full rounded-xl border border-navy-700 bg-navy-900 pl-11 pr-11 text-base text-white placeholder:text-slate-500 focus:border-gold-400 focus:outline-none focus:ring-2 focus:ring-gold-400/40 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label={t.clear}
                  className="absolute right-1.5 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M5 5l10 10M15 5L5 15" />
                  </svg>
                </button>
              )}
            </div>

            {roles.length > 1 && (
              <div
                role="group"
                aria-label={t.role}
                className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {[null, ...roles].map((role) => {
                  const selected = activeRole === role;
                  return (
                    <button
                      key={role ?? "__all"}
                      type="button"
                      onClick={() => setActiveRole(role)}
                      aria-pressed={selected}
                      className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 ${
                        selected
                          ? "border-gold-400 bg-gold-500 text-navy-950"
                          : "border-navy-700 bg-navy-900 text-slate-300 hover:border-gold-500/50 hover:text-white"
                      }`}
                    >
                      {role ?? t.all}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6">
        {loading ? (
          <div role="status" aria-live="polite">
            <span className="sr-only">{t.loading}</span>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </ul>
          </div>
        ) : hasError ? (
          <div
            className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center"
            role="alert"
          >
            <p className="text-red-200">{t.error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-4 min-h-11 rounded-xl bg-red-500/20 px-5 text-sm font-semibold text-red-100 transition hover:bg-red-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300"
            >
              {t.retry}
            </button>
          </div>
        ) : players.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-navy-700 bg-navy-900/60 p-8 text-center text-slate-300">
            {t.empty}
          </p>
        ) : (
          <>
            {isFiltered && (
              <p className="mb-3 text-sm text-slate-400" role="status" aria-live="polite">
                {t.showing} {filtered.length} {t.of} {players.length}
              </p>
            )}

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-navy-700 bg-navy-900/60 p-8 text-center">
                <p className="text-slate-300">{t.noMatch}</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 min-h-11 rounded-xl border border-gold-500/40 px-5 text-sm font-semibold text-gold-300 transition hover:bg-gold-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
                >
                  {t.reset}
                </button>
              </div>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {visiblePlayers.map((player, index) => (
                  <li
                    key={`${player.fullName}-${player.role}-${page}-${index}`}
                    className="flex items-center gap-4 rounded-2xl border border-navy-700 bg-navy-900 p-4 transition hover:border-gold-500/40 hover:bg-navy-800/70 sm:p-5"
                  >
                    <Avatar player={player} alt={`${t.photoAlt} ${player.fullName}`} eager={index < 6} />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-base font-semibold leading-snug text-white sm:text-lg">
                        {player.fullName}
                      </p>
                      <p className="mt-2 inline-flex max-w-full items-center rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-medium text-gold-300 sm:text-sm">
                        <span className="sr-only">{t.role}: </span>
                        <span className="truncate">{player.role}</span>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {pageCount > 1 && (
              <nav aria-label="Approved players pagination" className="mt-5 flex items-center justify-between gap-3">
                <span className="text-sm text-slate-400">
                  {t.page} {page} {t.of} {pageCount}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    className="min-h-11 rounded-xl border border-navy-700 px-4 text-sm font-semibold text-slate-200 transition hover:border-gold-500/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t.previous}
                  </button>
                  <button
                    type="button"
                    disabled={page === pageCount}
                    onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                    className="min-h-11 rounded-xl border border-navy-700 px-4 text-sm font-semibold text-slate-200 transition hover:border-gold-500/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t.next}
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>
    </main>
  );
}