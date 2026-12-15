import { useEffect, useRef } from "react";

/**
 * Living Chronicle title backdrop prototype — more dynamic version.
 * Canvas-based coastal scene with clearly moving water ripples, drifting clouds, flying birds, and a traveling airship.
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

    const clouds = Array.from({ length: 5 }, (_, i) => ({
      x: Math.random() * w,
      y: 30 + Math.random() * (h * 0.22),
      speed: 0.25 + Math.random() * 0.35,
      scale: 0.7 + Math.random() * 0.9,
      opacity: 0.4 + Math.random() * 0.35,
    }));

    const birds = Array.from({ length: 7 }, () => ({
      x: Math.random() * w,
      y: 50 + Math.random() * (h * 0.3),
      vx: 0.8 + Math.random() * 0.9,
      vy: (Math.random() - 0.5) * 0.2,
      flap: Math.random() * Math.PI * 2,
      size: 5 + Math.random() * 4,
    }));

    let t = 0;

    const draw = () => {
      t += 0.02;
      // Brighter golden-hour sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#5a3a4a");
      sky.addColorStop(0.3, "#d4885a");
      sky.addColorStop(0.5, "#f0c080");
      sky.addColorStop(0.65, "#f8e0b0");
      sky.addColorStop(1, "#f5e7c8");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Distant mountains
      ctx.fillStyle = "#9b6e5a";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.52);
      for (let x = 0; x <= w; x += 16) {
        const y = h * 0.4 + Math.sin(x * 0.007 + t * 0.05) * 28 + Math.sin(x * 0.018) * 12;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();

      // Closer coast
      ctx.fillStyle = "#7b5a4a";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.6);
      for (let x = 0; x <= w; x += 12) {
        const y = h * 0.53 + Math.sin(x * 0.012 + 0.5) * 18;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.fill();

      // Water
      const waterTop = h * 0.56;
      const waterGrad = ctx.createLinearGradient(0, waterTop, 0, h);
      waterGrad.addColorStop(0, "#e0b888");
      waterGrad.addColorStop(0.25, "#c09060");
      waterGrad.addColorStop(1, "#6c4e3a");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterTop, w, h - waterTop);

      // Stronger, more visible ripples
      ctx.strokeStyle = "rgba(255, 240, 210, 0.55)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const baseY = waterTop + 15 + i * 22;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const ripple = Math.sin(x * 0.025 + t * 3.2 + i * 0.7) * (5 + i * 0.4);
          if (x === 0) ctx.moveTo(x, baseY + ripple);
          else ctx.lineTo(x, baseY + ripple);
        }
        ctx.stroke();
      }

      // Sky reflection band
      ctx.fillStyle = "rgba(240, 192, 128, 0.22)";
      ctx.fillRect(0, waterTop, w, 50);

      // Clouds — more visible drift
      clouds.forEach((c) => {
        c.x += c.speed;
        if (c.x > w + 140) c.x = -140;
        ctx.save();
        ctx.globalAlpha = c.opacity;
        ctx.fillStyle = "#fff8f0";
        const cx = c.x;
        const cy = c.y;
        const s = c.scale * 48;
        ctx.beginPath();
        ctx.ellipse(cx, cy, s, s * 0.42, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + s * 0.65, cy + 5, s * 0.75, s * 0.32, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - s * 0.55, cy + 3, s * 0.6, s * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Birds
      birds.forEach((b) => {
        b.x += b.vx;
        b.y += b.vy;
        b.flap += 0.3;
        if (b.x > w + 30) {
          b.x = -30;
          b.y = 50 + Math.random() * (h * 0.3);
        }
        const wing = Math.sin(b.flap) * b.size * 1.2;
        ctx.strokeStyle = "#1a100c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.x - b.size * 1.1, b.y - wing);
        ctx.quadraticCurveTo(b.x, b.y, b.x + b.size * 1.1, b.y - wing);
        ctx.stroke();
      });

      // Moving airship / zeppelin — clearly traveling across the sky
      const airX = ((t * 28) % (w + 280)) - 140;
      const airY = h * 0.18 + Math.sin(t * 0.4) * 8;
      ctx.fillStyle = "#f0e0c8";
      ctx.beginPath();
      ctx.ellipse(airX, airY, 62, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Gondola
      ctx.fillStyle = "#c9a65b";
      ctx.fillRect(airX - 12, airY + 18, 24, 10);
      // Simple fins
      ctx.fillStyle = "#d4b888";
      ctx.beginPath();
      ctx.moveTo(airX - 50, airY);
      ctx.lineTo(airX - 70, airY - 8);
      ctx.lineTo(airX - 70, airY + 8);
      ctx.closePath();
      ctx.fill();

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
