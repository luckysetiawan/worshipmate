function createPractice() {
  const dialog = byId('practice-dialog');
  const clearDialog = byId('clear-dialog');
  const drafts = new Map();
  let source, target, draft, edit, active, playing;
  let groups = [];
  let saved = true;
  const blank = (name = 'Verse') => ({ name, text: '', edits: {} });
  const draftId = scale => 'chord-helper:draft:' + scale.name;

  function load(scale) {
    const key = draftId(scale);
    if (drafts.has(key)) return drafts.get(key);
    let data = { sections: [blank()], key: scale.key, compare: false };
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(parsed?.sections) && parsed.sections.length &&
          parsed.sections.every(s => typeof s?.name === 'string' && typeof s.text === 'string' && s.edits && typeof s.edits === 'object') &&
          Number.isInteger(parsed.key) && parsed.key >= 0 && parsed.key < 12) data = parsed;
    } catch { saved = false; }
    drafts.set(key, data);
    return data;
  }

  function save() {
    try {
      localStorage.setItem(draftId(source), JSON.stringify(draft));
      saved = true;
    } catch { saved = false; }
    byId('storage-note').textContent = saved
      ? 'Draft saved for ' + source.name + ' in this browser.'
      : 'Storage unavailable. This draft will last until you leave the page.';
  }

  function open(scale, chords, sectionName) {
    Player.stop();
    source = scale;
    draft = load(source);
    active = draft.sections.length - 1;
    if (chords) {
      if (sectionName) {
        if (draft.sections[active].text.trim()) {
          active++;
          draft.sections.push(blank(sectionName));
        } else draft.sections[active].name = sectionName;
      }
      appendText(chords.map(c => c.symbol).join(' '));
    }
    byId('practice-title').textContent = 'Practice in ' + source.name;
    const mode = source.mode === 'major' ? 'minor' : 'major';
    byId('target').replaceChildren(...Music.roots[mode].map((name, i) => new Option(name + ' ' + mode, i)));
    byId('target').value = draft.key;
    byId('palette').replaceChildren(...source.chords.map(c => {
      const add = button('append', 'Add ' + c.symbol, () => {
        appendText(c.symbol);
        const field = byId('sections').children[active].querySelector('.chord-input');
        field.value = draft.sections[active].text;
        field.scrollLeft = field.scrollWidth;
        update(active);
      });
      add.append(node('small', null, c.degree), c.symbol);
      return add;
    }));
    renderSections();
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function appendText(text) {
    const section = draft.sections[active];
    section.text = (section.text.trim() + ' ' + text).trim();
  }

  function move(index, to) {
    const [part] = draft.sections.splice(index, 1);
    draft.sections.splice(to, 0, part);
    active = to;
    renderSections(true);
  }

  function renderSections(focus = false) {
    const container = byId('sections');
    container.replaceChildren();
    draft.sections.forEach((section, i) => {
      const row = node('div', 'song-section');
      const name = node('input', 'section-name');
      name.name = 'section-' + i;
      name.setAttribute('aria-label', 'Section ' + (i + 1) + ' name');
      name.placeholder = 'Section ' + (i + 1);
      name.value = section.name;
      name.maxLength = 40;
      const field = node('input', 'chord-input');
      field.name = 'chords-' + i;
      field.setAttribute('aria-label', 'Section ' + (i + 1) + ' chords');
      field.placeholder = 'Chords, e.g. ' + [1, 5, 6, 4].map(n => source.chords[n - 1].symbol).join(' ');
      field.value = section.text;
      field.spellcheck = false;
      field.setAttribute('autocapitalize', 'off');
      for (const input of [field, name]) {
        input.addEventListener('focus', () => {
          active = i;
          markActive();
        });
        input.addEventListener('input', () => {
          if (input === field) {
            const after = Music.parseLine(field.value, source);
            // Keep edits only for chords that still occupy the same position.
            groups[i].forEach(({ chord }, n) => {
              if (after[n]?.symbol !== chord.symbol) delete section.edits[n];
            });
            section.text = field.value;
            update(i, after);
          } else {
            section.name = name.value;
            update(i);
          }
        });
      }
      const tools = node('div', 'section-tools');
      function action(symbol, label, fn, disabled = false) {
        const control = button('small', label + ' section ' + (i + 1), fn);
        control.append(icon(symbol));
        control.disabled = disabled;
        tools.append(control);
      }
      if (draft.sections.length > 1) {
        action('up', 'Move up', () => move(i, i - 1), i === 0);
        action('down', 'Move down', () => move(i, i + 1), i === draft.sections.length - 1);
      }
      action('copy', 'Duplicate', () => {
        draft.sections.splice(i + 1, 0, { ...section, edits: { ...section.edits } });
        active = i + 1;
        renderSections(true);
      });
      if (draft.sections.length > 1) action('close', 'Remove', () => {
        draft.sections.splice(i, 1);
        active = Math.min(i, draft.sections.length - 1);
        renderSections(true);
      });
      row.append(name, tools, field);
      container.append(row);
    });
    markActive();
    update();
    if (focus) container.children[active].querySelector('.chord-input').focus();
  }

  function markActive() {
    [...byId('sections').children].forEach((el, index) => el.classList.toggle('active', index === active));
  }

  function arrangeSection(section, chords = Music.parseLine(section.text, source)) {
    return chords.map((chord, index) => {
      const change = section.edits[index];
      const automatic = target.chords[chord.degree - 1];
      const result = change === 'keep' ? chord : target.chords[change - 1] || automatic;
      return { section, index, chord, result, change };
    });
  }

  function editChord(item, control) {
    Player.stop();
    edit = item;
    const chord = item.chord;
    const label = chord.degree
      ? 'Chord ' + chord.degree + ' changes from ' + chord.symbol + ' to ' + target.chords[chord.degree - 1].symbol + '.'
      : chord.symbol + ' needs review. Keep it or choose a chord.';
    byId('replace-label').textContent = label;
    const select = byId('replace-chord');
    select.replaceChildren(...target.chords.map(c => new Option(c.degree + ' · ' + c.symbol, c.degree)));
    select.prepend(new Option('Keep ' + chord.symbol, 'keep'));
    select.value = item.change || chord.degree || 'keep';
    byId('replacement').hidden = false;
    byId('chart').querySelectorAll('.editing').forEach(el => el.classList.remove('editing'));
    control.classList.add('editing');
    select.focus();
  }

  function drawChart(changed) {
    const chart = byId('chart');
    // Keep a slot even for an empty section so indexes stay aligned.
    if (changed == null) chart.replaceChildren(...groups.map(() => node('div', 'chart-section')));
    const draw = i => {
      const group = groups[i];
      const slot = chart.children[i];
      if (!group.length) {
        slot.replaceChildren();
        return;
      }
      const left = slot.querySelector('.chart-row')?.scrollLeft;
      const section = draft.sections[i];
      const name = node('h4', null, section.name.trim() || 'Section ' + (i + 1));
      const row = node('div', 'chart-row');
      const labels = node('div', 'chart-labels');
      labels.append(node('small', null, 'Number'), node('span', null, source.name), node('strong', null, target.name));
      row.append(labels);
      for (const item of group) {
        const { chord, result, change } = item;
        const pair = node('div', 'pair');
        const control = button('result', 'Edit ' + chord.symbol + ' in ' + target.name, () => editChord(item, control));
        control.textContent = result?.symbol || (chord.invalid ? '?' : 'Review');
        control.disabled = Boolean(chord.invalid);
        control.classList.toggle('review', !result || Boolean(chord.invalid));
        control.classList.toggle('long', chord.symbol.length > 4 || result?.symbol.length > 4);
        control.classList.toggle('changed', Boolean(change));
        pair.append(node('small', null, chord.degree || '-'), node('span', null, chord.symbol), control);
        row.append(pair);
      }
      slot.replaceChildren(name, row);
      if (left) row.scrollLeft = left;
    };
    if (changed == null) groups.forEach((_, i) => draw(i));
    else draw(changed);
  }

  function playbackButtons() {
    const original = byId('original');
    const convert = byId('convert');
    labelButton(original, playing === original ? 'stop' : 'play', playing === original ? 'Stop' : 'Play original');
    if (draft.compare) labelButton(convert, playing === convert ? 'stop' : 'play',
      playing === convert ? 'Stop' : 'Play ' + target.mode);
    else convert.textContent = 'Try in ' + target.mode;
  }

  function update(changed, parsed) {
    Player.stop();
    if (edit) {
      byId('chart').querySelector('.editing')?.classList.remove('editing');
      edit = null;
    }
    // Rebuild all groups only for structural changes, a new target or a
    // fresh comparison. Ordinary edits only parse and draw their section.
    if (changed == null) {
      target = Music.family(draft.key, source.mode === 'major' ? 'minor' : 'major');
      groups = draft.sections.map(section => arrangeSection(section));
    } else {
      groups[changed] = arrangeSection(draft.sections[changed], parsed);
    }
    const items = groups.flat();
    if (!items.length) {
      draft.compare = false;
      draft.key = source.key;
      target = Music.family(source.key, target.mode);
      byId('target').value = source.key;
    }
    const invalid = items.find(c => c.chord.invalid);
    const unresolved = items.some(item => !item.result);
    const comparing = draft.compare && items.length > 0;
    byId('compare').hidden = !comparing;
    byId('replacement').hidden = true;
    byId('restore').hidden = !items.some(item => item.change);
    byId('example').hidden = items.length > 0 || draft.sections.length > 1 || draft.sections[0].name !== 'Verse';
    byId('clear').hidden = !items.length && draft.sections.length === 1;
    byId('original').disabled = !items.length || Boolean(invalid);
    byId('convert').disabled = !items.length || Boolean(invalid) || (comparing && unresolved);
    byId('warning').hidden = !invalid && !(comparing && unresolved);
    byId('warning').textContent = invalid
      ? 'Check "' + invalid.chord.symbol + '". Use a chord name or number from 1 to 7.'
      : 'Select Review for each chord outside the basic family before playing the arrangement.';
    if (comparing) {
      drawChart(changed);
      byId('guide').textContent = 'Tap a ' + target.mode + ' arrangement chord to change it. Check how the new chords fit the melody.';
    } else byId('chart').replaceChildren();
    playbackButtons();
    save();
  }

  function play(control, converted) {
    if (playing === control) return Player.stop();
    if (!byId('tempo').reportValidity()) return;
    Player.stop();
    const items = groups.flat();
    const sequence = items.map(item => converted ? item.result : item.chord);
    const pairs = byId('chart').querySelectorAll('.pair');
    const text = byId('now-playing');
    let highlighted;
    playing = control;
    playbackButtons();
    Player.play(sequence, 60 / Number(byId('tempo').value) * Number(byId('beats').value), {
      loop: byId('loop').checked,
      onStep(i) {
        highlighted?.classList.remove('sounding');
        highlighted = pairs[i];
        highlighted?.classList.add('sounding');
        if (highlighted) {
          const row = highlighted.parentElement;
          const edge = highlighted.offsetLeft - row.scrollLeft;
          if (edge < row.firstChild.offsetWidth || edge + highlighted.offsetWidth > row.clientWidth)
            row.scrollLeft = highlighted.offsetLeft - row.firstChild.offsetWidth;
        }
        const next = sequence[i + 1] || (byId('loop').checked && sequence[0]);
        text.textContent = (items[i].section.name || 'Section') + ' · ' + sequence[i].symbol +
          (next ? ' - ' + next.symbol : '');
      },
      onEnd() {
        playing = null;
        highlighted?.classList.remove('sounding');
        text.textContent = '';
        playbackButtons();
      }
    });
  }

  byId('add-section').onclick = () => {
    active = draft.sections.length;
    draft.sections.push(blank(['Verse', 'Chorus', 'Bridge', 'Coda'][active] || 'Section ' + (active + 1)));
    renderSections(true);
  };
  byId('example').onclick = () => {
    draft.sections = [blank(), blank('Chorus')];
    for (const [i, steps] of [[1, 5, 6, 4], [4, 5, 3, 6]].entries()) {
      draft.sections[i].text = steps.map(n => source.chords[n - 1].symbol).join(' ');
    }
    active = 0;
    renderSections();
  };
  byId('apply').onclick = () => {
    const choice = byId('replace-chord').value;
    if (Number(choice) === edit.chord.degree) delete edit.section.edits[edit.index];
    else edit.section.edits[edit.index] = choice;
    update(draft.sections.indexOf(edit.section));
  };
  byId('cancel-edit').onclick = () => {
    edit = null;
    byId('replacement').hidden = true;
    byId('chart').querySelector('.editing')?.classList.remove('editing');
  };
  function resetEdits() {
    draft.sections.forEach(section => { section.edits = {}; });
    update();
  }
  byId('restore').onclick = resetEdits;
  byId('target').onchange = () => {
    draft.key = Number(byId('target').value);
    resetEdits();
  };
  byId('clear').onclick = () => {
    Player.stop();
    clearDialog.returnValue = '';
    clearDialog.showModal();
  };
  clearDialog.onclose = () => {
    if (clearDialog.returnValue !== 'clear') return;
    draft.sections = [blank()];
    draft.key = source.key;
    draft.compare = false;
    active = 0;
    byId('target').value = source.key;
    renderSections();
  };
  byId('tempo').required = true;
  for (const id of ['tempo', 'beats', 'loop']) byId(id).oninput = Player.stop;
  byId('original').onclick = event => play(event.currentTarget, false);
  byId('convert').onclick = event => {
    if (draft.compare) return play(event.currentTarget, true);
    draft.compare = true;
    update();
    byId('compare').scrollIntoView({ block: 'nearest' });
  };
  byId('practice-form').onsubmit = event => event.preventDefault();
  byId('close-practice').onclick = () => dialog.close();
  dialog.addEventListener('close', Player.stop);
  return { open };
}
