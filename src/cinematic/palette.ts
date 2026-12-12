import * as THREE from "three";

export type SurfaceRole = "steel" | "concrete" | "brick" | "timber" | "paper" | "ink" | "lamp" | "brass" | "sky" | "shadow" | "water" | "foam" | "route";
export function surfaceCss(role: SurfaceRole): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--cinema-${role}`).trim();
}
/** Canvas resolves the CSS design tokens to sRGB; Three materials store linear RGB. */
export function surfaceColor(role: SurfaceRole): THREE.Color {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Color();
  ctx.fillStyle = surfaceCss(role); ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color((d[0] ?? 0) / 255, (d[1] ?? 0) / 255, (d[2] ?? 0) / 255).convertSRGBToLinear();
}
export function grainTexture(role: SurfaceRole, kind: "concrete" | "timber" | "brick" | "paper"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = surfaceCss(role); ctx.fillRect(0, 0, 512, 512);
    let seed = 73;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    ctx.fillStyle = surfaceCss("shadow");
    for (let i = 0; i < 17000; i++) {
      ctx.globalAlpha = rand() * 0.14;
      const x = rand() * 512, y = rand() * 512;
      ctx.fillRect(x, y, kind === "timber" ? 1 : 1 + rand() * 3, kind === "timber" ? rand() * 90 : 2);
    }
    ctx.globalAlpha = 0.3; ctx.strokeStyle = surfaceCss("shadow"); ctx.lineWidth = 2;
    if (kind === "timber") for (let x = 0; x <= 512; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
    if (kind === "brick") for (let y = 0; y < 512; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
      for (let x = (y % 64 === 0 ? 0 : -32); x < 512; x += 64) {ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();}
    }
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}