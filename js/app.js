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

function glassSurface() {
  const surface = node('span', 'glass');
  surface.setAttribute('aria-hidden', 'true');
  return surface;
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
const practice = createPractice(key => {
  tool.elements.key.value = key;
  render();
});
let current, displayed, displayedDegree, playing = null;
// The first pattern in each row is also its reset value.
const otherTransitions = ['1-4', '1-5', '3M-6'];
const returnPatterns = ['5-1', '6-2', ...otherTransitions];
const cues = [
  { name: 'Repeat chorus', icon: 'repeat', patterns: returnPatterns },
  { name: 'Back to verse', icon: 'return', patterns: returnPatterns },
  { name: 'Go to coda', icon: 'coda', patterns: ['6-2', '5-1', ...otherTransitions] },
  { name: 'Open worship', icon: 'infinity', patterns: ['4-3-2-5', '1-4-6-5', '1-6-2-5', '4-5-6-3'] }
];

// The range provides native keyboard and screen reader controls. Its visual
// ruler wraps every octave, keeping a spare label beyond each visible end.
function setupKeySlider(track) {
  const input = track.querySelector('input');
  const strip = track.querySelector('.key-strip');
  const glass = glassMotion(track);
  const count = Music.roots.major.length;
  const wrap = n => ((n % count) + count) % count;
  const side = 7;
  const labels = Array.from({ length: 2 * side + 1 }, (_, i) => {
    const label = node('span');
    if (i === side) label.className = 'center-key';
    label.style.setProperty('--slot', i - side);
    strip.append(label);
    return label;
  });
  let position, center, names, drag, frame, destination;

  // Move by a fraction of one cell, recycling the labels at each semitone.
  function paint(value) {
    position = value;
    const nearest = Math.round(value);
    if (center !== nearest) {
      center = nearest;
      labels.forEach((label, i) => {
        label.textContent = names[wrap(nearest + i - side)];
      });
    }
    strip.style.setProperty('--offset', value - nearest);
  }

  function settle(target) {
    cancelAnimationFrame(frame);
    glass.release();
    destination = target;
    if (!sliderMotion.matches || position == null || position === target) return paint(target);
    const start = position;
    // A tap or arrow step pulls the glass too. A short snap after dragging
    // just lets the lens return to rest.
    if (Math.abs(start - target) > .5) {
      glass.hold();
      glass.move(start - target);
    }
    const duration = 140 + Math.min(140, Math.abs(target - start) * 38);
    const time = performance.now();
    function step(now) {
      const t = Math.min(1, Math.max(0, (now - time) / duration));
      paint(target + (start - target) * (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(step);
      else glass.release();
    }
    frame = requestAnimationFrame(step);
  }

  function updateKey(target) {
    const next = wrap(target);
    if (input.valueAsNumber === next) return;
    input.value = next;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function select(target) {
    settle(target);
    updateKey(target);
  }

  function release() {
    const { id } = drag;
    drag = null;
    if (track.hasPointerCapture(id)) track.releasePointerCapture(id);
    glass.release();
  }
  function cancel() {
    if (!drag) return;
    release();
    settle(destination);
    updateKey(destination);
  }

  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    event.preventDefault();
    cancelAnimationFrame(frame);
    glass.release();
    const bounds = track.getBoundingClientRect();
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY, start: position,
      middle: bounds.left + bounds.width / 2,
      width: strip.getBoundingClientRect().width, sliding: false
    };
    input.focus({ preventScroll: true, focusVisible: false });
    track.setPointerCapture(event.pointerId);
    glass.hold();
  });
  track.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.sliding) {
      const threshold = event.pointerType === 'mouse' ? 4 : 8;
      if (Math.abs(event.clientY - drag.y) > Math.max(threshold, Math.abs(dx))) return cancel();
      if (Math.abs(dx) < threshold) return;
      drag.sliding = true;
    }
    paint(drag.start - dx / drag.width);
    updateKey(center);
    glass.move(dx / drag.width);
  });
  track.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    const distance = drag.sliding ? drag.x - event.clientX : drag.x - drag.middle;
    const target = Math.round(drag.start + distance / drag.width);
    release();
    select(target);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    track.addEventListener(type, event => { if (event.pointerId === drag?.id) cancel(); });
  }
  window.addEventListener('blur', cancel);
  window.addEventListener('resize', cancel);
  tool.addEventListener('reset', cancel);

  function stepBy(amount) {
    cancel();
    select(destination + amount);
  }
  byId('previous-key').addEventListener('click', () => stepBy(-1));
  byId('next-key').addEventListener('click', () => stepBy(1));
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') return cancel();
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    stepBy(step);
  });

  function nearestPosition(key) {
    return position == null ? key : key + count * Math.round((position - key) / count);
  }

  return mode => {
    if (names !== Music.roots[mode]) {
      names = Music.roots[mode];
      center = null;
    }
    const key = input.valueAsNumber;
    input.setAttribute('aria-valuetext', names[key] + ' ' + mode);
    // During a drag the pointer owns the ruler. Keep its fractional offset
    // and the last committed destination until release or cancellation.
    if (drag?.sliding && key === wrap(center)) return;
    if (destination == null || key !== wrap(destination)) {
      if (drag) release();
      settle(nearestPosition(key));
    } else if (center == null) paint(position);
  };
}
const syncKeySlider = setupKeySlider(byId('keys'));

