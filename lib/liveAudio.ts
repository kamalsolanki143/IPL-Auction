/**
 * Studio-grade layered Web Audio SFX engine for the IPL 2028 Live Auction Desk.
 * 100% offline — zero external audio file dependencies.
 * Supports 3 sound profiles: STADIUM (rich crowd + brass), CLASSIC (wood gavel), MINIMAL (clean broadcast ticks).
 */

export type SoundTheme = "STADIUM" | "CLASSIC" | "MINIMAL";

let ctx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function getNoiseBuffer(audio: AudioContext): AudioBuffer {
  if (noiseBufferCache) return noiseBufferCache;
  const sampleRate = audio.sampleRate;
  const length = sampleRate * 1.8;
  const buffer = audio.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBufferCache = buffer;
  return buffer;
}

function playLayeredTone(
  audio: AudioContext,
  freq: number,
  endFreq: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  startOffset = 0,
  filterFreq?: number
) {
  const start = audio.currentTime + startOffset;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + durationSec);
  }
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  if (filterFreq) {
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFreq, start);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.04);
}

function playWoodenKnock(audio: AudioContext, startOffset = 0, intensity = 1) {
  const start = audio.currentTime + startOffset;
  // Low hollow body resonance
  playLayeredTone(audio, 220, 62, 0.12, "triangle", 0.34 * intensity, startOffset, 680);
  playLayeredTone(audio, 410, 140, 0.06, "sine", 0.18 * intensity, startOffset);

  // Crisp wood impact transient
  const src = audio.createBufferSource();
  src.buffer = getNoiseBuffer(audio);
  const bp = audio.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1180, start);
  bp.Q.setValueAtTime(2.6, start);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.28 * intensity, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(audio.destination);
  src.start(start);
  src.stop(start + 0.07);
}

function playCrowdSwell(audio: AudioContext, startOffset = 0.08, durationSec = 1.45, peak = 0.12) {
  const start = audio.currentTime + startOffset;
  const src = audio.createBufferSource();
  src.buffer = getNoiseBuffer(audio);
  const bp = audio.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(760, start);
  bp.frequency.linearRampToValueAtTime(1320, start + durationSec * 0.45);
  bp.frequency.linearRampToValueAtTime(620, start + durationSec);
  bp.Q.setValueAtTime(0.85, start);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peak, start + 0.22);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(audio.destination);
  src.start(start);
  src.stop(start + durationSec + 0.05);
}

/** Crisp studio paddle-tap + warm chime when a bid rises. */
export function playBidBlip(enabled: boolean, theme: SoundTheme = "STADIUM") {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  if (theme === "MINIMAL") {
    playLayeredTone(audio, 640, 640, 0.08, "sine", 0.09);
    return;
  }
  if (theme === "CLASSIC") {
    playWoodenKnock(audio, 0, 0.42);
    playLayeredTone(audio, 587.33, 587.33, 0.09, "triangle", 0.08, 0.01);
    return;
  }
  // STADIUM broadcast crisp chime
  playLayeredTone(audio, 523.25, 659.25, 0.09, "triangle", 0.11, 0, 1800);
  playLayeredTone(audio, 1046.5, 1046.5, 0.14, "sine", 0.06, 0.015);
}

/** Subtle confirmation chime when assigning/switching the leading team. */
export function playTeamAssign(enabled: boolean, theme: SoundTheme = "STADIUM") {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  if (theme === "MINIMAL") {
    playLayeredTone(audio, 520, 580, 0.07, "sine", 0.08);
    return;
  }
  playLayeredTone(audio, 392, 523.25, 0.11, "triangle", 0.1, 0, 1500);
}

