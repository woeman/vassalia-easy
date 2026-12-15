import { useEffect, useRef } from "react";

/**
 * Living Chronicle title backdrop prototype.
 * Canvas-based coastal scene with moving water ripples, drifting clouds, and flying birds.
 * Golden-hour palette matching the Vassalia romantic historical direction.
 */
export function AnimatedTitleBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Simple cloud and bird particles
    const clouds = Array.from({ length: 6 }, (_, i) => ({
      x: Math.random() * w,
      y: 40 + Math.random() * (h * 0.25),
      speed: 0.08 + Math.random() * 0.12,
      scale: 0.6 + Math.random() * 0.8,
      opacity: 0.35 + Math.random() * 0.3,
    }));

    const birds = Array.from({ length: 8 }, () => ({
      x: Math.random() * w,
      y: 60 + Math.random() * (h * 0.35),
      vx: 0.4 + Math.random() * 0.6,
      vy: (Math.random() - 0.5) * 0.15,
      flap: Math.random() * Math.PI * 2,
      size: 4 + Math.random() * 3,
    }));

    let t = 0;

    const draw = () => {
      t += 0.016;
      // Sky gradient – golden hour
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#4a2c3a");
      sky.addColorStop(0.35, "#c9784a");
      sky.addColorStop(0.55, "#e8b86d");
      sky.addColorStop(1, "#f5e7c8");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Distant mountains
      ctx.fillStyle = "#8b5e4a";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.55);
      for (let x = 0; x <= w; x += 20) {
        const y = h * 0.42 + Math.sin(x * 0.008 + t * 0.1) * 30 + Math.sin(x * 0.02) * 15;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();

      // Closer hills / coast
      ctx.fillStyle = "#6b4a3a";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      for (let x = 0; x <= w; x += 15) {
        const y = h * 0.55 + Math.sin(x * 0.015 + 1) * 20;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();

      // Water with ripples
      const waterTop = h * 0.58;
      const waterGrad = ctx.createLinearGradient(0, waterTop, 0, h);
      waterGrad.addColorStop(0, "#d4a574");
      waterGrad.addColorStop(0.3, "#a67c52");
      waterGrad.addColorStop(1, "#5c3d2e");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterTop, w, h - waterTop);

      // Ripple highlights
      ctx.strokeStyle = "rgba(245, 231, 200, 0.25)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        const y = waterTop + 20 + i * 18 + Math.sin(t * 1.5 + i) * 4;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const ripple = Math.sin(x * 0.03 + t * 2 + i * 0.5) * 3;
          if (x === 0) ctx.moveTo(x, y + ripple);
          else ctx.lineTo(x, y + ripple);
        }
        ctx.stroke();
      }

      // Soft reflection of sky
      ctx.fillStyle = "rgba(232, 184, 109, 0.15)";
      ctx.fillRect(0, waterTop, w, 40);

      // Clouds
      clouds.forEach((c) => {
        c.x += c.speed;
        if (c.x > w + 120) c.x = -120;
        ctx.save();
        ctx.globalAlpha = c.opacity;
        ctx.fillStyle = "#f5e7c8";
        const cx = c.x;
        const cy = c.y;
        const s = c.scale * 40;
        ctx.beginPath();
        ctx.ellipse(cx, cy, s, s * 0.45, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + s * 0.6, cy + 4, s * 0.7, s * 0.35, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - s * 0.5, cy + 2, s * 0.55, s * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Birds
      birds.forEach((b) => {
        b.x += b.vx;
        b.y += b.vy;
        b.flap += 0.25;
        if (b.x > w + 20) {
          b.x = -20;
          b.y = 60 + Math.random() * (h * 0.35);
        }
        const wing = Math.sin(b.flap) * b.size;
        ctx.strokeStyle = "#2a1a14";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(b.x - b.size, b.y - wing);
        ctx.quadraticCurveTo(b.x, b.y, b.x + b.size, b.y - wing);
        ctx.stroke();
      });

      // Distant airship (light alt-history motif)
      const airX = (t * 12) % (w + 200) - 100;
      const airY = h * 0.22;
      ctx.fillStyle = "#e8d5b5";
      ctx.beginPath();
      ctx.ellipse(airX, airY, 48, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c9a65b";
      ctx.fillRect(airX - 8, airY + 14, 16, 8);

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}
