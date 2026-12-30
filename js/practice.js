function createPractice() {
  const dialog = byId('practice-dialog');
  const clearDialog = byId('clear-dialog');
  const editor = byId('score');
  const lines = byId('score-lines');
  const songKey = byId('practice-key');
  const notation = byId('practice-form').elements.chordNotation;
  const notationKey = 'chord-helper:notation';
  try {
    if (localStorage.getItem(notationKey) === 'numbers') notation.value = 'numbers';
  } catch { /* Use the default notation without storage. */ }
  setupChoices(byId('notation'));
  const loop = byId('loop');
  setupSwitch(loop, checked => {
    if (checked !== (loop.getAttribute('aria-pressed') === 'true')) Player.stop();
    loop.setAttribute('aria-pressed', checked);
  });
  const more = byId('more-tools');
  const settings = byId('play-settings');
  const drafts = new Map();
  // The main screen's reference key owns the draft. The song can be played
  // in a different key without replacing the draft stored under that key.
  let reference, source, target, draft, edit, playing;
  let groups = [], items = [], marks = [];
  const past = [], future = [];
  let lastTyping, activeLine, thirdEnd;
  const draftId = scale => 'chord-helper:draft:' + scale.name;

  function load(scale) {
    const key = draftId(scale);
    if (drafts.has(key)) return drafts.get(key);
    let data = { sections: Score.parse('[Verse]\n'), songKey: scale.key, key: scale.key };
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(parsed?.sections) && parsed.sections.length &&
          parsed.sections.every(s => typeof s?.name === 'string' && typeof s.text === 'string' && s.edits && typeof s.edits === 'object') &&
          Number.isInteger(parsed.key) && parsed.key >= 0 && parsed.key < 12) {
        data = parsed;
        // Older drafts stored only the comparison key in "key".
        if (!Number.isInteger(data.songKey) || data.songKey < 0 || data.songKey >= 12) data.songKey = scale.key;
        if (data.sections.some(s => typeof s.header !== 'string')) {
          data.sections = Score.arrange(data.sections);
        }
      }
    } catch { /* Keep the in-memory editor available without storage. */ }
    drafts.set(key, data);
    return data;
  }

  function save() {
    const note = byId('storage-note');
    try {
      localStorage.setItem(draftId(reference), JSON.stringify(draft));
      note.replaceChildren(icon('check'), source.key === reference.key ? 'Saved locally' : reference.name + ' draft');
      note.title = 'Saved locally. Reopen this draft from ' + reference.name + ' on the main screen.';
      note.classList.remove('unsaved');
    } catch {
      note.replaceChildren(icon('info'), 'Not saved');
      note.title = 'Storage unavailable. This draft will last until you leave the page.';
      note.classList.add('unsaved');
    }
  }

  function chordLabel(chord) {
    return notation.value === 'numbers' ? Music.numberFor(chord, source) || chord.symbol : chord.symbol;
  }

  function drawPalette() {
    byId('palette').replaceChildren(...source.chords.map(chord => {
      const label = chordLabel(chord);
      const hint = notation.value === 'numbers' ? chord.symbol : chord.degree;
      const add = button('append glass-button', 'Insert ' + label, () => insert(label));
      add.dataset.size = label.length;
      add.append(glassSurface(), node('small', null, hint), node('strong', null, label));
      return add;
    }));
  }

  function formatEditor(typing = false) {
    const { value, selectionStart, selectionEnd, selectionDirection, scrollTop } = editor;
    const result = Music.notation(value, source, notation.value === 'numbers', selectionStart, selectionEnd, typing);
    if (value === result.text) return false;
    editor.value = result.text;
    editor.setSelectionRange(result.start, result.end, selectionDirection);
    editor.scrollTop = scrollTop;
    return true;
  }

  // Notation and key changes keep each section's chord substitutions in order.
  function replaceSectionText(value) {
    const sections = Score.parse(value);
    sections.forEach((section, i) => { section.edits = draft.sections[i].edits; });
    draft.sections = sections;
  }

  function showSections(start, end = start, direction) {
    thirdEnd = null;
    editor.value = Score.format(draft.sections);
    editor.setSelectionRange(start ?? editor.value.length, end ?? editor.value.length, direction);
    if (formatEditor()) replaceSectionText(editor.value);
  }

  function setSongKey(key) {
    draft.songKey = key;
    source = Music.family(key, reference.mode);
    songKey.value = key;
    drawPalette();
  }

  songKey.onchange = () => {
    const key = Number(songKey.value);
    if (key === source.key) return;
    remember();
    const { value, selectionStart, selectionEnd, selectionDirection, scrollTop } = editor;
    const previous = source;
    if (draft.key === previous.key) draft.key = key;
    setSongKey(key);
    const result = Music.transpose(value, previous, source, selectionStart, selectionEnd);
    replaceSectionText(result.text);
    showSections(result.start, result.end, selectionDirection);
    update();
    editor.scrollTop = scrollTop;
    syncScroll();
  };

  byId('notation').onchange = () => {
    try { localStorage.setItem(notationKey, notation.value); } catch { /* Session only. */ }
    lastTyping = null;
    drawPalette();
    formatEditor();
    readScore();
  };

  function open(scale, chords, sectionName) {
    Player.stop();
    reference = scale;
    draft = load(reference);
    draft.compare = false;
    past.length = future.length = 0;
    lastTyping = null;
    more.setAttribute('aria-expanded', 'false');
    settings.setAttribute('aria-expanded', 'false');
    const keyOptions = mode => Music.roots[mode].map((name, i) => new Option(name + ' ' + mode, i));
    songKey.replaceChildren(...keyOptions(reference.mode));
    byId('target').replaceChildren(...keyOptions(reference.mode === 'major' ? 'minor' : 'major'));
    setSongKey(draft.songKey);
    showSections();
    if (chords) {
      remember();
      const sections = draft.sections.slice();
      const last = sections.at(-1);
      const text = Music.transpose(chords.map(c => c.symbol).join(' '), reference, source).text;
      if (sectionName) {
        if (!last.text.trim()) sections.pop();
        sections.push({ name: sectionName, text, edits: {} });
        draft.sections = Score.arrange(sections);
      } else {
        const header = last.header && !last.header.endsWith('\n') ? last.header + '\n' : last.header;
        sections[sections.length - 1] = { ...last, header, text: last.text + (/\S$/.test(last.text) ? ' ' : '') + text };
        draft.sections = sections;
      }
      showSections();
    }
    update();
    dialog.showModal();
    fitViewport();
    editor.scrollTop = editor.scrollHeight;
    syncScroll();
    if (matchMedia('(pointer: fine)').matches) editor.focus({ preventScroll: true });
  }

  function snapshot() {
    return {
      sections: draft.sections.map(s => ({ ...s, edits: { ...s.edits } })),
      start: editor.selectionStart, end: editor.selectionEnd, direction: editor.selectionDirection,
      scroll: editor.scrollTop, key: draft.key, songKey: draft.songKey
    };
  }

  function remember() {
    past.push(snapshot());
    if (past.length > 80) past.shift();
    future.length = 0;
    lastTyping = null;
  }

  function historyStep(from, to) {
    if (!from.length) return;
    lastTyping = null;
    to.push(snapshot());
    const state = from.pop();
    draft.sections = state.sections;
    draft.key = state.key;
    if (state.songKey !== source.key) setSongKey(state.songKey);
    showSections(state.start, state.end, state.direction);
    update();
    editor.scrollTop = state.scroll;
    focusEditor();
  }

  function syncScroll() {
    lines.scrollTop = editor.scrollTop;
  }

  function focusEditor() {
    editor.focus({ preventScroll: true });
    updateCursor();
    if (activeLine && activeLine.offsetHeight <= editor.clientHeight) {
      if (activeLine.offsetTop < editor.scrollTop) editor.scrollTop = activeLine.offsetTop;
      else if (activeLine.offsetTop + activeLine.offsetHeight > editor.scrollTop + editor.clientHeight)
        editor.scrollTop = activeLine.offsetTop + activeLine.offsetHeight - editor.clientHeight;
    }
    syncScroll();
  }

  function currentSection() {
    return Score.locate(draft.sections, editor.selectionStart);
  }

  function updateCursor() {
    const caret = editor.selectionDirection === 'backward' ? editor.selectionStart : editor.selectionEnd;
    const before = editor.value.slice(0, caret);
    const line = before.split('\n').length;
    const col = caret - before.lastIndexOf('\n');
    byId('cursor-position').textContent = 'Ln ' + line + ', Col ' + col;
    activeLine?.classList.remove('current');
    activeLine = lines.children[line - 1];
    activeLine?.classList.add('current');
    const { index } = currentSection();
    byId('move-up').disabled = index === 0;
    byId('move-down').disabled = index === draft.sections.length - 1;
    byId('remove-section').disabled = draft.sections.length < 2;
  }

  // The textarea handles editing and selection. An aligned, noninteractive
  // layer underneath it paints line numbers, section names and playback.
  function drawScore() {
    marks = [];
    const content = document.createDocumentFragment();
    editor.value.split('\n').forEach((text, i) => {
      const line = node('div', 'score-line');
      line.dataset.line = i + 1;
      if (/^[ \t]*\[.*\][ \t]*$/.test(text)) {
        line.append(node('span', 'score-heading', text));
      } else {
        let offset = 0;
        for (const token of Music.tokens(text)) {
          const mark = node('span', items[marks.length]?.chord.invalid ? 'invalid' : '', token[0]);
          line.append(text.slice(offset, token.index), mark);
          offset = token.index + token[0].length;
          marks.push(mark);
        }
        line.append(text.slice(offset));
        if (!text && !items.length && i === (draft.sections[0].header ? 1 : 0)) {
          line.dataset.hint = notation.value === 'numbers' ? 'Type numbers or chords…' : 'Type chords or numbers…';
        }
      }
      content.append(line);
    });
    lines.replaceChildren(content);
    updateCursor();
    syncScroll();
  }

  function readScore() {
    const sections = Score.parse(editor.value);
    // Keep manually chosen chords attached to the unchanged prefix and suffix,
    // even when a new heading splits a section in two.
    const before = items.map(item => item.chord);
    const edits = items.map(item => item.change);
    if (edits.some(Boolean)) {
      const parsed = sections.map(s => Music.parseLine(s.text, source));
      const kept = Score.carryEdits(before, parsed.flat(), edits);
      let index = 0;
      parsed.forEach((group, i) => group.forEach((_, j) => {
        if (kept[index] != null) sections[i].edits[j] = kept[index];
        index++;
      }));
    }
    draft.sections = sections;
    update();
  }

  editor.addEventListener('beforeinput', event => {
    if (event.inputType === 'historyUndo' || event.inputType === 'historyRedo') {
      event.preventDefault();
      if (event.inputType === 'historyUndo') historyStep(past, future);
      else historyStep(future, past);
      return;
    }
    const typing = ['insertText', 'deleteContentBackward', 'deleteContentForward', 'insertCompositionText'].includes(event.inputType);
    if (!typing || !lastTyping || lastTyping.type !== event.inputType || lastTyping.caret !== editor.selectionStart ||
        editor.selectionStart !== editor.selectionEnd || performance.now() - lastTyping.time > 750) remember();
  });
  editor.addEventListener('input', event => {
    if (!event.isComposing) {
      // A standalone 3 expands immediately. Let a following M complete 3M.
      if (thirdEnd != null && event.data === 'M' && editor.selectionStart === thirdEnd + 1 &&
          editor.value.slice(0, thirdEnd).endsWith(source.chords[2].symbol)) {
        editor.setRangeText('3M', thirdEnd - source.chords[2].symbol.length, thirdEnd + 1, 'end');
      }
      const changed = formatEditor(event.inputType === 'insertText' && event.data?.length === 1);
      thirdEnd = changed && notation.value === 'names' && event.data === '3' ? editor.selectionEnd : null;
    }
    readScore();
    lastTyping = { type: event.inputType, caret: editor.selectionEnd, time: performance.now() };
  });
  editor.addEventListener('compositionend', () => {
    if (formatEditor()) readScore();
  });
  editor.addEventListener('blur', () => {
    thirdEnd = null;
    if (notation.value === 'numbers' && formatEditor()) readScore();
  });
  editor.addEventListener('scroll', syncScroll);
  for (const name of ['selectionchange', 'click', 'keyup', 'select']) editor.addEventListener(name, updateCursor);
  editor.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return;
    const key = event.key.toLowerCase();
    if (key !== 'z' && key !== 'y') return;
    event.preventDefault();
    if (event.shiftKey || key === 'y') historyStep(future, past);
    else historyStep(past, future);
  });
  byId('undo').onclick = () => historyStep(past, future);
  byId('redo').onclick = () => historyStep(future, past);

  function insert(token) {
    remember();
    const change = Score.insertion(editor.value, currentSection(), editor.selectionStart, editor.selectionEnd, token);
    editor.setRangeText(change.text, change.start, change.end, 'end');
    readScore();
    focusEditor();
  }

  function writeSections(sections, index, key = draft.key) {
    remember();
    draft.key = key;
    draft.sections = Score.arrange(sections);
    const caret = Score.format(draft.sections.slice(0, index)).length + draft.sections[index].header.length +
      draft.sections[index].text.trimEnd().length;
    showSections(caret);
    update();
    focusEditor();
  }

  function sectionAction(action) {
    const sections = draft.sections.slice();
    let { index } = currentSection();
    if (action === 'add') {
      const name = ['Verse', 'Chorus', 'Bridge', 'Coda'][sections.length] || 'Section ' + (sections.length + 1);
      if (!editor.value.trim()) sections[0] = { name: 'Verse', text: '' };
      else sections.splice(++index, 0, { name, text: '' });
    } else if (action === 'duplicate') {
      sections.splice(index + 1, 0, sections[index]);
      index++;
    } else if (action === 'remove-section') {
      sections.splice(index, 1);
      index = Math.min(index, sections.length - 1);
    } else {
      const [part] = sections.splice(index, 1);
      index += action === 'move-up' ? -1 : 1;
      sections.splice(index, 0, part);
    }
    writeSections(sections, index);
  }

  byId('add-section').onclick = () => sectionAction('add');
  byId('add-bar').onclick = () => insert('|');
  for (const id of ['duplicate', 'move-up', 'move-down', 'remove-section']) {
    byId(id).onclick = () => sectionAction(id);
  }
  byId('example').onclick = () => {
    const sections = [[1, 5, 6, 4], [4, 5, 3, 6]].map((steps, i) => ({
      name: i ? 'Chorus' : 'Verse', text: steps.map(n => source.chords[n - 1].symbol).join('  ')
    }));
    writeSections(sections, 0);
  };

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
    control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function drawChart() {
    const chart = byId('chart');
    // Keep a slot even for an empty section so indexes stay aligned.
    if (chart.children.length !== groups.length)
      chart.replaceChildren(...groups.map(() => node('div', 'chart-section')));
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
        const control = button('result glass-button', 'Edit ' + chord.symbol + ' in ' + target.name, () => editChord(item, control));
        control.append(glassSurface(), result?.symbol || (chord.invalid ? '?' : 'Review'));
        control.disabled = Boolean(chord.invalid);
        control.classList.toggle('review', !result || Boolean(chord.invalid));
        control.classList.toggle('long', chord.symbol.length > 4 || result?.symbol.length > 4);
        control.classList.toggle('changed', Boolean(change));
        pair.append(node('small', null, Music.numberFor(chord, source) || '-'), node('span', null, chord.symbol), control);
        row.append(pair);
      }
      slot.replaceChildren(name, row);
      if (left) row.scrollLeft = left;
    };
    groups.forEach((_, i) => draw(i));
  }

  function playbackButtons() {
    const original = byId('original');
    const convert = byId('convert');
    const originalLabel = draft.compare ? 'Play original' : 'Play';
    labelButton(original, playing === original ? 'stop' : 'play', playing === original ? 'Stop' : originalLabel);
    if (draft.compare) labelButton(convert, playing === convert ? 'stop' : 'play',
      playing === convert ? 'Stop' : 'Play ' + target.mode);
    else convert.textContent = 'Try in ' + target.mode;
  }

  function update() {
    Player.stop();
    edit = null;
    byId('replacement').hidden = true;
    target = Music.family(draft.key, source.mode === 'major' ? 'minor' : 'major');
    byId('target').value = draft.key;
    groups = draft.sections.map(section => arrangeSection(section));
    items = groups.flat();
    if (!items.length) draft.compare = false;
    const invalid = items.find(c => c.chord.invalid);
    const unresolved = draft.compare && items.some(item => !item.result);
    const example = !items.length && draft.sections.length === 1 && draft.sections[0].name === 'Verse';
    byId('example').hidden = !example;
    byId('clear').hidden = example;
    byId('editor-tools').hidden = byId('score-editor').hidden = byId('palette').hidden = draft.compare;
    byId('compare-tools').hidden = byId('compare').hidden = !draft.compare;
    byId('cursor-position').hidden = draft.compare;
    byId('undo').disabled = !past.length;
    byId('redo').disabled = !future.length;
    byId('restore').hidden = !items.some(item => item.change);
    byId('original').disabled = !items.length || Boolean(invalid);
    byId('convert').disabled = !items.length || Boolean(invalid) || unresolved;
    byId('warning').hidden = !invalid && !unresolved;
    byId('warning').textContent = invalid
      ? 'Check "' + invalid.chord.symbol.slice(0, 32) + '". Use a chord name or number from 1 to 7.'
      : 'Choose a replacement for each chord marked Review.';
    const count = draft.sections.length;
    byId('score-count').textContent = count + (count === 1 ? ' section' : ' sections') +
      '  ·  ' + items.length + (items.length === 1 ? ' chord' : ' chords');
    if (draft.compare) {
      drawChart();
      byId('guide').textContent = 'Select a ' + target.mode + ' chord to change it. Check how the new chords fit the melody.';
    } else {
      byId('chart').replaceChildren();
      drawScore();
    }
    playbackButtons();
    save();
  }

  function play(control, converted) {
    if (playing === control) return Player.stop();
    if (!byId('tempo').checkValidity()) {
      settings.setAttribute('aria-expanded', 'true');
      byId('tempo').reportValidity();
      return;
    }
    Player.stop();
    const sequence = items.map(item => converted ? item.result : item.chord);
    const label = draft.compare ? chord => chord.symbol : chordLabel;
    const pairs = byId('chart').querySelectorAll('.pair');
    const text = byId('now-playing');
    let highlighted;
    playing = control;
    playbackButtons();
    const looping = loop.getAttribute('aria-pressed') === 'true';
    Player.play(sequence, 60 / Number(byId('tempo').value) * Number(byId('beats').value), {
      loop: looping,
      onStep(i) {
        highlighted?.classList.remove('sounding');
        highlighted = draft.compare ? pairs[i] : marks[i];
        highlighted?.classList.add('sounding');
        if (draft.compare && highlighted) {
          const row = highlighted.parentElement;
          const edge = highlighted.offsetLeft - row.scrollLeft;
          if (edge < row.firstChild.offsetWidth || edge + highlighted.offsetWidth > row.clientWidth)
            row.scrollLeft = highlighted.offsetLeft - row.firstChild.offsetWidth;
          row.scrollIntoView({ block: 'nearest' });
        } else if (highlighted) {
          const y = highlighted.getBoundingClientRect().top - lines.getBoundingClientRect().top;
          if (y < 0 || y + highlighted.offsetHeight > editor.clientHeight)
            editor.scrollTop += y - editor.clientHeight / 3;
          syncScroll();
        }
        const next = sequence[i + 1] || (looping && sequence[0]);
        text.textContent = (items[i].section.name || 'Section') + ' · ' + label(sequence[i]) +
          (next ? ' - ' + label(next) : '');
      },
      onEnd() {
        playing = null;
        highlighted?.classList.remove('sounding');
        text.textContent = '';
        playbackButtons();
      }
    });
  }

  byId('apply').onclick = () => {
    const choice = byId('replace-chord').value;
    if (Number(choice) === edit.chord.degree) delete edit.section.edits[edit.index];
    else edit.section.edits[edit.index] = choice;
    update();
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
    byId('clear-key').textContent = reference.name;
    clearDialog.returnValue = '';
    clearDialog.showModal();
  };
  clearDialog.onclose = () => {
    if (clearDialog.returnValue !== 'clear') return;
    writeSections([{ name: 'Verse', text: '' }], 0, source.key);
  };

  for (const id of ['tempo', 'beats']) byId(id).oninput = Player.stop;
  byId('original').onclick = event => play(event.currentTarget, false);
  byId('convert').onclick = event => {
    if (draft.compare) return play(event.currentTarget, true);
    draft.compare = true;
    update();
    byId('compare').scrollTop = 0;
    byId('back-editor').focus();
  };
  byId('back-editor').onclick = () => {
    draft.compare = false;
    update();
    focusEditor();
  };

  for (const toggle of [settings, more]) {
    toggle.onclick = () => toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
  }
  dialog.addEventListener('click', event => {
    if (!more.contains(event.target)) more.setAttribute('aria-expanded', 'false');
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape' && more.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      more.setAttribute('aria-expanded', 'false');
      more.focus();
    }
  });

  // On phones the soft keyboard can shrink the visual viewport without
  // resizing the page. Keep the editing surface and chord bar together.
  function fitViewport() {
    const viewport = window.visualViewport;
    if (!dialog.open || !viewport || viewport.scale !== 1) return;
    dialog.style.setProperty('--visible-height', viewport.height + 'px');
    dialog.style.setProperty('--visible-top', viewport.offsetTop + 'px');
    syncScroll();
  }
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);
  byId('practice-form').onsubmit = event => event.preventDefault();
  byId('close-practice').onclick = () => dialog.close();
  dialog.addEventListener('close', Player.stop);
  return { open };
}
