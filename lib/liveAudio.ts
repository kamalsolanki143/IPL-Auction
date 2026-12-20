/**
 * Lightweight Web Audio soundboard for the Live College IPL Auctioneer Desk.
 * Zero external MP3 dependencies — works 100% offline in college auditoriums.
 */

let ctx: AudioContext | null = null;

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

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = "triangle",
  gainPeak = 0.14
) {
  const audio = ensureContext();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playBidBlip(enabled: boolean) {
  if (!enabled) return;
  playTone(580, 0.11, "triangle", 0.12);
}

export function playCountdownTick(remaining: 3 | 2 | 1, enabled: boolean) {
  if (!enabled) return;
  const freq = remaining === 3 ? 440 : remaining === 2 ? 554 : 698;
  playTone(freq, 0.22, "sine", 0.16);
}

export function playHammerReady(enabled: boolean) {
  if (!enabled) return;
  playTone(784, 0.28, "triangle", 0.15);
}

export function playGavelSold(enabled: boolean) {
  if (!enabled) return;
  // Crisp gavel slam thud
  const audio = ensureContext();
  if (!audio) return;
  const now = audio.currentTime;
  const thud = audio.createOscillator();
  const thudGain = audio.createGain();
  thud.type = "sine";
  thud.frequency.setValueAtTime(190, now);
  thud.frequency.exponentialRampToValueAtTime(52, now + 0.14);
  thudGain.gain.setValueAtTime(0.32, now);
  thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  thud.connect(thudGain);
  thudGain.connect(audio.destination);
  thud.start(now);
  thud.stop(now + 0.22);

  // Subtle brass celebratory triad
  [523.25, 659.25, 783.99].forEach((freq, idx) => {
    window.setTimeout(() => playTone(freq, 0.42, "triangle", 0.09), 110 + idx * 55);
  });
}

export function playUnsoldTone(enabled: boolean) {
  if (!enabled) return;
  playTone(210, 0.28, "sawtooth", 0.08);
  window.setTimeout(() => playTone(165, 0.34, "sawtooth", 0.07), 160);
}