/** Deep broadcast pulse + ascending tick for 3 -> 2 -> 1 countdown. */
export function playCountdownTick(
  remaining: 3 | 2 | 1,
  enabled: boolean,
  theme: SoundTheme = "STADIUM"
) {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;

  if (theme === "MINIMAL") {
    const f = remaining === 3 ? 440 : remaining === 2 ? 523.25 : 659.25;
    playLayeredTone(audio, f, f, 0.14, "sine", 0.11);
    return;
  }

  // Stadium drum thump underneath
  playLayeredTone(audio, remaining === 1 ? 128 : 104, 48, 0.24, "sine", remaining === 1 ? 0.24 : 0.18, 0);
  // Crisp glass tension ping
  const freq = remaining === 3 ? 493.88 : remaining === 2 ? 587.33 : 783.99;
  playLayeredTone(audio, freq, freq, 0.22, "triangle", theme === "STADIUM" ? 0.13 : 0.1, 0.01, 2400);
  if (remaining === 1 && theme === "STADIUM") {
    playLayeredTone(audio, 987.77, 987.77, 0.26, "sine", 0.08, 0.04);
  }
}

/** Resonant cue when countdown hits 0 (HAMMER READY — manual click still required). */
export function playHammerReady(enabled: boolean, theme: SoundTheme = "STADIUM") {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  if (theme === "MINIMAL") {
    playLayeredTone(audio, 784, 784, 0.22, "sine", 0.11);
    return;
  }
  playLayeredTone(audio, 392, 392, 0.36, "triangle", 0.11, 0, 1400);
  playLayeredTone(audio, 783.99, 783.99, 0.42, "sine", 0.11, 0);
}

/** Dramatic broadcast fanfare stinger when a NEW SET enters the auction stage! */
export function playSetIntroFanfare(enabled: boolean, theme: SoundTheme = "STADIUM") {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  if (theme === "MINIMAL") {
    playLayeredTone(audio, 440, 659.25, 0.22, "sine", 0.1);
    return;
  }
  // Rising broadcast chord swell (D4 -> A4 -> D5 -> F#5)
  if (theme === "STADIUM") {
    playCrowdSwell(audio, 0.02, 0.95, 0.06);
  }
  playLayeredTone(audio, 146.83, 146.83, 0.55, "sawtooth", 0.09, 0, 460);
  playLayeredTone(audio, 293.66, 293.66, 0.52, "triangle", 0.1, 0.05, 1100);
  playLayeredTone(audio, 440, 440, 0.48, "triangle", 0.1, 0.12, 1600);
  playLayeredTone(audio, 587.33, 587.33, 0.62, "triangle", 0.11, 0.2, 2200);
  playLayeredTone(audio, 739.99, 739.99, 0.68, "sine", 0.08, 0.26);
}

/** Realistic double wooden gavel knock + optional crowd cheer + celebratory brass triad. */
export function playGavelSold(enabled: boolean, theme: SoundTheme = "STADIUM") {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;

  if (theme === "MINIMAL") {
    playLayeredTone(audio, 523.25, 523.25, 0.18, "sine", 0.11, 0);
    playLayeredTone(audio, 783.99, 783.99, 0.28, "sine", 0.11, 0.09);
    return;
  }

  // Authentic wooden gavel double-strike
  playWoodenKnock(audio, 0, 1.0);
  playWoodenKnock(audio, 0.11, 0.55);

  if (theme === "CLASSIC") {
    playLayeredTone(audio, 392, 392, 0.35, "triangle", 0.08, 0.14, 1200);
    playLayeredTone(audio, 587.33, 587.33, 0.42, "triangle", 0.09, 0.19, 1400);
    return;
  }

  // STADIUM celebration: crowd roar + warm brass chord
  playCrowdSwell(audio, 0.08, 1.5, 0.13);
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
    playLayeredTone(audio, freq, freq, 0.65, "triangle", 0.085, 0.1 + idx * 0.045, 2200);
  });
}

/** Soft heavy wooden thud + muted descending horn for UNSOLD (no harsh buzzer). */
export function playUnsoldTone(enabled: boolean, theme: SoundTheme = "STADIUM") {
  if (!enabled) return;
  const audio = ensureContext();
  if (!audio) return;
  if (theme === "MINIMAL") {
    playLayeredTone(audio, 280, 210, 0.22, "sine", 0.09);
    return;
  }
  playWoodenKnock(audio, 0, 0.72);
  playLayeredTone(audio, 246.94, 196, 0.38, "triangle", 0.11, 0.06, 620);
  playLayeredTone(audio, 185, 146.83, 0.46, "triangle", 0.08, 0.14, 480);
}
