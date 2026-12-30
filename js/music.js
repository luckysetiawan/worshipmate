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

  function tokens(value) {
    return value.matchAll(/[^\s,|·\u2013\u2014→-]+/gu);
  }
  function parseLine(value, scale) {
    return Array.from(tokens(value), match => parseChord(match[0], scale));
  }

  function numberFor(chord, scale) {
    if (chord.degree) return String(chord.degree);
    if (chord.symbol === scale.chords[2].tones[0]) return '3M';
    return null;
  }

  // Translate whole tokens only. Map both ends of a selection through changes
  // in chord length, leaving separators and even unfinished headings alone.
  function mapTokens(value, start, end, translate) {
    let from = start, to = end, lineStart = 0;
    const text = value.split('\n').map(line => {
      const base = lineStart;
      lineStart += line.length + 1;
      if (/^[ \t]*\[/.test(line)) return line;
      let output = '', last = 0;
      for (const match of tokens(line)) {
        const raw = match[0];
        const left = base + match.index;
        const right = left + raw.length;
        const label = translate(raw, left, right);
        if (!label || label === raw) continue;
        const shift = pos => pos <= left ? 0 : pos >= right ? label.length - raw.length
          : Math.min(pos - left, label.length) - (pos - left);
        from += shift(start);
        to += shift(end);
        output += line.slice(last, match.index) + label;
        last = match.index + raw.length;
      }
      return output + line.slice(last);
    }).join('\n');
    return { text, start: from, end: to };
  }

  const numberToken = /^(?:[1-7]|3M)$/;

  function notation(value, scale, numbers, start = 0, end = start, typing = false) {
    return mapTokens(value, start, end, (raw, left, right) => {
      // A typed A may still become Am or A7. Wait for a separator or blur.
      if (numbers && typing && start > left && start <= right) return;
      if (!numbers && !numberToken.test(raw)) return;
      const chord = parseChord(raw, scale);
      return numbers ? numberFor(chord, scale) : chord.symbol;
    });
  }

  // Map family chords by degree when switching modes. Other chords retain
  // their quality and move by the interval between the two home notes.
  function transpose(value, source, destination, start = 0, end = start) {
    const changeMode = source.mode !== destination.mode;
    if (!changeMode && source.key === destination.key) return { text: value, start, end };
    const steps = destination.key - source.key;
    const letterSteps = letters.indexOf(destination.name[0]) - letters.indexOf(source.name[0]);
    function moveNote(note) {
      const pc = (pitch(note) + steps + 12) % 12;
      const inKey = destination.chords.find(c => c.midi[0] === pc + 60);
      if (inKey) return inKey.tones[0];
      const letter = (letters.indexOf(note[0]) + letterSteps + 7) % 7;
      const name = spell(letter, pc);
      // The editor accepts single accidentals only.
      return name.length > 2 ? roots.major[pc] : name;
    }
    return mapTokens(value, start, end, raw => {
      if (numberToken.test(raw)) return;
      const chord = parseChord(raw, source);
      if (chord.invalid) return;
      if (changeMode) {
        const [name, bass] = chord.symbol.split('/');
        const triad = bass ? parseChord(name, source) : chord;
        const degree = numberFor(triad, source);
        if (degree) {
          const mapped = parseChord(degree, destination).symbol;
          if (!bass) return mapped;
          const index = source.chords.findIndex(c => pitch(c.tones[0]) === pitch(bass));
          return mapped + '/' + (index < 0 ? moveNote(bass) : destination.chords[index].tones[0]);
        }
      }
      return chord.symbol.replace(/[A-G][♭♯]?/g, moveNote);
    });
  }

  return { roots, family, dominant, parseChord, parseLine, tokens, numberFor, notation, transpose };
})();

if (typeof module !== 'undefined') module.exports = Music;
