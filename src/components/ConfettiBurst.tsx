import React, { useEffect, useRef } from "react";

interface ConfettiBurstProps {
  active: boolean;
  burstKey?: string | number;
  durationMs?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  shape: "rect" | "circle" | "star";
  alpha: number;
}

const COLORS = [
  "#22c55e",
  "#14b8a6",
  "#38bdf8",
  "#facc15",
  "#fb7185",
  "#a855f7",
  "#f97316",
];

export const ConfettiBurst: React.FC<ConfettiBurstProps> = ({
  active,
  burstKey = 1,
  durationMs = 2800,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const cv = canvasRef.current;
    if (!cv) return;
    const parent = cv.parentElement;
    const w = Math.max(240, parent?.clientWidth || 380);
    const h = Math.max(240, parent?.clientHeight || 680);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.width = `${w}px`;
    cv.style.height = `${h}px`;

    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const shapes: Particle["shape"][] = ["rect", "rect", "circle", "star"];
    const particles: Particle[] = [];
    const total = 78;

    for (let i = 0; i < total; i++) {
      // Twin side cannons + gentle top shower
      const side = i % 3;
      let startX = w * 0.5;
      let startY = h * 0.35;
      let vx = (Math.random() - 0.5) * 420;
      let vy = -220 - Math.random() * 260;

      if (side === 0) {
        startX = w * 0.14;
        startY = h * 0.56;
        vx = 90 + Math.random() * 240;
        vy = -340 - Math.random() * 260;
      } else if (side === 1) {
        startX = w * 0.86;
        startY = h * 0.56;
        vx = -90 - Math.random() * 240;
        vy = -340 - Math.random() * 260;
      } else {
        startX = w * (0.15 + Math.random() * 0.7);
        startY = -12 - Math.random() * 40;
        vx = (Math.random() - 0.5) * 140;
        vy = 60 + Math.random() * 140;
      }

      particles.push({
        x: startX,
        y: startY,
        vx,
        vy,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: COLORS[i % COLORS.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 3 + Math.random() * 5,
        shape: shapes[i % shapes.length],
        alpha: 1,
      });
    }

    let raf = 0;
    const start = performance.now();
    let prev = start;

    const drawStar = (c: CanvasRenderingContext2D, r: number) => {
      c.beginPath();
      for (let s = 0; s < 5; s++) {
        const a1 = (s * 2 * Math.PI) / 5 - Math.PI / 2;
        const a2 = a1 + Math.PI / 5;
        c.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        c.lineTo(Math.cos(a2) * (r * 0.45), Math.sin(a2) * (r * 0.45));
      }
      c.closePath();
      c.fill();
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const dt = Math.min(0.035, Math.max(0.004, (now - prev) / 1000));
      prev = now;

      ctx.clearRect(0, 0, w, h);

      const fadeProgress = Math.max(0, (elapsed - durationMs * 0.62) / (durationMs * 0.38));
      let alive = false;

      for (const p of particles) {
        p.vy += 520 * dt;
        p.vx *= 1 - 0.85 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.tilt += p.vTilt * dt;
        p.alpha = Math.max(0, 1 - fadeProgress);

        if (p.alpha <= 0.01 || p.y > h + 30) continue;
        alive = true;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.tilt))));
        ctx.fillStyle = p.color;

        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "star") {
          drawStar(ctx, p.w * 0.65);
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (alive && elapsed < durationMs) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, burstKey, durationMs]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 pointer-events-none z-50"
    />
  );
};
