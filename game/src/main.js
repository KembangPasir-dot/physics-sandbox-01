// GRAVITY YARD — main.js
// Bootstrap: creates the world, wires the toolbar/scenes/controls, runs the
// fixed-step game loop, plays collision sounds, updates the status bar and
// the body counter, and stages ?shot= screenshots deterministically.

(function () {
  const M = window.Matter;
  const C = window.GY_CONFIG;

  function $(id) { return document.getElementById(id); }

  function boot() {
    const canvas = $('game');
    canvas.width = C.canvas.width;
    canvas.height = C.canvas.height;
    const ctx = canvas.getContext('2d');
    const state = window.GY_WORLD.createWorld();
    window.GY_STATE = state; // exposed for headless play-tests

    const statusEl = $('status');
    const countEl = $('body-count');
    const missionEl = $('mission-text');
    const scoreEl = $('mission-score');
    function setStatus(msg) { statusEl.textContent = msg; }

    // Mission banner: the visible goal for the current scene, plus a live
    // score (blocks knocked over / dominoes toppled so far).
    function setMission(id) {
      const s = C.scenes.find((x) => x.id === id);
      if (s && missionEl) missionEl.textContent = '🎯 MISSION: ' + s.mission;
    }
    function updateScore() {
      if (!scoreEl) return;
      let n = 0;
      for (const b of M.Composite.allBodies(state.world)) {
        const k = window.GY_PHYSICS.bodyKind(b);
        if ((k === 'wood' || k === 'plank') && !b.isStatic && Math.abs(b.angle) > 0.6) n++;
      }
      scoreEl.textContent = '⭐ SCORE ' + n;
    }

    // UI.
    window.GY_TOOLBAR.buildScenes(state, {
      onScene: function (id, msg) { setStatus(msg); setMission(id); updateScore(); }
    });
    window.GY_TOOLBAR.buildToolbar(state, {
      onTool: function (toolId) {
        if (toolId !== 'rope') tools.cancelRope();
        setStatus('Tool: ' + toolId + (toolId === 'rope' ? ' — click two points to string a rope.' : ' — click the yard to place it.'));
      }
    });
    window.GY_TOOLBAR.buildControls(state, {
      onStatus: setStatus
    });

    const tools = window.GY_TOOLS.makeTools(state, canvas, {
      onSpawn: function () { updateCount(); }
    });

    // Track the mouse for the rope preview line.
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      state._mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      state._mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });

    // Collision sounds: thuds on hard impacts, creaks on wood strain.
    let lastThud = 0;
    M.Events.on(state.engine, 'collisionStart', (ev) => {
      const now = performance.now();
      if (now - lastThud < 90) return;
      let loud = 0;
      for (const pair of ev.pairs) {
        const speed = Math.hypot(pair.bodyA.velocity.x, pair.bodyA.velocity.y) +
          Math.hypot(pair.bodyB.velocity.x, pair.bodyB.velocity.y);
        if (speed > 4) loud = Math.max(loud, Math.min(1, speed / 14));
      }
      if (loud > 0.15) {
        lastThud = now;
        window.GY_AUDIO.thud(loud);
        if (loud > 0.6 && Math.random() < 0.4) window.GY_AUDIO.creak();
      }
    });

    // TNT proximity: double-click detonates (handled in tools.js); eraser
    // on TNT also detonates. Nothing else needed here.

    function updateCount() {
      countEl.textContent = window.GY_WORLD.countBodies(state) + ' parts';
      updateScore();
    }

    // Default scene so the yard is never empty.
    setStatus(window.GY_SCENES.loadScene(state, 'tower'));
    setMission('tower');

    // Deterministic screenshot staging.
    const q = window.GY_SHOTS.shotFromUrl();
    let shotStaged = false;
    if (q.shot) {
      const staged = window.GY_SHOTS.stageShot(state, q.shot, q.seed);
      if (staged) {
        shotStaged = true;
        setStatus('Shot staged: ' + staged + ' (seed ' + q.seed + ')');
        setMission(C.shots[staged].scene);
        updateCount();
      }
    }

    // Fixed-step loop with an accumulator; slow-mo scales the step.
    let last = performance.now();
    let acc = 0;
    const STEP = 1000 / 60;
    function frame(now) {
      const dt = Math.min(100, now - last);
      last = now;
      if (state.playing && !shotStaged) {
        acc += dt * (state.slowMo ? C.timeScale.slow : C.timeScale.normal);
        let n = 0;
        while (acc >= STEP && n < 5) {
          window.GY_PHYSICS.step(state.engine, STEP);
          window.GY_WORLD.updateParticles(state);
          acc -= STEP;
          n++;
        }
        if (n === 5) acc = 0;
      } else if (shotStaged) {
        // Frozen frame for the screenshot; still draw particles as staged.
        window.GY_RENDER.render(ctx, state, tools);
        updateCount();
        return; // one render is enough; keep it static and deterministic
      }
      window.GY_RENDER.render(ctx, state, tools);
      updateCount();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.GY_READY = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
