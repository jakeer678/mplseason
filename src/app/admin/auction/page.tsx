"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/* ---------- style tokens ---------- */
const btn = "inline-flex items-center justify-center gap-2 rounded-xl border font-semibold transition active:scale-[.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100";
const kind = {
  ghost: "border-navy-700 bg-navy-800 text-slate-200 hover:border-slate-500",
  ok: "border-pitch-500/40 bg-pitch-500/10 text-green-300 hover:bg-pitch-500 hover:text-white",
  no: "border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500 hover:text-white",
};
const b = (k: keyof typeof kind, sm = false) => `${btn} ${sm ? "min-h-9 px-3 text-xs" : "min-h-11 px-4 text-sm"} ${kind[k]}`;
const card = "rounded-2xl border border-navy-700 bg-navy-900 p-4 sm:p-5";
const field = "input text-base";
const label = "block text-sm font-medium text-slate-300";
const sheetBackdrop = "backdrop-in fixed inset-0 z-40 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4";
const sheet = "sheet-in max-h-[92vh] w-full max-w-lg overflow-auto rounded-t-3xl border border-navy-700 bg-navy-900 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6";
const pts = (n: number) => Number(n || 0).toLocaleString("en-IN");
const genPw = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x % 54]).join("");
const tone: Record<string, string> = { Available: "text-slate-300", Live: "text-gold-400", Sold: "text-green-300", Unsold: "text-red-300" };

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

const chip: Record<string, string> = {
  Available: "bg-slate-400/10 text-slate-300 ring-slate-400/30",
  Live: "bg-gold-500/15 text-gold-300 ring-gold-500/30",
  Sold: "bg-pitch-500/20 text-green-300 ring-pitch-500/40",
  Unsold: "bg-red-500/15 text-red-300 ring-red-500/30",
};

const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);
const ICONS = {
  config: "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6",
  teams: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  pool: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  back: "M15 5l-7 7 7 7",
  plus: "M12 5v14M5 12h14",
  lock: "M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z",
  check: "M5 12l5 5 9-10",
};

