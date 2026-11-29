// GRAVITY YARD — toolbar.js
// Builds the on-screen UI: the scene preset bar, the spawn toolbar, and the
// control strip (play/pause, slow-mo, gravity slider + flip, undo, clear,
// sound). Pure DOM; the game logic lives in main.js via callbacks.

(function () {
  const C = window.GY_CONFIG;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function buildToolbar(state, hooks) {
    const bar = document.getElementById('toolbar');
    bar.innerHTML = '';
    for (const tool of C.tools) {
      const b = el('button', 'tool-btn', tool.icon + ' ' + tool.label);
      b.dataset.tool = tool.id;
      b.title = tool.label + (tool.id === 'rope' ? ' — click two points' : tool.id === 'tnt' ? ' — double-click to detonate' : '');
      b.addEventListener('click', () => {
        state.activeTool = tool.id;
        hooks.onTool(tool.id);
        refreshActive(bar, tool.id);
        window.GY_AUDIO.click();
      });
      bar.appendChild(b);
    }
    refreshActive(bar, state.activeTool);
  }

  function refreshActive(bar, toolId) {
    for (const b of bar.querySelectorAll('.tool-btn')) {
      b.classList.toggle('active', b.dataset.tool === toolId);
    }
  }

  function buildScenes(state, hooks) {
    const bar = document.getElementById('scenes');
    bar.innerHTML = '';
    for (const s of C.scenes) {
      const b = el('button', 'scene-btn', s.label);
      b.dataset.scene = s.id;
      b.addEventListener('click', () => {
        const msg = window.GY_SCENES.loadScene(state, s.id);
        hooks.onScene(s.id, msg);
        window.GY_AUDIO.pop();
      });
      bar.appendChild(b);
    }
  }

  function buildControls(state, hooks) {
    const playBtn = document.getElementById('btn-play');
    const slowBtn = document.getElementById('btn-slow');
    const flipBtn = document.getElementById('btn-flip');
    const undoBtn = document.getElementById('btn-undo');
    const clearBtn = document.getElementById('btn-clear');
    const soundBtn = document.getElementById('btn-sound');
    const gravSlider = document.getElementById('gravity');
    const gravLabel = document.getElementById('gravity-label');

    function syncPlay() {
      playBtn.textContent = state.playing ? '⏸ Pause' : '▶ Play';
      playBtn.classList.toggle('on', state.playing);
    }
    function syncSlow() {
      slowBtn.textContent = state.slowMo ? '🐢 Slow-mo: ON' : '🐢 Slow-mo';
      slowBtn.classList.toggle('on', state.slowMo);
    }
    function syncGrav() {
      gravSlider.value = String(state.engine.gravity.y);
      gravLabel.textContent = 'Gravity ' + state.engine.gravity.y.toFixed(2) + '×';
    }

    playBtn.addEventListener('click', () => {
      state.playing = !state.playing;
      syncPlay();
      window.GY_AUDIO.click();
    });
    slowBtn.addEventListener('click', () => {
      state.slowMo = !state.slowMo;
      syncSlow();
      window.GY_AUDIO.click();
    });
    flipBtn.addEventListener('click', () => {
      const g = window.GY_WORLD.flipGravity(state);
      syncGrav();
      hooks.onStatus('Gravity flipped — now ' + g.toFixed(2) + '×. Things fall UP!');
      window.GY_AUDIO.pop();
    });
    gravSlider.addEventListener('input', () => {
      const v = parseFloat(gravSlider.value);
      window.GY_WORLD.setGravity(state, v);
      state.flipped = v < 0;
      syncGrav();
    });
    undoBtn.addEventListener('click', () => {
      window.GY_WORLD.undo(state);
      window.GY_AUDIO.click();
    });
    clearBtn.addEventListener('click', () => {
      window.GY_WORLD.clearDynamic(state);
      hooks.onStatus('Yard cleared. Build something new!');
      window.GY_AUDIO.click();
    });
    soundBtn.addEventListener('click', () => {
      const on = !window.GY_AUDIO.isEnabled();
      window.GY_AUDIO.setEnabled(on);
      soundBtn.textContent = on ? '🔊 Sound: ON' : '🔇 Sound: OFF';
      if (on) window.GY_AUDIO.click();
    });

    syncPlay(); syncSlow(); syncGrav();
    return { syncPlay: syncPlay, syncSlow: syncSlow, syncGrav: syncGrav };
  }

  window.GY_TOOLBAR = {
    buildToolbar: buildToolbar,
    buildScenes: buildScenes,
    buildControls: buildControls
  };
})();
