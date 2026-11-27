// Synthesized kid-friendly sound effects using Web Audio API (100% offline).

let audioCtx: AudioContext | null = null;
let muted = false;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(nextMuted: boolean): void {
  muted = nextMuted;
}

function playTone(
  freq: number,
  durationSec: number,
  startOffsetSec = 0,
  type: OscillatorType = "sine",
  gainPeak = 0.16
): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playTap(): void {
  playTone(540, 0.07, 0, "triangle", 0.1);
}

export function playCoin(): void {
  playTone(987.77, 0.09, 0, "sine", 0.11);
  playTone(1318.51, 0.14, 0.06, "sine", 0.12);
}

export function playCorrect(): void {
  playTone(523.25, 0.14, 0, "triangle", 0.15); // C5
  playTone(659.25, 0.14, 0.09, "triangle", 0.15); // E5
  playTone(783.99, 0.24, 0.18, "triangle", 0.18); // G5
}

export function playWrong(): void {
  // Gentle, non-harsh low tone
  playTone(260, 0.14, 0, "sine", 0.12);
  playTone(215, 0.18, 0.11, "sine", 0.11);
}

export function playFanfare(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
  const offsets = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
  const durations = [0.14, 0.14, 0.14, 0.2, 0.12, 0.38];
  notes.forEach((freq, idx) => {
    playTone(freq, durations[idx], offsets[idx], "triangle", 0.16);
  });
}
