const sliderMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');

// Rulers and segmented controls use the same directional response.
function glassMotion(surface) {
  let previous, stretch;
  return {
    hold() {
      previous = stretch = 0;
      surface.classList.add('held');
    },
    move(position) {
      if (!sliderMotion.matches) return;
      const delta = position - previous;
      if (!delta) return;
      previous = position;
      stretch += (Math.sign(delta) - stretch) * (1 - Math.exp(-4 * Math.abs(delta)));
      surface.style.setProperty('--pull', stretch);
    },
    release() {
      surface.classList.remove('held');
      surface.style.removeProperty('--pull');
    }
  };
}

// Keep the shell independent of the tool's domain logic.
function setupTool(render) {
  const form = document.querySelector('#tool');
  form.querySelectorAll('.choices').forEach(setupChoices);
  const help = document.querySelector('#help');
  const dialog = document.querySelector('#help-dialog');

  help.addEventListener('click', () => {
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('close', () => help.focus({ preventScroll: true }));
  if (!('closedBy' in dialog)) {
    document.querySelectorAll('dialog[closedby="any"]').forEach(modal => {
      modal.addEventListener('click', event => {
        if (event.target !== modal) return;
        const box = modal.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) modal.close();
      });
    });
  }

  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', render);
  // The browser restores default form values after the reset event.
  form.addEventListener('reset', () => requestAnimationFrame(render));
  render();
}

// Keep the radio checked until release. Only the glass follows the pointer.
function setupChoices(group) {
  const items = [...group.querySelectorAll('input[type="radio"]')];
  if (items.length < 2) return;
  const editor = Boolean(group.closest('.editor'));
  const lens = document.createElement('span');
  lens.className = 'selection glass';
  lens.setAttribute('aria-hidden', 'true');
  const glass = glassMotion(group);
  group.style.setProperty('--count', items.length);
  items.forEach((item, i) => item.parentElement.style.setProperty('--index', i));
  group.prepend(lens);
  let drag;

  function sync() {
    const index = items.findIndex(item => item.checked);
    lens.hidden = index < 0;
    group.style.setProperty('--selection', index);
  }

  // Segment centers have integer positions, regardless of where the press began.
  function position(x) {
    const index = drag.origin + (x - drag.anchor) / drag.width;
    return Math.max(0, Math.min(items.length - 1, index));
  }

  function stop() {
    if (!drag) return;
    const { id } = drag;
    drag = null;
    if (group.hasPointerCapture(id)) group.releasePointerCapture(id);
    glass.release();
    group.classList.remove('dragging');
    group.style.removeProperty('--drag');
  }

  group.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    const first = items[0].parentElement;
    // BMI and Heartline measure from the track center. Interest uses the
    // fractional width of its first segment, including on narrow screens.
    const centered = editor || items.length === 2;
    const bounds = (centered ? group : first).getBoundingClientRect();
    drag = {
      id: event.pointerId, startX: event.clientX, startY: event.clientY,
      origin: centered ? (items.length - 1) / 2 : -.5,
      anchor: centered ? bounds.left + bounds.width / 2 : bounds.left,
      width: centered ? first.offsetWidth : bounds.width,
      touch: editor && event.pointerType !== 'mouse',
      sliding: false
    };
    // Heartline leaves editor taps native until horizontal intent is clear.
    if (!editor) group.setPointerCapture(drag.id);
    glass.hold();
  });
  window.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const distance = event.clientX - drag.startX;
    if (!drag.sliding) {
      const dy = Math.abs(event.clientY - drag.startY);
      if (drag.touch && dy >= 8 && dy >= Math.abs(distance)) return stop();
      if (Math.abs(distance) < (drag.touch ? 8 : 4)) return;
      if (editor) group.setPointerCapture(drag.id);
      drag.sliding = true;
      group.classList.add('dragging');
    }
    group.style.setProperty('--drag', position(event.clientX));
    glass.move(distance / drag.width);
  });
  window.addEventListener('pointerup', event => {
    if (event.pointerId !== drag?.id) return;
    const target = !editor || drag.sliding ? items[Math.round(position(event.clientX))] : null;
    if (target && !target.disabled) {
      target.focus({ preventScroll: true, focusVisible: false });
      target.click();
    }
    stop();
  });
  window.addEventListener('pointercancel', event => { if (event.pointerId === drag?.id) stop(); });
  group.addEventListener('lostpointercapture', event => {
    if (event.target === group && event.pointerId === drag?.id) stop();
  });
  group.addEventListener('input', sync);
  window.addEventListener('blur', stop);
  window.addEventListener('resize', stop);
  document.addEventListener('visibilitychange', stop);
  items[0].form.addEventListener('reset', () => {
    stop();
    requestAnimationFrame(sync);
  });
  sync();
}
