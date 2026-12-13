// A quiet, generative piano and strings score. Audio is created on first use.
export function setupSound(button: HTMLElement) {
  let ctx: AudioContext, volume: GainNode, hall: ConvolverNode
  let playing = false,
    stopTimer = 0,
    sequenceTimer = 0,
    bar = 0
  const chords = [
    [38, 45, 53, 57, 62, 65],
    [34, 41, 53, 57, 60, 65],
    [41, 48, 52, 57, 60, 64],
    [36, 43, 50, 55, 60, 64],
  ]
  function note(midi: number, time: number, isPad: boolean, pan: number) {
    const hz = 440 * Math.pow(2, (midi - 69) / 12)
    const panner = ctx.createStereoPanner()
    panner.pan.value = pan
    panner.connect(volume)
    panner.connect(hall)
    const tones = isPad
      ? [
          [1, 0.042],
          [1.004, 0.024],
          [2, 0.014],
        ]
      : [
          [1, 0.12],
          [2.002, 0.032],
          [3.009, 0.02],
          [4.016, 0.007],
        ]
    for (const [multiple, gain] of tones) {
      const source = ctx.createOscillator(),
        envelope = ctx.createGain()
      source.frequency.value = hz * multiple
      envelope.gain.setValueAtTime(0, time)
      envelope.gain.linearRampToValueAtTime(gain, time + (isPad ? 2.5 : 0.022))
      envelope.gain.exponentialRampToValueAtTime(0.00001, time + (isPad ? 15 : 7 / Math.sqrt(multiple)))
      source.connect(envelope).connect(panner)
      source.start(time)
      source.stop(time + (isPad ? 15 : 7))
    }
  }
  function phrase() {
    const chord = chords[bar % chords.length],
      time = ctx.currentTime + 0.05
    note(chord[0], time, true, -0.18)
    note(chord[1], time + 0.4, true, 0.18)
    const line = bar % 2 ? [3, 5, 4, 2] : [2, 4, 3, 5]
    line.forEach((index, i) =>
      note(
        chord[index] + (i === 3 && bar % 3 === 1 ? 12 : 0),
        time + [0, 1.5, 2.25, 4.5][i],
        false,
        (Math.random() - 0.5) * 0.6,
      ),
    )
    bar++
    sequenceTimer = window.setTimeout(phrase, 7200)
  }
  button.onclick = async () => {
    if (!ctx) {
      ctx = new AudioContext()
      volume = ctx.createGain()
      volume.gain.value = 0
      volume.connect(ctx.destination)
      hall = ctx.createConvolver()
      const impulse = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate)
      for (let c = 0; c < 2; c++) {
        const buf = impulse.getChannelData(c)
        for (let i = 0; i < buf.length; i++)
          buf[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / buf.length, 3)
      }
      hall.buffer = impulse
      hall.connect(volume)
    }
    clearTimeout(stopTimer)
    playing = !playing
    button.setAttribute('aria-pressed', String(playing))
    button.lastElementChild!.textContent = playing ? 'Sound on' : 'Sound off'
    if (playing) {
      await ctx.resume()
      if (!playing) return
      if (!sequenceTimer) phrase()
    } else {
      stopTimer = window.setTimeout(() => {
        clearTimeout(sequenceTimer)
        sequenceTimer = 0
        ctx.suspend()
      }, 900)
    }
    volume.gain.setTargetAtTime(playing ? 0.64 : 0, ctx.currentTime, 0.14)
  }

  // A soft heel and sole, with the same room impulse as the piano.
  // Reuse one short sample and vary its playback rate from step to step.
  let sole: AudioBuffer | undefined,
    lastStep = -1
  return (power: number) => {
    if (!playing || !ctx || power < 0.14 || ctx.currentTime - lastStep < 0.17) return
    lastStep = ctx.currentTime
    if (!sole) {
      sole = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.19), ctx.sampleRate)
      const a = sole.getChannelData(0)
      let low = 0
      for (let i = 0; i < a.length; i++) {
        const t = i / ctx.sampleRate
        low = low * 0.92 + (Math.random() * 2 - 1) * 0.08
        const hit = Math.exp(-32 * t) * Math.min(1, t * 290)
        a[i] =
          (0.32 * Math.sin(2 * Math.PI * (111 - 140 * t) * t) + low) * hit +
          low * 0.38 * Math.exp(-Math.abs(t - 0.078) * 43)
      }
    }
    const tap = ctx.createBufferSource(),
      gain = ctx.createGain()
    tap.buffer = sole
    tap.playbackRate.value = 0.87 + Math.random() * 0.19
    gain.gain.value = 0.18 * power
    tap.connect(gain)
    gain.connect(volume)
    gain.connect(hall)
    tap.start()
  }
}
