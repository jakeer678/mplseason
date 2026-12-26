"use client";
import { useState } from "react";
import { useAuctionState, useServerNow, pts } from "@/components/auction/use-auction";
import { LiveStage, Logo, SoldOverlay, StatusBadge, TeamsGrid } from "@/components/auction/parts";

/* Scoped animations: no config or extra packages needed. */
const css = `
@keyframes la-rise { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
@keyframes la-row  { 0% { opacity: 0; transform: translateX(-16px); background: rgba(250,204,21,.18) } 60% { background: rgba(250,204,21,.10) } 100% { opacity: 1; transform: none; background: transparent } }
@keyframes la-drop { from { opacity: 0; transform: translateY(-100%) } to { opacity: 1; transform: none } }
@keyframes la-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.4); opacity: 0 } }
@keyframes la-pop  { 0% { transform: scale(1) } 40% { transform: scale(1.15) } 100% { transform: scale(1) } }
.la-rise { animation: la-rise .5s cubic-bezier(.2,.7,.2,1) both }
.la-row  { animation: la-row 1.4s ease-out both }
.la-drop { animation: la-drop .3s ease-out both }
.la-ping { animation: la-ping 1.6s ease-out infinite }
.la-pop  { animation: la-pop .35s ease-out }
.la-noscroll { scrollbar-width: none }
.la-noscroll::-webkit-scrollbar { display: none }
@media (prefers-reduced-motion: reduce) {
  .la-rise, .la-row, .la-drop, .la-ping, .la-pop { animation: none !important }
}
`;

type Tab = "sold" | "unsold";

