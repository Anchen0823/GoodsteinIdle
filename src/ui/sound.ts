let context: AudioContext | undefined

/** Short, locally synthesized, consonant tones. Only start on an opted-in action. */
export function play(kind: 'step' | 'buy' | 'event' | 'finish', index = 0) {
  if (!window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
    const notes = kind === 'finish' ? [261.63, 392, 523.25, 659.25, 783.99, 1046.5] :
      kind === 'event' ? [392, 523.25, 659.25] : kind === 'buy' ? [523.25, 783.99] :
      [[293.66, 392, 440, 523.25, 587.33, 659.25][index % 6]]
    const length = kind === 'step' ? 0.6 : 1.4
    for (const [i, frequency] of notes.entries()) {
      const start = context.currentTime + i * (kind === 'finish' ? 0.25 : 0.09)
      for (const harmonic of [1, 2.006]) {
        const osc = context.createOscillator()
        const env = context.createGain()
        osc.frequency.value = frequency * harmonic
        env.gain.setValueAtTime(0, start)
        env.gain.linearRampToValueAtTime(0.038 / harmonic ** 2, start + 0.015)
        env.gain.exponentialRampToValueAtTime(0.0001, start + length)
        osc.connect(env)
        env.connect(context.destination)
        osc.start(start)
        osc.stop(start + length + 0.03)
      }
    }
  } catch { /* silent in browsers with disabled audio */ }
}
