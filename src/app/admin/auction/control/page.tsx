"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SoldCelebration, type Celebration } from "@/components/auction/sold-celebration";

/* ---------- style tokens (same palette as the existing admin dashboard) ---------- */
const btn = "inline-flex items-center justify-center rounded-xl border font-semibold transition active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";
const kind = {
  ghost: "border-navy-700 bg-navy-800 text-slate-200 hover:border-slate-500",
  ok: "border-pitch-500/40 bg-pitch-500/10 text-green-300 hover:bg-pitch-500 hover:text-white",
  no: "border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500 hover:text-white",
  gold: "border-gold-500/50 bg-gold-500/10 text-gold-300 hover:bg-gold-500 hover:text-navy-950",
};
const b = (k: keyof typeof kind, sm = false) => `${btn} ${sm ? "min-h-9 px-3 text-xs" : "min-h-11 px-4 text-sm"} ${kind[k]}`;
const card = "rounded-2xl border border-navy-700 bg-navy-900 p-4 sm:p-5";
const field = "input text-base";
const pts = (n: number) => Number(n || 0).toLocaleString("en-IN");
const initials = (name?: string) => (name || "?").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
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

function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-display text-lg font-bold text-white">{children}</h3>
      {aside}
    </div>
  );
}

export default function ControlPanel() {
  const router = useRouter();
  const [st, setSt] = useState<any>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [queue, setQueue] = useState<"main" | "unsold">("main");
  const [pick, setPick] = useState("");
  const [inc, setInc] = useState("");
  const [ov, setOv] = useState({ teamId: "", amount: "", reason: "" });
  const [bidTeam, setBidTeam] = useState("");
  const [bidAmt, setBidAmt] = useState("");
  const [panel, setPanel] = useState<"" | "bids" | "log" | "override">("");
  const [history, setHistory] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [celebrate, setCelebrate] = useState<Celebration | null>(null);
  const ver = useRef(-1);
  const tick = useRef(0);

  useEffect(() => {
    setBidAmt("");
  }, [st?.auction?.currentPlayerId]);

  const load = useCallback(async (force = false) => {
    try {
      const t0 = Date.now();
      const r = await fetch(`/api/admin/auction?since=${force || ++tick.current % 30 === 0 ? -1 : ver.current}`, { cache: "no-store" });
      if (r.status === 401) return router.push("/admin/login");
      const j = await r.json();
      setOffset(Date.parse(j.serverTime) - (t0 + Date.now()) / 2);
      if (!j.unchanged) { ver.current = j.version; setSt(j); }
    } catch { /* keep last state; next poll retries */ }
  }, [router]);

  useEffect(() => {
    let stop = false;
    let running = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const loop = async () => {
      if (stop || document.hidden || running) return;
      running = true;
      try {
        await load();
      } finally {
        running = false;
        if (!stop && !document.hidden) t = setTimeout(loop, 3000);
      }
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        if (t !== undefined) clearTimeout(t);
        return;
      }
      void loop();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    loop();
    return () => {
      stop = true;
      if (t !== undefined) clearTimeout(t);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 5000); return () => clearTimeout(t); }, [msg]);
  useEffect(() => { if (st && inc === "") setInc(String(st.auction.minimumBidIncrement)); }, [st, inc]);

  async function run(body: object, okMsg?: string, confirmText?: string, celebration?: Celebration): Promise<boolean> {
    if (confirmText && !confirm(confirmText)) return false;
    setBusy(true);
    let succeeded = false;
    try {
      let r = await fetch("/api/admin/auction/control", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      let j = await r.json().catch(() => ({}));
      if (r.status === 409 && /void the bids/i.test(j.error || "") && confirm(`${j.error}\n\nVoid the bids and continue?`)) {
        r = await fetch("/api/admin/auction/control", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, confirmVoid: true }) });
        j = await r.json().catch(() => ({}));
      }
      if (!r.ok) setMsg(j.error || "Action failed.");
      else {
        succeeded = true;
        setMsg(okMsg || "Done.");
        if (body && (body as any).action === "select") setPick("");
        if (celebration) setCelebrate(celebration);
      }
    } catch { setMsg("Network error. Try again."); }
    await load(true);
    if (panel === "bids") loadHistory();
    if (panel === "log") loadLogs();
    setBusy(false);
    return succeeded;
  }
  async function loadHistory() { const r = await fetch("/api/admin/auction/history"); if (r.ok) setHistory((await r.json()).bids); }
  async function loadLogs() { const r = await fetch("/api/admin/auction/logs"); if (r.ok) setLogs((await r.json()).logs); }
  useEffect(() => { if (panel === "bids") loadHistory(); if (panel === "log") loadLogs(); }, [panel]);

  if (!st) return <main className="grid min-h-screen place-items-center bg-navy-950 text-slate-400">Loading control panel…</main>;

  const a = st.auction;
  const cur = a.currentPlayerId ? st.pool.find((p: any) => p.playerId === a.currentPlayerId) : null;
  const leader = a.highestBidTeamId ? st.teams.find((t: any) => t.id === a.highestBidTeamId) : null;
  const bidDraftAmount = bidAmt !== "" && Number.isSafeInteger(Number(bidAmt)) ? Number(bidAmt) : null;
  const correctingLeadingBid = Boolean(a.highestBidTeamId && bidTeam === a.highestBidTeamId);
  const serverNow = now + offset;
  const remainingMs = a.status === "Paused" && a.pausedRemainingMs != null ? a.pausedRemainingMs : a.timerEndAt ? Math.max(0, Date.parse(a.timerEndAt) - serverNow) : 0;
  const secs = Math.ceil(remainingMs / 1000);
  const live = a.status === "Live", paused = a.status === "Paused", running = live || paused;
  const queueList = st.pool.filter((p: any) => p.status === "Available" && p.queue === queue);
  const unsold = st.pool.filter((p: any) => p.status === "Unsold");
  const statusTone: Record<string, string> = { NotStarted: "bg-slate-500/20 text-slate-300", Live: "bg-pitch-500/25 text-green-300", Paused: "bg-gold-500/20 text-gold-300", Completed: "bg-red-500/15 text-red-300" };
  const timeText = a.phase === "Bidding" ? `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}` : "--:--";
  const urgent = a.phase === "Bidding" && secs <= 5 && live;
  const timerPct = a.phase === "Bidding" && a.bidTimerSeconds ? Math.min(100, (remainingMs / (a.bidTimerSeconds * 1000)) * 100) : 0;
  const phaseLabel = a.phase === "Ready" ? "Ready - bidding not open" : paused ? "Paused" : a.phase === "Bidding" && remainingMs === 0 ? "Time up - finalise" : a.phase === "Bidding" ? "Time remaining" : "Waiting for next player";

  return (
    <main className="min-h-screen bg-gradient-to-b from-navy-900 to-navy-950 pb-24">
      {/* ============ header ============ */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-navy-950/90 backdrop-blur-md">
        <style>{creditStripCss}</style>
        <div
          className="ac-strip relative h-6 overflow-hidden border-b border-gold-400/20 bg-gradient-to-r from-gold-400/10 via-gold-400/5 to-gold-400/10"
          aria-label="Developed by Jakeer Sasanoor"
        >
          <div className="ac-track absolute inset-y-0 left-0 flex w-max items-center" aria-hidden>
            {Array.from({ length: 10 }).map((_, i) => <Credit key={i} />)}
          </div>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-navy-950 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-navy-950 to-transparent" />
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="min-w-0">
            <Link href="/admin/auction" className="text-xs font-medium text-slate-400 hover:text-gold-400 sm:text-sm">← Auction setup</Link>
            <h1 className="truncate font-display text-lg font-bold text-white sm:text-2xl">Auction control</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${statusTone[a.status]}`}>
              {live && <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />}
              {a.status === "NotStarted" ? "Not started" : a.status}
            </span>
            <Link href="/auction/live" target="_blank" className={`${b("ghost", true)} hidden sm:inline-flex`}>Public page ↗</Link>
            {/* <a href="/api/admin/auction/report?type=sold" className={`${b("ghost", true)} hidden sm:inline-flex`}>Repor</a> */}
          </div>
        </div>
        {/* mobile quick links */}
        <div className="flex gap-2 border-t border-white/5 px-4 py-2 sm:hidden">
          <Link href="/auction/live" target="_blank" className={`${b("ghost", true)} flex-1`}>Public page ↗</Link>
          {/* <a href="/api/admin/auction/report?type=sold" className={`${b("ghost", true)} flex-1`}>Report (CSV)</a> */}
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-4 px-4 pt-4 sm:px-6 sm:pt-5">
        {/* ============ lifecycle + stats ============ */}
        <section className={`${card} space-y-3`}>
          <div className="flex flex-wrap items-center gap-2">
            {a.status === "NotStarted" && <button disabled={busy} className="btn-gold min-h-11 w-full px-5 text-base sm:w-auto" onClick={() => run({ action: "start" }, "Auction started.", "Start the auction? Team editing will be locked.")}>Start auction</button>}
            {live && <button disabled={busy} className={`${b("gold")} flex-1 sm:flex-none`} onClick={() => run({ action: "pause" }, "Auction paused.")}>⏸ Pause</button>}
            {paused && <button disabled={busy} className="btn-gold min-h-11 flex-1 px-5 text-base sm:flex-none" onClick={() => run({ action: "resume" }, "Auction resumed.")}>▶ Resume</button>}
            {running && <button disabled={busy || a.phase !== "Idle"} title={a.phase !== "Idle" ? "Finish the current player first" : ""} className={`${b("no")} flex-1 sm:flex-none`} onClick={() => run({ action: "end" }, "Auction ended.", "End the auction? Unsold/available players stay as they are.")}>End auction</button>}
            {a.status === "Completed" && <button disabled={busy} className={`${b("ghost")} w-full sm:w-auto`} onClick={() => run({ action: "reopen" }, "Reopened (paused).", "Reopen the completed auction?")}>Reopen auction</button>}
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { l: "Pool", v: st.pool.length, c: "text-white" },
              { l: "Available", v: st.counts.Available || 0, c: "text-gold-300" },
              { l: "Sold", v: st.counts.Sold || 0, c: "text-green-300" },
              { l: "Unsold", v: st.counts.Unsold || 0, c: "text-red-300" },
            ].map((s) => (
              <div key={s.l} className="rounded-xl bg-navy-950/60 px-1 py-2">
                <p className={`font-display text-xl font-bold leading-none sm:text-2xl ${s.c}`}>{s.v}</p>
                <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">{s.l}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          {/* ============ ON THE BLOCK (hero) ============ */}
          <section aria-label="Current player" className="min-w-0 rounded-3xl border border-gold-500/30 bg-navy-900 shadow-2xl shadow-black/30">
            {!cur ? (
              <div className="rounded-3xl px-4 py-14 text-center">
                <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full bg-navy-800 text-3xl">🏏</div>
                <p className="font-display text-xl font-bold text-white">No player on the block</p>
                <p className="mt-1 text-sm text-slate-400">{running ? "Pick the next player from the panel below." : "Start the auction to begin."}</p>
              </div>
            ) : (
              <div className="relative grid overflow-hidden rounded-t-3xl md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
                {/* glow */}
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(234,179,8,0.16),transparent_60%)]" />

                {/* ---- BIG PLAYER PHOTO (IPL style) ---- */}
                <div className="relative aspect-[4/5] max-h-[72vh] w-full overflow-hidden bg-gradient-to-br from-navy-800 to-navy-950 md:aspect-auto md:max-h-none md:min-h-[460px]">
                  {cur.player?.photoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cur.player.photoSrc} alt={cur.player?.name || "Player"} className="absolute inset-0 h-full w-full object-cover object-top" />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center font-display text-8xl font-extrabold text-white/10">{initials(cur.player?.name)}</div>
                  )}
                  {/* gradients for legibility */}
                  <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-navy-950 via-navy-950/75 to-transparent" />
                  <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-navy-950/60 to-transparent" />

                  {/* top badges */}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-gold-500 px-3 py-1 text-xs font-bold text-navy-950 shadow-lg">LOT #{cur.order}</span>
                    {cur.queue === "unsold" && <span className="rounded-full bg-red-500/90 px-3 py-1 text-xs font-bold text-white shadow-lg">Unsold round</span>}
                  </div>
                  {/* mobile-only timer pill so it is always on-screen with the photo */}
                  <div className={`absolute right-3 top-3 rounded-full px-3 py-1 font-display text-lg font-bold tabular-nums shadow-lg md:hidden ${urgent ? "animate-pulse bg-red-500 text-white" : "bg-navy-950/80 text-white ring-1 ring-white/20"}`}>{timeText}</div>

                  {/* name plate */}
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <span className="inline-block rounded-md bg-white/10 px-2.5 py-1 text-xs font-semibold text-gold-300 ring-1 ring-white/20 backdrop-blur">{cur.player?.role}</span>
                    <h2 className="mt-2 break-words font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-tight text-white drop-shadow-lg sm:text-4xl xl:text-5xl">{cur.player?.name}</h2>
                    <p className="mt-1.5 font-mono text-xs text-slate-300">{cur.player?.registrationId}</p>
                  </div>
                </div>

                {/* ---- BID INFO ---- */}
                <div className="relative flex min-w-0 flex-col justify-center gap-3 p-4 sm:p-6">
                  <div className="flex items-center justify-between rounded-xl bg-navy-950/60 px-4 py-2.5">
                    <span className="text-xs text-slate-400">Base price</span>
                    <span className="font-display text-lg font-bold text-white">{pts(cur.basePrice)} <span className="text-xs font-normal text-slate-400">pts</span></span>
                  </div>

                  <div className="rounded-2xl border border-gold-500/40 bg-gradient-to-br from-gold-500/20 via-gold-500/5 to-transparent p-4 sm:p-5">
                    <p className="text-xs font-semibold text-gold-300">
                      {bidDraftAmount !== null ? (correctingLeadingBid ? "Leading bid preview" : "Bid amount preview") : "Current bid"}
                    </p>
                    <p className="mt-1 font-display text-5xl font-extrabold leading-none text-gold-400 tabular-nums sm:text-6xl">
                      {bidDraftAmount !== null ? pts(bidDraftAmount) : a.currentBid ? pts(a.currentBid) : "—"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">points</p>
                    {bidDraftAmount !== null && (
                      <p className="mt-2 border-t border-white/10 pt-2 text-xs text-slate-400">
                        Recorded current bid: {a.currentBid ? pts(a.currentBid) : "—"} points
                      </p>
                    )}
                  </div>

                  <div className={`flex items-center gap-3 rounded-2xl border p-3 ${leader ? "border-pitch-500/40 bg-pitch-500/10" : "border-navy-700 bg-navy-950/60"}`}>
                    <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-display text-sm font-bold ${leader ? "bg-pitch-500 text-white" : "bg-navy-800 text-slate-500"}`}>{leader ? initials(leader.name) : "?"}</div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">Leading team</p>
                      <p className="truncate font-display text-xl font-bold text-white">{leader?.name || "No bids yet"}</p>
                    </div>
                  </div>

                  {/* timer */}
                  <div className="rounded-2xl bg-navy-950/60 p-3 sm:p-4">
                    <div className="flex items-end justify-between gap-3">
                      <p className={`font-display text-5xl font-extrabold leading-none tabular-nums ${urgent ? "animate-pulse text-red-400" : "text-white"}`}>{timeText}</p>
                      <p className="pb-1 text-right text-xs text-slate-400">{phaseLabel}</p>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-800">
                      <div className={`h-full rounded-full transition-[width] duration-200 ${urgent ? "bg-red-500" : "bg-gold-500"}`} style={{ width: `${timerPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ---- bid entry / timer / override ---- */}
            {cur && (a.phase === "Bidding" || panel === "override") && (
              <div className="space-y-3 border-t border-navy-800 p-4 sm:p-5">
                {a.phase === "Bidding" && (() => {
                  const correcting = correctingLeadingBid;
                  const competingBid = (st.currentBids || [])
                    .filter((bid: any) => bid.teamId !== a.highestBidTeamId)
                    .reduce((highest: number, bid: any) => Math.max(highest, bid.amount), 0);
                  const minBid = correcting
                    ? Math.max(cur.basePrice, competingBid ? competingBid + a.minimumBidIncrement : cur.basePrice)
                    : a.currentBid ? a.currentBid + a.minimumBidIncrement : cur.basePrice;
                  const amt = bidAmt === "" ? minBid : Number(bidAmt);
                  const validBid = Number.isSafeInteger(amt) && amt >= minBid && (!correcting || amt !== a.currentBid);
                  const team = st.teams.find((x: any) => x.id === bidTeam);
                  return (
                    <form className="rounded-2xl border border-gold-500/30 bg-gold-500/5 p-3 sm:p-4" onSubmit={async (e) => { e.preventDefault(); if (!team) return setMsg("Select the bidding team."); const action = correcting ? "correctBid" : "bid"; const success = await run({ action, teamId: bidTeam, amount: amt }, correcting ? `Leading bid corrected to ${pts(amt)} for ${team.name}.` : `Bid recorded: ${team.name} ${pts(amt)}`); if (success) setBidAmt(""); }}>
                      <p className="text-sm font-semibold text-gold-300">{correcting ? "Correct the leading bid" : "Record a bid"}</p>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                        {st.teams.map((t: any) => (
                          <button type="button" key={t.id} disabled={busy} onClick={() => setBidTeam(t.id)} aria-pressed={bidTeam === t.id}
                            className={`min-h-12 rounded-xl border px-2.5 py-2 text-left text-xs transition active:scale-[0.97] ${bidTeam === t.id ? "border-gold-400 bg-gold-500 text-navy-950" : t.id === a.highestBidTeamId ? "border-gold-500/60 bg-gold-500/10 text-gold-300" : "border-navy-700 bg-navy-800 text-slate-200 hover:border-slate-500"}`}>
                            <span className="block truncate text-sm font-semibold">{t.name}</span>
                            <span className="opacity-80">{pts(t.remainingPurse)} left · {t.playersCount}/{t.playerLimit}</span>
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 space-y-2">
                        <label className="block text-xs text-slate-300">Points
                          <span className="mt-1 flex gap-2">
                            <button
                              type="button"
                              aria-label="Decrease bid by 50 points"
                              title="Decrease by 50"
                              disabled={busy}
                              className={b("ghost", true)}
                              onClick={() => setBidAmt(String(Math.max(minBid, (bidAmt === "" ? minBid : Number(bidAmt)) - 50)))}
                            >
                              −
                            </button>
                            <input type="number" inputMode="numeric" min={minBid} step={1} className={`${field} min-w-0 flex-1`} value={bidAmt} placeholder={String(minBid)} disabled={busy} onChange={(e) => setBidAmt(e.target.value)} />
                            <button
                              type="button"
                              aria-label="Increase bid by 50 points"
                              title="Increase by 50"
                              disabled={busy}
                              className={b("ghost", true)}
                              onClick={() => setBidAmt(String((bidAmt === "" ? minBid : Number(bidAmt)) + 50))}
                            >
                              +
                            </button>
                          </span>
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          {[1, 2, 5].map((k) => <button type="button" key={k} disabled={busy} className={`${b("ghost", true)} flex-1`} onClick={() => setBidAmt(String(minBid + (k - 1) * a.minimumBidIncrement))}>{pts(minBid + (k - 1) * a.minimumBidIncrement)}</button>)}
                        </div>
                        <button disabled={busy || !live || !bidTeam || !validBid} className="btn-gold min-h-12 w-full px-5 text-base">{correcting ? "Update leading bid" : "Place bid"}{team ? ` for ${team.name}` : ""}</button>
                      </div>
                      {!live && <p className="mt-2 text-xs text-gold-300">Resume the auction to record bids.</p>}
                    </form>
                  );
                })()}

                {a.phase === "Bidding" && (
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                    <span className="mr-1">Timer</span>
                    {[-10, 10, 30].map((d) => <button key={d} disabled={busy} className={`${b("ghost", true)} min-w-14`} onClick={() => run({ action: "timer", deltaSeconds: d }, "Timer adjusted.")}>{d > 0 ? "+" : ""}{d}s</button>)}
                  </div>
                )}

                {panel === "override" && (
                  <form className="space-y-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-3 sm:p-4" onSubmit={(e) => { e.preventDefault(); const t = st.teams.find((x: any) => x.id === ov.teamId); if (!t) return setMsg("Select a team."); run({ action: "override", teamId: ov.teamId, amount: Number(ov.amount), reason: ov.reason }, "Sale recorded (override).", `AUDITED OVERRIDE: sell ${cur.player?.name} to ${t.name} for ${pts(Number(ov.amount))} points?`, { player: cur.player?.name, team: t.name, amount: Number(ov.amount), photo: cur.player?.photoSrc, role: cur.player?.role }).then(() => setPanel("")); }}>
                    <p className="text-sm font-semibold text-red-300">Audited override - assign the player to a team manually</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select required className={field} value={ov.teamId} onChange={(e) => setOv({ ...ov, teamId: e.target.value })} aria-label="Team">
                        <option value="">Select team</option>
                        {st.teams.map((t: any) => <option key={t.id} value={t.id}>{t.name} ({pts(t.remainingPurse)} left)</option>)}
                      </select>
                      <input required type="number" inputMode="numeric" min={cur.basePrice} className={field} placeholder={`Amount (min ${cur.basePrice})`} value={ov.amount} onChange={(e) => setOv({ ...ov, amount: e.target.value })} />
                    </div>
                    <input required minLength={5} maxLength={300} className={`${field} w-full`} placeholder="Reason (recorded in the audit log)" value={ov.reason} onChange={(e) => setOv({ ...ov, reason: e.target.value })} />
                    <button disabled={busy} className={`${b("gold")} w-full sm:w-auto`}>Record override sale</button>
                  </form>
                )}
              </div>
            )}

            {/* ---- sticky action bar (stays reachable on phones) ---- */}
            {cur && (
              <div className="sticky bottom-0 z-20 rounded-b-3xl border-t border-gold-500/20 bg-navy-950/95 p-3 backdrop-blur-md sm:p-4">
                <div className="flex flex-wrap gap-2">
                  {a.phase === "Ready" && <button disabled={busy || !live} className="btn-gold min-h-12 w-full px-5 text-base" onClick={() => run({ action: "startBidding" }, "Bidding open.")}>Start bidding</button>}
                  {a.phase === "Bidding" && (
                    <button disabled={busy || !a.highestBidTeamId} className="min-h-14 w-full rounded-xl bg-pitch-500 px-6 font-display text-2xl font-extrabold tracking-wide text-white shadow-lg shadow-pitch-500/30 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50" onClick={() => run({ action: "sold" }, "Sold!", `Sell ${cur.player?.name} to ${leader?.name} for ${pts(a.currentBid)} points?`, { player: cur.player?.name, team: leader?.name, amount: a.currentBid, photo: cur.player?.photoSrc, role: cur.player?.role })}>SOLD{a.currentBid ? ` · ${pts(a.currentBid)}` : ""}</button>
                  )}
                  {a.phase === "Bidding" && <button disabled={busy} className={`${b("no")} flex-1`} onClick={() => run({ action: "unsold" }, "Marked unsold and added to the unsold queue.", a.currentBid ? undefined : `Mark ${cur.player?.name} as UNSOLD?`)}>Unsold</button>}
                  <button disabled={busy} className={`${b("ghost")} flex-1`} onClick={() => run({ action: "skip" }, "Player skipped (moved to end of queue).", a.currentBid ? undefined : "Skip this player and move to the end of the queue?")}>Skip</button>
                  <button disabled={busy} className={`${b("ghost")} flex-1`} onClick={() => setPanel(panel === "override" ? "" : "override")}>Override</button>
                </div>
              </div>
            )}
          </section>

          {/* ============ right column ============ */}
          <div className="min-w-0 space-y-4">
            {/* next player */}
            <section className={card}>
              <SectionTitle>Select next player</SectionTitle>
              <div className="mt-3 grid grid-cols-2 rounded-xl border border-navy-700 bg-navy-950/50 p-1 text-sm">
                {(["main", "unsold"] as const).map((q) => (
                  <button key={q} onClick={() => { setQueue(q); setPick(""); }} className={`min-h-10 rounded-lg px-2 py-1.5 transition ${queue === q ? "bg-gold-500 font-semibold text-navy-950" : "text-slate-300 hover:text-white"}`}>
                    {q === "main" ? "Main queue" : "Unsold queue"} ({st.pool.filter((p: any) => p.status === "Available" && p.queue === q).length})
                  </button>
                ))}
              </div>
              <select className={`${field} mt-3 w-full`} value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Choose player">
                <option value="">Choose a specific player…</option>
                {queueList.map((p: any) => <option key={p.id} value={p.playerId}>{p.player?.name} · {p.player?.role} · {pts(p.basePrice)}</option>)}
              </select>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <button disabled={busy || !live || a.phase !== "Idle" || !pick} className={b("gold")} onClick={() => run({ action: "select", playerId: pick, queue }, "Player selected.")}>Select</button>
                <button disabled={busy || !live || a.phase !== "Idle"} className={b("ghost")} onClick={() => run({ action: "select", mode: "next", queue }, "Next player selected.")}>Next</button>
                {/* <button disabled={busy || !live || a.phase !== "Idle"} className={b("ghost")} onClick={() => run({ action: "select", mode: "random", queue }, "Random player selected.")}>Random</button> */}
              </div>
              {!live && running && <p className="mt-2 text-xs text-gold-300">Resume the auction to select players.</p>}
              {unsold.length > 0 && (
                <button disabled={busy} className={`${b("ghost")} mt-3 w-full`} onClick={() => run({ action: "requeueUnsold", all: true }, `${unsold.length} unsold player(s) moved to the unsold queue.`, `Move all ${unsold.length} unsold players to the separate unsold queue?`)}>
                  Move {unsold.length} unsold → unsold queue
                </button>
              )}
            </section>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {/* settings */}
              <section className={card}>
                <SectionTitle>Bid settings</SectionTitle>
                <div className="mt-3 flex items-end gap-2">
                  <label className="min-w-0 flex-1 text-sm text-slate-300">Minimum increment
                    <input type="number" inputMode="numeric" min={1} className={`${field} mt-1 w-full`} value={inc} onChange={(e) => setInc(e.target.value)} />
                  </label>
                  <button disabled={busy || !inc || Number(inc) === a.minimumBidIncrement} className={b("ghost")} onClick={() => run({ action: "config", config: { minimumBidIncrement: Number(inc) } }, "Increment saved.")}>Save</button>
                </div>
                <p className="mt-2 text-xs text-slate-500">Timer per player: {a.bidTimerSeconds}s · extends to {a.extendOnBidSeconds}s on late bids (change in Auction setup).</p>
              </section>

              {/* undo */}
              <section className={card}>
                <SectionTitle>Undo last sale</SectionTitle>
                {st.lastSale
                  ? <p className="mt-2 text-sm text-slate-300">{st.lastSale.playerName} → {st.lastSale.teamName} for <b className="text-gold-400">{pts(st.lastSale.amount)}</b></p>
                  : <p className="mt-2 text-sm text-slate-500">No sale to undo.</p>}
                <button disabled={busy || !st.lastSale} className={`${b("no")} mt-3 w-full`} onClick={() => run({ action: "undo" }, "Sale reversed. Purse and roster restored.", `Undo the sale of ${st.lastSale?.playerName}? The team's ${pts(st.lastSale?.amount)} points and roster spot will be restored.`)}>Undo last sale</button>
              </section>
            </div>
          </div>
        </div>

        {/* ============ teams ============ */}
        <section className={card}>
          <SectionTitle>Teams &amp; purses</SectionTitle>

          {/* mobile / tablet: cards */}
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:hidden">
            {st.teams.map((t: any) => {
              const pct = t.initialPurse > 0 ? Math.max(0, Math.min(100, (t.remainingPurse / t.initialPurse) * 100)) : 0;
              const lead = t.id === a.highestBidTeamId;
              return (
                <li key={t.id} className={`min-w-0 rounded-xl border p-3 ${lead ? "border-gold-500/60 bg-gold-500/10" : "border-navy-800 bg-navy-950/40"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate font-semibold text-white">{t.name}</p>
                    {lead && <span className="shrink-0 rounded-full bg-gold-500 px-2 py-0.5 text-[11px] font-bold text-navy-950">Leading</span>}
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-400">Remaining</p>
                      <p className="font-display text-2xl font-bold leading-none text-gold-400">{pts(t.remainingPurse)}</p>
                    </div>
                    <div className="text-right text-xs text-slate-400">
                      <p>Spent <b className="text-slate-200">{pts(t.initialPurse - t.remainingPurse)}</b></p>
                      <p>Players <b className="text-slate-200">{t.playersCount}/{t.playerLimit}</b></p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-navy-800"><div className="h-full rounded-full bg-gold-500" style={{ width: `${pct}%` }} /></div>
                </li>
              );
            })}
          </ul>

          {/* desktop: table */}
          <div className="mt-3 hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400"><tr><th className="py-2 pr-3">Team</th><th className="pr-3">Remaining</th><th className="pr-3">Spent</th><th>Players</th></tr></thead>
              <tbody>
                {st.teams.map((t: any) => (
                  <tr key={t.id} className={`border-t border-navy-800 ${t.id === a.highestBidTeamId ? "bg-gold-500/10" : ""}`}>
                    <td className="py-2 pr-3 font-medium text-white">{t.name}{t.id === a.highestBidTeamId && <span className="ml-2 text-xs text-gold-400">● leading</span>}</td>
                    <td className="pr-3 font-display text-lg text-gold-400">{pts(t.remainingPurse)}</td>
                    <td className="pr-3 text-slate-300">{pts(t.initialPurse - t.remainingPurse)}</td>
                    <td className="text-slate-200">{t.playersCount}/{t.playerLimit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ============ history & audit ============ */}
        <section className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-white">Live bids <span className="text-sm font-normal text-slate-400">(current player)</span></h3>
            <div className="flex gap-2">
              <button className={b("ghost", true)} onClick={() => setPanel(panel === "bids" ? "" : "bids")}>{panel === "bids" ? "Hide history" : "Bid history"}</button>
              <button className={b("ghost", true)} onClick={() => setPanel(panel === "log" ? "" : "log")}>{panel === "log" ? "Hide log" : "Audit log"}</button>
            </div>
          </div>
          {st.currentBids.length === 0 ? <p className="mt-3 text-sm text-slate-500">No bids on the current player.</p> : (
            <ul className="mt-3 space-y-1.5 text-sm">
              {st.currentBids.map((x: any, i: number) => (
                <li key={x.id} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${i === 0 ? "bg-gold-500/10 ring-1 ring-gold-500/30" : "bg-navy-950/40"}`}>
                  <span className="min-w-0 flex-1 truncate text-slate-200">{x.teamName}</span>
                  <span className="font-display text-lg font-bold text-gold-400">{pts(x.amount)}</span>
                  <span className="hidden text-xs text-slate-500 sm:inline">{new Date(x.at).toLocaleTimeString("en-IN")}</span>
                </li>
              ))}
            </ul>
          )}
          {panel === "bids" && (
            <div className="mt-4 max-h-96 overflow-auto rounded-xl border border-navy-800">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="sticky top-0 bg-navy-800 text-slate-300"><tr><th className="p-2">Time</th><th>Player</th><th>Team</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>{history.map((h) => <tr key={h.id} className="border-t border-navy-800"><td className="p-2 text-slate-400">{new Date(h.at).toLocaleString("en-IN")}</td><td className="text-white">{h.playerName}</td><td className="text-slate-200">{h.teamName}</td><td className="text-gold-400">{pts(h.amount)}</td><td className="text-slate-400">{h.status}</td></tr>)}</tbody>
              </table>
            </div>
          )}
          {panel === "log" && (
            <div className="mt-4 max-h-96 overflow-auto rounded-xl border border-navy-800">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="sticky top-0 bg-navy-800 text-slate-300"><tr><th className="p-2">Time</th><th>Action</th><th>Admin</th><th>Details</th></tr></thead>
                <tbody>{logs.map((l) => <tr key={l.id} className="border-t border-navy-800 align-top"><td className="p-2 text-slate-400">{new Date(l.at).toLocaleString("en-IN")}</td><td className="font-mono text-gold-300">{l.action}</td><td className="text-slate-300">{l.adminEmail}</td><td className="break-all text-slate-500">{JSON.stringify(l.details)}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {celebrate && <SoldCelebration data={celebrate} onClose={() => setCelebrate(null)} />}

      {msg && <button type="button" role="status" onClick={() => setMsg("")} className="fixed inset-x-4 bottom-24 z-50 rounded-xl border border-gold-500/40 bg-navy-800 px-4 py-3 text-left text-sm font-medium text-gold-300 shadow-2xl sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-sm">{msg}</button>}
    </main>
  );
}