export default function LiveAuction() {
  const { state, offset, offline } = useAuctionState(3000);
  const now = useServerNow(offset);
  const [tab, setTab] = useState<Tab>("sold");

  if (!state)
    return (
      <main className="grid min-h-[70vh] place-items-center px-6 text-center">
        <style>{css}</style>
        <div className="flex flex-col items-center gap-4">
          <span className="relative flex h-4 w-4">
            <span className="la-ping absolute inline-flex h-full w-full rounded-full bg-gold-400" />
            <span className="relative inline-flex h-4 w-4 rounded-full bg-gold-400" />
          </span>
          <p className="text-slate-400">Connecting to the auction…</p>
        </div>
      </main>
    );

  const a = state.auction;
  const isLive = String(a.status).toLowerCase() === "live";

  return (
    <main className="mx-auto max-w-7xl pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <style>{css}</style>
      <SoldOverlay event={state.lastEvent} />

      {/* Sticky header: stays visible while scrolling on phones */}
      <header className="sticky top-0 z-30 border-b border-navy-700/70 bg-navy-950/85 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {isLive && (
              <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden>
                <span className="la-ping absolute inline-flex h-full w-full rounded-full bg-red-500" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
            )}
            <h1 className="truncate font-display text-lg font-bold text-white sm:text-2xl lg:text-3xl">MPL Auction</h1>
          </div>
          <div className="shrink-0">
            <StatusBadge status={a.status} />
          </div>
        </div>

        {offline && (
          <p role="status" className="la-drop mt-2 rounded-lg bg-gold-400/10 px-3 py-1.5 text-center text-xs text-gold-300">
            Connection lost. Reconnecting…
          </p>
        )}
      </header>
      <div className="space-y-6 px-3 pt-4 sm:space-y-8 sm:px-6 sm:pt-6">
        {/* Live stage */}
        <div className="la-rise">
          <LiveStage state={state} serverNow={now} />
        </div>

        {/* Teams */}
        <section aria-label="Teams" className="la-rise" style={{ animationDelay: ".1s" }}>
          <div className="mb-3 flex items-baseline justify-between px-1">
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">Teams</h2>
            <span className="text-xs text-slate-500">{state.teams?.length ?? 0} teams</span>
          </div>
          <TeamsGrid teams={state.teams} leaderId={state.current?.leaderTeamId} />
        </section>

        {/* Mobile tabs (hidden on large screens, where both lists show side by side) */}
        <div
          role="tablist"
          aria-label="Auction results"
          className="la-rise sticky top-[calc(env(safe-area-inset-top)+3.75rem)] z-20 grid grid-cols-2 gap-1 rounded-xl border border-navy-700 bg-navy-900/95 p-1 backdrop-blur lg:hidden"
          style={{ animationDelay: ".15s" }}
        >
          {(
            [
              ["sold", "Recently sold", state.stats.sold],
              ["unsold", "Unsold", state.unsold.length],
            ] as [Tab, string, number][]
          ).map(([id, label, count]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 active:scale-[.97] ${
                tab === id ? "bg-gold-400 text-navy-950 shadow" : "text-slate-300 hover:bg-navy-800"
              }`}
            >
              {label}
              <span
                key={count}
                className={`la-pop rounded-full px-2 py-0.5 text-xs ${tab === id ? "bg-navy-950/15" : "bg-navy-800 text-slate-400"}`}
              >
                {count}
              </span>
            </button>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Recently sold */}
          <section
            aria-label="Recently sold"
            className={`${tab === "sold" ? "block" : "hidden"} rounded-2xl border border-navy-700 bg-navy-900 p-3 sm:p-4 lg:block`}
          >
            <h2 className="hidden items-baseline gap-2 font-display text-xl font-bold text-white lg:flex">
              Recently sold
              <span className="text-sm font-normal text-slate-400">
                ({state.stats.sold}/{state.stats.totalPlayers})
              </span>
            </h2>

            {/* Progress toward all players sold */}
            <div className="mb-1 lg:mt-3" aria-hidden>
              <div className="mb-1 flex justify-between text-xs text-slate-400 lg:hidden">
                <span>
                  {state.stats.sold} of {state.stats.totalPlayers} sold
                </span>
                <span>{state.stats.totalPlayers ? Math.round((state.stats.sold / state.stats.totalPlayers) * 100) : 0}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-navy-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold-500 to-gold-300 transition-[width] duration-700 ease-out"
                  style={{ width: `${state.stats.totalPlayers ? (state.stats.sold / state.stats.totalPlayers) * 100 : 0}%` }}
                />
              </div>
            </div>

            {state.recentSold.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No players sold yet. Sold players will appear here.</p>
            ) : (
              <ul className="mt-2 divide-y divide-navy-800">
                {state.recentSold.slice(0, 10).map((s: any) => (
                  <li
                    key={`${s.player?.id ?? s.player?.name}-${s.price}`}
                    className="la-row -mx-1 flex items-center gap-3 rounded-lg px-1 py-2.5"
                  >
                    {s.player?.photoSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.player.photoSrc} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-navy-700 sm:h-12 sm:w-12" />
                    ) : (
                      <Logo name={s.player?.name || "?"} size="h-11 w-11 sm:h-12 sm:w-12" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">{s.player?.name}</p>
                      <p className="truncate text-xs text-slate-400">
                        {s.player?.role} → <span className="text-slate-300">{s.teamName}</span>
                      </p>
                    </div>
                    <p className="shrink-0 rounded-lg bg-gold-400/10 px-2.5 py-1 font-display text-base font-bold text-gold-400 sm:text-lg">
                      {pts(s.price)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Unsold */}
          <section
            aria-label="Unsold players"
            className={`${tab === "unsold" ? "block" : "hidden"} rounded-2xl border border-navy-700 bg-navy-900 p-3 sm:p-4 lg:block`}
          >
            <h2 className="hidden items-baseline gap-2 font-display text-xl font-bold text-white lg:flex">
              Unsold <span className="text-sm font-normal text-slate-400">({state.unsold.length})</span>
            </h2>
            {state.unsold.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No unsold players.</p>
            ) : (
              <ul className="divide-y divide-navy-800 lg:mt-2">
                {state.unsold.map((u: any) => (
                  <li
                    key={`${u.player?.id ?? u.player?.name}`}
                    className="la-row flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-100">{u.player?.name}</p>
                      <p className="text-xs text-slate-500">{u.player?.role}</p>
                    </div>
                    <span className="shrink-0 rounded-md bg-navy-800 px-2 py-1 text-xs text-slate-300">Base {pts(u.basePrice)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}