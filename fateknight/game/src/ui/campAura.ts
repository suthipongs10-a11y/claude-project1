/**
 * The Legendary+ foot light (scenes/FootAura.ts) for the camp's 2D canvas: the same tiers and colours, simpler (no
 * column, seal or helix). Two calls per knight: `front` false before the body, true after it. Drawing only.
 */
import { FOOT_AURA } from '../scenes/footAuraTiers';

const TAU = Math.PI * 2;
const css = (c: number, a: number) => `rgba(${c >> 16},${(c >> 8) & 255},${c & 255},${a})`;
const LEAF = new Map<number, HTMLCanvasElement>();
function leaf(col: number): HTMLCanvasElement {
  let e = LEAF.get(col);
  if (e) return e;
  e = document.createElement('canvas'); e.width = 20; e.height = 80;
  const c = e.getContext('2d')!;
  for (const [half, a] of [[9, 0.35], [5, 0.5], [1.6, 0.9]] as const) {
    const g = c.createLinearGradient(0, 80, 0, 0);
    g.addColorStop(0, css(col, 0)); g.addColorStop(0.1, css(col, a)); g.addColorStop(1, css(col, 0));
    c.fillStyle = g; c.beginPath(); c.moveTo(10 - half * 0.5, 80); c.quadraticCurveTo(10 - half * 1.3, 45, 10, 0); c.quadraticCurveTo(10 + half * 1.3, 45, 10 + half * 0.5, 80); c.fill();
  }
  LEAF.set(col, e);
  return e;
}

export function footLight(c: CanvasRenderingContext2D, x: number, y: number, h: number, rarity: number, t: number, alpha: number, front: boolean) {
  const k = FOOT_AURA[Math.min(7, rarity) - 4];
  if (!k || alpha <= 0) return;
  const R = h * k.radius, F = 0.3, n = k.leaves;
  c.save();
  if (!front) {
    c.save(); c.translate(x, y); c.scale(1, F);
    const g = c.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.15);
    g.addColorStop(0, css(k.a, 0.45)); g.addColorStop(1, css(k.a, 0));
    c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.15, 0, TAU); c.fill();
    c.fillStyle = css(k.a, 0.75);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + t * 0.5, L = R * (i % 3 ? 0.95 : 1.25);
      c.beginPath(); c.moveTo(Math.cos(a - 0.09) * R * 0.55, Math.sin(a - 0.09) * R * 0.55); c.lineTo(Math.cos(a) * L, Math.sin(a) * L); c.lineTo(Math.cos(a + 0.09) * R * 0.55, Math.sin(a + 0.09) * R * 0.55); c.fill();
    }
    c.lineWidth = 1.5;
    for (let i = 0; i < k.waves; i++) { const q = (t / 1.7 + i / k.waves) % 1; c.strokeStyle = css(i % 2 ? k.b : k.a, (1 - q) * 0.9); c.beginPath(); c.arc(0, 0, R * (0.5 + q), 0, TAU); c.stroke(); }
    c.restore();
  }
  c.globalCompositeOperation = 'lighter';
  c.imageSmoothingEnabled = true;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + t * 0.55, s = Math.sin(a), co = Math.cos(a);
    if (s > 0 !== front) continue;
    const H = h * k.tall * (0.72 + 0.28 * Math.sin(t * 3.3 + i * 2.4)) * (front ? 0.5 : 1), W = h * 0.18;
    c.save(); c.translate(x + co * R * 0.8, y + s * R * 0.8 * F); c.rotate(co * 0.42); c.globalAlpha = alpha * (front ? 0.35 : 0.7);
    c.drawImage(leaf(i % 3 === 2 ? k.b : k.a), -W / 2, -H, W, H); c.restore();
  }
  c.restore();
}
