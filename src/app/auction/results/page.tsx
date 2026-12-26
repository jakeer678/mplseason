"use client";
import { useEffect, useRef, useState } from "react";
import { useAuctionState, pts } from "@/components/auction/use-auction";
import { Logo, StatusBadge } from "@/components/auction/parts";

/* ---------- small helpers ---------- */

// Counts a number up once when it first appears, and eases to new values later.
function useCountUp(target: number, duration = 1100) {
  const [val, setVal] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const begin = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(begin + (target - begin) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function Stat({ label, value, raw, suffix, delay }: { label: string; value?: string; raw?: number; suffix?: string; delay: number }) {
  const n = useCountUp(raw ?? 0);
  return (
    <div
      className="rise relative overflow-hidden rounded-2xl border border-navy-700 bg-navy-900 p-4 sm:p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gold-400/10 blur-2xl" />
      <p className="font-display text-3xl font-bold tabular-nums text-gold-400 sm:text-4xl">
        {raw !== undefined ? n.toLocaleString() : value}
        {suffix && <span className="ml-1 text-base font-medium text-slate-400">{suffix}</span>}
      </p>
      <p className="mt-1 text-sm text-slate-300">{label}</p>
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 8l5 5 5-5" />
    </svg>
  );
}

function SquadPlayerPhoto({ player }: { player: any }) {
  const [failed, setFailed] = useState(false);
  const initials = player?.name?.trim().charAt(0).toUpperCase() || "?";

  return player?.photoSrc && !failed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={player.photoSrc}
      alt={`${player.name} profile`}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-gold-500/30"
    />
  ) : (
    <span
      aria-hidden="true"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy-800 text-sm font-semibold text-slate-300 ring-2 ring-gold-500/20"
    >
      {initials}
    </span>
  );
}

function TeamCard({ t, index, top }: { t: any; index: number; top: boolean }) {
  const [open, setOpen] = useState(true);
  const [filled, setFilled] = useState(false);
  const total = (t.spent || 0) + (t.remainingPurse || 0);
  const pct = total > 0 ? Math.min(100, Math.round((t.spent / total) * 100)) : 0;
  const slots = t.playerLimit ? Math.min(100, Math.round((t.playersCount / t.playerLimit) * 100)) : 0;

  useEffect(() => {
    const id = setTimeout(() => setFilled(true), 250 + index * 90);
    return () => clearTimeout(id);
  }, [index]);

  return (
    <article
      className="rise overflow-hidden rounded-2xl border border-navy-700 bg-navy-900 transition-colors hover:border-gold-400/40"
      style={{ animationDelay: `${300 + index * 90}ms` }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 sm:gap-4 sm:p-5"
      >
        <div className="relative shrink-0">
          <Logo src={t.logoSrc} name={t.name} size="h-12 w-12 sm:h-14 sm:w-14" />
          {top && (
            <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-gold-400 text-[10px] font-bold text-navy-900" title="Biggest spender">
              ★
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-[14px] font-bold text-white sm:text-xl">{t.name}</h2>
          {t.ownerName ? <p className="truncate text-[8px] font-medium text-gold-300 sm:text-xs">{t.ownerName}</p> : null}
          <p className="text-xs text-slate-400">
            {t.playersCount} of {t.playerLimit} players
          </p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-slate-400 sm:text-xs">Remaining</p>
          <p className="font-display text-xl font-bold tabular-nums text-gold-400 sm:text-2xl">{pts(t.remainingPurse)}</p>
        </div>
        <Chevron open={open} />
      </button>

      {/* purse + squad bars */}
      <div className="space-y-2 px-4 pb-4 sm:px-5">
        <div>
          <div className="mb-1 flex justify-between text-[11px] text-slate-400">
            <span>Purse used</span>
            <span className="tabular-nums">{pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-navy-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${t.name} purse used`}>
            <div
              className="bar h-full rounded-full bg-gradient-to-r from-gold-400 to-gold-300"
              style={{ width: filled ? `${pct}%` : "0%" }}
            />
          </div>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-[11px] text-slate-400">
            <span>Squad filled</span>
            <span className="tabular-nums">{slots}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-navy-800">
            <div className="bar h-full rounded-full bg-slate-300/70" style={{ width: filled ? `${slots}%` : "0%" }} />
          </div>
        </div>
      </div>

      {/* roster (animated expand) */}
      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <div className="border-t border-navy-800 px-4 py-2 sm:px-5">
            {t.roster.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">No players purchased yet.</p>
            ) : (
              <ul className="divide-y divide-navy-800">
                {t.roster.map((r: any, i: number) => (
                  <li key={r.player?.id || i} className="flex items-center gap-3 py-2.5">
                    <SquadPlayerPhoto player={r.player} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{r.player?.name}</p>
                      <p className="truncate text-xs text-slate-400">{r.player?.role}</p>
                    </div>
                    <p className="font-semibold tabular-nums text-gold-400">{pts(r.price)}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center justify-between border-t border-navy-700 py-3 text-sm text-slate-300">
              <span className="font-medium">Total points spent</span>
              <span className="font-display text-lg font-bold tabular-nums text-white">{pts(t.spent)}</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ---------- page ---------- */

export default function Results() {
  const { state, offline } = useAuctionState(3000);
  const spentCount = useCountUp(state?.stats?.totalSpent ?? 0, 1400);

  if (!state)
    return (
      <main className="grid min-h-[60vh] place-items-center px-4 text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-navy-700 border-t-gold-400" />
          <span className="text-sm">Loading results…</span>
        </div>
      </main>
    );

  const a = state.auction, s = state.stats;
  const maxSpent = Math.max(0, ...state.teams.map((t: any) => t.spent || 0));
  const hs = s.highestSale;

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:space-y-6 sm:px-6 sm:py-8">
      <style>{`
        @keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes shine { from { transform: translateX(-120%); } to { transform: translateX(220%); } }
        @keyframes pulse-dot { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
        .rise { opacity: 0; animation: rise .6s cubic-bezier(.2,.7,.2,1) forwards; }
        .bar { transition: width 1.1s cubic-bezier(.2,.7,.2,1); }
        .shine::after { content: ""; position: absolute; inset: 0; width: 40%; background: linear-gradient(100deg, transparent, rgba(255,255,255,.12), transparent); animation: shine 3.2s ease-in-out 1s 2; }
        @media (prefers-reduced-motion: reduce) {
          .rise { opacity: 1; animation: none; }
          .bar { transition: none; }
          .shine::after { animation: none; }
        }
      `}</style>

      {/* header */}
      <header className="rise flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">Auction results</h1>
          <p className="mt-0.5 truncate text-sm text-slate-400">{a.name}</p>
        </div>
        <div className="flex items-center gap-3">
          {offline && (
            <span className="flex items-center gap-1.5 text-xs text-gold-300">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-300" style={{ animation: "pulse-dot 1.2s infinite" }} />
              Reconnecting…
            </span>
          )}
          <StatusBadge status={a.status} />
        </div>
      </header>

      {/* hero: top buy */}
      {hs && (
        <section
          aria-label="Highest sale"
          className="rise shine relative overflow-hidden rounded-3xl border border-gold-400/30 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-900 p-5 sm:p-8"
          style={{ animationDelay: "80ms" }}
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-gold-400/15 blur-3xl" />
          <p className="text-sm text-gold-300">Top buy of the auction</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div className="min-w-0">
              <h2 className="truncate font-display text-3xl font-bold text-white sm:text-5xl">{hs.player?.name}</h2>
              <p className="mt-1 text-sm text-slate-300 sm:text-base">
                Sold to <b className="text-gold-400">{hs.teamName}</b>
              </p>
            </div>
            <p className="font-display text-4xl font-bold tabular-nums text-gold-400 sm:text-6xl">
              {pts(hs.price)}
              <span className="ml-1.5 text-base font-medium text-slate-400 sm:text-lg">pts</span>
            </p>
          </div>
        </section>
      )}

      {/* summary stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Summary">
        <Stat label="Players sold" value={`${s.sold} / ${s.totalPlayers}`} delay={160} />
        <Stat label="Unsold" raw={s.unsold} delay={220} />
        <Stat label="Points spent" value={pts(spentCount)} delay={280} />
        <Stat label="Highest sale" value={hs ? pts(hs.price) : "—"} delay={340} />
      </section>

      {/* teams */}
      <section aria-label="Teams" className="grid items-start gap-4 lg:grid-cols-2">
        {state.teams.map((t: any, i: number) => (
          <TeamCard key={t.id} t={t} index={i} top={maxSpent > 0 && t.spent === maxSpent} />
        ))}
      </section>

      {/* unsold */}
      <section
        className="rise rounded-2xl border border-navy-700 bg-navy-900 p-4 sm:p-5"
        aria-label="Unsold players"
        style={{ animationDelay: `${400 + state.teams.length * 60}ms` }}
      >
        <h2 className="font-display text-lg font-bold text-white sm:text-xl">
          Unsold players <span className="ml-1 rounded-full bg-navy-800 px-2 py-0.5 text-xs font-normal text-slate-300">{state.unsold.length}</span>
        </h2>
        {state.unsold.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Every player found a team.</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {state.unsold.map((u: any, i: number) => (
              <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-navy-800/60 px-3 py-2.5 text-sm transition-colors hover:bg-navy-800">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-100">{u.player?.name}</span>
                  <span className="block truncate text-xs text-slate-500">{u.player?.role}</span>
                </span>
                <span className="shrink-0 text-xs text-slate-400">Base {pts(u.basePrice)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}