import type { AudioMeters, SoundEventId } from "./types";

/**
 * Optional Web Audio API engine with master limiter and ambience synthesis.
 * Starts strictly on first user interaction and works silently if disabled.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;
  private meterBuffer: Float32Array<ArrayBuffer> | null = null;
  private muted = false;
  private volume = 0.42;
  private unlocked = false;
  private clockInterval: number | null = null;
  private paused = false;

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (!this.ctx) return;
    if (paused) void this.ctx.suspend();
    else if (this.unlocked && !document.hidden) void this.ctx.resume();
  }

  unlock(): void {
    if (typeof window === "undefined") return;
    if (this.ctx) {
      if (this.ctx.state === "suspended" && !this.paused) {
        void this.ctx.resume();
      }
      this.unlocked = true;
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    const ambience = ctx.createGain();
    const sfx = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    const analyser = ctx.createAnalyser();

    limiter.threshold.value = -12;
    limiter.knee.value = 18;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;

    analyser.fftSize = 256;
    this.meterBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));

    master.gain.value = this.muted ? 0 : this.volume;
    ambience.gain.value = 0.28;
    sfx.gain.value = 0.4;

    ambience.connect(master);
    sfx.connect(master);
    master.connect(limiter);
    limiter.connect(analyser);
    analyser.connect(ctx.destination);

    // Continuous pink-ish ocean wash buffer (offline procedural fallback)
    const sampleRate = ctx.sampleRate;
    const bufferLength = sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferLength, sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferLength; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      output[i] = (b0 + b1 + b2 + white * 0.015) * 0.25;
    }

    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;
    filter.Q.value = 0.7;

    source.connect(filter);
    filter.connect(ambience);
    source.start();

    this.ctx = ctx;
    this.masterGain = master;
    this.ambienceGain = ambience;
    this.sfxGain = sfx;
    this.oceanFilter = filter;
    this.analyser = analyser;
    this.unlocked = true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.08);
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setVolume(value: number): void {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  handleVisibilityChange(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) {
      this.stopClockTicks();
      void this.ctx.suspend();
    } else if (this.unlocked && !this.paused) {
      void this.ctx.resume();
    }
  }

  triggerEvent(event: SoundEventId): void {
    if (!this.ctx || !this.oceanFilter || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    this.stopClockTicks();

    switch (event) {
      case "shipyard_ambience":
        this.ambienceGain.gain.setTargetAtTime(0.15, t, 0.7);
        this.oceanFilter.frequency.setTargetAtTime(200, t, 0.6);
        break;
      case "shipyard_clank":
        this.playLowSwell(180, 0.26, 0.09);
        this.playLowSwell(720, 0.08, 0.025);
        break;
      case "silence":
        this.ambienceGain.gain.setTargetAtTime(0.015, t, 0.6);
        this.oceanFilter.frequency.setTargetAtTime(160, t, 0.6);
        break;
      case "storm_swell":
        this.ambienceGain.gain.setTargetAtTime(0.55, t, 0.7);
        this.oceanFilter.frequency.setTargetAtTime(720, t, 0.7);
        this.playLowSwell(72, 2.0, 0.16);
        break;
      case "reveal_swell":
        this.ambienceGain.gain.setTargetAtTime(0.32, t, 0.5);
        this.oceanFilter.frequency.setTargetAtTime(420, t, 0.5);
        this.playLowSwell(110, 2.4, 0.14);
        break;
      case "porthole_whoosh":
        this.ambienceGain.gain.setTargetAtTime(0.2, t, 0.4);
        this.oceanFilter.frequency.setTargetAtTime(220, t, 0.4);
        break;
      case "clock_tick":
        this.ambienceGain.gain.setTargetAtTime(0.1, t, 0.5);
        this.startClockTicks(1000);
        break;
      case "clock_slow":
        this.ambienceGain.gain.setTargetAtTime(0.06, t, 0.5);
        this.startClockTicks(1550);
        break;
      default:
        this.ambienceGain.gain.setTargetAtTime(0.28, t, 0.5);
        this.oceanFilter.frequency.setTargetAtTime(340, t, 0.5);
        break;
    }
  }

  private playLowSwell(freq: number, durationSec: number, peakGain: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + durationSec);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + durationSec * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  private startClockTicks(intervalMs: number): void {
    if (typeof window === "undefined") return;
    this.stopClockTicks();
    const tick = () => {
      if (!this.ctx || !this.sfxGain || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1450, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.025);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.05);
    };
    tick();
    this.clockInterval = window.setInterval(tick, intervalMs);
  }

  private stopClockTicks(): void {
    if (this.clockInterval !== null && typeof window !== "undefined") {
      window.clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }

  getMeters(): AudioMeters {
    let peak = 0;
    let sumSq = 0;
    if (this.analyser && this.meterBuffer) {
      this.analyser.getFloatTimeDomainData(this.meterBuffer);
      for (let i = 0; i < this.meterBuffer.length; i++) {
        const sample = Math.abs(this.meterBuffer[i] ?? 0);
        if (sample > peak) peak = sample;
        sumSq += sample * sample;
      }
      const rms = Math.sqrt(sumSq / this.meterBuffer.length);
      return {
        peak: Number(peak.toFixed(3)),
        rms: Number(rms.toFixed(3)),
        muted: this.muted,
        unlocked: this.unlocked,
        volume: this.volume,
      };
    }
    return {
      peak: 0,
      rms: 0,
      muted: this.muted,
      unlocked: this.unlocked,
      volume: this.volume,
    };
  }

  dispose(): void {
    this.stopClockTicks();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}