"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type P = {
  _id: string;
  registrationId: string;
  fullName: string;
  mobileNumber: string;
  role: string;
  village: string;
  status: string;
  createdAt: string;
  photoSrc: string;
};

const ROLES = ["Batsman", "Bowler", "All-Rounder", "Wicket Keeper"];
const STATUSES = ["Pending", "Approved", "Rejected"];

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

const tone: Record<string, string> = {
  Pending: "bg-gold-500/15 text-gold-300 ring-gold-500/30",
  Approved: "bg-pitch-500/20 text-green-300 ring-pitch-500/40",
  Rejected: "bg-red-500/15 text-red-300 ring-red-500/30",
};

/* ---------- shared style tokens ---------- */
const btn =
  "inline-flex items-center justify-center rounded-lg border font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400 disabled:cursor-not-allowed disabled:opacity-60";
const size = { md: "min-h-11 px-4 text-sm", sm: "min-h-9 px-2.5 text-xs" };
const kind = {
  ghost: "border-navy-700 bg-navy-800 text-slate-200 hover:border-slate-500",
  ok: "border-pitch-500/40 bg-pitch-500/10 text-green-300 hover:bg-pitch-500 hover:text-white",
  no: "border-red-500/40 bg-red-500/10 text-red-300 hover:bg-red-500 hover:text-white",
};
const b = (k: keyof typeof kind, s: keyof typeof size = "md") => `${btn} ${size[s]} ${kind[k]}`;

const field = "input text-base";
const label = "block text-sm font-medium text-slate-300";
const sheetBackdrop = "fixed inset-0 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4";
const sheet =
  "max-h-[92vh] w-full overflow-auto rounded-t-3xl border border-navy-700 bg-navy-900 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:p-6";

