// A short downstroke across the strings in the displayed guitar shape.
const Player = (() => {
  let context, output, timer, finish;
  function sound(chord, seconds) {
    const midi = Guitar.shape(chord)?.midi || chord.midi;
    const attack = context.currentTime + .008;
    for (const [string, note] of midi.entries()) {
      const start = attack + string * Math.min(.016, seconds / 30);
      const envelope = context.createGain();
      const volume = .19 / Math.sqrt(midi.length);
      const end = attack + Math.min(seconds, 3.5);
      const level = envelope.gain;
      level.setValueAtTime(0, start);
      level.linearRampToValueAtTime(volume, start + .003);
      level.exponentialRampToValueAtTime(volume * .44, start + .14);
      level.exponentialRampToValueAtTime(volume * .07, end);
      level.exponentialRampToValueAtTime(.0001, end + .16);
      envelope.connect(output);
      for (const [ratio, amplitude] of [[1, 1], [2.002, .58], [3, .34], [4.003, .14], [5.01, .09], [8.02, .065]]) {
        const oscillator = context.createOscillator();
        const partial = context.createGain();
        oscillator.frequency.value = 440 * Math.pow(2, (note - 69) / 12) * ratio;
        partial.gain.setValueAtTime(amplitude, start);
        if (ratio > 1) partial.gain.exponentialRampToValueAtTime(.001, start + 2.6 / ratio);
        oscillator.connect(partial).connect(envelope);
        oscillator.start(start);
        oscillator.stop(end + .17);
      }
    }
  }

  function stop() {
    clearTimeout(timer);
    if (output) {
      const old = output;
      old.gain.setTargetAtTime(0, context.currentTime, .008);
      setTimeout(() => old.disconnect(), 80);
      output = null;
    }
    const callback = finish;
    finish = null;
    callback?.();
  }

  function play(chords, seconds, { loop = false, onStep, onEnd } = {}) {
    stop();
    if (!chords.length) return;
    const warning = document.getElementById('audio-error');
    const showError = () => {
      stop();
      (document.querySelector('dialog[open]') || document.body).append(warning);
      warning.hidden = false;
      warning.textContent = 'Sound is unavailable. Check audio permissions in this browser.';
      setTimeout(() => { warning.hidden = true; }, 4500);
    };
    try {
      finish = onEnd;
      context ??= new AudioContext();
      if (context.state !== 'running') context.resume().catch(showError);
      output = context.createGain();
      output.connect(context.destination);
      let index = 0;
      function step() {
        if (index >= chords.length) {
          if (!loop) return stop();
          index = 0;
        }
        onStep?.(index);
        sound(chords[index++], seconds);
        timer = setTimeout(step, seconds * 1000);
      }
      step();
    } catch {
      showError();
    }
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return { play, stop };
})();
