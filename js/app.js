const byId = id => document.getElementById(id);
function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#i-' + id);
  svg.append(use);
  return svg;
}

function labelButton(button, name, text) {
  button.replaceChildren(icon(name), text);
}

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

function button(className, title, action) {
  const el = node('button', className);
  el.type = 'button';
  el.title = title;
  el.setAttribute('aria-label', title);
  el.addEventListener('click', action);
  return el;
}

const tool = byId('tool');
const practice = createPractice();
let current, displayed, playing = null;
const cues = [
  { name: 'Repeat chorus', icon: 'repeat', steps: [5], section: 'Chorus' },
  { name: 'Back to verse', icon: 'return', steps: [5], section: 'Verse' },
  { name: 'Go to coda', icon: 'coda', steps: [6] },
  { name: 'Open worship', icon: 'infinity', steps: [4, 3, 2, 5] }
];
const keyInputs = Music.roots.major.map((_, index) => {
  byId('compact-key').add(new Option('', index));
  const label = node('label');
  const radio = node('input');
  radio.type = 'radio';
  radio.name = 'key';
  radio.value = index;
  radio.defaultChecked = index === 0;
  label.append(radio, node('span'));
  byId('keys').append(label);
  return radio;
});
// Both key inputs share the same selection across orientation changes.
byId('compact-key').addEventListener('input', event => {
  tool.elements.key.value = event.target.value;
});

// The key strip uses the template's glass motion, with a second row on phones.
// Preview movement without changing the chords until the pointer is released.
function enableKeyDrag(track) {
  const motion = glassMotion(track);
  let press;
  function cancel() {
    if (!press) return;
    const { id } = press;
    press = null;
    if (track.hasPointerCapture(id)) track.releasePointerCapture(id);
    track.classList.remove('dragging');
    track.style.removeProperty('--drag-column');
    track.style.removeProperty('--drag-row');
    motion.release();
  }

  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || press) return;
    const first = keyInputs[0].getBoundingClientRect();
    const rows = keyInputs[6].getBoundingClientRect().top > first.top ? 2 : 1;
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, first, rows, index: null };
    motion.hold();
  });
  window.addEventListener('pointermove', event => {
    if (event.pointerId !== press?.id) return;
    const dx = event.clientX - press.x;
    if (press.index == null) {
      const threshold = event.pointerType === 'mouse' ? 4 : 8;
      if (Math.abs(event.clientY - press.y) > Math.max(threshold, Math.abs(dx))) return cancel();
      if (Math.abs(dx) < threshold) return;
      track.setPointerCapture(press.id);
      track.classList.add('dragging');
    }
    const { first, rows } = press;
    const columns = keyInputs.length / rows;
    const column = Math.min(columns - 1, Math.max(0, (event.clientX - first.left) / first.width - .5));
    const row = rows === 2 && event.clientY >= first.bottom ? 1 : 0;
    track.style.setProperty('--drag-column', column);
    track.style.setProperty('--drag-row', row);
    motion.move(dx / first.width);
    press.index = row * columns + Math.round(column);
  });
  window.addEventListener('pointerup', event => {
    if (event.pointerId !== press?.id) return;
    const index = press.index;
    cancel();
    if (index == null) return;
    keyInputs[index].focus({ preventScroll: true, focusVisible: false });
    keyInputs[index].click();
  });
  track.addEventListener('lostpointercapture', event => {
    if (event.target === track && event.pointerId === press?.id) cancel();
  });
  window.addEventListener('pointercancel', event => { if (event.pointerId === press?.id) cancel(); });
  window.addEventListener('blur', cancel);
  window.addEventListener('resize', cancel);
  tool.addEventListener('reset', cancel);
}
enableKeyDrag(byId('keys'));

const cards = Array.from({ length: 7 }, (_, i) => {
  const card = node('button', 'chord-card');
  card.type = 'button';
  card.setAttribute('aria-haspopup', 'dialog');
  card.addEventListener('click', () => showChord(i + 1));
  byId('family').append(card);
  return card;
});

