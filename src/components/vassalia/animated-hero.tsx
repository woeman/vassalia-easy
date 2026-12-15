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
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const clouds = Array.from({ length: 6 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: 40 + Math.random() * 120,
      speed: 0.15 + Math.random() * 0.25,
      size: 80 + Math.random() * 100,
      opacity: 0.4 + Math.random() * 0.3,
    }));

    const birds = Array.from({ length: 8 }, () => ({
      x: Math.random() * canvas.width,
      y: 80 + Math.random() * 180,
      speed: 0.4 + Math.random() * 0.6,
      wing: Math.random() * Math.PI * 2,
      size: 3 + Math.random() * 2,
    }));

    const airship = {
      x: canvas.width * 0.7,
      y: 90,
      speed: 0.08,
    };

    const draw = () => {
      time += 0.016;
      const w = canvas.width;
      const h = canvas.height;

      // Sky gradient – golden hour
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, "#3a2a4a");
      sky.addColorStop(0.4, "#d4785a");
      sky.addColorStop(0.7, "#e8a06a");
      sky.addColorStop(1, "#f0c090");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.65);

      // Mountains
      ctx.fillStyle = "#6b4a3a";
      ctx.beginPath();
      ctx.moveTo(0, h * 0.55);
      ctx.lineTo(w * 0.15, h * 0.42);
      ctx.lineTo(w * 0.35, h * 0.48);
      ctx.lineTo(w * 0.55, h * 0.38);
      ctx.lineTo(w * 0.75, h * 0.45);
      ctx.lineTo(w, h * 0.4);
      ctx.lineTo(w, h * 0.65);
      ctx.lineTo(0, h * 0.65);
      ctx.fill();

      // Distant haze
      ctx.fillStyle = "rgba(232, 160, 106, 0.25)";
      ctx.fillRect(0, h * 0.5, w, h * 0.15);

      // Clouds
      clouds.forEach((c) => {
        c.x += c.speed;
        if (c.x > w + 150) c.x = -150;
        ctx.save();
        ctx.globalAlpha = c.opacity;
        ctx.fillStyle = "#f5e7c8";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.size, c.size * 0.4, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + c.size * 0.5, c.y + 10, c.size * 0.7, c.size * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Airship (subtle)
      airship.x += airship.speed;
      if (airship.x > w + 100) airship.x = -100;
      ctx.fillStyle = "#e8d8b8";
      ctx.beginPath();
      ctx.ellipse(airship.x, airship.y, 50, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8b6a4a";
      ctx.fillRect(airship.x - 8, airship.y + 12, 16, 10);

      // Water
      const waterY = h * 0.62;
      const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
      waterGrad.addColorStop(0, "#c4785a");
      waterGrad.addColorStop(0.3, "#a85a4a");
      waterGrad.addColorStop(1, "#4a2a3a");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, waterY, w, h - waterY);

      // Ripples / reflections
      ctx.strokeStyle = "rgba(245, 231, 200, 0.35)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 12; i++) {
        const y = waterY + 20 + i * 28 + Math.sin(time * 1.2 + i) * 4;
        const amp = 8 + Math.sin(time * 0.8 + i * 0.5) * 4;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const wave = Math.sin(x * 0.02 + time * 1.5 + i) * amp;
          if (x === 0) ctx.moveTo(x, y + wave);
          else ctx.lineTo(x, y + wave);
        }
        ctx.stroke();
      }

      // Birds
      birds.forEach((b) => {
        b.x += b.speed;
        b.wing += 0.15;
        if (b.x > w + 20) b.x = -20;
        const flap = Math.sin(b.wing) * 4;
        ctx.strokeStyle = "#2b1a07";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(b.x - 6, b.y + flap);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(b.x + 6, b.y + flap);
        ctx.stroke();
      });

      // Subtle lighthouse / town silhouette on right
      ctx.fillStyle = "rgba(40, 30, 40, 0.6)";
      ctx.fillRect(w * 0.72, h * 0.48, 6, h * 0.14);
      ctx.beginPath();
      ctx.arc(w * 0.75, h * 0.48, 18, Math.PI, 0);
      ctx.fill();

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
      {/* Chronicle framing overlay */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-4 rounded-lg border-2 border-gold/40 shadow-[inset_0_0_40px_rgba(201,166,91,0.15)]" />
        <div className="absolute left-6 top-6 h-8 w-8 border-l-2 border-t-2 border-gold/60" />
        <div className="absolute right-6 top-6 h-8 w-8 border-r-2 border-t-2 border-gold/60" />
        <div className="absolute bottom-6 left-6 h-8 w-8 border-b-2 border-l-2 border-gold/60" />
        <div className="absolute bottom-6 right-6 h-8 w-8 border-b-2 border-r-2 border-gold/60" />
      </div>
    </>
  );
}
