(() => {
  'use strict';

  const LAYOUT = [
    ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'BKSP'],
    ['TAB', 'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
    ['CAPS', 'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', '\'', 'ENTER'],
    ['SHIFT', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'SHIFT'],
    ['CTRL', 'ALT', 'SPACE', 'LEFT', 'RIGHT', 'CLEAR']
  ];

  const rowsHost = document.getElementById('ck-rows');
  const target = document.getElementById('ck-target');
  const deck = document.getElementById('ck-deck');
  const dragBar = document.getElementById('ck-drag-bar');
  const rgbSelect = document.getElementById('ck-rgb-select');
  const sfxBtn = document.getElementById('ck-sfx-btn');
  const dockBtn = document.getElementById('ck-dock-btn');
  const statusEl = document.getElementById('ck-status');

  let shiftOn = false;
  let capsOn = false;
  let sfxOn = true;
  let audioCtx = null;

  function playClick() {
    if (!sfxOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620 + Math.random() * 140, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.045);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    } catch (_e) {
      // Audio blocked before gesture
    }
  }

  function insertText(val) {
    if (!target) return;
    target.focus();
    const start = target.selectionStart ?? target.value.length;
    const end = target.selectionEnd ?? target.value.length;
    const before = target.value.slice(0, start);
    const after = target.value.slice(end);
    target.value = before + val + after;
    const pos = start + val.length;
    target.setSelectionRange(pos, pos);
  }

  function handleKey(label, btn) {
    playClick();
    if (btn) {
      btn.classList.add('is-pressed');
      setTimeout(() => btn.classList.remove('is-pressed'), 120);
    }
    if (!target) return;
    if (label === 'BKSP') {
      const s = target.selectionStart ?? target.value.length;
      const e = target.selectionEnd ?? target.value.length;
      if (s !== e) {
        target.value = target.value.slice(0, s) + target.value.slice(e);
        target.setSelectionRange(s, s);
      } else if (s > 0) {
        target.value = target.value.slice(0, s - 1) + target.value.slice(s);
        target.setSelectionRange(s - 1, s - 1);
      }
      return;
    }
    if (label === 'ENTER') { insertText('\n'); return; }
    if (label === 'TAB') { insertText('  '); return; }
    if (label === 'SPACE') { insertText(' '); return; }
    if (label === 'CLEAR') { target.value = ''; return; }
    if (label === 'CAPS') { capsOn = !capsOn; updateCase(); return; }
    if (label === 'SHIFT') { shiftOn = !shiftOn; updateCase(); return; }
    if (label === 'ESC' || label === 'CTRL' || label === 'ALT') return;
    if (label === 'LEFT') {
      const p = Math.max(0, (target.selectionStart ?? 0) - 1);
      target.setSelectionRange(p, p);
      return;
    }
    if (label === 'RIGHT') {
      const p = Math.min(target.value.length, (target.selectionStart ?? 0) + 1);
      target.setSelectionRange(p, p);
      return;
    }
    const ch = (shiftOn ^ capsOn) ? label.toUpperCase() : label;
    insertText(ch);
    if (shiftOn) { shiftOn = false; updateCase(); }
  }

  const keyButtons = [];

  function updateCase() {
    const upper = Boolean(shiftOn ^ capsOn);
    keyButtons.forEach(({ label, btn }) => {
      if (label.length === 1 && /[a-z]/i.test(label)) {
        btn.textContent = upper ? label.toUpperCase() : label.toLowerCase();
      }
    });
  }

  function renderKeyboard() {
    if (!rowsHost) return;
    rowsHost.textContent = '';
    LAYOUT.forEach((row, rIdx) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'ck-row';
      row.forEach((label, cIdx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ck-key';
        btn.textContent = label;
        btn.style.animationDelay = `${((rIdx * 3 + cIdx) * 0.14).toFixed(2)}s`;
        if (label === 'BKSP' || label === 'TAB' || label === 'CAPS') btn.classList.add('ck-key--wide');
        if (label === 'ENTER' || label === 'SHIFT') btn.classList.add('ck-key--xl');
        if (label === 'SPACE') btn.classList.add('ck-key--space');
        btn.addEventListener('click', () => handleKey(label, btn));
        rowEl.appendChild(btn);
        keyButtons.push({ label, btn });
      });
      rowsHost.appendChild(rowEl);
    });
  }

  // Draggable floating deck
  let dragging = false;
  let offX = 0;
  let offY = 0;
  if (dragBar && deck) {
    dragBar.addEventListener('pointerdown', (e) => {
      dragging = true;
      const rect = deck.getBoundingClientRect();
      deck.style.position = 'fixed';
      deck.style.left = `${rect.left}px`;
      deck.style.top = `${rect.top}px`;
      deck.style.margin = '0';
      offX = e.clientX - rect.left;
      offY = e.clientY - rect.top;
      dragBar.setPointerCapture(e.pointerId);
    });
    dragBar.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      deck.style.left = `${Math.max(4, e.clientX - offX)}px`;
      deck.style.top = `${Math.max(4, e.clientY - offY)}px`;
    });
    dragBar.addEventListener('pointerup', () => { dragging = false; });
  }

  if (rgbSelect && deck) {
    rgbSelect.addEventListener('change', () => {
      deck.className = `ck-deck rgb-${rgbSelect.value}`;
      if (statusEl) statusEl.textContent = `READY // ${rgbSelect.value.toUpperCase()}`;
    });
  }
  if (sfxBtn) {
    sfxBtn.addEventListener('click', () => {
      sfxOn = !sfxOn;
      sfxBtn.textContent = sfxOn ? 'SFX: ON' : 'SFX: OFF';
      sfxBtn.classList.toggle('is-on', sfxOn);
    });
  }
  if (dockBtn && deck) {
    dockBtn.addEventListener('click', () => {
      deck.style.position = '';
      deck.style.left = '';
      deck.style.top = '';
      deck.style.margin = '0 auto';
    });
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key === ' ' ? 'SPACE' : e.key === 'Backspace' ? 'BKSP' : e.key.toLowerCase();
    const hit = keyButtons.find((item) => item.label.toLowerCase() === k);
    if (hit) {
      hit.btn.classList.add('is-pressed');
      setTimeout(() => hit.btn.classList.remove('is-pressed'), 120);
      playClick();
    }
  });

  renderKeyboard();
  window.CyberKeyboard = {
    setTheme(name) {
      if (deck) deck.className = `ck-deck rgb-${name}`;
      if (rgbSelect) rgbSelect.value = name;
    }
  };
})();