const shapeDialog = byId('shape-dialog');
function showChord(degree) {
  Player.stop();
  displayed = current.chords[degree - 1];
  const shape = Guitar.shape(displayed);
  byId('chord-name').textContent = displayed.name;
  byId('shape-position').textContent = 'Chord ' + degree + ' in ' + current.name + '  ·  ' + displayed.tones.join(' · ');
  byId('diagram').replaceChildren(Guitar.diagram(displayed, true));
  byId('fingering').textContent = [...shape.frets].join('  ');
  byId('barre').hidden = shape.barre == null;
  if (shape.barre != null) {
    const start = shape.positions[shape.barre];
    byId('barre').textContent = 'Barre the ' + (shape.barre === 0 ? 'six' : 'top ' + (6 - shape.barre)) +
      ' strings at fret ' + start + ' with your index finger.';
  }
  shapeDialog.showModal();
  shapeDialog.scrollTop = 0;
}
shapeDialog.addEventListener('close', Player.stop);

const shapeToggle = byId('show-shapes');
function toggleShapes(show) {
  shapeToggle.setAttribute('aria-pressed', show);
  byId('family').classList.toggle('with-shapes', show);
}
// Leave more room for the four cues on short screens and small phones.
const roomy = matchMedia('(min-width: 960px) and (min-height: 685px)');
let showOnDesktop = true;
try { showOnDesktop = localStorage.getItem('selah:diagrams') !== 'hide'; } catch {}
let desktopLayout;
function chooseLayout() {
  if (desktopLayout === roomy.matches) return;
  desktopLayout = roomy.matches;
  toggleShapes(desktopLayout && showOnDesktop);
}
window.addEventListener('resize', chooseLayout);
roomy.addEventListener('change', chooseLayout);
chooseLayout();
shapeToggle.onclick = () => {
  const show = shapeToggle.getAttribute('aria-pressed') !== 'true';
  toggleShapes(show);
  if (roomy.matches) {
    showOnDesktop = show;
    try { localStorage.setItem('selah:diagrams', show ? 'show' : 'hide'); } catch {}
  }
};

function listen(control, sequence, interval, label, symbol = 'play') {
  if (playing === control) return Player.stop();
  Player.stop();
  playing = control;
  labelButton(control, 'stop', label ? 'Stop' : '');
  const cue = control.closest('.cue');
  const title = control.title;
  if (cue) {
    control.title = 'Stop';
    control.setAttribute('aria-label', 'Stop');
  }
  function mark(chord, index) {
    cards.forEach((card, i) => card.classList.toggle('sounding', chord?.degree === i + 1));
    cue?.querySelectorAll('.cue-chord').forEach((el, i) => el.classList.toggle('sounding', index === i));
  }
  Player.play(sequence, interval, {
    onStep(i) { mark(sequence[i], i); },
    onEnd() {
      playing = null;
      mark();
      if (cue) {
        control.title = title;
        control.setAttribute('aria-label', title);
      }
      labelButton(control, symbol, label);
    }
  });
}

function cueChords(cue) {
  const chords = cue.steps.map(n => current.chords[n - 1]);
  const entry = cue.section && practice.firstChord(current, cue.section);
  if (entry) chords.push(entry);
  return chords;
}

