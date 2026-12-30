import type { WingId } from '../types/library.ts';

/**
 * Pure Web Audio API 3D Spatial Audio Engine for Athenaeum.
 * Uses HRTF PannerNodes, procedural convolution reverb per architectural wing,
 * surface-aware footsteps, clock/hearth/fountain 3D emitters, and page-turn foley.
 */
export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private wingEmitterCleanup: (() => void)[] = [];
  private activeWing: WingId = 'rotunda';
  private enabled = false;
  private volume = 0.7;
  private noiseBuffer: AudioBuffer | null = null;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public init(): void {
    if (this.ctx) return;
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.masterGain = master;

    const reverb = ctx.createConvolver();
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.34;
    reverb.connect(reverbGain);
    reverbGain.connect(master);
    this.reverbNode = reverb;
    this.reverbGain = reverbGain;

    const ambientGain = ctx.createGain();
    ambientGain.gain.value = 0.25;
    ambientGain.connect(master);
    this.ambientGain = ambientGain;

    this.noiseBuffer = this.createNoiseBuffer(ctx, 2.5);
    this.buildReverbForWing(this.activeWing);
    this.startWingAtmosphere(this.activeWing);
  }

  public setEnabled(next: boolean): void {
    if (next && !this.ctx) {
      this.init();
    }
    this.enabled = next;
    if (!this.ctx || !this.masterGain) return;
    if (next && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(next ? this.volume : 0, now, 0.14);
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.enabled && this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public setWing(wing: WingId): void {
    if (this.activeWing === wing) return;
    this.activeWing = wing;
    if (!this.ctx) return;
    this.buildReverbForWing(wing);
    this.clearWingEmitters();
    this.startWingAtmosphere(wing);
  }

  public updateListener(
    px: number,
    py: number,
    pz: number,
    fx: number,
    fy: number,
    fz: number
  ): void {
    if (!this.ctx || !this.enabled) return;
    const l = this.ctx.listener;
    const now = this.ctx.currentTime;
    if (l.positionX) {
      l.positionX.setTargetAtTime(px, now, 0.04);
      l.positionY.setTargetAtTime(py, now, 0.04);
      l.positionZ.setTargetAtTime(pz, now, 0.04);
      l.forwardX.setTargetAtTime(fx, now, 0.04);
      l.forwardY.setTargetAtTime(fy, now, 0.04);
      l.forwardZ.setTargetAtTime(fz, now, 0.04);
      l.upX.setTargetAtTime(0, now, 0.04);
      l.upY.setTargetAtTime(1, now, 0.04);
      l.upZ.setTargetAtTime(0, now, 0.04);
    }
  }

  public playFootstep(surface: 'marble' | 'stone' | 'carpet' | 'wood'): void {
    if (!this.ctx || !this.enabled || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (surface === 'marble') {
      filter.type = 'bandpass';
      filter.frequency.value = 880 + Math.random() * 240;
      filter.Q.value = 1.9;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    } else if (surface === 'stone') {
      filter.type = 'bandpass';
      filter.frequency.value = 620 + Math.random() * 180;
      filter.Q.value = 1.4;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.1, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    } else if (surface === 'wood') {
      filter.type = 'lowpass';
      filter.frequency.value = 420 + Math.random() * 100;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.13, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 280 + Math.random() * 60;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    if (this.reverbNode && surface !== 'carpet') {
      gain.connect(this.reverbNode);
    }

    src.start(now, Math.random() * 1.4, 0.16);
  }

  public playPageTurn(): void {
    if (!this.ctx || !this.enabled || !this.masterGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.28);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.055);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    if (this.reverbNode) gain.connect(this.reverbNode);

    src.start(now, Math.random() * 1.2, 0.32);
  }

  public playPortalChime(): void {
    if (!this.ctx || !this.enabled || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freqs = [293.66, 440, 587.33]; // D4, A4, D5 warm fifth resonance
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.06 / (idx + 1), now + idx * 0.04 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
      osc.connect(gain);
      if (this.reverbNode) gain.connect(this.reverbNode);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.04);
      osc.stop(now + 1.5);
    });
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private buildReverbForWing(wing: WingId): void {
    if (!this.ctx || !this.reverbNode || !this.reverbGain) return;
    const ctx = this.ctx;
    const duration = wing === 'rotunda' ? 2.6 : wing === 'obsidian' ? 1.7 : 3.0;
    const decay = wing === 'rotunda' ? 2.4 : wing === 'obsidian' ? 2.9 : 2.1;
    this.reverbGain.gain.value = wing === 'rotunda' ? 0.36 : wing === 'obsidian' ? 0.28 : 0.42;

    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        channel[i] = (Math.random() * 2 - 1) * env * 0.5;
      }
    }
    this.reverbNode.buffer = impulse;
  }

  private clearWingEmitters(): void {
    while (this.wingEmitterCleanup.length > 0) {
      const fn = this.wingEmitterCleanup.pop();
      fn?.();
    }
  }

  private createPanner(ctx: AudioContext, x: number, y: number, z: number, refDist = 2.5): PannerNode {
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = refDist;
    panner.maxDistance = 32;
    panner.rolloffFactor = 1.4;
    panner.positionX.value = x;
    panner.positionY.value = y;
    panner.positionZ.value = z;
    if (this.ambientGain) panner.connect(this.ambientGain);
    if (this.reverbNode) panner.connect(this.reverbNode);
    return panner;
  }

  private startWingAtmosphere(wing: WingId): void {
    if (!this.ctx || !this.noiseBuffer || !this.ambientGain) return;
    const ctx = this.ctx;

    // Gentle architectural air/room tone bed
    const bed = ctx.createBufferSource();
    bed.buffer = this.noiseBuffer;
    bed.loop = true;
    const bedFilter = ctx.createBiquadFilter();
    bedFilter.type = 'lowpass';
    bedFilter.frequency.value = wing === 'conservatory' ? 520 : 185;
    const bedGain = ctx.createGain();
    bedGain.gain.value = wing === 'conservatory' ? 0.16 : 0.11;
    bed.connect(bedFilter);
    bedFilter.connect(bedGain);
    bedGain.connect(this.ambientGain);
    bed.start();

    // Soft warm Indian tanpura harmonic drone (Sa - Pa - Sa, subtle low volume)
    const saFreq = wing === 'rotunda' ? 130.81 : wing === 'obsidian' ? 110.0 : 146.83;
    const droneFreqs = [saFreq, saFreq * 1.5, saFreq * 2];
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 380;
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.045;
    droneFilter.connect(droneGain);
    droneGain.connect(this.ambientGain);
    if (this.reverbNode) droneGain.connect(this.reverbNode);

    const droneOscs = droneFreqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.5 : idx === 1 ? 0.25 : 0.22;
      osc.connect(g);
      g.connect(droneFilter);
      osc.start();
      return osc;
    });

    this.wingEmitterCleanup.push(() => {
      try {
        bed.stop();
        bed.disconnect();
      } catch {
        // already stopped
      }
      droneOscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignored
        }
      });
      droneGain.disconnect();
    });

    if (wing === 'rotunda') {
      // 3D Grandfather clock ticking at north wall (0, 2.2, -12.2)
      const clockPanner = this.createPanner(ctx, 0, 2.2, -12.2, 3.0);
      let isTick = true;
      const tickId = window.setInterval(() => {
        if (!this.ctx || !this.enabled) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = isTick ? 920 : 740;
        isTick = !isTick;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.22, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        osc.connect(g);
        g.connect(clockPanner);
        osc.start(now);
        osc.stop(now + 0.07);
      }, 1000);

      this.wingEmitterCleanup.push(() => {
        window.clearInterval(tickId);
        clockPanner.disconnect();
      });
    } else if (wing === 'obsidian') {
      // 3D Hearth fire crackle at west wall (-10.8, 1.0, 0)
      const hearthPanner = this.createPanner(ctx, -10.8, 1.0, 0, 3.2);
      const fireBed = ctx.createBufferSource();
      fireBed.buffer = this.noiseBuffer;
      fireBed.loop = true;
      const fireLP = ctx.createBiquadFilter();
      fireLP.type = 'lowpass';
      fireLP.frequency.value = 310;
      const fireGain = ctx.createGain();
      fireGain.gain.value = 0.28;
      fireBed.connect(fireLP);
      fireLP.connect(fireGain);
      fireGain.connect(hearthPanner);
      fireBed.start();

      const crackleId = window.setInterval(() => {
        if (!this.ctx || !this.enabled || !this.noiseBuffer) return;
        if (Math.random() > 0.55) return;
        const now = this.ctx.currentTime;
        const snap = this.ctx.createBufferSource();
        snap.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 2400 + Math.random() * 1900;
        hp.Q.value = 3.5;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(0.18 + Math.random() * 0.14, now + 0.004);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
        snap.connect(hp);
        hp.connect(g);
        g.connect(hearthPanner);
        snap.start(now, Math.random() * 1.5, 0.04);
      }, 240);

      this.wingEmitterCleanup.push(() => {
        window.clearInterval(crackleId);
        try {
          fireBed.stop();
        } catch {
          // ignored
        }
        hearthPanner.disconnect();
      });
    } else if (wing === 'conservatory') {
      // 3D Reflecting pool gentle fountain at center (0, 0.8, 0) + soft skylight rain above
      const waterPanner = this.createPanner(ctx, 0, 0.9, 0, 2.8);
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = this.noiseBuffer;
      waterSrc.loop = true;
      const waterBP = ctx.createBiquadFilter();
      waterBP.type = 'bandpass';
      waterBP.frequency.value = 1150;
      waterBP.Q.value = 0.85;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.24;
      waterSrc.connect(waterBP);
      waterBP.connect(waterGain);
      waterGain.connect(waterPanner);
      waterSrc.start();

      this.wingEmitterCleanup.push(() => {
        try {
          waterSrc.stop();
        } catch {
          // ignored
        }
        waterPanner.disconnect();
      });
    }
  }

  public dispose(): void {
    this.clearWingEmitters();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
