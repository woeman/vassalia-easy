import { useEffect, useRef } from "react";

function pub(path: string) {
  const root = import.meta.env.VITE_ASSET_ROOT || import.meta.env.BASE_URL;
  return `${root}${path.replace(/^\//, "")}`;
}

/**
 * Higher-fidelity Living Chronicle title backdrop.
 * Uses the existing hero.jpg as the painted base and overlays
 * complex animated water ripples, drifting clouds, birds, and a moving airship.
 */
export function AnimatedTitleBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = pub("/vassalia/ui/hero.jpg");
    imgRef.current = img;

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Clouds
    const clouds = Array.from({ length: 4 }, () => ({
      x: Math.random() * 1.5 * w,
      y: 0.08 + Math.random() * 0.18,
      speed: 0.12 + Math.random() * 0.18,
      scale: 0.8 + Math.random() * 0.7,
      opacity: 0.25 + Math.random() * 0.3,
    }));

    // Birds
    const birds = Array.from({ length: 6 }, () => ({
      x: Math.random(),
      y: 0.12 + Math.random() * 0.25,
      vx: 0.0008 + Math.random() * 0.0012,
      flap: Math.random() * Math.PI * 2,
      size: 0.012 + Math.random() * 0.008,
    }));

    let t = 0;
    let ready = false;
    img.onload = () => {
      ready = true;
    };

    const draw = () => {
      t += 0.016;
      ctx.clearRect(0, 0, w, h);

      if (ready && img.complete && img.naturalWidth > 0) {
        // Draw the painted hero as cover
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        const dx = (w - dw) / 2;
        const dy = (h - dh) / 2;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        // Fallback gradient while loading
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#4a2c3a");
        g.addColorStop(0.5, "#c9784a");
        g.addColorStop(1, "#e8b86d");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Overlay: subtle darkening for text readability is handled outside

      // Water ripples (assume water is in the lower half of the hero image)
      const waterTop = h * 0.52;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = "rgba(255, 240, 210, 0.35)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 9; i++) {
        const baseY = waterTop + 10 + i * (h * 0.04);
        ctx.beginPath();
        for (let x = 0; x <= w; x += 5) {
          const amp = 3.5 + i * 0.6;
          const y = baseY + Math.sin(x * 0.018 + t * 2.4 + i * 0.65) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Soft specular shimmer on water
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = "rgba(255, 220, 160, 0.08)";
      for (let i = 0; i < 3; i++) {
        const sx = (t * 40 + i * 200) % (w + 100) - 50;
        ctx.beginPath();
        ctx.ellipse(sx, waterTop + 40 + i * 30, 80, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Drifting soft clouds (over the sky area)
      clouds.forEach((c) => {
        c.x += c.speed;
        if (c.x > w + 180) c.x = -180;
        ctx.save();
        ctx.globalAlpha = c.opacity;
        ctx.fillStyle = "#fff6e8";
        const cx = c.x;
        const cy = c.y * h;
        const s = c.scale * 55;
        ctx.beginPath();
        ctx.ellipse(cx, cy, s, s * 0.38, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + s * 0.7, cy + 4, s * 0.8, s * 0.3, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - s * 0.6, cy + 2, s * 0.65, s * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Birds
      birds.forEach((b) => {
        b.x += b.vx;
        if (b.x > 1.1) b.x = -0.1;
        b.flap += 0.28;
        const bx = b.x * w;
        const by = b.y * h;
        const size = b.size * Math.min(w, h);
        const wing = Math.sin(b.flap) * size * 0.9;
        ctx.strokeStyle = "rgba(20, 12, 8, 0.85)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx - size, by - wing);
        ctx.quadraticCurveTo(bx, by, bx + size, by - wing);
        ctx.stroke();
      });

      // Moving airship (over the sky)
      const airProgress = (t * 0.035) % 1.4;
      const airX = (airProgress - 0.2) * w;
      const airY = h * 0.16 + Math.sin(t * 0.3) * 6;
      ctx.save();
      ctx.globalAlpha = 0.85;
      // Envelope
      ctx.fillStyle = "#e8d4b0";
      ctx.beginPath();
      ctx.ellipse(airX, airY, 58, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      // Gondola
      ctx.fillStyle = "#c4a06a";
      ctx.fillRect(airX - 10, airY + 16, 20, 9);
      // Simple tail fin
      ctx.fillStyle = "#d8c098";
      ctx.beginPath();
      ctx.moveTo(airX - 48, airY);
      ctx.lineTo(airX - 68, airY - 7);
      ctx.lineTo(airX - 68, airY + 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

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
