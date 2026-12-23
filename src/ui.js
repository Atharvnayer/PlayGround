/* ═══════════════════════════════════════════════════════════
   STRAY: NEON EXODUS — DOM / HUD layer
   Keeps every overlay, menu, touch control and marker in sync
   with the game state exposed by main.js.
   ═══════════════════════════════════════════════════════════ */

const $ = (id) => document.getElementById(id);

const ICONS = {
  core: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 12l-9 10L3 12z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7 17 12l-5 5-5-5z"/></svg>',
  memory: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.2 6.6L22 9.6l-5 4.9 1.2 7L12 18.2 5.8 21.5 7 14.5 2 9.6l6.8-1z"/></svg>',
  goal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 22 12 12 22 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2"/></svg>',
  warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 23 21H1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9v5m0 3v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  signal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 0 1 8 8M12 8a4 4 0 0 1 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="16" r="2.4"/></svg>',
};

const MARKER_DEFS = [
  { key: 'goal', kind: 'goal' },
  { key: 'core0', kind: 'core' },
  { key: 'core1', kind: 'core' },
  { key: 'core2', kind: 'core' },
  { key: 'memory0', kind: 'memory' },
  { key: 'memory1', kind: 'memory' },
  { key: 'memory2', kind: 'memory' },
  { key: 'memory3', kind: 'memory' },
  { key: 'memory4', kind: 'memory' },
  { key: 'warden', kind: 'danger' },
];