function createCue(cue) {
  const wrap = node('div', 'cue');
  wrap.id = 'cue-' + cue.icon;
  const title = node('h3');
  title.append(icon(cue.icon), cue.name);
  const numbers = node('span', 'cue-numbers', cue.steps.join('-'));
  const chords = node('div', 'cue-chords');
  const actions = node('div', 'cue-actions');
  const hear = button('cue-play', 'Play ' + cue.name, () => listen(hear, cueChords(cue), 1.12, ''));
  const edit = button('cue-add', 'Add ' + cue.name + ' to practice',
    () => practice.open(current, cueChords(cue), cue.name));
  hear.append(icon('play'));
  edit.append(icon('plus'));
  actions.append(hear, edit);
  wrap.append(title, numbers, chords, actions);
  byId('cues').append(wrap);
  return () => {
    const sequence = cueChords(cue);
    chords.replaceChildren();
    sequence.forEach((chord, index) => {
      if (index) chords.append(node('span', 'arrow', '→'));
      const symbol = node('strong', null, chord.symbol);
      const note = index >= cue.steps.length ? 'First chord of your ' + cue.section + '. ' : '';
      if (chord.degree) {
        const position = button('cue-chord', note + chord.symbol + ' guitar shape', () => showChord(chord.degree));
        position.setAttribute('aria-haspopup', 'dialog');
        position.append(symbol);
        chords.append(position);
      } else {
        symbol.className = 'cue-chord';
        symbol.title = note.trim();
        chords.append(symbol);
      }
    });
    numbers.textContent = sequence.map(c => c.degree || '-').join('-');
  };
}
const cueViews = cues.map(createCue);
function renderCues() {
  cueViews.forEach(update => update());
}

function render() {
  Player.stop();
  const mode = tool.elements.mode.value;
  const key = Number(tool.elements.key.value);
  current = Music.family(key, mode);
  try { localStorage.setItem('chord-helper:key', mode + '-' + key); } catch { /* Private browsing */ }
  keyInputs.forEach((el, i) => {
    el.nextElementSibling.textContent = Music.roots[mode][i];
    byId('compact-key').options[i].textContent = Music.roots[mode][i];
  });
  byId('compact-key').value = key;
  byId('keys').style.setProperty('--key', key);
  byId('keys').style.setProperty('--column', key % 6);
  byId('keys').style.setProperty('--row', Math.floor(key / 6));
  byId('family-title').textContent = current.name + ' chords';
  current.chords.forEach((chord, i) => {
    const number = node('span', 'number', chord.degree);
    const symbol = node('strong', null, chord.symbol);
    cards[i].replaceChildren(number, symbol, Guitar.diagram(chord));
    cards[i].dataset.size = chord.symbol.length;
    cards[i].setAttribute('aria-label', chord.degree + ', ' + chord.name + ', ' + chord.symbol + ' guitar shape');
  });
  const minor = mode === 'minor';
  byId('variation').hidden = !minor;
  if (minor) {
    const alt = Music.dominant(current);
    const fifth = current.chords[4];
    const home = current.chords[0].symbol;
    byId('variation-text').textContent = 'For a stronger return to ' + home + ', try ' + alt.symbol +
      ' in place of ' + fifth.symbol + '.';
    labelButton(byId('try-dominant'), 'play', alt.symbol + ' → ' + home);
  }
  renderCues();
}

try {
  const match = /^(major|minor)-(\d+)$/.exec(localStorage.getItem('chord-helper:key'));
  if (match && Number(match[2]) < 12) {
    tool.elements.mode.value = match[1];
    tool.elements.key.value = match[2];
  }
} catch { /* The app also works with storage disabled. */ }

labelButton(byId('hear'), 'volume', 'Play chord');
labelButton(byId('play-all'), 'play', 'Play all');
byId('hear').onclick = event => listen(event.currentTarget, [displayed], 1.7, 'Play chord', 'volume');
byId('play-all').onclick = event => listen(event.currentTarget, current.chords, .85, 'Play all');
byId('try-dominant').onclick = event => {
  const alt = Music.dominant(current);
  const home = current.chords[0];
  listen(event.currentTarget, [alt, home], 1.25, alt.symbol + ' → ' + home.symbol);
};
byId('practice').onclick = () => practice.open(current);
byId('add-chord').onclick = () => {
  shapeDialog.close();
  practice.open(current, [displayed]);
};
byId('practice-dialog').addEventListener('close', renderCues);
byId('help').addEventListener('click', Player.stop);
tool.addEventListener('reset', Player.stop);
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
  if (/^[1-7]$/.test(event.key)) showChord(Number(event.key));
  if (event.key === 'Escape') Player.stop();
});
setupTool(render);
