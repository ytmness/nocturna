"use client";

import { useEffect, useRef } from "react";

type Droplet = {
  x: number;
  y: number;
  r: number;
  opacity: number;
  stretch: number;
};

type Drip = {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
  maxLen: number;
  width: number;
  trail: number;
};

/**
 * Rain-on-glass: fewer large refractive droplets, running drip trails,
 * faint condensation haze. No star-like fine speck layer.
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
    let droplets: Droplet[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;

    const isMobile = () => window.matchMedia("(max-width: 768px)").matches;

    const seedDroplets = () => {
      // Fewer, larger beads (2–14px) — reads as glass, not stars
      const count = isMobile() ? 22 : 36;
      droplets = Array.from({ length: count }, () => {
        const t = Math.random();
        // Bias toward mid sizes with a few big ones
        const r =
          t < 0.55
            ? 2 + Math.random() * 3.5
            : t < 0.85
              ? 5.5 + Math.random() * 4
              : 9 + Math.random() * 5;
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r,
          opacity: 0.35 + Math.random() * 0.4,
          stretch: 1.05 + Math.random() * 0.35,
        };
      });
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedDroplets();
      drips = [];
      drawStatic();
    };

    const drawCondensation = () => {
      // Soft wet-glass haze (not a dark plate)
      const haze = ctx.createRadialGradient(
        w * 0.5,
        h * 0.4,
        Math.min(w, h) * 0.15,
        w * 0.5,
        h * 0.45,
        Math.max(w, h) * 0.75
      );
      haze.addColorStop(0, "rgba(200,210,230,0.04)");
      haze.addColorStop(0.55, "rgba(160,170,200,0.07)");
      haze.addColorStop(1, "rgba(120,130,160,0.03)");
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, h);

      // Very soft vertical mist streaks (static condensation)
      ctx.save();
      for (let i = 0; i < (isMobile() ? 5 : 8); i++) {
        const x = ((i + 0.4) / 9) * w + Math.sin(i * 2.1) * 18;
        const g = ctx.createLinearGradient(x, 0, x, h);
        g.addColorStop(0, "rgba(210,220,240,0)");
        g.addColorStop(0.25, "rgba(200,210,235,0.045)");
        g.addColorStop(0.7, "rgba(190,200,225,0.03)");
        g.addColorStop(1, "rgba(180,190,210,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 10, 0, 20, h);
      }
      ctx.restore();
    };

    const drawDroplet = (d: Droplet) => {
      const rx = d.r;
      const ry = d.r * d.stretch;

      // Dark contact edge (glass meniscus)
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 0.4, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(8,10,20,${0.22 + d.opacity * 0.25})`;
      ctx.lineWidth = Math.max(0.8, d.r * 0.12);
      ctx.stroke();

      // Body with refraction hint (cooler center, slight translucency)
      const body = ctx.createRadialGradient(
        d.x - rx * 0.25,
        d.y - ry * 0.35,
        0,
        d.x,
        d.y,
        rx
      );
      body.addColorStop(0, `rgba(255,255,255,${0.55 + d.opacity * 0.25})`);
      body.addColorStop(0.35, `rgba(210,225,255,${0.22 + d.opacity * 0.15})`);
      body.addColorStop(0.75, `rgba(140,155,190,${0.12 + d.opacity * 0.08})`);
      body.addColorStop(1, "rgba(60,70,100,0)");
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();

      // Specular highlight
      ctx.beginPath();
      ctx.ellipse(
        d.x - rx * 0.32,
        d.y - ry * 0.38,
        Math.max(1.2, rx * 0.32),
        Math.max(0.8, ry * 0.18),
        -0.45,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, 0.45 + d.opacity * 0.4)})`;
      ctx.fill();

      // Secondary rim glint
      if (d.r >= 5) {
        ctx.beginPath();
        ctx.ellipse(
          d.x + rx * 0.28,
          d.y + ry * 0.2,
          rx * 0.18,
          ry * 0.1,
          0.5,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = `rgba(230,240,255,${0.2 + d.opacity * 0.15})`;
        ctx.fill();
      }
    };

    const drawDrip = (d: Drip) => {
      // Trail streak behind the bead
      const trailStart = Math.max(0, d.y - d.trail);
      const streak = ctx.createLinearGradient(d.x, trailStart, d.x, d.y + d.len);
      streak.addColorStop(0, "rgba(200,210,235,0)");
      streak.addColorStop(0.35, `rgba(190,205,230,${d.opacity * 0.18})`);
      streak.addColorStop(0.75, `rgba(210,220,245,${d.opacity * 0.4})`);
      streak.addColorStop(1, `rgba(230,235,255,${d.opacity * 0.15})`);
      ctx.strokeStyle = streak;
      ctx.lineWidth = d.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(d.x, trailStart);
      ctx.lineTo(d.x, d.y + d.len);
      ctx.stroke();

      // Edge darkening on streak
      ctx.strokeStyle = `rgba(10,12,24,${d.opacity * 0.12})`;
      ctx.lineWidth = Math.max(0.6, d.width * 0.35);
      ctx.beginPath();
      ctx.moveTo(d.x - d.width * 0.55, trailStart + 4);
      ctx.lineTo(d.x - d.width * 0.55, d.y + d.len);
      ctx.stroke();

      // Tip bead
      const tipR = Math.max(1.8, d.width * 1.35);
      const tip = ctx.createRadialGradient(
        d.x - tipR * 0.3,
        d.y + d.len - tipR * 0.3,
        0,
        d.x,
        d.y + d.len,
        tipR
      );
      tip.addColorStop(0, `rgba(255,255,255,${0.55 + d.opacity * 0.25})`);
      tip.addColorStop(0.55, `rgba(200,215,245,${d.opacity * 0.35})`);
      tip.addColorStop(1, "rgba(80,90,120,0)");
      ctx.beginPath();
      ctx.arc(d.x, d.y + d.len, tipR, 0, Math.PI * 2);
      ctx.fillStyle = tip;
      ctx.fill();
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, w, h);
      drawCondensation();
      for (const d of droplets) drawDroplet(d);
    };

    const maybeSpawnDrip = () => {
      const max = isMobile() ? 7 : 12;
      if (drips.length >= max) return;
      // Higher spawn so several trails are usually visible
      if (Math.random() > 0.07) return;
      const candidates = droplets.filter((d) => d.r >= 3.5);
      const pool = candidates.length > 0 ? candidates : droplets;
      const source = pool[Math.floor(Math.random() * pool.length)];
      if (!source) return;
      drips.push({
        x: source.x + (Math.random() - 0.5) * 1.5,
        y: source.y,
        len: 12 + Math.random() * 22,
        speed: 85 + Math.random() * 130,
        opacity: 0.5 + Math.random() * 0.35,
        maxLen: 55 + Math.random() * 120,
        width: 1.6 + Math.random() * 2.2,
        trail: 28 + Math.random() * 55,
      });
    };

    const tick = (ts: number) => {
      raf = 0;
      if (!visible || !tabVisible || reducedMotion) return;

      const dt = Math.min(0.048, (ts - lastTs) / 1000 || 0.016);
      lastTs = ts;

      maybeSpawnDrip();

      drips = drips.filter((d) => {
        d.y += d.speed * dt;
        d.len = Math.min(d.maxLen, d.len + d.speed * dt * 0.4);
        d.trail = Math.min(90, d.trail + d.speed * dt * 0.25);
        d.opacity *= 0.9965;
        return d.y < h + 50 && d.opacity > 0.05;
      });

      ctx.clearRect(0, 0, w, h);
      drawCondensation();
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
