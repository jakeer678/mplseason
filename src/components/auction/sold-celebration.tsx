"use client";

import { useEffect, useRef } from "react";
import { pts } from "./use-auction";

const initials = (name?: string) => (name || "?").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/* ---------- full-screen "SOLD!" celebration: fireworks + confetti ---------- */
export type Celebration = { player: string; team: string; amount: number; photo?: string; role?: string };

export function SoldCelebration({ data, onClose }: { data: Celebration; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("keydown", esc); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0, h = 0, raf = 0, frame = 0;
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = ["#facc15", "#fde047", "#f97316", "#ef4444", "#22c55e", "#38bdf8", "#e879f9", "#ffffff"];
    const rnd = (a: number, b2: number) => a + Math.random() * (b2 - a);
    const pickColor = () => colors[Math.floor(Math.random() * colors.length)];
    type P = { k: "rocket" | "spark" | "confetti"; x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; r: number; vr: number };
    const ps: P[] = [];

    const rocket = () => {
      const x = rnd(w * 0.12, w * 0.88);
      const rise = h * rnd(0.5, 0.82);
      ps.push({ k: "rocket", x, y: h, vx: rnd(-0.8, 0.8), vy: -Math.sqrt(2 * 0.12 * rise), life: 0, max: 999, c: pickColor(), s: 2.5, r: 0, vr: 0 });
    };
    const explode = (x: number, y: number, c: string) => {
      const n = Math.round(rnd(70, 110));
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2, sp = rnd(1.2, 6.5);
        ps.push({ k: "spark", x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 0, max: rnd(55, 95), c: Math.random() < 0.75 ? c : "#ffffff", s: rnd(1.5, 3), r: 0, vr: 0 });
      }
    };
    const confetti = (x: number, y: number, vx: number, vy: number) =>
      ps.push({ k: "confetti", x, y, vx, vy, life: 0, max: 999, c: pickColor(), s: rnd(6, 11), r: rnd(0, 6.28), vr: rnd(-0.25, 0.25) });

    // opening: confetti cannons from both bottom corners + first rockets
    for (let i = 0; i < 70; i++) {
      confetti(0, h, rnd(4, 14), -rnd(10, 22));
      confetti(w, h, -rnd(4, 14), -rnd(10, 22));
    }
    rocket(); rocket(); rocket();

    const loop = () => {
      frame++;
      ctx.clearRect(0, 0, w, h);
      if (frame % 18 === 0) rocket();
      for (let i = 0; i < 2; i++) confetti(rnd(0, w), -12, rnd(-1.5, 1.5), rnd(1.5, 3.5));

      ctx.globalCompositeOperation = "lighter";
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        if (p.k === "rocket") {
          p.vy += 0.12; p.x += p.vx; p.y += p.vy;
          ctx.strokeStyle = p.c; ctx.lineWidth = p.s; ctx.globalAlpha = 0.9;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); ctx.stroke();
          if (p.vy >= -0.4) { explode(p.x, p.y, p.c); ps.splice(i, 1); }
        } else if (p.k === "spark") {
          p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.07; p.x += p.vx; p.y += p.vy; p.life++;
          const alpha = 1 - p.life / p.max;
          if (alpha <= 0) { ps.splice(i, 1); continue; }
          ctx.globalAlpha = alpha; ctx.strokeStyle = p.c; ctx.lineWidth = p.s;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6); ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = "source-over";
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        if (p.k !== "confetti") continue;
        p.vx *= 0.985; p.vy = Math.min(p.vy + 0.18, 4.2); p.x += p.vx + Math.sin((frame + i) / 12) * 0.6; p.y += p.vy; p.r += p.vr;
        if (p.y > h + 20) { ps.splice(i, 1); continue; }
        ctx.globalAlpha = 1; ctx.fillStyle = p.c;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${data.player} sold to ${data.team}`} onClick={() => onClose()}
      className="fixed inset-0 z-[60] grid cursor-pointer place-items-center overflow-hidden bg-navy-950/90 backdrop-blur-sm">
      <style>{`
        @keyframes soldPop{0%{transform:scale(.2) rotate(-6deg);opacity:0}60%{transform:scale(1.12) rotate(2deg);opacity:1}100%{transform:scale(1) rotate(0)}}
        @keyframes soldRise{0%{transform:translateY(24px);opacity:0}100%{transform:translateY(0);opacity:1}}
        @keyframes soldGlow{0%,100%{box-shadow:0 0 30px 4px rgba(250,204,21,.35)}50%{box-shadow:0 0 70px 16px rgba(250,204,21,.65)}}
        @media (prefers-reduced-motion: reduce){.sold-anim{animation:none!important}}
      `}</style>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.22),transparent_60%)]" />
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      <div className="relative mx-4 flex w-full max-w-xl flex-col items-center text-center">
        {data.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.photo} alt="" className="sold-anim h-40 w-40 rounded-full object-cover object-top ring-4 ring-gold-400 sm:h-56 sm:w-56" style={{ animation: "soldPop .7s cubic-bezier(.2,1.2,.4,1) both, soldGlow 1.6s ease-in-out .7s infinite" }} />
        ) : (
          <div className="sold-anim grid h-40 w-40 place-items-center rounded-full bg-navy-800 font-display text-6xl font-extrabold text-gold-400 ring-4 ring-gold-400 sm:h-56 sm:w-56" style={{ animation: "soldPop .7s both" }}>{initials(data.player)}</div>
        )}

        <h2 className="sold-anim mt-5 bg-gradient-to-b from-yellow-100 via-gold-400 to-gold-600 bg-clip-text font-display text-7xl font-extrabold uppercase leading-none tracking-tight text-transparent drop-shadow-[0_4px_24px_rgba(250,204,21,0.5)] sm:text-9xl" style={{ animation: "soldPop .8s cubic-bezier(.2,1.3,.4,1) .15s both" }}>Sold!</h2>

        <p className="sold-anim mt-4 break-words font-display text-3xl font-bold uppercase text-white sm:text-5xl" style={{ animation: "soldRise .6s ease-out .5s both" }}>{data.player}</p>
        {data.role && <p className="sold-anim mt-1 text-sm text-slate-300" style={{ animation: "soldRise .6s ease-out .6s both" }}>{data.role}</p>}

        <div className="sold-anim mt-5 w-full rounded-2xl border border-gold-500/50 bg-navy-900/80 px-4 py-4 sm:px-6" style={{ animation: "soldRise .6s ease-out .75s both" }}>
          <p className="text-sm text-slate-300">goes to</p>
          <p className="truncate font-display text-3xl font-extrabold text-green-300 sm:text-4xl">{data.team}</p>
          <p className="mt-2 font-display text-5xl font-extrabold tabular-nums text-gold-400 sm:text-6xl">{pts(data.amount)} <span className="text-lg font-semibold text-slate-300">pts</span></p>
        </div>

        <button type="button" onClick={(e) => { e.stopPropagation(); onClose(); }} className="mt-6 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm font-semibold text-white hover:bg-white/20">Close</button>
        <p className="mt-2 text-xs text-slate-400">Tap anywhere to close</p>
      </div>
    </div>
  );
}