/* ---------- small pieces ---------- */
function Status({ value }: { value: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${tone[value] ?? ""}`}>
      {value}
    </span>
  );
}

function Avatar({ src, className = "h-11 w-11" }: { src: string; className?: string }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" className={`${className} shrink-0 rounded-full object-cover ring-1 ring-white/10`} />
  ) : (
    <div aria-label="No photo" className={`${className} shrink-0 rounded-full bg-navy-700 ring-1 ring-white/10`} />
  );
}

export default function Admin() {
  const router = useRouter();
  const [players, setPlayers] = useState<P[]>([]);
  const [stats, setStats] = useState<any>({ total: 0, roles: {}, status: {} });
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("desc");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const loadRequest = useRef(0);
  const [sel, setSel] = useState<P | null>(null);
  const [edit, setEdit] = useState(false);
  const [full, setFull] = useState(false);
  const [msg, setMsg] = useState("");
  const [closing, setClosing] = useState("");
  const [adding, setAdding] = useState(false);
  const [addBusy, setAddBusy] = useState(false);
  const [addErr, setAddErr] = useState("");

  const load = useCallback(async () => {
    const requestId = ++loadRequest.current;
    setFetching(true);
    try {
      const r = await fetch(`/api/admin/players?${new URLSearchParams({ q, role, status, sort, page: String(page) })}`);
      if (r.status === 401) return router.push("/admin/login");
      const j = await r.json();
      if (requestId !== loadRequest.current) return;
      setPlayers(j.players);
      setStats(j.stats);
      setHasMore(j.hasMore);
      setLoadError(false);
    } catch {
      if (requestId === loadRequest.current) setLoadError(true);
    } finally {
      if (requestId === loadRequest.current) {
        setLoading(false);
        setFetching(false);
      }
    }
  }, [q, role, status, sort, page, router]);

  useEffect(() => {
    const t = setTimeout(load, 500);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    setPage(1);
    setHasMore(false);
  }, [q, role, status, sort]);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((j) => setClosing(j.closingDate || ""));
  }, []);

  // toast auto-dismiss
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(""), 4500);
    return () => clearTimeout(t);
  }, [msg]);

  // lock page scroll behind any open sheet
  const anyOpen = adding || !!sel || full;
  useEffect(() => {
    if (!anyOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [anyOpen]);

  async function act(id: string, body: object) {
    try {
      const r = await fetch(`/api/admin/players/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (r.ok) {
        setMsg("Saved.");
        setEdit(false);
        setSel(null);
        load();
      } else {
        const j = await r.json().catch(() => ({}));
        setMsg(j.error || "Could not save changes.");
      }
    } catch {
      setMsg("Network error. Try again.");
    }
  }

  async function addPlayer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAddBusy(true);
    setAddErr("");
    try {
      const r = await fetch("/api/admin/players/create", { method: "POST", body: new FormData(e.currentTarget) });
      const j = await r.json();
      if (!r.ok) {
        setAddErr(j.error || "Could not add player.");
        return;
      }
      setAdding(false);
      setMsg(`Player added. Registration ID: ${j.registrationId}`);
      load();
    } catch {
      setAddErr("Network error. Check your connection and try again.");
    } finally {
      setAddBusy(false);
    }
  }

  async function del(p: P) {
    if (!confirm(`Delete ${p.fullName} (${p.registrationId})? This cannot be undone.`)) return;
    try {
      await fetch(`/api/admin/players/${p._id}`, { method: "DELETE" });
    } catch {
      setMsg("Network error. Try again.");
    }
    setSel(null);
    load();
  }

  async function saveClosing() {
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ closingDate: closing }),
      });
      setMsg("Closing date saved.");
    } catch {
      setMsg("Network error. Try again.");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  }

  const statusCards: [string, number, string][] = [
    ["Total players", stats.total, "text-white"],
    ["Pending", stats.status.Pending || 0, "text-gold-400"],
    ["Approved", stats.status.Approved || 0, "text-green-300"],
    ["Rejected", stats.status.Rejected || 0, "text-red-300"],
  ];
  const roleCards: [string, number][] = [
    ["Batsmen", stats.roles.Batsman || 0],
    ["Bowlers", stats.roles.Bowler || 0],
    ["All-Rounders", stats.roles["All-Rounder"] || 0],
    ["Wicket Keepers", stats.roles["Wicket Keeper"] || 0],
  ];

  /* Row actions, reused by the mobile cards and the desktop table */
  const Actions = ({ p, s }: { p: P; s: keyof typeof size }) => (
    <>
      <button className={b("ok", s)} onClick={() => act(p._id, { status: "Approved" })}>Approve</button>
      <button className={b("no", s)} onClick={() => act(p._id, { status: "Rejected" })}>Reject</button>
      <button className={b("ghost", s)} onClick={() => { setSel(p); setEdit(false); }}>View</button>
      <button className={b("ghost", s)} onClick={() => { setSel(p); setEdit(true); }}>Edit</button>
      <button className={`${b("no", s)} bg-transparent`} onClick={() => del(p)}>Delete</button>
    </>
  );

  return (
    <main className="min-h-screen bg-gradient-to-b from-navy-900 to-navy-950 pb-16">
      <style>{css}</style>
      {/* ================= HEADER ================= */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-navy-950/85 backdrop-blur-md">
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

        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <Link
              href="/"
              className="mb-1 inline-flex min-h-8 items-center gap-1.5 rounded-lg text-sm font-medium text-slate-300 transition hover:text-gold-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 5l-7 7 7 7" />
              </svg>
              Back to home
            </Link>
            <h1 className="truncate font-display text-xl font-bold text-white sm:text-2xl">Committee dashboard</h1>
            <p className="text-xs text-slate-400">MALLA B Premier League · Season 2</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn-gold min-h-11 flex-1 justify-center px-4 text-sm sm:flex-none"
              onClick={() => { setAddErr(""); setAdding(true); }}
            >
              Add player
            </button>
            <a className={b("ghost")} href="/api/admin/players/print" target="_blank" rel="noopener noreferrer">
              Download approved players PDF
            </a>
            <Link className={b("ghost")} href="/admin/auction">Auction</Link>
            <button className={b("ghost")} onClick={logout}>Log out</button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {/* ================= STATS ================= */}
        <section aria-label="Summary" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statusCards.map(([l, n, c]) => (
            <div key={l} className="rounded-2xl border border-navy-700 bg-navy-900 p-4 sm:p-5">
              <p className={`font-display text-3xl font-bold sm:text-4xl ${c}`}>{n}</p>
              <p className="mt-1 text-sm text-slate-300">{l}</p>
            </div>
          ))}
        </section>

        <section aria-label="Players by role" className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-navy-700 bg-navy-700 sm:grid-cols-4">
          {roleCards.map(([l, n]) => (
            <div key={l} className="flex items-baseline justify-between gap-2 bg-navy-900 px-4 py-3">
              <span className="text-sm text-slate-300">{l}</span>
              <span className="font-display text-xl font-bold text-gold-400">{n}</span>
            </div>
          ))}
        </section>

        {/* ================= CLOSING DATE ================= */}
        <section className="mt-4 flex flex-col gap-3 rounded-2xl border border-navy-700 bg-navy-900 p-4 sm:flex-row sm:items-end">
          <label className={`${label} sm:w-64`}>
            Registration closing date
            <input type="date" value={closing} onChange={(e) => setClosing(e.target.value)} className={`${field} mt-1.5`} />
          </label>
          <button className={b("ghost")} onClick={saveClosing}>Save date</button>
        </section>

        {/* ================= FILTERS ================= */}
        <section aria-label="Filters" className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <input
            className={`${field} col-span-2 lg:col-span-1`}
            type="search"
            placeholder="Search name or mobile"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select className={field} value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role">
            <option value="">All roles</option>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <select className={field} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((r) => <option key={r}>{r}</option>)}
          </select>
          <select className={`${field} col-span-2 lg:col-span-1`} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort order">
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </section>

        <p className="mt-4 text-sm text-slate-400" aria-live="polite">
          {loading ? "Loading players…" : `Showing ${players.length} player${players.length === 1 ? "" : "s"} on page ${page}`}
        </p>

        {/* ================= PLAYERS ================= */}
        {loading ? null : loadError ? (
          <div className="mt-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-center text-red-200" role="alert">
            <p>Could not load players.</p>
            <button type="button" className={`${b("ghost", "sm")} mt-3`} onClick={load}>Try again</button>
          </div>
        ) : players.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-navy-700 bg-navy-900/60 p-8 text-center text-slate-400">
            No players found. Registrations will appear here once players sign up.
          </div>
        ) : (
          <>
            {/* Mobile + tablet: cards */}
            <ul className="mt-3 space-y-3 lg:hidden">
              {players.map((p) => (
                <li key={p._id} className="rounded-2xl border border-navy-700 bg-navy-900 p-4">
                  <div className="flex items-start gap-3">
                    <Avatar src={p.photoSrc} className="h-14 w-14" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="truncate font-semibold text-white">{p.fullName}</h3>
                        <Status value={p.status} />
                      </div>
                      <p className="font-mono text-xs text-slate-400">{p.registrationId}</p>
                    </div>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-slate-500">Role</dt>
                      <dd className="text-slate-200">{p.role}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Village</dt>
                      <dd className="truncate text-slate-200">{p.village || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Mobile</dt>
                      <dd>
                        <a href={`tel:+91${p.mobileNumber}`} className="text-gold-300 underline-offset-2 hover:underline">
                          {p.mobileNumber}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Registered</dt>
                      <dd className="text-slate-200">{new Date(p.createdAt).toLocaleDateString("en-IN")}</dd>
                    </div>
                  </dl>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button className={b("ok")} onClick={() => act(p._id, { status: "Approved" })}>Approve</button>
                    <button className={b("no")} onClick={() => act(p._id, { status: "Rejected" })}>Reject</button>
                    <button className={b("ghost")} onClick={() => { setSel(p); setEdit(false); }}>View</button>
                    <button className={b("ghost")} onClick={() => { setSel(p); setEdit(true); }}>Edit</button>
                    <button className={`${b("no")} col-span-2 bg-transparent`} onClick={() => del(p)}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Desktop: table */}
            <div className="mt-3 hidden overflow-x-auto rounded-2xl border border-navy-700 lg:block">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="bg-navy-800 text-slate-300">
                  <tr>
                    {["Photo", "ID", "Name", "Mobile", "Role", "Village", "Registered", "Status", "Actions"].map((h) => (
                      <th key={h} className="px-3 py-3 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-navy-900/60">
                  {players.map((p) => (
                    <tr key={p._id} className="border-t border-navy-800 hover:bg-navy-900">
                      <td className="px-3 py-2"><Avatar src={p.photoSrc} className="h-10 w-10" /></td>
                      <td className="px-3 py-2 font-mono text-xs text-slate-300">{p.registrationId}</td>
                      <td className="px-3 py-2 font-medium text-white">{p.fullName}</td>
                      <td className="px-3 py-2 text-slate-200">{p.mobileNumber}</td>
                      <td className="px-3 py-2 text-slate-200">{p.role}</td>
                      <td className="px-3 py-2 text-slate-200">{p.village || "—"}</td>
                      <td className="px-3 py-2 text-slate-300">{new Date(p.createdAt).toLocaleDateString("en-IN")}</td>
                      <td className="px-3 py-2"><Status value={p.status} /></td>
                      <td className="whitespace-nowrap px-3 py-2"><div className="flex gap-1"><Actions p={p} s="sm" /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {!loadError && (page > 1 || hasMore) && (
          <nav aria-label="Player list pagination" className="mt-4 flex items-center justify-between gap-3">
            <span className="text-sm text-slate-400">Page {page}</span>
            <div className="flex gap-2">
              <button
                type="button"
                className={b("ghost", "sm")}
                disabled={page === 1 || fetching}
                onClick={() => {
                  setFetching(true);
                  setPage((current) => Math.max(1, current - 1));
                }}
              >
                Previous
              </button>
              <button
                type="button"
                className={b("ghost", "sm")}
                disabled={!hasMore || fetching}
                onClick={() => {
                  setFetching(true);
                  setPage((current) => current + 1);
                }}
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </div>

      {/* ================= TOAST ================= */}
      {msg && (
        <button
          type="button"
          role="status"
          onClick={() => setMsg("")}
          className="fixed inset-x-4 bottom-4 z-50 rounded-xl border border-gold-500/40 bg-navy-800 px-4 py-3 text-left text-sm font-medium text-gold-300 shadow-2xl sm:left-auto sm:right-4 sm:max-w-sm"
        >
          {msg}
        </button>
      )}

      {/* ================= ADD PLAYER ================= */}
      {adding && (
        <div className={`${sheetBackdrop} z-40`} onClick={() => !addBusy && setAdding(false)}>
          <form onSubmit={addPlayer} className={`${sheet} max-w-lg space-y-4`} onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-2xl font-bold text-white">Add player</h2>
            <label className={label}>Full name *
              <input name="fullName" required minLength={2} maxLength={80} autoComplete="off" className={`${field} mt-1.5`} />
            </label>
            <label className={label}>Mobile number *
              <input name="mobileNumber" required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} className={`${field} mt-1.5`} />
            </label>
            <label className={label}>Player role *
              <select name="role" required defaultValue="" className={`${field} mt-1.5`}>
                <option value="" disabled>Select role</option>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
            <label className={label}>Village / location
              <input name="village" maxLength={80} className={`${field} mt-1.5`} />
            </label>
            <label className={label}>Photo <span className="font-normal text-slate-500">(optional, up to 3 MB; stored at 200 KB or less)</span>
              <input
                name="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="mt-2 block w-full text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-navy-700 file:px-4 file:py-2.5 file:font-semibold file:text-white"
              />
            </label>
            {addErr && (
              <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{addErr}</p>
            )}
            <div className="flex gap-2 pt-1">
              <button disabled={addBusy} className="btn-gold min-h-12 flex-1 justify-center disabled:opacity-60">
                {addBusy ? "Adding…" : "Add player"}
              </button>
              <button type="button" disabled={addBusy} className={`${b("ghost")} min-h-12 px-5`} onClick={() => setAdding(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================= VIEW / EDIT ================= */}
      {sel && (
        <div className={`${sheetBackdrop} z-30`} onClick={() => setSel(null)}>
          <div className={`${sheet} max-w-md`} onClick={(e) => e.stopPropagation()}>
            {sel.photoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={sel.photoSrc}
                alt={sel.fullName}
                onClick={() => setFull(true)}
                className="mx-auto h-44 w-44 cursor-zoom-in rounded-2xl object-cover ring-1 ring-white/10 sm:h-48 sm:w-48"
              />
            ) : (
              <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-2xl bg-navy-800 text-sm text-slate-400 sm:h-48 sm:w-48">
                Photo unavailable
              </div>
            )}

            {edit ? (
              <form
                className="mt-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  act(sel._id, Object.fromEntries(new FormData(e.currentTarget)));
                }}
              >
                <label className={label}>Full name
                  <input name="fullName" defaultValue={sel.fullName} required className={`${field} mt-1.5`} />
                </label>
                <label className={label}>Mobile number
                  <input name="mobileNumber" type="tel" inputMode="numeric" defaultValue={sel.mobileNumber} required pattern="[6-9][0-9]{9}" maxLength={10} className={`${field} mt-1.5`} />
                </label>
                <label className={label}>Player role
                  <select name="role" defaultValue={sel.role} className={`${field} mt-1.5`}>
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </label>
                <label className={label}>Village
                  <input name="village" defaultValue={sel.village} placeholder="Village" className={`${field} mt-1.5`} />
                </label>
                <button className="btn-gold min-h-12 w-full justify-center">Save changes</button>
              </form>
            ) : (
              <>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <h2 className="truncate font-display text-2xl font-bold text-white">{sel.fullName}</h2>
                  <Status value={sel.status} />
                </div>
                <dl className="mt-4 divide-y divide-navy-800 rounded-xl border border-navy-700 bg-navy-950/50 text-sm">
                  {([
                    ["Registration ID", sel.registrationId],
                    ["Mobile", sel.mobileNumber],
                    ["Role", sel.role],
                    ["Village", sel.village || "—"],
                    ["Registered", new Date(sel.createdAt).toLocaleString("en-IN")],
                  ] as const).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                      <dt className="text-slate-400">{k}</dt>
                      <dd className="text-right text-white">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button className={b("ok")} onClick={() => act(sel._id, { status: "Approved" })}>Approve</button>
                  <button className={b("no")} onClick={() => act(sel._id, { status: "Rejected" })}>Reject</button>
                  <button className={b("ghost")} onClick={() => setEdit(true)}>Edit</button>
                  <button className={`${b("no")} bg-transparent`} onClick={() => del(sel)}>Delete</button>
                </div>
              </>
            )}
            <button className={`${b("ghost")} mt-3 w-full`} onClick={() => setSel(null)}>Close</button>
          </div>
        </div>
      )}

      {/* ================= FULL PHOTO ================= */}
      {full && sel?.photoSrc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4" onClick={() => setFull(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sel.photoSrc} alt={sel.fullName} className="max-h-full max-w-full object-contain" />
          <button
            type="button"
            aria-label="Close photo"
            className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white"
          >
            ✕
          </button>
        </div>
      )}
    </main>
  );
}