const cards = Array.from({ length: 7 }, (_, i) => {
  const card = node('button', 'chord-card glass-button');
  card.type = 'button';
  card.setAttribute('aria-haspopup', 'dialog');
  card.append(glassSurface(), node('span', 'number', i + 1), node('strong'));
  card.addEventListener('click', () => showChord(current.chords[i]));
  byId('family').append(card);
  return card;
});

const shapeDialog = byId('shape-dialog');
const diagram = byId('diagram');
const placement = byId('finger-placement');
const placementHint = placement.textContent;

function selectDot(event) {
  const dot = event.target.closest('.fret-dot');
  if (!dot) return;
  if (event.type === 'keydown') {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
  }
  diagram.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  dot.setAttribute('aria-pressed', 'true');
  placement.textContent = dot.getAttribute('aria-label');
}
diagram.addEventListener('click', selectDot);
diagram.addEventListener('keydown', selectDot);

function showChord(chord, degree = chord.degree) {
  Player.stop();
  displayed = chord;
  displayedDegree = String(degree);
  const shape = Guitar.shape(displayed);
  byId('chord-name').textContent = displayed.name;
  byId('shape-position').textContent = 'Chord ' + degree + ' in ' + current.name + '  ·  ' + displayed.tones.join(' · ');
  diagram.replaceChildren(Guitar.diagram(displayed, true));
  placement.textContent = placementHint;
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
const family = byId('family');
const diagrams = new Map();

// Each pitch and chord quality has one standard shape. A family never
// contains the same shape twice, so its SVG can move between cards.
function renderDiagrams() {
  if (!current || !family.classList.contains('with-shapes')) return;
  current.chords.forEach((chord, i) => {
    const key = chord.midi[0] % 12 + chord.suffix;
    if (!diagrams.has(key)) diagrams.set(key, Guitar.diagram(chord));
    const diagram = diagrams.get(key);
    if (diagram.parentElement === cards[i]) return;
    cards[i].querySelector('.fretboard')?.remove();
    cards[i].append(diagram);
  });
}

function toggleShapes(show) {
  shapeToggle.setAttribute('aria-pressed', show);
  family.classList.toggle('with-shapes', show);
  if (show) renderDiagrams();
  else family.querySelectorAll('.fretboard').forEach(diagram => diagram.remove());
}
// Leave more room for the four cues on short screens and small phones.
const roomy = matchMedia('(min-width: 960px) and (min-height: 685px)');
let showOnDesktop = true;
let desktopLayout;
function chooseLayout() {
  if (desktopLayout === roomy.matches) return;
  desktopLayout = roomy.matches;
  toggleShapes(desktopLayout && showOnDesktop);
}
window.addEventListener('resize', chooseLayout);
roomy.addEventListener('change', chooseLayout);
chooseLayout();

function setShapePreference(show) {
  toggleShapes(show);
  if (roomy.matches) showOnDesktop = show;
}

// Keep the full label clickable, and let the glass thumb follow a horizontal drag.
function setupSwitch(button, setChecked) {
  const track = button.querySelector('.switch');
  const glass = glassMotion(track);
  const checked = () => button.getAttribute('aria-pressed') === 'true';
  let drag, draggedValue;

  function release() {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    track.classList.remove('dragging');
    track.style.removeProperty('--drag');
    glass.release();
  }
  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    draggedValue = null;
    drag = {
      id: event.pointerId, x: event.clientX, start: Number(checked()),
      width: track.querySelector('.selection').offsetWidth
    };
    button.setPointerCapture(drag.id);
    glass.hold();
  });
  button.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (draggedValue == null && Math.abs(dx) < (event.pointerType === 'mouse' ? 4 : 8)) return;
    const position = Math.max(0, Math.min(1, drag.start + dx / drag.width));
    track.classList.add('dragging');
    track.style.setProperty('--drag', position);
    glass.move(dx / drag.width);
    draggedValue = position >= .5;
  });
  // Touch browsers may omit click after a swipe. Apply the drag on release
  // and ignore the extra click that a mouse can send for the same gesture.
  button.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    release();
    if (draggedValue != null) setChecked(draggedValue);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => { if (event.pointerId === drag?.id) release(); });
  }
  window.addEventListener('blur', release);
  window.addEventListener('resize', release);
  button.addEventListener('click', event => {
    if (!event.detail || draggedValue == null) setChecked(!checked());
    draggedValue = null;
  });
}
setupSwitch(shapeToggle, setShapePreference);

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

