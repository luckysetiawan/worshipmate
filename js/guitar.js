// Columns run from the low E string to the high E string. Each entry lists
// frets, fretting fingers and (for movable shapes) the first string of a barre.
const Guitar = (() => {
  const tuning = [40, 45, 50, 55, 59, 64];
  const strings = ['low E', 'A', 'D', 'G', 'B', 'high E'];
  const fingerNames = ['', 'Index', 'Middle', 'Ring', 'Pinky'];

  function ordinal(n) {
    return n + (['th', 'st', 'nd', 'rd'][n] || 'th');
  }

  function placement(finger, fret, column) {
    // The low E is on the left, but guitarists count from the high E.
    return fingerNames[finger] + ' finger on the ' + ordinal(fret) + ' fret on the ' +
      ordinal(6 - column) + ' string (' + strings[column] + ').';
  }

  const shapes = {
    '': [
      ['x32010','x32010'], ['x46664','x12341',1], ['xx0232','xx0132'],
      ['xx1343','xx1243'], ['022100','023100'], ['133211','134211',0],
      ['244322','134211',0], ['320003','320004'], ['466544','134211',0],
      ['x02220','x01230'], ['x13331','x12341',1], ['x24442','x12341',1]
    ],
    m: [
      ['x35543','x13421',1], ['x46654','x13421',1], ['xx0231','xx0231'],
      ['xx1342','xx1342'], ['022000','023000'], ['133111','134111',0],
      ['244222','134111',0], ['355333','134111',0], ['466444','134111',0],
      ['x02210','x02310'], ['x13321','x13421',1], ['x24432','x13421',1]
    ],
    dim: [
      ['x3454x','x1243x'], ['x4565x','x1243x'], ['xx0131','xx0131',3],
      ['xx1242','xx1243'], ['xx2353','xx1243'], ['xx310x','xx310x'],
      ['xx421x','xx421x'], ['xx532x','xx421x'], ['xx643x','xx421x'],
      ['x0121x','x0132x'], ['x1232x','x1243x'], ['x2343x','x1243x']
    ]
  };

  function shape(chord) {
    const data = shapes[chord.suffix]?.[chord.midi[0] % 12];
    if (!data) return null;
    const [frets, fingers, barre] = data;
    const positions = [...frets].map(n => n === 'x' ? -1 : Number(n));
    const midi = positions.flatMap((fret, string) => fret < 0 ? [] : [tuning[string] + fret]);
    const start = Math.max(...positions) <= 4 ? 1 : Math.min(...positions.filter(fret => fret > 0));
    return { frets, fingers, barre, positions, midi, start };
  }

  function diagram(chord, detailed = false) {
    const { frets, fingers, positions, barre, start } = shape(chord);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', detailed ? '-30 -27 154 140' : '-19 -23 138 116');
    svg.setAttribute('class', 'fretboard');
    if (detailed) {
      svg.setAttribute('role', 'group');
      svg.setAttribute('aria-label', chord.symbol + ' frets, low E to high E: ' +
        [...frets].map(f => f === 'x' ? 'mute' : f === '0' ? 'open' : f).join(', ') +
        '. Fingers: ' + [...fingers].join(', '));
    } else svg.setAttribute('aria-hidden', 'true');

    function add(tag, values, text, parent = svg) {
      const element = document.createElementNS(ns, tag);
      for (const [key, value] of Object.entries(values)) element.setAttribute(key, value);
      if (text) element.textContent = text;
      parent.append(element);
      return element;
    }
    function line(x, y, endX, endY, width, color = 'currentColor') {
      add('line', {x1:x, y1:y, x2:endX, y2:endY, 'stroke-width':width, stroke:color});
    }
    for (let i = 0; i < 6; i++) line(i * 20, 0, i * 20, 84, detailed ? .85 + (5 - i) * .16 : 1.6);
    for (let i = 0; i <= 4; i++) line(0, i * 21, 100, i * 21, i === 0 && start === 1 ? 4 : 1.4);
    if (start > 1) add('text', {x:-12, y:16, class:'fret-number'}, start);
    const y = fret => (fret - start + .5) * 21;
    if (barre != null) line(barre * 20, y(positions[barre]), 100, y(positions[barre]), 12, 'var(--accent)');
    positions.forEach((fret, i) => {
      const x = i * 20;
      if (fret < 0) {
        line(x-4,-17,x+4,-9,2.2);
        line(x+4,-17,x-4,-9,2.2);
      } else if (fret === 0) {
        add('circle', {cx:x, cy:-13, r:4.4, stroke:'currentColor', 'stroke-width':2, fill:'none'});
      } else if (detailed) {
        const dot = add('g', {
          class: 'fret-dot', transform: 'translate(' + x + ' ' + y(fret) + ')',
          role: 'button', tabindex: 0, 'aria-pressed': 'false',
          'aria-label': placement(fingers[i], fret, i)
        });
        // Enlarge the tap area without overlapping dots on adjacent strings.
        const adjacent = positions[i - 1] === fret || positions[i + 1] === fret;
        add('ellipse', {rx: adjacent ? 10 : 13.5, ry: 13.5, fill: 'transparent'}, null, dot);
        add('circle', {r: 8.2, fill: 'var(--accent)'}, null, dot);
        add('text', {y: 3.7, class: 'finger'}, fingers[i], dot);
      } else {
        add('circle', {cx:x, cy:y(fret), r:7.4, fill:'var(--accent)'});
      }
      if (detailed) add('text', {x, y:101, class:'string'}, 'EADGBe'[i]);
    });
    return svg;
  }
  return { shape, diagram };
})();

if (typeof module !== 'undefined') module.exports = Guitar;
