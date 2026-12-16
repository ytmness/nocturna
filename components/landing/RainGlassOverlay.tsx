"use client";

import { useEffect, useRef } from "react";

type Droplet = {
  x: number;
  y: number;
  r: number;
  opacity: number;
};

type Drip = {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
  maxLen: number;
};

type FineDrop = {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
};

/**
 * Lightweight rain-on-glass overlay: static refraction droplets,
 * occasional running drips, and a subtle fine-rain layer.
 * Pauses when offscreen / tab hidden; static-only under reduced motion.
 */
export function RainGlassOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mq.matches;
    let visible = true;
    let tabVisible = document.visibilityState === "visible";
    let raf = 0;
    let lastTs = 0;
    let drips: Drip[] = [];
    let fine: FineDrop[] = [];
    let droplets: Droplet[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;

    const isMobile = () => window.matchMedia("(max-width: 768px)").matches;

    const seedDroplets = () => {
      const count = isMobile() ? 42 : 70;
      droplets = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * (isMobile() ? 3.2 : 4.5),
        opacity: 0.18 + Math.random() * 0.35,
      }));
    };

    const seedFine = () => {
      const count = isMobile() ? 28 : 48;
      fine = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 6 + Math.random() * 14,
        speed: 90 + Math.random() * 140,
        opacity: 0.08 + Math.random() * 0.12,
      }));
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedDroplets();
      seedFine();
      drips = [];
      drawStatic();
    };

    const drawDroplet = (d: Droplet) => {
      const g = ctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.35, 0, d.x, d.y, d.r);
      g.addColorStop(0, `rgba(255,255,255,${d.opacity * 0.85})`);
      g.addColorStop(0.45, `rgba(220,230,255,${d.opacity * 0.35})`);
      g.addColorStop(1, `rgba(180,190,220,0)`);
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 1.15, 0, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      // tiny highlight
      ctx.beginPath();
      ctx.ellipse(
        d.x - d.r * 0.35,
        d.y - d.r * 0.4,
        d.r * 0.28,
        d.r * 0.18,
        -0.4,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.55, d.opacity + 0.15)})`;
      ctx.fill();
    };

    const drawDrip = (d: Drip) => {
      const grad = ctx.createLinearGradient(d.x, d.y, d.x, d.y + d.len);
      grad.addColorStop(0, `rgba(230,235,255,${d.opacity * 0.15})`);
      grad.addColorStop(0.4, `rgba(210,220,245,${d.opacity * 0.45})`);
      grad.addColorStop(1, `rgba(200,210,240,0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.1;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, d.y + d.len);
      ctx.stroke();

      // bead at tip
      ctx.beginPath();
      ctx.arc(d.x, d.y + d.len, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240,245,255,${d.opacity * 0.55})`;
      ctx.fill();
    };

    const drawFine = (f: FineDrop) => {
      ctx.strokeStyle = `rgba(220,225,245,${f.opacity})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y);
      ctx.lineTo(f.x - 0.4, f.y + f.len);
      ctx.stroke();
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, w, h);
      // soft wet-glass haze
      ctx.fillStyle = "rgba(8,6,18,0.08)";
      ctx.fillRect(0, 0, w, h);
      for (const d of droplets) drawDroplet(d);
    };

    const maybeSpawnDrip = () => {
      const max = isMobile() ? 4 : 8;
      if (drips.length >= max) return;
      if (Math.random() > 0.018) return;
      const source = droplets[Math.floor(Math.random() * droplets.length)];
      if (!source) return;
      drips.push({
        x: source.x + (Math.random() - 0.5) * 2,
        y: source.y,
        len: 4 + Math.random() * 8,
        speed: 55 + Math.random() * 90,
        opacity: 0.25 + Math.random() * 0.35,
        maxLen: 28 + Math.random() * 70,
      });
    };

    const tick = (ts: number) => {
      raf = 0;
      if (!visible || !tabVisible || reducedMotion) return;

      const dt = Math.min(0.048, (ts - lastTs) / 1000 || 0.016);
      lastTs = ts;

      maybeSpawnDrip();

      for (const f of fine) {
        f.y += f.speed * dt;
        if (f.y > h + 20) {
          f.y = -20;
          f.x = Math.random() * w;
        }
      }

      drips = drips.filter((d) => {
        d.y += d.speed * dt;
        d.len = Math.min(d.maxLen, d.len + d.speed * dt * 0.35);
        d.opacity *= 0.997;
        return d.y < h + 40 && d.opacity > 0.04;
      });

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(8,6,18,0.06)";
      ctx.fillRect(0, 0, w, h);

      for (const f of fine) drawFine(f);
      for (const d of droplets) drawDroplet(d);
      for (const d of drips) drawDrip(d);

      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reducedMotion || !visible || !tabVisible) {
        drawStatic();
        return;
      }
      if (!raf) {
        lastTs = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const onMq = () => {
      reducedMotion = mq.matches;
      stop();
      drawStatic();
      start();
    };

    const onVis = () => {
      tabVisible = document.visibilityState === "visible";
      if (tabVisible) start();
      else stop();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    resize();
    start();

    window.addEventListener("resize", resize, { passive: true });
    mq.addEventListener("change", onMq);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener("resize", resize);
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 z-[3] h-full w-full pointer-events-none"
      aria-hidden
    />
  );
}