function createCue(cue) {
  const wrap = node('div', 'cue');
  wrap.id = 'cue-' + cue.icon;
  const title = node('h3');
  title.append(icon(cue.icon), cue.name);
  const picker = node('div', 'cue-picker');
  const numbers = node('select', 'cue-numbers');
  numbers.setAttribute('aria-label', cue.name + ' pattern');
  for (const pattern of cue.patterns) numbers.append(new Option(pattern.replaceAll('-', ' - '), pattern));
  picker.append(numbers, icon('down'));
  const chords = node('div', 'cue-chords');
  const actions = node('div', 'cue-actions');
  let pattern, positions, sequence;
  const hear = button('cue-play', 'Play ' + cue.name, () => listen(hear, sequence, 1.12, ''));
  const edit = button('cue-add', 'Add ' + cue.name + ' to practice',
    () => practice.open(current, numbers.value.split('-'), cue.name));
  hear.append(icon('play'));
  edit.append(icon('plus'));
  actions.append(hear, edit);
  wrap.append(title, picker, chords, actions);
  byId('cues').append(wrap);
  return () => {
    // Reuse the buttons across key changes until the pattern changes.
    if (pattern !== numbers.value) {
      pattern = numbers.value;
      chords.replaceChildren();
      positions = pattern.split('-').map((degree, index) => {
        if (index) chords.append(node('span', 'cue-separator', ' - '));
        const position = button('cue-chord', '', () => showChord(sequence[index], degree));
        position.setAttribute('aria-haspopup', 'dialog');
        position.append(node('strong'));
        chords.append(position);
        return { degree, position };
      });
      wrap.dataset.size = positions.length;
    }
    sequence = positions.map(({ degree, position }) => {
      const chord = Music.parseChord(degree, current);
      position.firstElementChild.textContent = chord.symbol;
      position.title = chord.symbol + ' guitar shape';
      position.setAttribute('aria-label', position.title);
      return chord;
    });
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
  syncKeySlider(mode);
  byId('family-title').textContent = current.name + ' chords';
  current.chords.forEach((chord, i) => {
    cards[i].querySelector('strong').textContent = chord.symbol;
    cards[i].dataset.size = chord.symbol.length;
    cards[i].setAttribute('aria-label', chord.degree + ', ' + chord.name + ', ' + chord.symbol + ' guitar shape');
  });
  renderDiagrams();
  const minor = mode === 'minor';
  byId('variation').hidden = !minor;
  if (minor) {
    const alt = Music.dominant(current);
    const fifth = current.chords[4];
    const home = current.chords[0].symbol;
    byId('variation-text').textContent = 'For a stronger return to ' + home + ', try ' + alt.symbol +
      ' in place of ' + fifth.symbol + '.';
    labelButton(byId('try-dominant'), 'play', alt.symbol + ' - ' + home);
  }
  renderCues();
}

labelButton(byId('hear'), 'volume', 'Play chord');
labelButton(byId('play-all'), 'play', 'Play all');
byId('hear').onclick = event => listen(event.currentTarget, [displayed], 1.7, 'Play chord', 'volume');
byId('play-all').onclick = event => listen(event.currentTarget, current.chords, .85, 'Play all');
byId('try-dominant').onclick = event => {
  const alt = Music.dominant(current);
  const home = current.chords[0];
  listen(event.currentTarget, [alt, home], 1.25, alt.symbol + ' - ' + home.symbol);
};
byId('practice').onclick = () => practice.open(current);
byId('add-chord').onclick = () => {
  shapeDialog.close();
  practice.open(current, [displayedDegree]);
};
byId('help').addEventListener('click', Player.stop);
tool.addEventListener('reset', () => {
  Player.stop();
  practice.reset();
  showOnDesktop = true;
  toggleShapes(roomy.matches);
});
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
  if (/^[1-7]$/.test(event.key) && event.target.tagName !== 'SELECT') showChord(current.chords[Number(event.key) - 1]);
  if (event.key === 'Escape') Player.stop();
});
setupTool(render);
