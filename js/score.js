// A heading belongs to the section that follows it. Keep its exact spelling
// and line breaks so closing the editor never reformats a user's draft.
const Score = (() => {
  function parse(value) {
    const headings = [...value.matchAll(/^[ \t]*\[(.*)\][ \t]*(?:\n|$)/gm)];
    const sections = [];
    const first = headings[0]?.index ?? value.length;
    const prefix = value.slice(0, first);
    if (!headings.length || prefix.trim()) {
      sections.push({ name: 'Verse', header: '', text: prefix, edits: {} });
    }
    headings.forEach((match, i) => {
      const start = sections.length ? match.index : 0;
      const body = match.index + match[0].length;
      sections.push({
        name: match[1].trim(), header: value.slice(start, body),
        text: value.slice(body, headings[i + 1]?.index), edits: {}
      });
    });
    return sections;
  }

  function format(sections) {
    return sections.map(s => s.header + s.text).join('');
  }

  // Give each section its own heading when importing a row-based draft or
  // rearranging sections. Copies must have independent conversion choices.
  function arrange(sections) {
    return sections.map((s, index) => ({
      name: s.name,
      header: '[' + s.name + ']\n',
      text: s.text.replace(/\n+$/, '') + (index < sections.length - 1 ? '\n\n' : ''),
      edits: { ...s.edits }
    }));
  }

  function locate(sections, cursor) {
    let start = 0;
    for (const [index, section] of sections.entries()) {
      const body = start + section.header.length;
      const end = body + section.text.length;
      if (cursor < end || index === sections.length - 1) return { index, start, body, end };
      start = end;
    }
  }

  function insertion(value, section, start, end, token) {
    let prefix = '';
    if (start === end && start <= section.body && section.body > section.start) {
      start = end = section.body;
      if (value[start - 1] !== '\n') prefix = '\n';
    }
    if (!prefix && start && !/\s/.test(value[start - 1])) prefix = ' ';
    const next = value[end];
    let suffix = '';
    if (next === '[' && end === section.end) suffix = '\n';
    else if (next ? !/\s/.test(next) : token === '|') suffix = ' ';
    return { start, end, text: prefix + token + suffix };
  }

  // Preserve the unedited parts on both sides of an insertion or deletion.
  function carryEdits(before, after, edits) {
    const kept = {};
    let left = 0;
    while (left < before.length && before[left]?.symbol === after[left]?.symbol) {
      if (edits[left] != null) kept[left] = edits[left];
      left++;
    }
    let i = before.length - 1;
    let j = after.length - 1;
    while (i >= left && j >= left && before[i].symbol === after[j].symbol) {
      if (edits[i] != null) kept[j] = edits[i];
      i--;
      j--;
    }
    return kept;
  }

  return { parse, format, arrange, locate, insertion, carryEdits };
})();

if (typeof module !== 'undefined') module.exports = Score;
