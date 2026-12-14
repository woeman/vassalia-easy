import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { LocateFixed, Minus, Plus, Scan } from "lucide-react";
import type { Campaign, Game } from "@/game/types";
import { attackTargets, humanIndex, isAnyCapital, isKey, settleTargets } from "@/game/engine";

type Props = {
  camp: Campaign;
  game: Game;
  selected: number;
  onSelect: (index: number) => void;
};

type View = { x: number; y: number; s: number };
type Box = { minX: number; minY: number; maxX: number; maxY: number };

const EMPTY_FILL: Record<string, string> = {
  F: "var(--color-land-food)",
  M: "var(--color-land-mats)",
  G: "var(--color-land-gold)",
};

export function MapBoard({ camp, game, selected, onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, s: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const moved = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef(0);
  const userMoved = useRef(false);

  const frame = useCallback((box: Box) => {
    const el = wrapRef.current;
    if (!el) return;
    const cw = el.clientWidth;
    const ch = el.clientHeight;
    if (cw < 8 || ch < 8) return;
    const pad = 4;
    const bw = Math.max(12, box.maxX - box.minX + pad * 2);
    const bh = Math.max(12, box.maxY - box.minY + pad * 2);
    const s = Math.min(cw / bw, ch / bh);
    setView({
      x: (cw - bw * s) / 2 - (box.minX - pad) * s,
      y: (ch - bh * s) / 2 - (box.minY - pad) * s,
      s,
    });
  }, []);

  const fitAll = useCallback(() => {
    userMoved.current = false;
    frame({ minX: 0, minY: 0, maxX: camp.w, maxY: camp.h });
  }, [camp.h, camp.w, frame]);

  const fitMine = useCallback(() => {
    const fi = humanIndex(game);
    let minX = camp.w;
    let minY = camp.h;
    let maxX = 0;
    let maxY = 0;
    let any = false;
    game.pv.forEach((t, i) => {
      if (t.o !== fi) return;
      any = true;
      const p = camp.provinces[i];
      minX = Math.min(minX, p.x - 8);
      minY = Math.min(minY, p.y - 8);
      maxX = Math.max(maxX, p.x + 8);
      maxY = Math.max(maxY, p.y + 8);
    });
    userMoved.current = true;
    if (!any) fitAll();
    else frame({ minX, minY, maxX, maxY });
  }, [camp.h, camp.provinces, camp.w, fitAll, frame, game]);

  useEffect(() => {
    fitAll();
  }, [camp.id, fitAll]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      if (!userMoved.current) fitAll();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitAll]);

  const zoomAt = (factor: number) => {
    const el = wrapRef.current;
    if (!el) return;
    userMoved.current = true;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    const v = viewRef.current;
    const next = Math.min(14, Math.max(0.35, v.s * factor));
    const k = next / v.s;
    setView({ s: next, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    if (pointers.current.size >= 2) {
      const pts = [...pointers.current.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinch.current > 0) {
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        const el = wrapRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const cx = mid.x - rect.left;
        const cy = mid.y - rect.top;
        const v = viewRef.current;
        const ns = Math.min(14, Math.max(0.35, v.s * (d / pinch.current)));
        const k = ns / v.s;
        const nv = { s: ns, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k };
        viewRef.current = nv;
        setView(nv);
        userMoved.current = true;
        moved.current = true;
      }
      pinch.current = d;
      return;
    }
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    if (dx * dx + dy * dy > 36) moved.current = true;
    if (!moved.current) return;
    userMoved.current = true;
    const v = viewRef.current;
    const nv = { ...v, x: v.x + dx, y: v.y + dy };
    viewRef.current = nv;
    setView(nv);
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = 0;
  };

  const fi = humanIndex(game);
  const settles = new Set(game.phase === "act" ? settleTargets(game, camp, fi) : []);
  const attacks = new Set(game.phase === "act" ? attackTargets(game, camp, fi) : []);
  const showAllNumbers = camp.provinces.length <= 36 || view.s >= 3.4;
  const paid = new Set(game.paid);

  return (
    <div ref={wrapRef} className="relative h-full min-h-0 w-full touch-none overflow-hidden bg-sea" data-testid="game-map">
      <svg
        width={camp.w}
        height={camp.h}
        viewBox={`0 0 ${camp.w} ${camp.h}`}
        className="absolute top-0 left-0"
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`, transformOrigin: "0 0" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <rect width={camp.w} height={camp.h} fill="var(--color-sea)" />
        {camp.provinces.map((p, i) => {
          const t = game.pv[i];
          const owned = t.o >= 0;
          const fill = owned ? game.f[t.o].col : EMPTY_FILL[p.res];
          const mine = t.o === fi;
          const isSel = selected === i;
          let stroke = "rgba(4, 20, 15, 0.55)";
          let sw = 0.45;
          if (settles.has(i)) {
            stroke = "var(--color-gold-bright)";
            sw = 1.15;
          } else if (attacks.has(i)) {
            stroke = "var(--color-bad)";
            sw = 1;
          } else if (mine) {
            stroke = "var(--color-gold)";
            sw = 0.8;
          }
          if (isSel) {
            stroke = "var(--color-parchment)";
            sw = 1.7;
          }
          const showNum = showAllNumbers || isSel || paid.has(i) || mine;
          return (
            <g key={p.n}>
              <path
                d={p.d}
                fill={fill}
                stroke={fill}
                strokeWidth={1.3}
                strokeLinejoin="round"
                className={paid.has(i) ? "land-paid" : undefined}
              />
              <path
                d={p.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={sw}
                role="button"
                tabIndex={0}
                aria-label={`${p.n}, ${owned ? (mine ? "yours" : game.f[t.o].name) : "empty"}, number ${t.num}`}
                aria-pressed={isSel}
                data-province={p.n}
                onClick={() => {
                  if (moved.current) return;
                  onSelect(i);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(i);
                  }
                }}
              />
              {showNum && (
                <g pointerEvents="none">
                  <circle cx={p.x} cy={p.y} r={2.7} fill="var(--color-parchment)" opacity={0.92} />
                  <text
                    x={p.x}
                    y={p.y + 1.05}
                    textAnchor="middle"
                    fontSize={3.1}
                    fontFamily="Alegreya Sans, sans-serif"
                    fontWeight={700}
                    fill="var(--color-ink-dark)"
                  >
                    {t.num}
                  </text>
                </g>
              )}
              {isAnyCapital(game, i) && (
                <circle cx={p.x} cy={p.y} r={4.4} fill="none" stroke="var(--color-gold-bright)" strokeWidth={0.55} pointerEvents="none" />
              )}
              {isKey(camp, i) && !isAnyCapital(game, i) && showNum && (
                <circle cx={p.x + 3.3} cy={p.y - 3.1} r={1.05} fill="var(--color-gold-bright)" pointerEvents="none" />
              )}
            </g>
          );
        })}
        {selected >= 0 && (
          <text
            x={camp.provinces[selected].x}
            y={camp.provinces[selected].y - 5.2}
            textAnchor="middle"
            fontSize={3.6}
            fontFamily="Alegreya Sans, sans-serif"
            fontWeight={700}
            fill="var(--color-parchment)"
            stroke="rgba(4,20,15,0.85)"
            strokeWidth={0.7}
            paintOrder="stroke"
            pointerEvents="none"
          >
            {camp.provinces[selected].n}
          </text>
        )}
      </svg>
      <div className="absolute top-2 right-2 flex flex-col gap-2">
        <button type="button" className="btn-ghost size-11 min-h-11 p-0" aria-label="Zoom in" onClick={() => zoomAt(1.35)}>
          <Plus className="size-5" />
        </button>
        <button type="button" className="btn-ghost size-11 min-h-11 p-0" aria-label="Zoom out" onClick={() => zoomAt(1 / 1.35)}>
          <Minus className="size-5" />
        </button>
        <button type="button" className="btn-ghost size-11 min-h-11 p-0" aria-label="Show the whole map" onClick={fitAll}>
          <Scan className="size-5" />
        </button>
        <button type="button" className="btn-ghost size-11 min-h-11 p-0" aria-label="Find my lands" onClick={fitMine}>
          <LocateFixed className="size-5" />
        </button>
      </div>
    </div>
  );
}
