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
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const clouds = Array.from({ length: 5 }, () => ({
      x: Math.random() * window.innerWidth,
      y: 30 + Math.random() * 100,
      speed: 0.2 + Math.random() * 0.3,
      w: 100 + Math.random() * 80,
      h: 30 + Math.random() * 20,
      opacity: 0.55 + Math.random() * 0.25,
    }));

    const birds = Array.from({ length: 7 }, () => ({
      x: Math.random() * window.innerWidth,
      y: 60 + Math.random() * 140,
      speed: 0.6 + Math.random() * 0.5,
      wing: Math.random() * Math.PI * 2,
    }));

    let airshipX = window.innerWidth * 0.65;

    const draw = () => {
      time += 0.018;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Clear
      ctx.clearRect(0, 0, w, h);

      // Sky – bright golden hour
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.58);
      sky.addColorStop(0, "#5a3a5a");
      sky.addColorStop(0.3, "#e07a50");
      sky.addColorStop(0.6, "#f0b070");
      sky.addColorStop(1, "#f8d8a0");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.58);

      // Mountains
      ctx.fillStyle = "#7a5a4a";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.52);
      ctx.lineTo(w * 0.18, h * 0.38);
      ctx.lineTo(w * 0.38, h * 0.46);
      ctx.lineTo(w * 0.58, h * 0.34);
      ctx.lineTo(w * 0.78, h * 0.42);
      ctx.lineTo(w, h * 0.36);
      ctx.lineTo(w, h * 0.58);
      ctx.lineTo(0, h * 0.58);
      ctx.fill();

      // Clouds (drifting)
      clouds.forEach((c) => {
        c.x += c.speed;
        if (c.x > w + 120) c.x = -120;
        ctx.save();
        ctx.globalAlpha = c.opacity;
        ctx.fillStyle = "#fff8e8";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.w, c.h, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + c.w * 0.45, c.y + 8, c.w * 0.65, c.h * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Airship (moving)
      airshipX += 0.35;
      if (airshipX > w + 80) airshipX = -80;
      ctx.fillStyle = "#f0e0c0";
      ctx.beginPath();
      ctx.ellipse(airshipX, 75, 55, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6a4a3a";
      ctx.fillRect(airshipX - 10, 88, 20, 12);
      ctx.fillStyle = "#4a3a2a";
      ctx.fillRect(airshipX - 3, 100, 6, 8);

      // Water
      const waterY = h * 0.55;
      const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
      waterGrad.addColorStop(0, "#d09070");
      waterGrad.addColorStop(0.4, "#b07060");
      waterGrad.addColorStop(1, "#5a3a4a");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterY, w, h - waterY);

      // Moving ripples
      ctx.strokeStyle = "rgba(255, 230, 190, 0.45)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 10; i++) {
        const baseY = waterY + 15 + i * 32;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 6) {
          const wave = Math.sin(x * 0.018 + time * 1.8 + i * 0.7) * (6 + Math.sin(time * 0.6 + i) * 3);
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Birds (flying + flapping)
      birds.forEach((b) => {
        b.x += b.speed;
        b.wing += 0.18;
        if (b.x > w + 30) b.x = -30;
        const flap = Math.sin(b.wing) * 5;
        ctx.strokeStyle = "#1a1008";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(b.x - 8, b.y + flap);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x + 8, b.y + flap);
        ctx.stroke();
      });

      // Town / lighthouse silhouette
      ctx.fillStyle = "rgba(30, 20, 30, 0.55)";
      ctx.fillRect(w * 0.68, h * 0.42, 8, h * 0.13);
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.42, 22, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(w * 0.78, h * 0.46, 40, 6);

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
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-3 rounded-md border border-gold/50" />
        <div className="absolute left-5 top-5 h-7 w-7 border-l-2 border-t-2 border-gold/70" />
        <div className="absolute right-5 top-5 h-7 w-7 border-r-2 border-t-2 border-gold/70" />
        <div className="absolute bottom-5 left-5 h-7 w-7 border-b-2 border-l-2 border-gold/70" />
        <div className="absolute bottom-5 right-5 h-7 w-7 border-b-2 border-r-2 border-gold/70" />
      </div>
    </>
  );
}
