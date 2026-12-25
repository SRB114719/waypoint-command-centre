export type SfxType = "hover" | "click" | "complete" | "error" | "nav";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function scheduleTone(
  ctx: AudioContext,
  options: {
    type: OscillatorType;
    startFreq: number;
    endFreq?: number;
    duration: number;
    gain: number;
    delay?: number;
  },
): void {
  const now = ctx.currentTime + (options.delay ?? 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = options.type;
  osc.frequency.setValueAtTime(options.startFreq, now);
  if (options.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endFreq),
      now + options.duration,
    );
  }

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(options.gain, now + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + options.duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + options.duration + 0.01);
}

export function playSfx(type: SfxType, volume: number): void {
  const level = Math.max(0, Math.min(1, volume));
  if (level <= 0) return;

  try {
    const ctx = getAudioContext();
    if (!ctx || ctx.state !== "running") return;

    switch (type) {
      case "hover":
        scheduleTone(ctx, {
          type: "sine",
          startFreq: 680,
          endFreq: 760,
          duration: 0.035,
          gain: 0.025 * level,
        });
        break;
      case "click":
        scheduleTone(ctx, {
          type: "triangle",
          startFreq: 520,
          endFreq: 380,
          duration: 0.045,
          gain: 0.05 * level,
        });
        break;
      case "nav":
        scheduleTone(ctx, {
          type: "sine",
          startFreq: 420,
          endFreq: 620,
          duration: 0.075,
          gain: 0.045 * level,
        });
        break;
      case "complete":
        scheduleTone(ctx, {
          type: "sine",
          startFreq: 523.25,
          duration: 0.11,
          gain: 0.065 * level,
        });
        scheduleTone(ctx, {
          type: "sine",
          startFreq: 783.99,
          duration: 0.16,
          gain: 0.06 * level,
          delay: 0.07,
        });
        break;
      case "error":
        scheduleTone(ctx, {
          type: "sawtooth",
          startFreq: 190,
          endFreq: 135,
          duration: 0.14,
          gain: 0.04 * level,
        });
        break;
    }
  } catch {
    // Ignore Web Audio failures when autoplay or hardware blocks playback.
  }
}
