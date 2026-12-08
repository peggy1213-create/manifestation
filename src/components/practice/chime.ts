/**
 * The only sound the app makes: a soft sine tone between rehearsal stretches,
 * and a lower one at the end.
 *
 * Synthesised rather than shipped as a file — two tones are not worth a
 * network request, and nothing here should ever wait on one. It is off until
 * someone turns it on in Settings, and it fails silently: a browser that will
 * not give us an AudioContext until a gesture it liked better is not an error
 * worth showing anyone.
 */
type Tone = 'step' | 'end';

const tones: Record<Tone, { hz: number; seconds: number }> = {
  step: { hz: 528, seconds: 0.18 },
  end: { hz: 396, seconds: 0.4 },
};

export function playChime(tone: Tone): void {
  try {
    const Ctor = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const context = new Ctor();
    const { hz, seconds } = tones[tone];

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = hz;

    // A short fade in and out: an abrupt sine is a click, and a click in a
    // calm app is a mistake.
    const now = context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds);
    oscillator.onended = () => void context.close();
  } catch {
    // No sound is a perfectly good outcome here.
  }
}