export function createUI(handlers = {}) {
  const el = {
    loading: $('loading-screen'),
    loadingSub: $('loading-sub'),
    title: $('title-screen'),
    hud: $('hud'),
    touch: $('touch-controls'),
    pause: $('pause-screen'),
    ending: $('ending-screen'),
    fade: $('scene-fade'),
    startBtn: $('start-btn'),
    howBtn: $('how-btn'),
    howPanel: $('how-panel'),
    titleSound: $('title-sound'),
    muteBtn: $('mute-btn'),
    pauseBtn: $('pause-btn'),
    objStep: $('obj-step'),
    objTitle: $('obj-title'),
    objDesc: $('obj-desc'),
    objProgress: $('obj-progress'),
    objCard: document.querySelector('.objective-card'),
    corePips: $('core-pips'),
    coreCount: $('core-count'),
    memoryCount: $('memory-count'),
    timer: $('timer'),
    markers: $('markers'),
    zone: $('zone-banner'),
    zoneSub: $('zone-sub'),
    zoneName: $('zone-name'),
    toasts: $('toast-stack'),
    dialogue: $('dialogue'),
    dgName: $('dialogue-name'),
    dgRole: $('dialogue-role'),
    dgText: $('dialogue-text'),
    dgHint: $('dialogue-hint'),
    prompt: $('prompt'),
    promptText: $('prompt-text'),
    controlsHint: $('controls-hint'),
    minimap: $('minimap'),
    resumeBtn: $('resume-btn'),
    restartBtn: $('restart-btn'),
    quitBtn: $('quit-btn'),
    pauseObjective: $('pause-objective'),
    pauseCores: $('pause-cores'),
    pauseMemoriesCount: $('pause-memories-count'),
    pauseTime: $('pause-time'),
    pauseMemories: $('pause-memories'),
    endingCopy: $('ending-copy'),
    endTime: $('end-time'),
    endCores: $('end-cores'),
    endMemories: $('end-memories'),
    endMeows: $('end-meows'),
    endingMemoryList: $('ending-memory-list'),
    endingStay: $('ending-stay'),
    endingAgain: $('ending-again'),
    joyZone: $('joy-zone'),
    joyKnob: $('joy-knob'),
    touchUse: $('touch-use'),
    touchJump: $('touch-jump'),
    touchMeow: $('touch-meow'),
  };

  let touchMode = false;
  let zoneTimer = 0;
  let promptVisible = false;
  let lastHud = { cores: -1, memories: -1, time: '' };
  let dialog = { active: false, full: '', shown: 0 };

  /* ───────── title / menu wiring ───────── */
  el.startBtn.addEventListener('click', () => handlers.onStart?.());
  el.howBtn.addEventListener('click', () => {
    const open = el.howPanel.hidden;
    el.howPanel.hidden = !open;
    el.howBtn.setAttribute('aria-expanded', String(open));
  });
  el.titleSound.addEventListener('click', () => handlers.onToggleMute?.());
  el.muteBtn.addEventListener('click', () => handlers.onToggleMute?.());
  el.pauseBtn.addEventListener('click', () => handlers.onPause?.());
  el.resumeBtn.addEventListener('click', () => handlers.onResume?.());
  el.restartBtn.addEventListener('click', () => handlers.onRestart?.());
  el.quitBtn.addEventListener('click', () => handlers.onQuit?.());
  el.endingStay.addEventListener('click', () => handlers.onEndingStay?.());
  el.endingAgain.addEventListener('click', () => handlers.onEndingAgain?.());
  el.dialogue.style.pointerEvents = 'auto';
  el.dialogue.addEventListener('pointerdown', (e) => { e.preventDefault(); handlers.onDialogueAdvance?.(); });

  /* ───────── loading ───────── */
  function hideLoading(delay = 250) {
    window.setTimeout(() => { el.loading.classList.add('done'); }, delay);
  }

  /* ───────── sound state ───────── */
  function setMutedUI(muted) {
    el.titleSound.classList.toggle('sound-off', muted);
    el.muteBtn.classList.toggle('sound-off', muted);
    el.titleSound.setAttribute('aria-pressed', String(muted));
    el.muteBtn.setAttribute('aria-pressed', String(muted));
  }

  /* ───────── screen visibility ───────── */
  function showTitle(show) {
    el.title.classList.toggle('is-hidden', !show);
    el.title.setAttribute('aria-hidden', String(!show));
    if (show) {
      el.howPanel.hidden = true;
      el.howBtn.setAttribute('aria-expanded', 'false');
    }
  }
  function showHUD(show) {
    el.hud.classList.toggle('is-hidden', !show);
    el.hud.setAttribute('aria-hidden', String(!show));
  }
  function setTouchMode(v) {
    touchMode = !!v;
    document.body.classList.toggle('touch-mode', touchMode);
    el.prompt.querySelector('kbd').textContent = touchMode ? 'USE' : 'E';
    el.dgHint.textContent = touchMode ? 'tap — continue' : 'E — continue';
  }
  function showTouchControls(show) {
    el.touch.classList.toggle('is-hidden', !(show && touchMode));
    el.touch.setAttribute('aria-hidden', String(!(show && touchMode)));
    if (!show) setJoystick(0, 0, true);
  }
  function showPause(open, data) {
    el.pause.classList.toggle('is-hidden', !open);
    el.pause.setAttribute('aria-hidden', String(!open));
    if (open && data) {
      el.pauseObjective.textContent = data.objective;
      el.pauseCores.textContent = `${data.cores} / 3`;
      el.pauseMemoriesCount.textContent = `${data.memories} / 5`;
      el.pauseTime.textContent = data.time;
      renderMemoryLog(el.pauseMemories, data.memoryDefs, data.collectedMemories);
    }
  }
  function showEnding(show, data) {
    el.ending.classList.toggle('is-hidden', !show);
    el.ending.setAttribute('aria-hidden', String(!show));
    if (show && data) {
      el.endingCopy.innerHTML = data.copy;
      el.endTime.textContent = data.time;
      el.endCores.textContent = `${data.cores} / 3`;
      el.endMemories.textContent = `${data.memories} / 5`;
      el.endMeows.textContent = String(data.meows);
      el.endingMemoryList.replaceChildren();
      data.memoryDefs.forEach((m, i) => {
        const chip = document.createElement('span');
        const got = data.collectedMemories.has(i);
        chip.className = 'ending-mem-chip' + (got ? '' : ' locked');
        chip.innerHTML = ICONS.memory;
        const label = document.createElement('span');
        label.textContent = got ? m.title : 'Still lost in the rain';
        chip.appendChild(label);
        el.endingMemoryList.appendChild(chip);
      });
    }
  }
  function renderMemoryLog(container, defs, collected) {
    container.replaceChildren();
    defs.forEach((m, i) => {
      const got = collected.has(i);
      const div = document.createElement('div');
      div.className = 'mem-entry' + (got ? '' : ' locked');
      div.innerHTML = ICONS.memory;
      const body = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = got ? m.title : 'Undiscovered fragment';
      const p = document.createElement('span');
      p.textContent = got ? m.text : 'Keep exploring Midtown — it hides five.';
      body.appendChild(b); body.appendChild(p);
      div.appendChild(body);
      container.appendChild(div);
    });
  }
  function setFade(active, opts = {}) {
    if (opts.color) el.fade.style.background = opts.color;
    if (opts.duration !== undefined) el.fade.style.transitionDuration = `${opts.duration}ms`;
    el.fade.classList.toggle('active', !!active);
  }

  /* ───────── toasts ───────── */
  function toast(kind = 'signal', title = '', msg = '', ttl = 4400) {
    const div = document.createElement('div');
    div.className = `toast ${kind}`;
    const ico = document.createElement('span');
    ico.className = 't-ico';
    ico.innerHTML = ICONS[kind] || ICONS.signal;
    const body = document.createElement('div');
    const b = document.createElement('b'); b.textContent = title;
    body.appendChild(b);
    if (msg) { const s = document.createElement('small'); s.textContent = msg; body.appendChild(s); }
    div.appendChild(ico); div.appendChild(body);
    el.toasts.appendChild(div);
    while (el.toasts.children.length > 3) el.toasts.firstElementChild.remove();
    window.setTimeout(() => {
      div.classList.add('out');
      window.setTimeout(() => div.remove(), 430);
    }, ttl);
  }

  /* ───────── objective & HUD ───────── */
  function setObjective(data) {
    el.objStep.textContent = data.step || '01 / 04';
    el.objTitle.textContent = data.title || '';
    el.objDesc.textContent = data.desc || '';
    const frag = document.createDocumentFragment();
    const cores = data.cores ?? 0;
    const stage = data.stage ?? 0;
    let pips, suffix = '';
    if (stage === 0) { pips = [true]; suffix = 'SIGNAL TRACE'; }
    else if (stage === 1) { pips = [0, 1, 2].map(i => i < cores); suffix = `${cores} / 3 CORES`; }
    else if (stage === 2) { pips = [true, true, true]; suffix = 'ALL CORES'; }
    else { pips = [true, true, true]; suffix = 'LIFT ONLINE'; }
    pips.forEach((on) => {
      const i = document.createElement('i');
      if (on) i.className = stage >= 2 ? 'done' : 'on';
      frag.appendChild(i);
    });
    const span = document.createElement('span'); span.textContent = suffix;
    frag.appendChild(span);
    el.objProgress.replaceChildren(frag);
    if (data.flash !== false) {
      el.objCard.classList.remove('flash');
      void el.objCard.offsetWidth;
      el.objCard.classList.add('flash');
      window.setTimeout(() => el.objCard.classList.remove('flash'), 950);
    }
  }
  function setHUD(data) {
    if (data.cores !== lastHud.cores) {
      const pips = el.corePips.children;
      for (let i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i < data.cores);
      el.coreCount.textContent = `${data.cores}/3`;
      if (data.cores > lastHud.cores && lastHud.cores >= 0) {
        el.corePips.classList.remove('pop'); void el.corePips.offsetWidth; el.corePips.classList.add('pop');
        window.setTimeout(() => el.corePips.classList.remove('pop'), 600);
      }
      lastHud.cores = data.cores;
    }
    if (data.memories !== lastHud.memories) {
      el.memoryCount.textContent = `${data.memories}/5`;
      lastHud.memories = data.memories;
    }
    if (data.time !== lastHud.time) {
      el.timer.textContent = data.time;
      lastHud.time = data.time;
    }
  }
  function resetHudCache() { lastHud = { cores: -1, memories: -1, time: '' }; }

  /* ───────── zone banner ───────── */
  function showZone(sub, name) {
    el.zoneSub.textContent = sub;
    el.zoneName.textContent = name;
    el.zone.classList.remove('show');
    void el.zone.offsetWidth;
    el.zone.classList.add('show');
    el.zone.setAttribute('aria-hidden', 'false');
    window.clearTimeout(zoneTimer);
    zoneTimer = window.setTimeout(() => {
      el.zone.classList.remove('show');
      el.zone.setAttribute('aria-hidden', 'true');
    }, 4700);
  }

  /* ───────── prompt ───────── */
  function showPrompt(text) {
    if (text) {
      el.promptText.textContent = text;
      if (!promptVisible) el.prompt.classList.remove('is-hidden');
      promptVisible = true;
    } else if (promptVisible) {
      el.prompt.classList.add('is-hidden');
      promptVisible = false;
    }
    el.touchUse.classList.toggle('available', !!text);
    el.touchUse.textContent = text ? 'USE' : 'USE';
  }

  /* ───────── dialogue ───────── */
  function showDialogueLine(line) {
    dialog.active = true;
    dialog.full = line.text || '';
    dialog.shown = 0;
    el.dialogue.dataset.speaker = line.speaker || 'lumen';
    el.dgName.textContent = line.name || 'LUMEN';
    el.dgRole.textContent = line.role || 'COMPANION UNIT';
    el.dgText.textContent = '';
    el.dialogue.classList.remove('is-hidden');
    el.dialogue.setAttribute('aria-hidden', 'false');
  }
  function hideDialogue() {
    dialog.active = false;
    dialog.full = '';
    dialog.shown = 0;
    el.dialogue.classList.add('is-hidden');
    el.dialogue.setAttribute('aria-hidden', 'true');
  }
  function dialogueTyping() { return dialog.active && dialog.shown < dialog.full.length; }
  function revealDialogue() {
    if (!dialog.active) return;
    dialog.shown = dialog.full.length;
    el.dgText.textContent = dialog.full;
  }
  function updateDialogue(dt) {
    if (!dialog.active || dialog.shown >= dialog.full.length) return;
    const prev = Math.floor(dialog.shown / 2);
    dialog.shown = Math.min(dialog.full.length, dialog.shown + dt * 56);
    const n = Math.floor(dialog.shown);
    el.dgText.textContent = dialog.full.slice(0, n);
    if (Math.floor(dialog.shown / 2) > prev && n % 3 === 0) handlers.onDialogueBlip?.();
  }
  function dialogueActive() { return dialog.active; }

  /* ───────── world markers ───────── */
  const markers = {};
  for (const def of MARKER_DEFS) {
    const div = document.createElement('div');
    div.className = `world-marker ${def.kind}`;
    div.innerHTML = '<div class="m-icon"><span class="m-diamond"></span><span class="m-ring"></span></div><div class="m-dist"></div>';
    el.markers.appendChild(div);
    markers[def.key] = { el: div, dist: div.querySelector('.m-dist'), shown: false, text: '' };
  }
  function placeMarker(key, visible, x = 0, y = 0, text = '', near = false) {
    const m = markers[key];
    if (!m) return;
    if (visible) {
      m.el.style.left = `${x.toFixed(1)}px`;
      m.el.style.top = `${y.toFixed(1)}px`;
      if (m.text !== text) { m.text = text; m.dist.innerHTML = text; }
    }
    if (m.shown !== visible) { m.shown = visible; m.el.classList.toggle('show', visible); }
    m.el.classList.toggle('near', visible && near);
  }
  function hideAllMarkers() { for (const key of Object.keys(markers)) placeMarker(key, false); }

  /* ───────── controls hint ───────── */
  function fadeControlsHint() { el.controlsHint.classList.add('faded'); }
  function resetControlsHint() { el.controlsHint.classList.remove('faded'); window.clearTimeout(fadeControlsHint._t); fadeControlsHint._t = window.setTimeout(fadeControlsHint, 11000); }

  /* ───────── touch controls ───────── */
  function setJoystick(dx, dy, reset) {
    el.joyKnob.style.transform = reset ? 'translate(0px,0px)' : `translate(${dx}px, ${dy}px)`;
  }
  let joyId = null;
  const joyMove = (e) => {
    if (e.pointerId !== joyId) return;
    const base = el.joyZone.querySelector('.joy-base');
    const r = base.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width * 0.32;
    const len = Math.hypot(dx, dy);
    if (len > max) { dx *= max / len; dy *= max / len; }
    setJoystick(dx, dy);
    handlers.onJoystick?.(dx / max, -dy / max);
  };
  const joyEnd = (e) => {
    if (joyId !== null && e.pointerId !== joyId) return;
    joyId = null;
    setJoystick(0, 0, true);
    handlers.onJoystick?.(0, 0);
  };
  el.joyZone.addEventListener('pointerdown', (e) => {
    joyId = e.pointerId;
    try { el.joyZone.setPointerCapture(joyId); } catch (_) {}
    joyMove(e);
    e.preventDefault(); e.stopPropagation();
  });
  el.joyZone.addEventListener('pointermove', joyMove);
  el.joyZone.addEventListener('pointerup', joyEnd);
  el.joyZone.addEventListener('pointercancel', joyEnd);
  el.joyZone.addEventListener('lostpointercapture', joyEnd);

  const tap = (node, fn) => node.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  tap(el.touchJump, () => handlers.onJump?.());
  tap(el.touchMeow, () => handlers.onMeow?.());
  tap(el.touchUse, () => handlers.onUse?.());

  return {
    el, minimapCanvas: el.minimap,
    hideLoading, setMutedUI, showTitle, showHUD, setTouchMode, showTouchControls,
    showPause, showEnding, renderMemoryLog, setFade, toast, setObjective, setHUD, resetHudCache,
    showZone, showPrompt, showDialogueLine, hideDialogue, dialogueTyping, revealDialogue,
    updateDialogue, dialogueActive, placeMarker, hideAllMarkers, resetControlsHint, fadeControlsHint,
  };
}
