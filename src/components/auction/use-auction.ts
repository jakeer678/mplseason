"use client";
import { useEffect, useRef, useState } from "react";

export const pts = (n: number | null | undefined) => Number(n || 0).toLocaleString("en-IN");

/**
 * Polls public state. Unchanged responses avoid full state reads, but each poll still invokes a
 * serverless function. `offset` = serverClock - clientClock, so countdowns use server time.
 */
export function useAuctionState(intervalMs = 3000) {
  const [state, setState] = useState<any>(null);
  const [offset, setOffset] = useState(0);
  const [offline, setOffline] = useState(false);
  const ver = useRef(-1);
  const n = useRef(0);

  useEffect(() => {
    let stop = false;
    let running = false;
    let t: ReturnType<typeof setTimeout> | undefined;
    const loop = async () => {
      if (stop || document.hidden || running) return;
      running = true;
      try {
        const t0 = Date.now();
        const full = ++n.current % 30 === 0; // periodic full refresh (catches player edits that don't bump the version)
        const r = await fetch(`/api/auction/state?since=${full ? -1 : ver.current}`, { cache: "no-store" });
        const j = await r.json();
        if (!r.ok) throw new Error();
        setOffset(Date.parse(j.serverTime) - (t0 + Date.now()) / 2);
        if (!j.unchanged) { ver.current = j.version; setState(j); }
        setOffline(false);
      } catch { setOffline(true); }
      finally {
        running = false;
        if (!stop && !document.hidden) t = setTimeout(loop, intervalMs);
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
  }, [intervalMs]);
  return { state, offset, offline };
}

/** Server-synchronised "now", re-rendering ~5x per second. */
export function useServerNow(offset: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, []);
  return now + offset;
}

export function remainingMs(auction: any, serverNow: number): number {
  if (!auction || auction.phase !== "Bidding") return 0;
  if (auction.status === "Paused") return auction.pausedRemainingMs ?? 0;
  return auction.timerEndAt ? Math.max(0, Date.parse(auction.timerEndAt) - serverNow) : 0;
}
