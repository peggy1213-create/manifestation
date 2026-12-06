/**
 * The clink of a marble landing.
 *
 * Synthesised rather than shipped as a file: it is two sine partials with a
 * fast decay, which costs no download and no cache. It can be turned off in
 * settings, and nothing here runs unless a marble is actually dropping — a
 * tap, which is also the gesture browsers require before audio may start.
 */
interface AudioWindow {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const scope = window as unknown as AudioWindow;
    const Ctor = scope.AudioContext ?? scope.webkitAudioContext;
    if (!Ctor) return null;
    context ??= new Ctor();
    // Safari and Chrome start suspended until a gesture; this call is inside one.
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    // No audio is never a reason for the jar not to work.
    return null;
  }
}

/** One clink, `delayMs` from now. Silent if audio is unavailable. */
export function clink(delayMs = 0): void {
  const ctx = audio();
  if (!ctx) return;

  const at = ctx.currentTime + delayMs / 1000;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  // Soft: this plays up to a few times in a row and must never startle.
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.09, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);

  // Two partials a glassy interval apart read as glass; one reads as a beep.
  for (const [frequency, level] of [
    [2190, 1],
    [3280, 0.45],
  ] as const) {
    const tone = ctx.createOscillator();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(frequency, at);
    const partial = ctx.createGain();
    partial.gain.setValueAtTime(level, at);
    tone.connect(partial).connect(gain);
    tone.start(at);
    tone.stop(at + 0.25);
  }
}
