// Chord numbers always count from the home note, including in minor keys.
const Music = (() => {
  const roots = {
    major: ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'],
    minor: ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B']
  };
  const scales = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10]
  };
  const letters = 'CDEFGAB';
  const shapes = {
    '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8],
    '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
    sus4: [0, 5, 7], sus2: [0, 2, 7], add9: [0, 4, 7, 14]
  };

  function pitch(note) {
    const accidental = note[1] === '♭' ? -1 : note[1] === '♯' ? 1 : 0;
    return (scales.major[letters.indexOf(note[0])] + accidental + 12) % 12;
  }

  // Use each letter once, including E♯ in F♯ major and C♭ in E♭ minor.
  function spell(letter, semitone) {
    const distance = (semitone - scales.major[letter] + 12) % 12;
    const offset = distance > 6 ? distance - 12 : distance;
    return letters[letter] + (offset < 0 ? '♭' : '♯').repeat(Math.abs(offset));
  }

  function family(key, mode) {
    const root = roots[mode][key];
    const notes = scales[mode].map((step, i) =>
      spell((letters.indexOf(root[0]) + i) % 7, key + step));
    const chords = notes.map((note, i) => {
      const tones = [0, 2, 4].map(n => notes[(i + n) % 7]);
      const pc = pitch(note);
      const midi = tones.map(n => 60 + pc + (pitch(n) - pc + 12) % 12);
      const suffix = midi[2] - midi[0] === 6 ? 'dim' : midi[1] - midi[0] === 3 ? 'm' : '';
      const quality = suffix === 'dim' ? 'diminished' : suffix === 'm' ? 'minor' : 'major';
      return { degree: i + 1, symbol: note + suffix, name: note + ' ' + quality, tones, midi, suffix };
    });
    return { key, mode, name: root + ' ' + mode, chords };
  }

  function dominant(scale) {
    const fifth = scale.chords[4];
    const letter = (letters.indexOf(fifth.tones[0][0]) + 2) % 7;
    return {
      name: fifth.tones[0] + ' dominant 7th', symbol: fifth.tones[0] + '7',
      tones: [fifth.tones[0], spell(letter, scale.key + 11), fifth.tones[2], scale.chords[3].tones[0]],
      midi: shapes['7'].map(n => fifth.midi[0] + n)
    };
  }

  function parseChord(raw, scale) {
    if (/^[1-7]$/.test(raw)) return scale.chords[Number(raw) - 1];
    // 3M uses a major triad on the third scale note, even when 3 is minor.
    if (raw === '3M') raw = scale.chords[2].tones[0];
    const token = raw.replaceAll('#', '♯').replace(/([a-gA-G])b/g, '$1♭').replace('°', 'dim');
    const match = /^([a-gA-G][♭♯]?)(maj7|maj|min7|min|m7|m|7|dim|aug|sus2|sus4|sus|add9)?(?:\/([a-gA-G][♯♭]?))?$/.exec(token);
    if (!match) return { symbol: raw, invalid: true };
    const root = match[1].toUpperCase();
    const bass = match[3]?.toUpperCase();
    const suffix = (match[2] || '').replace('min', 'm').replace(/^maj$/, '').replace(/^sus$/, 'sus4');
    const pc = pitch(root);
    const diatonic = scale.chords.find(c => c.midi[0] === pc + 60 && c.suffix === suffix);
    if (diatonic && !bass) return diatonic;
    const midi = shapes[suffix].map(n => 60 + pc + n);
    if (bass) midi.unshift(48 + pitch(bass));
    const symbol = root + suffix + (bass ? '/' + bass : '');
    if (!bass && suffix === '') {
      // Keep the shape and spelling when Practice reads the cue back by name.
      const letter = letters.indexOf(root[0]);
      const tones = midi.map((note, i) => spell((letter + 2 * i) % 7, note));
      return { symbol, name: root + ' major', tones, midi, suffix };
    }
    if (symbol === dominant(scale).symbol) return dominant(scale);
    return { symbol, midi };
  }

  function parseLine(value, scale) {
    return value.split(/[\s,|·\u2013\u2014→-]+/u).filter(Boolean).map(token => parseChord(token, scale));
  }

  return { roots, family, dominant, parseChord, parseLine };
})();

if (typeof module !== 'undefined') module.exports = Music;
