import type { PerformanceSnapshot, QualityConfig, QualityTier } from "./types";

export const QUALITY_PROFILES: Record<QualityTier, QualityConfig> = {
  high: {
    tier: "high",
    label: "High Quality",
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 1024,
    oceanSegments: 128,
    particleCount: 600,
    mistLayers: 4,
    antialias: true,
    envResolution: 128,
  },
  performance: {
    tier: "performance",
    label: "Performance (Laptop)",
    dpr: [1, 1.25],
    shadows: false,
    shadowMapSize: 512,
    oceanSegments: 64,
    particleCount: 220,
    mistLayers: 2,
    antialias: false,
    envResolution: 64,
  },
};

export function getQualityConfig(tier: QualityTier): QualityConfig {
  return QUALITY_PROFILES[tier];
}

export class PerformanceMonitor {
  private samples: number[] = [];
  private readonly maxSamples = 30;
  private drawCalls = 0;
  private triangles = 0;
  private geometries = 0;
  private textures = 0;

  recordFrame(deltaSec: number, renderInfo?: {
    calls: number;
    triangles: number;
    geometries: number;
    textures: number;
  }): void {
    if (deltaSec > 0 && Number.isFinite(deltaSec)) {
      this.samples.push(deltaSec * 1000);
      if (this.samples.length > this.maxSamples) {
        this.samples.shift();
      }
    }
    // Ignore tiny offscreen/environment pre-passes so HUD reflects the main scene frame
    if (renderInfo && renderInfo.calls >= 8) {
      this.drawCalls = renderInfo.calls;
      this.triangles = renderInfo.triangles;
      this.geometries = renderInfo.geometries;
      this.textures = renderInfo.textures;
    }
  }

  snapshot(): PerformanceSnapshot {
    const avgMs =
      this.samples.length > 0
        ? this.samples.reduce((sum, v) => sum + v, 0) / this.samples.length
        : 16.67;
    return {
      fps: avgMs > 0 ? Math.min(240, Math.round(1000 / avgMs)) : 60,
      frameMs: Number(avgMs.toFixed(1)),
      drawCalls: this.drawCalls,
      triangles: this.triangles,
      geometries: this.geometries,
      textures: this.textures,
    };
  }
}