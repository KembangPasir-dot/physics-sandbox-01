// GRAVITY YARD — shots.js
// Deterministic screenshot staging: when the page loads with ?shot=<name>,
// build the matching scene, then advance the simulation a fixed number of
// fixed steps so the frame is mid-action and identical on every run.
// Seeded pseudo-randomness keeps TNT debris identical too.

(function () {
  const C = window.GY_CONFIG;
  const P = window.GY_PHYSICS;
  const W = window.GY_WORLD;

  // Tiny mulberry32 PRNG so shot runs are reproducible.
  function seededRandom(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function advance(state, steps) {
    for (let i = 0; i < steps; i++) {
      P.step(state.engine, 1000 / 60);
      W.updateParticles(state);
    }
  }

  // Stage one shot by name. Returns the shot's display name or null.
  function stageShot(state, name, seed) {
    const spec = C.shots[name];
    if (!spec) return null;
    const rand = seededRandom(seed || 1);
    const realRandom = Math.random;
    Math.random = rand; // deterministic particles / scene jitter
    try {
      window.GY_SCENES.loadScene(state, spec.scene);

      if (name === 'collapse') {
        // Knock the tower: shove the wrecking ball into it, then step.
        const bodies = window.Matter.Composite.allBodies(state.world);
        const ball = bodies.find((b) => P.bodyKind(b) === 'steel' && b.circleRadius >= 44);
        if (ball) window.Matter.Body.setVelocity(ball, { x: 14, y: -2 });
        advance(state, spec.steps);
        // Pop one TNT at the base for smoke + debris in frame.
        const tnt = bodies.find((b) => P.bodyKind(b) === 'tnt');
        if (tnt) {
          P.explode(state.engine, tnt, (x, y) => {
            W.burst(state, x, y, { count: 26, color: '#ff7a2f', speed: 8 });
            W.smoke(state, x, y, 14);
          });
          advance(state, 12);
        }
      } else if (name === 'motion') {
        advance(state, spec.steps);
      } else if (name === 'build') {
        // Fresh construction over the gap: a plank bridge + a couple of blocks.
        const gy = C.groundY;
        for (let i = 0; i < 5; i++) {
          const b = P.spawnBody(state.engine, 'plank', 500 + i * 68, gy - 14, { w: 150, h: 18, angle: 0 });
          W.addBody(state, b);
        }
        const b1 = P.spawnBody(state.engine, 'wood', 640, gy - 70, { w: 62, h: 62 });
        W.addBody(state, b1);
        const b2 = P.spawnBody(state.engine, 'steel', 900, gy - 60, { w: 56, h: 56 });
        W.addBody(state, b2);
        const sel = P.spawnBody(state.engine, 'plank', 640, gy - 130, { w: 150, h: 18, angle: 0.15 });
        W.addBody(state, sel);
        state.selected = sel; // show the selection outline + rotate handle
        advance(state, 2);
      } else if (name === 'vehicle') {
        advance(state, spec.steps);
      }
    } finally {
      Math.random = realRandom;
    }
    return name;
  }

  function shotFromUrl() {
    const q = new URLSearchParams(window.location.search);
    const shot = q.get('shot');
    const seed = parseInt(q.get('seed') || '1', 10) || 1;
    return { shot: shot, seed: seed };
  }

  window.GY_SHOTS = { stageShot: stageShot, shotFromUrl: shotFromUrl };
})();
