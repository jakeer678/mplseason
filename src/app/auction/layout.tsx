"use client";
import "./auction.css";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";



const navItems = [
  { href: "/auction/live", label: "Live", live: true },
  { href: "/auction/results", label: "Results", live: false },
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

function AuctionNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Auction" className="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-navy-900/80 p-1">
      {navItems.map(({ href, label, live }) => {
        const active = pathname === href || pathname?.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold-400 active:scale-95 sm:px-4 ${
              active ? "bg-gold-400 text-navy-950 shadow-md shadow-gold-500/20" : "text-slate-300 hover:bg-navy-800 hover:text-gold-400"
            }`}
          >
            {live && (
              <span className="relative flex h-2 w-2" aria-hidden>
                <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-70 ${active ? "bg-red-600" : "bg-red-500"}`} />
                <span className={`relative inline-flex h-2 w-2 rounded-full ${active ? "bg-red-600" : "bg-red-500"}`} />
              </span>
            )}
            {label}
          </Link>
        );
      })}
    </nav>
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
export default function AuctionLayout({ children }: { children: React.ReactNode }) {
  // A client layout can't export `metadata`, so set the tab title here.
  useEffect(() => {
    document.title = "Live Auction – MALLA B Cricket League Season 2";
  }, []);

  return (
    
    <div className="min-h-screen bg-gradient-to-b from-navy-900 via-navy-950 to-navy-950">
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

        {/* Brand + nav */}
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="MALLA B Cricket League Season 2 home">
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-display text-base font-bold tracking-wide text-white sm:text-lg">
               <span className="text-gold-400">MPL</span>
              </span>
              <span className="block text-[11px] text-slate-400 sm:text-xs">Season 2 Auction</span>
            </span>
          </Link>
          <AuctionNav />
        </div>
      </header>

      {children}
    </div>
  );
}