function Bar({ pct, className = "bg-gold-400" }: { pct: number; className?: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-navy-800">
      <div className={`fillbar h-full rounded-full ${className}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  );
}

function Field({ title, hint, locked, children }: { title: string; hint?: string; locked?: boolean; children: React.ReactNode }) {
  return (
    <label className={label}>
      <span className="flex items-center gap-1.5">
        {title}
        {locked && <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-gold-300"><Icon d={ICONS.lock} size={10} />Locked</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

export default function AuctionSetup() {
  const router = useRouter();
  const [st, setSt] = useState<any>(null);
  const [tab, setTab] = useState<"config" | "teams" | "pool">("config");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [team, setTeam] = useState<any | null>(null); // null = closed, {} = new, {id..} = edit
  const [teamErr, setTeamErr] = useState("");
  const [cfg, setCfg] = useState<any>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [price, setPrice] = useState("");
  const [q, setQ] = useState("");
  const [poolFilter, setPoolFilter] = useState("");
  const [shownPw, setShownPw] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/auction", { cache: "no-store" });
    if (r.status === 401) return router.push("/admin/login");
    const j = await r.json();
    setSt(j);
    setCfg((c: any) => c ?? {
      name: j.auction.name, totalTeams: j.auction.totalTeams, initialPurse: j.auction.initialPurse, maxPlayersPerTeam: j.auction.maxPlayersPerTeam,
      minimumBidIncrement: j.auction.minimumBidIncrement, defaultBasePrice: j.auction.defaultBasePrice,
      bidTimerSeconds: j.auction.bidTimerSeconds, extendOnBidSeconds: j.auction.extendOnBidSeconds,
    });
  }, [router]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 5000); return () => clearTimeout(t); }, [msg]);

  // lock page scroll behind the team sheet
  useEffect(() => {
    if (!team) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [team]);

  async function call(url: string, method: string, body?: any, okMsg = "Saved.") {
    setBusy(true);
    try {
      const r = await fetch(url, { method, headers: body instanceof FormData ? undefined : { "Content-Type": "application/json" }, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg(j.error || "Request failed."); return { ok: false, error: j.error as string }; }
      setMsg(okMsg); await load(); return { ok: true, data: j };
    } catch { setMsg("Network error. Try again."); return { ok: false, error: "Network error." }; }
    finally { setBusy(false); }
  }

  if (!st || !cfg) return (
    <main className="grid min-h-screen place-items-center bg-navy-950 px-4 text-slate-400">
      <div className="flex flex-col items-center gap-3">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-navy-700 border-t-gold-400" />
        <span className="text-sm">Loading auction setup…</span>
      </div>
    </main>
  );

  const a = st.auction;
  const configuredTotalTeams = cfg?.totalTeams !== undefined && cfg?.totalTeams !== ""
    ? Number(cfg.totalTeams)
    : a.totalTeams;
  const locked = a.status !== "NotStarted";
  const full = st.teams.length >= configuredTotalTeams;
  const poolFiltered = st.pool.filter((p: any) =>
    (!q || `${p.player?.name} ${p.player?.registrationId}`.toLowerCase().includes(q.toLowerCase())) &&
    (!poolFilter || p.status === poolFilter));
  const poolCount = (s: string) => st.pool.filter((p: any) => p.status === s).length;
  const readiness: [string, boolean][] = [
    [`At least 2 teams (${st.teams.length})`, st.teams.length >= 2],
    [`Players in pool (${st.pool.length})`, st.pool.length > 0],
    ["Configuration saved", true],
  ];
  const readyCount = readiness.filter(([, ok]) => ok).length;
  const tabs: [typeof tab, string, string, string][] = [
    ["config", "Configuration", "Config", ICONS.config],
    ["teams", `Teams (${st.teams.length}/${configuredTotalTeams})`, `Teams ${st.teams.length}/${configuredTotalTeams}`, ICONS.teams],
    ["pool", `Player pool (${st.pool.length})`, `Pool ${st.pool.length}`, ICONS.pool],
  ];

  async function saveTeam(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setTeamErr("");
    const fd = new FormData(e.currentTarget);
    if (!fd.get("password")) fd.delete("password");
    if (team.id && locked) { fd.delete("teamName"); fd.delete("logo"); }
    const r = await call(team.id ? `/api/admin/auction/teams/${team.id}` : "/api/admin/auction/teams", team.id ? "PATCH" : "POST", fd, team.id ? "Team updated." : "Team created.");
    if (r.ok) { if (fd.get("password")) setShownPw(`${fd.get("ownerEmail")} / ${fd.get("password")}`); setTeam(null); } else setTeamErr(r.error || "Could not save.");
  }

  // Inline base-price editor (a function, not a component, so inputs keep focus)
  const basePriceInput = (p: any) =>
    p.status === "Available"
      ? <input key={p.id + p.basePrice} type="number" min={1} defaultValue={p.basePrice} aria-label={`Base price for ${p.player?.name}`} className="input !w-24 !px-2 !py-1.5 text-sm" onBlur={(e) => Number(e.target.value) !== p.basePrice && call("/api/admin/auction/pool", "PATCH", { playerId: p.playerId, basePrice: Number(e.target.value) }, "Base price updated.")} />
      : <span className="text-slate-300">{pts(p.basePrice)}</span>;
  const removeBtn = (p: any, cls = "") =>
    p.status === "Available" && <button disabled={busy} className={`${b("no", true)} ${cls}`} onClick={() => call("/api/admin/auction/pool", "DELETE", { playerId: p.playerId }, "Removed from pool.")}>Remove</button>;

  return (
    <main className="min-h-screen bg-gradient-to-b from-navy-900 to-navy-950 pb-28 sm:pb-16">
      <style>{`
        @keyframes rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes sheetUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: none; } }
        @keyframes sheetPop { from { opacity: 0; transform: translateY(12px) scale(.97); } to { opacity: 1; transform: none; } }
        @keyframes toast { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
        @keyframes grow { from { width: 0; } }
        @keyframes pulse-dot { 0%,100% { opacity: 1; } 50% { opacity: .35; } }
        @keyframes ac-marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        @keyframes ac-shine { from { background-position: 0% 50% } to { background-position: 200% 50% } }
        .rise { opacity: 0; animation: rise .5s cubic-bezier(.2,.7,.2,1) forwards; }
        .backdrop-in { animation: fade .2s ease-out; }
        .sheet-in { animation: sheetUp .32s cubic-bezier(.2,.8,.2,1); }
        .ac-track { animation: ac-marquee 28s linear infinite; will-change: transform }
        .ac-strip:hover .ac-track, .ac-strip:focus-within .ac-track { animation-play-state: paused }
        .ac-name {
          background: linear-gradient(90deg, #facc15, #fff7d1, #facc15, #fff7d1, #facc15);
          background-size: 200% 100%;
          -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: ac-shine 4s linear infinite;
        }
        @media (min-width: 640px) { .sheet-in { animation-name: sheetPop; } }
        .toast-in { animation: toast .3s cubic-bezier(.2,.8,.2,1); }
        .fillbar { animation: grow 1s cubic-bezier(.2,.7,.2,1); transition: width .6s ease; }
        .no-scrollbar { scrollbar-width: none; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        @media (prefers-reduced-motion: reduce) {
          .rise { opacity: 1; animation: none; }
          .backdrop-in, .sheet-in, .toast-in, .fillbar, .ac-track, .ac-name { animation: none !important; }
          .ac-name { color: #facc15; background: none }
        }
      `}</style>

      {/* ================= HEADER ================= */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-navy-950/90 backdrop-blur-md">
        <div
          className="ac-strip relative  h-6 pb-[10px] overflow-hidden border-b border-gold-400/20 bg-gradient-to-r from-gold-400/10 via-gold-400/5 to-gold-400/10"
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

        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link href="/admin" className="inline-flex min-h-8 items-center gap-1 rounded-lg text-xs font-medium text-slate-400 transition hover:text-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400">
                <Icon d={ICONS.back} size={16} />Committee dashboard
              </Link>
              <h1 className="truncate font-display text-xl font-bold text-white sm:text-2xl">Auction management</h1>
            </div>
            <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-navy-800 px-3 py-1 text-xs font-semibold text-gold-300 ring-1 ring-gold-500/30">
              <span className={`h-1.5 w-1.5 rounded-full bg-gold-400 ${a.status === "Live" ? "" : "opacity-60"}`} style={a.status === "Live" ? { animation: "pulse-dot 1.2s infinite" } : undefined} />
              {a.status === "NotStarted" ? "Not started" : a.status}
            </span>
          </div>
          <nav aria-label="Auction actions" className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <Link href="/admin/auction/control" className="btn-gold inline-flex min-h-5 shrink-0 items-center px-4 text-sm">Open control panel</Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {/* ================= READINESS ================= */}
        <section aria-label="Readiness" className="rise grid gap-4 rounded-2xl border border-navy-700 bg-navy-900 p-4 sm:p-5 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-white">{readyCount === readiness.length ? "Ready to start" : "Setup checklist"}</h2>
              <span className="text-sm tabular-nums text-slate-400">{readyCount}/{readiness.length}</span>
            </div>
            <div className="mt-2"><Bar pct={(readyCount / readiness.length) * 100} className={readyCount === readiness.length ? "bg-green-400" : "bg-gold-400"} /></div>
            <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-3">
              {readiness.map(([t, ok]) => (
                <li key={t} className={`flex items-center gap-2 text-sm ${ok ? "text-green-300" : "text-slate-400"}`}>
                  <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${ok ? "bg-green-400/20" : "bg-navy-800"}`}>{ok ? <Icon d={ICONS.check} size={12} /> : <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />}</span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-navy-950/60 px-4 py-3 lg:text-right">
            <p className="text-xs text-slate-400">Total points in play</p>
            <p className="font-display text-2xl font-bold tabular-nums text-gold-400">{pts(configuredTotalTeams * a.initialPurse)}</p>
          </div>
        </section>

        {/* ================= TABS (tablet and desktop) ================= */}
        <div role="tablist" aria-label="Sections" className="mt-4 hidden w-full rounded-xl border border-navy-700 bg-navy-900 p-1 text-sm sm:inline-flex sm:w-auto">
          {tabs.map(([k, t, , ic]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 ${tab === k ? "bg-gold-500 font-semibold text-navy-950" : "text-slate-300 hover:text-white"}`}>
              <Icon d={ic} size={16} />{t}
            </button>
          ))}
        </div>

        <div key={tab} className="rise" style={{ animationDuration: ".4s" }}>
          {/* ================= CONFIG ================= */}
          {tab === "config" && (
            <form className="mt-4 space-y-3" onSubmit={(e) => { e.preventDefault(); const c: any = { ...cfg }; if (locked) { delete c.totalTeams; delete c.initialPurse; delete c.maxPlayersPerTeam; } call("/api/admin/auction", "PUT", c, "Configuration saved."); }}>
              <section className={`${card} space-y-4`}>
                <h2 className="font-display text-lg font-bold text-white">Basics</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Field title="Auction name"><input className={`${field} mt-1.5`} value={cfg.name} onChange={(e) => setCfg({ ...cfg, name: e.target.value })} required minLength={3} maxLength={120} /></Field>
                  </div>
                  <Field title="Total teams" hint="Minimum 2 teams required. You can increase this as needed before the auction starts."><input type="number" inputMode="numeric" min={2} max={50} className={`${field} mt-1.5`} value={cfg.totalTeams ?? a.totalTeams} disabled={locked} onChange={(e) => setCfg({ ...cfg, totalTeams: e.target.value })} /></Field>
                </div>
              </section>

              <section className={`${card} space-y-4`}>
                <h2 className="font-display text-lg font-bold text-white">Purse and squad</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field title="Initial purse per team (points)" locked={locked}><input type="number" inputMode="numeric" min={100} className={`${field} mt-1.5`} value={cfg.initialPurse} disabled={locked} onChange={(e) => setCfg({ ...cfg, initialPurse: e.target.value })} /></Field>
                  <Field title="Maximum players per team" locked={locked}><input type="number" inputMode="numeric" min={1} max={50} className={`${field} mt-1.5`} value={cfg.maxPlayersPerTeam} disabled={locked} onChange={(e) => setCfg({ ...cfg, maxPlayersPerTeam: e.target.value })} /></Field>
                </div>
                {locked && <p className="text-sm text-gold-300">Purse and squad size are locked once the auction has started.</p>}
              </section>

              <section className={`${card} space-y-4`}>
                <h2 className="font-display text-lg font-bold text-white">Bidding rules</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field title="Minimum bid increment"><input type="number" inputMode="numeric" min={1} className={`${field} mt-1.5`} value={cfg.minimumBidIncrement} onChange={(e) => setCfg({ ...cfg, minimumBidIncrement: e.target.value })} /></Field>
                  <Field title="Default player base price"><input type="number" inputMode="numeric" min={1} className={`${field} mt-1.5`} value={cfg.defaultBasePrice} onChange={(e) => setCfg({ ...cfg, defaultBasePrice: e.target.value })} /></Field>
                  <Field title="Bid timer per player (seconds)"><input type="number" inputMode="numeric" min={5} max={900} className={`${field} mt-1.5`} value={cfg.bidTimerSeconds} onChange={(e) => setCfg({ ...cfg, bidTimerSeconds: e.target.value })} /></Field>
                  <Field title="Extend timer to (seconds) when a bid lands late"><input type="number" inputMode="numeric" min={0} max={300} className={`${field} mt-1.5`} value={cfg.extendOnBidSeconds} onChange={(e) => setCfg({ ...cfg, extendOnBidSeconds: e.target.value })} /></Field>
                </div>
              </section>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button disabled={busy} className="btn-gold min-h-12 justify-center px-6 sm:min-w-56">{busy ? "Saving…" : "Save configuration"}</button>
              </div>

              {a.status !== "NotStarted" && (
                <section className="rounded-2xl border border-red-500/30 bg-red-500/5 p-4 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-5">
                  <div>
                    <h2 className="font-display text-lg font-bold text-red-200">Reset auction</h2>
                    <p className="mt-1 text-sm text-slate-400">Wipes all bids and sales and restores every purse. This cannot be undone.</p>
                  </div>
                  <button type="button" disabled={busy} className={`${b("no")} mt-3 w-full shrink-0 sm:mt-0 sm:w-auto`} onClick={() => { const t = prompt("This wipes ALL bids and sales and restores every purse. Type RESET to confirm."); if (t) call("/api/admin/auction/control", "POST", { action: "reset", confirm: t }, "Auction reset."); }}>Reset auction (dry-run cleanup)</button>
                </section>
              )}
            </form>
          )}

          {/* ================= TEAMS ================= */}
          {tab === "teams" && (
            <section className="mt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-400">Owner emails are the team logins. Contact details are private and never shown publicly.</p>
                <button disabled={locked || full} className="btn-gold min-h-11 shrink-0 gap-2 px-4 text-sm" onClick={() => { setTeamErr(""); setTeam({}); }}>
                  <Icon d={ICONS.plus} size={16} />Add team
                </button>
              </div>
              {(locked || full) && <p className="mt-2 text-xs text-slate-500">{locked ? "Teams can't be added after the auction starts." : `All ${configuredTotalTeams} team slots are filled.`}</p>}

              {shownPw && (
                <div className="toast-in mt-3 rounded-xl border border-gold-500/40 bg-gold-500/10 p-3 text-sm text-gold-200">
                  <p className="text-xs text-gold-300">Login to share with the owner (shown once)</p>
                  <p className="mt-1 break-all font-mono font-bold select-all">{shownPw}</p>
                  <div className="mt-2 flex gap-2">
                    <button className={b("ghost", true)} onClick={() => { navigator.clipboard?.writeText(shownPw); setMsg("Login copied."); }}>Copy</button>
                    <button className={b("ghost", true)} onClick={() => setShownPw("")}>Hide</button>
                  </div>
                </div>
              )}

              <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {st.teams.map((t: any, i: number) => {
                  const purse = t.initialPurse ? (t.remainingPurse / t.initialPurse) * 100 : 0;
                  const squad = t.playerLimit ? (t.playersCount / t.playerLimit) * 100 : 0;
                  return (
                    <li key={t.id} className={`${card} rise`} style={{ animationDelay: `${i * 60}ms` }}>
                      <div className="flex items-center gap-3">
                        {t.logoSrc // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={t.logoSrc} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-navy-800 object-cover ring-1 ring-white/10" />
                          : <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-navy-800 font-display text-xl text-gold-400">{t.number}</div>}
                        <div className="min-w-0"><h3 className="truncate font-display text-lg font-bold text-white">{t.name}</h3><p className="truncate text-xs text-slate-400">{t.ownerName}</p></div>
                      </div>

                      <div className="mt-4 space-y-3">
                        <div>
                          <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">Purse left</span><span className="tabular-nums text-gold-400">{pts(t.remainingPurse)} / {pts(t.initialPurse)}</span></div>
                          <Bar pct={purse} />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">Players</span><span className="tabular-nums text-slate-200">{t.playersCount} / {t.playerLimit}</span></div>
                          <Bar pct={squad} className="bg-slate-300/70" />
                        </div>
                      </div>

                      <dl className="mt-3 space-y-1 rounded-xl bg-navy-950/50 p-3 text-xs text-slate-400">
                        <div className="flex justify-between gap-3"><dt>Login</dt><dd className="truncate text-slate-200">{t.ownerEmail}</dd></div>
                        <div className="flex justify-between gap-3"><dt>Contact</dt><dd className="text-slate-200">{t.ownerContact}</dd></div>
                      </dl>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button className={b("ghost", true)} onClick={() => { setTeamErr(""); setTeam(t); }}>Edit</button>
                        <button disabled={locked} className={b("no", true)} onClick={() => confirm(`Delete ${t.name}?`) && call(`/api/admin/auction/teams/${t.id}`, "DELETE", undefined, "Team deleted.")}>Delete</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {st.teams.length === 0 && (
                <div className="mt-4 rounded-2xl border border-dashed border-navy-700 bg-navy-900/50 p-8 text-center">
                  <p className="font-display text-lg font-bold text-white">No teams yet</p>
                  <p className="mt-1 text-sm text-slate-400">Add at least 2 teams to be able to start the auction.</p>
                </div>
              )}
            </section>
          )}

          {/* ================= POOL ================= */}
          {tab === "pool" && (
            <section className="mt-4 space-y-4">
              <div className={card}>
                <h2 className="font-display text-lg font-bold text-white">Add approved players to the auction</h2>
                <p className="mt-1 text-sm text-slate-400">Only players with status Approved can be auctioned. Registration records are reused, never copied. <b className="text-slate-200">{st.candidates.length}</b> approved player(s) not yet in the pool.</p>
                <div className="mt-3 grid gap-2 sm:flex sm:flex-wrap sm:items-end">
                  <Field title="Base price"><input type="number" inputMode="numeric" min={1} className={`${field} mt-1 sm:w-40`} placeholder={String(a.defaultBasePrice)} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
                  <div className="grid grid-cols-2 gap-2 sm:flex">
                    <button disabled={busy || !st.candidates.length} className="btn-gold min-h-11 px-4 text-sm" onClick={() => call("/api/admin/auction/pool", "POST", { all: true, basePrice: price }, "Players added.")}>Add all {st.candidates.length}</button>
                    <button disabled={busy || !sel.size} className={b("ghost")} onClick={async () => { const r = await call("/api/admin/auction/pool", "POST", { playerIds: [...sel], basePrice: price }, "Players added."); if (r.ok) setSel(new Set()); }}>Add selected ({sel.size})</button>
                  </div>
                </div>
                {st.candidates.length > 0 && (
                  <>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                      <span>{sel.size} selected</span>
                      <button className="rounded px-2 py-1 font-semibold text-gold-300 hover:text-gold-200" onClick={() => setSel(sel.size === st.candidates.length ? new Set() : new Set(st.candidates.map((c: any) => c.id)))}>
                        {sel.size === st.candidates.length ? "Clear selection" : "Select all"}
                      </button>
                    </div>
                    <ul className="mt-1 grid max-h-60 gap-1 overflow-auto rounded-xl border border-navy-800 p-2 sm:grid-cols-2">
                      {st.candidates.map((c: any) => (
                        <li key={c.id}>
                          <label className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-slate-200 transition hover:bg-navy-800 ${sel.has(c.id) ? "bg-navy-800" : ""}`}>
                            <input type="checkbox" className="h-4 w-4 accent-[#f5b301]" checked={sel.has(c.id)} onChange={() => setSel((s) => { const n = new Set(s); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return n; })} />
                            <span className="min-w-0"><span className="block truncate">{c.name}</span><span className="block truncate text-xs text-slate-500">{c.role} · {c.registrationId}</span></span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              <div className={card}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="font-display text-lg font-bold text-white">Auction pool</h2>
                  <input type="search" className={`${field} sm:max-w-xs`} placeholder="Search name or ID" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <div role="tablist" aria-label="Filter pool by status" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                  {([["", "All", st.pool.length], ["Available", "Available", poolCount("Available")], ["Sold", "Sold", poolCount("Sold")], ["Unsold", "Unsold", poolCount("Unsold")]] as [string, string, number][]).map(([v, t, n]) => (
                    <button key={t} role="tab" aria-selected={poolFilter === v} onClick={() => setPoolFilter(v)} className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition active:scale-95 ${poolFilter === v ? "border-gold-400 bg-gold-400 text-navy-950" : "border-navy-700 bg-navy-900 text-slate-300 hover:border-slate-500"}`}>
                      {t}<span className={`rounded-full px-1.5 text-xs tabular-nums ${poolFilter === v ? "bg-navy-950/20" : "bg-navy-800 text-slate-400"}`}>{n}</span>
                    </button>
                  ))}
                </div>

                {/* Mobile + tablet: cards */}
               <ul className="mt-3 grid w-full max-w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:hidden">
  {poolFiltered.map((p: any) => (
    <li
      key={p.id}
      className="min-w-0 max-w-full overflow-hidden rounded-xl border border-navy-800 bg-navy-950/40 p-3"
    >
      {/* Top row: name + status chip */}
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
        <div className="min-w-0 flex-1 basis-40 pt[16px] pb-[16px]">
          <p className="truncate font-semibold text-white">
            <span className="mr-1.5 text-xs font-normal text-slate-500">#{p.order}</span>
            {p.player?.name}
          </p>
          <p className="truncate text-xs text-slate-400 py-[16px]">
            {p.player?.role}  <span className="max-w-full text-green-300 shrink-0 whitespace-normal break-words rounded-full px-2.5 py-0.5 text-xs font">  {p.status}</span>
          </p>
        </div>
        <span
          className={`max-w-full shrink-0 whitespace-normal break-words rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${chip[p.status] ?? ""}`}
        >
        
          {p.queue === "unsold" && p.status === "Available" ? " · unsold queue" : ""}
        </span>
      </div>

      {/* Bottom row: base price + action */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-2 text-sm">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-xs text-slate-500">Base</span>
          <div className="min-w-0">{basePriceInput(p)}</div>
        </div>
        {p.status === "Sold" ? (
          <span className="min-w-0 max-w-full truncate text-green-300">
            {p.winningTeamName} · {pts(p.finalPrice)}
          </span>
        ) : (
          <div className="shrink-0">{removeBtn(p)}</div>
        )}
      </div>
    </li>
  ))}
</ul>

                {/* Desktop: table */}
                <div className="mt-3 hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="text-slate-400"><tr><th className="py-2">#</th><th>Player</th><th>Role</th><th>Base</th><th>Status</th><th>Result</th><th></th></tr></thead>
                    <tbody>
                      {poolFiltered.map((p: any) => (
                        <tr key={p.id} className="border-t border-navy-800 transition-colors hover:bg-navy-800/40">
                          <td className="py-2 text-slate-500">{p.order}</td>
                          <td className="font-medium text-white">{p.player?.name} <span className="font-mono text-xs text-slate-500">{p.player?.registrationId}</span></td>
                          <td className="text-slate-300">{p.player?.role}</td>
                          <td>{basePriceInput(p)}</td>
                          <td className={tone[p.status]}>{p.status}{p.queue === "unsold" && p.status === "Available" ? " (unsold queue)" : ""}</td>
                          <td className="text-slate-300">{p.status === "Sold" ? `${p.winningTeamName} · ${pts(p.finalPrice)}` : "—"}</td>
                          <td>{removeBtn(p)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {poolFiltered.length === 0 && <p className="py-8 text-center text-slate-500">No players in the pool.</p>}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* ================= BOTTOM NAV (phones) ================= */}
      <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
        <div role="tablist" className="mx-auto grid max-w-md grid-cols-3">
          {tabs.map(([k, , short, ic]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition active:scale-95 ${tab === k ? "text-gold-400" : "text-slate-400"}`}>
              {tab === k && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-gold-400" />}
              <Icon d={ic} />{short}
            </button>
          ))}
        </div>
      </nav>

      {/* ================= TEAM FORM ================= */}
      {team && (
        <div className={sheetBackdrop} onClick={() => !busy && setTeam(null)}>
          <form onSubmit={saveTeam} className={`${sheet} space-y-3`} onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto h-1 w-10 rounded-full bg-navy-700 sm:hidden" aria-hidden />
            <h2 className="font-display text-2xl font-bold text-white">{team.id ? "Edit team" : "Add team"}</h2>
            <label className={label}>Team name *<input name="teamName" required minLength={2} maxLength={40} defaultValue={team.name} disabled={!!team.id && locked} className={`${field} mt-1.5`} /></label>
            <label className={label}>Team logo {team.id ? "(leave empty to keep current)" : "(optional)"}
              <input name="logo" type="file" accept="image/jpeg,image/png,image/webp" disabled={!!team.id && locked} className="mt-2 block w-full text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-700 file:px-4 file:py-2.5 file:font-semibold file:text-white" />
            </label>
            <label className={label}>Owner name *<input name="ownerName" required defaultValue={team.ownerName} className={`${field} mt-1.5`} /></label>
            <label className={label}>Owner email (login ID) *<input name="ownerEmail" type="email" required defaultValue={team.ownerEmail} className={`${field} mt-1.5`} /></label>
            <label className={label}>Owner contact number (private) *<input name="ownerContact" type="tel" inputMode="numeric" required defaultValue={team.ownerContact} className={`${field} mt-1.5`} /></label>
            <label className={label}>{team.id ? "Reset password (leave empty to keep)" : "Password *"}
              <div className="mt-1.5 flex gap-2">
                <input name="password" id="pw" type="text" autoComplete="off" minLength={8} maxLength={72} required={!team.id} className={field} />
                <button type="button" className={`${b("ghost")} shrink-0`} onClick={() => { const el = document.getElementById("pw") as HTMLInputElement; el.value = genPw(); }}>Generate</button>
              </div>
            </label>
            {teamErr && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{teamErr}</p>}
            <div className="flex gap-2 pt-1">
              <button disabled={busy} className="btn-gold min-h-12 flex-1 justify-center">{busy ? "Saving…" : "Save team"}</button>
              <button type="button" disabled={busy} className={`${b("ghost")} min-h-12 px-5`} onClick={() => setTeam(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* ================= TOAST ================= */}
      {msg && <button type="button" role="status" onClick={() => setMsg("")} className="toast-in fixed inset-x-4 bottom-20 z-50 rounded-xl border border-gold-500/40 bg-navy-800 px-4 py-3 text-left text-sm font-medium text-gold-300 shadow-2xl sm:bottom-4 sm:left-auto sm:right-4 sm:max-w-sm">{msg}</button>}
    </main>
  );
}