import { useEffect, useRef, type PointerEvent } from "react";
import { matchesDay, type DayKey, type Place } from "@/lib/places";

const X_MIN = -8500;
const X_MAX = 1500;
const Y_MIN = -3000;
const Y_MAX = 8000;
const PAD = 60;
const SPAN = 680;
const BASE = 800;

const INK = "#2b1b0e";
const PARCHMENT = "#f3e5c3";
const LAKE = "#dfd5b8";
const BORDER = "#5c4028";
const INNER = "#8c6b48";
const GRID = "#9e8260";
const RED = "#8b1e1e";
const GOLD = "#b8860b";

function toX(ew: number) {
  return PAD + ((ew - X_MIN) / (X_MAX - X_MIN)) * SPAN;
}
function toY(ns: number) {
  return PAD + ((Y_MAX - ns) / (Y_MAX - Y_MIN)) * SPAN;
}

type Props = {
  places: Place[];
  selectedDay: DayKey;
  today: DayKey;
  onPlace: (place: Place) => void;
  onHover: (place: Place | null) => void;
};

export function MapCanvas({ places, selectedDay, today, onPlace, onHover }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const placesRef = useRef(places);
  placesRef.current = places;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const draw = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dim = Math.min(rect.width, rect.height);
      const scale = dim / BASE;
      const ox = (rect.width - dim) / 2;
      const oy = (rect.height - dim) / 2;
      ctx.clearRect(0, 0, rect.width, rect.height);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);
      paint(ctx, places, selectedDay, today);
      ctx.restore();
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [places, selectedDay, today]);

  const onPointer = (event: PointerEvent<HTMLCanvasElement>) => {
    const place = hit(event);
    if (place) onPlace(place);
  };

  const onMove = (event: PointerEvent<HTMLCanvasElement>) => {
    onHover(hit(event));
  };

  const hit = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return null;
    const rect = parent.getBoundingClientRect();
    const dim = Math.min(rect.width, rect.height);
    const scale = dim / BASE;
    const ox = (rect.width - dim) / 2;
    const oy = (rect.height - dim) / 2;
    const svgX = (event.clientX - rect.left - ox) / scale;
    const svgY = (event.clientY - rect.top - oy) / scale;
    for (const place of placesRef.current) {
      const dx = svgX - toX(place.ew);
      const dy = svgY - toY(place.ns);
      if (Math.hypot(dx, dy) < 28) return place;
    }
    return null;
  };

  return (
    <canvas
      ref={ref}
      className="block h-full w-full touch-none"
      onPointerDown={onPointer}
      onPointerMove={onMove}
      onPointerLeave={() => onHover(null)}
      aria-label="Chicago industry map"
    />
  );
}

function paint(
  ctx: CanvasRenderingContext2D,
  places: Place[],
  selectedDay: DayKey,
  today: DayKey,
) {
  ctx.fillStyle = PARCHMENT;
  ctx.fillRect(0, 0, BASE, BASE);
  strokeRect(ctx, 16, 16, 768, 768, BORDER, 3);
  strokeRect(ctx, 22, 22, 756, 756, INNER, 1);

  const lake = new Path2D();
  lake.moveTo(655, 22);
  lake.lineTo(778, 22);
  lake.lineTo(778, 778);
  lake.lineTo(710, 778);
  lake.quadraticCurveTo(685, 620, 668, 500);
  lake.quadraticCurveTo(658, 410, 652, 300);
  lake.closePath();
  ctx.fillStyle = LAKE;
  ctx.fill(lake);
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 2.5;
  ctx.stroke(lake);

  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.65;
  for (let ns = -2000; ns <= 7000; ns += 1000) {
    if (ns === 0) continue;
    const y = toY(ns);
    line(ctx, PAD, y, 655, y);
  }
  for (let ew = -8000; ew <= 0; ew += 1000) {
    if (ew === 0) continue;
    const x = toX(ew);
    line(ctx, x, PAD, x, 740);
  }
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = 0.7;
  line(ctx, toX(-400), toY(300), toX(-7500), toY(6800));
  ctx.restore();

  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  line(ctx, 656, toY(400), toX(-400), toY(400));
  const nb = new Path2D();
  nb.moveTo(toX(-400), toY(400));
  nb.quadraticCurveTo(toX(-1200), toY(2000), toX(-2800), toY(7200));
  ctx.stroke(nb);
  const sb = new Path2D();
  sb.moveTo(toX(-400), toY(400));
  sb.quadraticCurveTo(toX(-600), toY(-1000), toX(-3500), toY(-2600));
  ctx.stroke(sb);

  const sx = toX(0);
  const my = toY(0);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  line(ctx, sx, PAD, sx, 740);
  line(ctx, PAD, my, 665, my);
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.arc(sx, my, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  compass(ctx, 715, 95);

  ctx.font = "600 13px Fraunces, Palatino, serif";
  ctx.fillStyle = INK;
  ctx.textAlign = "center";
  ctx.fillText("STATE", sx, 48);
  ctx.fillText("MADISON", 120, my - 8);
  ctx.font = "600 12px Source Sans 3, sans-serif";
  ctx.fillStyle = BORDER;
  ctx.fillText("LAKE MICHIGAN", 720, 420);

  for (const place of places) {
    const px = toX(place.ew);
    const py = toY(place.ns);
    const tonight = matchesDay(place.industryHours, today);
    const active = matchesDay(place.industryHours, selectedDay);
    if (tonight) mark(ctx, px, py, 16, "#111111", GOLD, 6);
    else if (active) mark(ctx, px, py, 13, GOLD, GOLD, 5);
    else mark(ctx, px, py, 7, RED, RED, 2.5);
    ctx.font = "700 11px Source Sans 3, sans-serif";
    ctx.fillStyle = INK;
    ctx.textAlign = "center";
    ctx.fillText(place.acronym || place.name.slice(0, 3).toUpperCase(), px, py + (tonight ? 28 : 20));
  }
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function strokeRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  width: number,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(x, y, w, h);
}

function mark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  halo: string,
  width: number,
) {
  ctx.lineCap = "round";
  ctx.strokeStyle = halo;
  ctx.lineWidth = width + 2;
  line(ctx, x - size, y - size, x + size, y + size);
  line(ctx, x + size, y - size, x - size, y + size);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  line(ctx, x - size, y - size, x + size, y + size);
  line(ctx, x + size, y - size, x - size, y + size);
}

function compass(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.strokeStyle = BORDER;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.stroke();
  const star = new Path2D();
  star.moveTo(cx, cy - 34);
  star.lineTo(cx + 5, cy - 5);
  star.lineTo(cx + 34, cy);
  star.lineTo(cx + 5, cy + 5);
  star.lineTo(cx, cy + 34);
  star.lineTo(cx - 5, cy + 5);
  star.lineTo(cx - 34, cy);
  star.lineTo(cx - 5, cy - 5);
  star.closePath();
  ctx.fillStyle = INK;
  ctx.globalAlpha = 0.85;
  ctx.fill(star);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PARCHMENT;
  ctx.font = "700 9px Source Sans 3, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", cx, cy - 16);
}
