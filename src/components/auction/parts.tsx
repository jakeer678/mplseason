"use client";
import Image from "next/image";
import { useEffect, useReducer, useRef, useState } from "react";
import auctionPoster from "@/assets/auction-coming/auctionPoster.png";
import { pts, remainingMs } from "./use-auction";
import { SoldCelebration } from "./sold-celebration";
import { noticeReducer, type AuctionEvent } from "./notice-queue";

export function Logo({ src, name, size = "h-10 w-10" }: { src?: string | null; name: string; size?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className={`${size} shrink-0 rounded-lg bg-navy-800 object-cover ring-1 ring-white/10`} />
    : <div aria-hidden className={`${size} grid shrink-0 place-items-center rounded-lg bg-navy-800 font-display text-sm font-bold text-gold-400 ring-1 ring-white/10`}>{name.slice(0, 2).toUpperCase()}</div>;
}

const STATUS: Record<string, [string, string]> = {
  NotStarted: ["NOT STARTED", "bg-slate-500/20 text-slate-300"],
  Live: ["LIVE", "bg-red-500/20 text-red-300"],
  Paused: ["PAUSED", "bg-gold-500/20 text-gold-300"],
  Completed: ["COMPLETED", "bg-pitch-500/25 text-green-300"],
};
export function StatusBadge({ status }: { status: string }) {
  const [t, c] = STATUS[status] || STATUS.NotStarted;
  return <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold tracking-widest ${c}`}>{status === "Live" && <span className="au-live-dot h-2 w-2 rounded-full bg-red-400" />}{t}</span>;
}

export function Countdown({ auction, serverNow }: { auction: any; serverNow: number }) {
  const ms = remainingMs(auction, serverNow);
  const secs = Math.ceil(ms / 1000);
  const total = (auction.bidTimerSeconds || 30) * 1000;
  const pct = Math.min(100, (ms / total) * 100);
  const open = auction.phase === "Bidding";
  const urgent = open && auction.status === "Live" && secs <= 5 && secs > 0;
  return (
    <div>
      <p className={`font-display text-5xl font-bold tabular-nums sm:text-6xl ${urgent ? "text-red-400" : open && secs === 0 ? "text-slate-500" : "text-white"}`} aria-live="off">
        {open ? `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}` : "--:--"}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy-800"><div className={`h-full rounded-full transition-[width] duration-200 ${urgent ? "bg-red-500" : "bg-gold-500"}`} style={{ width: open ? `${pct}%` : "0%" }} /></div>
      <p className="mt-1 text-xs uppercase tracking-widest text-slate-400">
        {auction.phase === "Ready" ? "Bidding opens shortly" : auction.status === "Paused" && open ? "Paused" : open && secs === 0 ? "Time up · awaiting hammer" : open ? "Time remaining" : ""}
      </p>
    </div>
  );
}

export function SoldOverlay({ event }: { event: AuctionEvent | null }) {
  const [notices, dispatch] = useReducer(noticeReducer, { initialized: false, seen: null, queue: [] });
  useEffect(() => {
    dispatch({ type: "event", event });
  }, [event]);

  const show = notices.queue[0];
  useEffect(() => {
    if (!show || show.type !== "UNSOLD") return;
    const timer = setTimeout(() => dispatch({ type: "dismiss", event: show }), 6000);
    return () => clearTimeout(timer);
  }, [show]);

  if (!show) return null;
  const close = () => dispatch({ type: "dismiss", event: show });
  if (show.type === "SOLD") {
    return <SoldCelebration key={show.seq} data={{ player: show.playerName ?? "Player", team: show.teamName ?? "Team", amount: show.amount, photo: show.photoSrc ?? undefined, role: show.role ?? undefined }} onClose={close} />;
  }
  return (
    <div role="status" aria-live="assertive" onClick={close} className="au-fade fixed inset-0 z-50 grid cursor-pointer place-items-center bg-navy-950/85 p-4 backdrop-blur-sm">
      <div className="text-center">
        {show.photoSrc && /* eslint-disable-next-line @next/next/no-img-element */ <img src={show.photoSrc} alt="" className="mx-auto mb-4 h-40 w-32 rounded-2xl object-cover ring-4 ring-gold-500/50 sm:h-56 sm:w-44" />}
        <div className="au-stamp inline-block rounded-2xl border-8 border-red-500 px-8 py-2 font-display text-6xl font-black tracking-widest text-red-400 sm:text-8xl">UNSOLD</div>
        <h2 className="mt-5 font-display text-3xl font-bold text-white sm:text-4xl">{show.playerName}</h2>
      </div>
    </div>
  );
}

export function PlayerPhoto({ src, className = "" }: { src?: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className={`${className} rounded-2xl object-cover ring-4 ring-gold-500/40`} />
    : <div className={`${className} grid place-items-center rounded-2xl bg-navy-800 text-slate-500 ring-4 ring-gold-500/20`}>No photo</div>;
}

export function TeamsGrid({ teams, leaderId, selfId }: { teams: any[]; leaderId?: string | null; selfId?: string | null }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {teams.map((t) => {
        const pct = t.initialPurse ? (t.remainingPurse / t.initialPurse) * 100 : 0;
        const lead = leaderId === t.id;
        return (
          <li key={t.id} className={`rounded-2xl border p-3 transition ${lead ? "border-gold-500 bg-gold-500/10 shadow-[0_0_24px_-6px] shadow-gold-500/50" : selfId === t.id ? "border-pitch-500/60 bg-navy-900" : "border-navy-700 bg-navy-900"}`}>
            <div className="flex items-center gap-2.5">
              <Logo src={t.logoSrc} name={t.name} size="h-11 w-11" />
              <div className="min-w-0 flex-1"><p className="truncate font-display font-bold text-white">{t.name}</p><p className="text-xs text-slate-400">{t.playersCount}/{t.playerLimit} players{lead && <span className="ml-1.5 font-semibold text-gold-400">● leading</span>}</p></div>
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-gold-400">{pts(t.remainingPurse)} <span className="text-xs font-normal text-slate-400">pts left</span></p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-navy-800"><div className="h-full rounded-full bg-pitch-500" style={{ width: `${pct}%` }} /></div>
            {t.roster.length > 0 && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer text-xs text-slate-300 hover:text-gold-400">Squad ({t.roster.length})</summary>
                <ul className="mt-2 space-y-1.5">
                  {t.roster.map((r: any, i: number) => (
                    <li key={i} className="flex items-center gap-2.5 rounded-lg border border-white/5 bg-navy-950/60 p-2 text-xs">
                      <Logo src={r.player?.photoSrc} name={r.player?.name || "?"} size="h-9 w-9" />
                      <span className="min-w-0 flex-1 truncate text-slate-200">{r.player?.name}</span>
                      <span className="shrink-0 rounded-md bg-gold-400/10 px-2 py-1 font-semibold text-gold-400">{pts(r.price)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** The big "player on the block" card used by the public page and the team dashboard. */
export function LiveStage({ state, serverNow }: { state: any; serverNow: number }) {
  const { auction: a, current } = state;
  const [pop, setPop] = useState(0);
  const lastBid = useRef(0);
  useEffect(() => { if (a.currentBid !== lastBid.current) { lastBid.current = a.currentBid; setPop((n) => n + 1); } }, [a.currentBid]);

  if (!current) {
    if (a.status === "NotStarted") {
      return (
        <section className="overflow-hidden rounded-3xl border border-gold-500/30 bg-gradient-to-br from-navy-900 via-navy-950 to-black">
          <div className="grid gap-0 md:grid-cols-[1.05fr_0.95fr]">
            <div className="order-2 flex flex-col justify-center p-5 text-center sm:p-8 md:order-1 md:p-10 md:text-left">
              <span className="mx-auto inline-flex w-fit items-center rounded-full border border-gold-500/40 bg-gold-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-gold-300 md:mx-0">
                Auction coming soon
              </span>
              <h2 className="mt-4 font-display text-3xl font-black leading-tight text-white sm:text-4xl md:text-5xl">
                The auction is coming soon.
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
                Please register fast and get ready for the auction. Build your squad, join the action, and do not miss the big day.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center md:justify-start">
                <a
                  href="/register"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-gold-500 px-5 text-sm font-bold text-navy-950 transition hover:bg-gold-400"
                >
                  Register now
                </a>
                <a
                  href="/players"
                  className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-white transition hover:border-gold-400 hover:text-gold-300"
                >
                  View players
                </a>
              </div>
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Status</p>
                  <p className="mt-1 font-display text-lg text-white">Coming soon</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Teams</p>
                  <p className="mt-1 font-display text-lg text-white">Get ready</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <p className="text-[11px] uppercase tracking-[0.24em] text-slate-400">Action</p>
                  <p className="mt-1 font-display text-lg text-white">Register fast</p>
                </div>
              </div>
            </div>
            <div className="order-1 p-4 sm:p-6 md:order-2 md:p-8">
              <div className="mx-auto max-w-sm rounded-[2.25rem] border border-white/10 bg-white/5 p-3 shadow-[0_24px_90px_-35px_rgba(15,23,42,0.95)] backdrop-blur-sm">
                <div className="relative overflow-hidden rounded-[1.75rem] border border-gold-500/30 bg-white/5 shadow-[0_20px_80px_-30px_rgba(234,179,8,0.45)]">
                  <Image
                    src={auctionPoster}
                    alt="Auction coming soon poster"
                    className="h-auto w-full object-cover"
                    priority
                  />
                  {/* <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-950 via-navy-950/70 to-transparent p-5 text-center">
                    <p className="font-display text-2xl font-black text-white sm:text-3xl">Go for auction</p>
                    <p className="mt-1 text-sm text-gold-300">Mobile-ready. Fast registration. Big excitement.</p>
                  </div> */}
                </div>
                {/* <div className="mt-3 rounded-[1.5rem] border border-gold-500/20 bg-gradient-to-r from-gold-500/10 via-white/5 to-gold-500/10 px-4 py-4 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold-300">Auction spotlight</p>
                  <p className="mt-2 font-display text-xl font-black text-white">Register fast and be ready for the big auction day</p>
                  <p className="mt-1 text-sm leading-6 text-slate-300">A beautiful mobile card with your poster, strong highlight text, and a premium look.</p>
                </div> */}
              </div>
            </div>
          </div>
        </section>
      );
    }

    const msg = a.status === "Completed" ? "The auction is complete. Thank you for watching!" : a.status === "Paused" ? "Auction paused. Back shortly." : "Waiting for the next player…";
    return <div className="rounded-3xl border border-navy-700 bg-navy-900/70 p-10 text-center"><p className="font-display text-2xl text-slate-300 sm:text-3xl">{msg}</p></div>;
  }
  const p = current.player;
  return (
    <section aria-label="Current player" className="overflow-hidden rounded-3xl border border-gold-500/30 bg-gradient-to-br from-navy-900 to-navy-950 p-4 sm:p-6">
      <div className="grid gap-5 md:grid-cols-[auto_1fr_auto] md:items-center">
        <PlayerPhoto src={p?.photoSrc} className="mx-auto h-64 w-52 sm:h-72 sm:w-56" />
        <div className="min-w-0 text-center md:text-left">
          <p className="font-mono text-xs tracking-widest text-slate-400">{p?.registrationId}</p>
          <h2 className="font-display text-4xl font-bold leading-tight text-white sm:text-5xl">{p?.name}</h2>
          <div className="mt-2 flex flex-wrap justify-center gap-2 md:justify-start">
            <span className="rounded-full bg-pitch-500/25 px-3 py-1 text-sm font-semibold text-green-300">{p?.role}</span>
            <span className="rounded-full bg-navy-800 px-3 py-1 text-sm text-slate-200">Base {pts(current.basePrice)}</span>
            {current.queue === "unsold" && <span className="rounded-full bg-gold-500/15 px-3 py-1 text-sm text-gold-300">Unsold round</span>}
          </div>
          <div className="mt-5">
            <p className="text-xs uppercase tracking-widest text-slate-400">{a.currentBid ? "Current highest bid" : "Opening price"}</p>
            <p key={pop} className="au-pop au-gold-text font-display text-7xl font-black leading-none sm:text-8xl">{pts(a.currentBid || current.basePrice)}</p>
            <p className="mt-2 text-lg text-slate-200">{current.leaderTeamName ? <>Leading: <b className="text-gold-400">{current.leaderTeamName}</b></> : <span className="text-slate-400">No bids yet</span>}</p>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[16rem] text-center md:text-left"><Countdown auction={a} serverNow={serverNow} /></div>
      </div>
      {current.bids.length > 0 && (
        <ul className="mt-5 flex gap-2 overflow-x-auto pb-1" aria-label="Recent bids">
          {current.bids.map((b: any, i: number) => <li key={b.id} className={`shrink-0 rounded-lg border px-3 py-1.5 text-sm ${i === 0 ? "border-gold-500/60 bg-gold-500/10 text-gold-300" : "border-navy-700 text-slate-300"}`}>{b.teamName} · <b>{pts(b.amount)}</b></li>)}
        </ul>
      )}
    </section>
  );
}
