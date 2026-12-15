import { useEffect, useRef } from "react";

export function AnimatedHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Clouds with multiple blobs for softness
    const clouds = Array.from({ length: 4 }, () => ({
      x: Math.random() * window.innerWidth,
      y: 40 + Math.random() * 90,
      speed: 0.12 + Math.random() * 0.18,
      scale: 0.8 + Math.random() * 0.6,
      opacity: 0.4 + Math.random() * 0.25,
    }));

    // Birds
    const birds = Array.from({ length: 9 }, () => ({
      x: Math.random() * window.innerWidth,
      y: 50 + Math.random() * 160,
      speed: 0.45 + Math.random() * 0.55,
      wing: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
    }));

    let airshipX = -100;
    const airshipSpeed = 0.28;

    function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, alpha: number) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#fff6e0";
      ctx.beginPath();
      ctx.ellipse(x, y, 70 * s, 28 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 40 * s, y + 6, 55 * s, 22 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 35 * s, y + 4, 48 * s, 20 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 10 * s, y - 12, 40 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawAirship(ctx: CanvasRenderingContext2D, x: number, y: number) {
      // Envelope
      ctx.fillStyle = "#f2e0c0";
      ctx.beginPath();
      ctx.ellipse(x, y, 68, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      // Highlights
      ctx.fillStyle = "rgba(255,245,220,0.4)";
      ctx.beginPath();
      ctx.ellipse(x - 10, y - 6, 40, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // Gondola
      ctx.fillStyle = "#5a4030";
      ctx.fillRect(x - 14, y + 18, 28, 11);
      ctx.fillStyle = "#3a2a20";
      ctx.fillRect(x - 8, y + 29, 16, 6);
      // Fins
      ctx.fillStyle = "#d0b890";
      ctx.beginPath();
      ctx.moveTo(x + 55, y);
      ctx.lineTo(x + 78, y - 12);
      ctx.lineTo(x + 78, y + 12);
      ctx.closePath();
      ctx.fill();
    }

    const draw = () => {
      time += 0.014;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Sky with richer gradient + subtle noise-like variation via layers
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.6);
      sky.addColorStop(0, "#4a2a4a");
      sky.addColorStop(0.25, "#c86a48");
      sky.addColorStop(0.5, "#f0a060");
      sky.addColorStop(0.75, "#f8c890");
      sky.addColorStop(1, "#ffe8c0");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Distant atmospheric mountains (layered)
      ctx.fillStyle = "rgba(120, 80, 70, 0.55)";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.48);
      for (let x = 0; x <= w; x += 12) {
        const y = h * 0.48 - Math.sin(x * 0.004 + 1.2) * 28 - Math.sin(x * 0.011) * 12;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h * 0.58);
      ctx.lineTo(0, h * 0.58);
      ctx.fill();

      ctx.fillStyle = "rgba(90, 60, 55, 0.7)";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.52);
      for (let x = 0; x <= w; x += 10) {
        const y = h * 0.52 - Math.sin(x * 0.006 + 0.5) * 18 - Math.sin(x * 0.018) * 7;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h * 0.58);
      ctx.lineTo(0, h * 0.58);
      ctx.fill();

      // Soft clouds
      clouds.forEach((c) => {
        c.x += c.speed;
        if (c.x > w + 160) c.x = -160;
        drawCloud(ctx, c.x, c.y, c.scale, c.opacity);
      });

      // Airship
      airshipX += airshipSpeed;
      if (airshipX > w + 120) airshipX = -120;
      drawAirship(ctx, airshipX, 68 + Math.sin(time * 0.4) * 4);

      // Water base with gradient
      const waterY = h * 0.56;
      const water = ctx.createLinearGradient(0, waterY, 0, h);
      water.addColorStop(0, "#e0a080");
      water.addColorStop(0.25, "#c08070");
      water.addColorStop(0.6, "#6a4a5a");
      water.addColorStop(1, "#3a2a3a");
      ctx.fillStyle = water;
      ctx.fillRect(0, waterY, w, h - waterY);

      // Multi-frequency ripples + reflections
      for (let layer = 0; layer < 3; layer++) {
        ctx.strokeStyle = `rgba(255, 220, 180, ${0.25 - layer * 0.05})`;
        ctx.lineWidth = 1.2 - layer * 0.2;
        for (let i = 0; i < 8; i++) {
          const base = waterY + 8 + layer * 18 + i * 26;
          ctx.beginPath();
          for (let x = 0; x <= w; x += 4) {
            const wave1 = Math.sin(x * 0.012 + time * 1.4 + i + layer) * (4 + layer);
            const wave2 = Math.sin(x * 0.025 + time * 2.1 + i * 0.6) * (2 + layer * 0.5);
            const y = base + wave1 + wave2;
            x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // Specular highlights on water
      ctx.fillStyle = "rgba(255, 240, 200, 0.15)";
      for (let i = 0; i < 6; i++) {
        const hx = (time * 20 + i * 140) % (w + 80) - 40;
        const hy = waterY + 30 + i * 40 + Math.sin(time + i) * 8;
        ctx.beginPath();
        ctx.ellipse(hx, hy, 40, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Birds with better wing shape
      birds.forEach((b) => {
        b.x += b.speed;
        b.wing += 0.14;
        if (b.x > w + 40) b.x = -40;
        const flap = Math.sin(b.wing) * 6;
        ctx.strokeStyle = "#1a1008";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(b.x - 10, b.y + flap);
        ctx.quadraticCurveTo(b.x - 4, b.y - 2, b.x, b.y);
        ctx.quadraticCurveTo(b.x + 4, b.y - 2, b.x + 10, b.y + flap);
        ctx.stroke();
      });

      // Distant city / fortress silhouette with towers
      ctx.fillStyle = "rgba(35, 25, 30, 0.5)";
      const baseX = w * 0.62;
      ctx.fillRect(baseX, h * 0.44, 6, h * 0.12);
      ctx.fillRect(baseX + 18, h * 0.46, 5, h * 0.1);
      ctx.fillRect(baseX + 32, h * 0.43, 7, h * 0.13);
      ctx.beginPath();
      ctx.moveTo(baseX - 8, h * 0.44);
      ctx.lineTo(baseX + 50, h * 0.44);
      ctx.lineTo(baseX + 42, h * 0.48);
      ctx.lineTo(baseX - 4, h * 0.48);
      ctx.fill();

      // Soft vignette / atmosphere
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.4, h * 0.3, w * 0.5, h * 0.5, h * 0.8);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(20,10,10,0.25)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {/* Refined chronicle framing */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-4 rounded-lg border border-gold/40" />
        <div className="absolute left-4 top-4 h-10 w-10 border-l-2 border-t-2 border-gold/60" />
        <div className="absolute right-4 top-4 h-10 w-10 border-r-2 border-t-2 border-gold/60" />
        <div className="absolute bottom-4 left-4 h-10 w-10 border-b-2 border-l-2 border-gold/60" />
        <div className="absolute bottom-4 right-4 h-10 w-10 border-b-2 border-r-2 border-gold/60" />
        {/* Subtle corner ornaments */}
        <div className="absolute left-7 top-7 text-gold/50 text-xs">✦</div>
        <div className="absolute right-7 top-7 text-gold/50 text-xs">✦</div>
      </div>
    </>
  );
}
