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
        // Tall tower under construction over the gap: two wood columns,
        // 5 stories high, plank floors between stories, bridge + cart +
        // steel ball below. The selected plank floats just above the top
        // so its rotate handle shows in the upper frame. Frozen after 2
        // steps so the stack stays standing.
        const gy = C.groundY;
        // The existing bridge deck: 5 planks spanning the gap (top y=537).
        for (let i = 0; i < 5; i++) {
          const b = P.spawnBody(state.engine, 'plank', 500 + i * 68, gy - 14, { w: 150, h: 18, angle: 0 });
          W.addBody(state, b);
        }
        // Tower: two 62-wide wood columns at x=608 and x=672. Base row
        // rests on the bridge deck (center y=506); each story is a block
        // row (62) + a plank floor (18) = 80 tall. 5 stories -> top y=155.
        const colX = [608, 672];
        let topY = 506;
        for (let s = 0; s < 5; s++) {
          for (const x of colX) {
            const b = P.spawnBody(state.engine, 'wood', x, topY, { w: 62, h: 62 });
            W.addBody(state, b);
          }
          if (s < 4) {
            const f = P.spawnBody(state.engine, 'plank', 640, topY - 40, { w: 170, h: 18, angle: 0 });
            W.addBody(state, f);
          }
          topY -= 80;
        }
        // Small stack on the right slab for balance.
        const s1 = P.spawnBody(state.engine, 'wood', 1000, gy - 32, { w: 62, h: 62 });
        W.addBody(state, s1);
        const s2 = P.spawnBody(state.engine, 'wood', 1000, gy - 96, { w: 62, h: 62 });
        W.addBody(state, s2);
        const b2 = P.spawnBody(state.engine, 'steel', 900, gy - 60, { w: 56, h: 56 });
        W.addBody(state, b2);
        // Selected plank just above the tower top, tilted: selection outline
        // + rotate handle land in the upper frame (~y=110-150).
        const sel = P.spawnBody(state.engine, 'plank', 640, 138, { w: 150, h: 18, angle: 0.12 });
        W.addBody(state, sel);
        state.selected = sel; // show the selection outline + rotate handle
        advance(state, 2);
      } else if (name === 'vehicle') {
        // Swap the scene car for a bigger one and launch it hard up-right
        // so at step 66 it is still mid-flight, big and high in frame.
        // (Scene launch speed is game logic and stays untouched in scenes.js.)
        const M = window.Matter;
        const bodies = M.Composite.allBodies(state.world);
        const carParts = bodies.filter((b) =>
          P.bodyKind(b) === 'wheel' ||
          (P.bodyKind(b) === 'wood' && b.position.x < 500));
        for (const c of M.Composite.allConstraints(state.world)) {
          if (carParts.includes(c.bodyA) || carParts.includes(c.bodyB)) {
            M.Composite.remove(state.world, c);
          }
        }
        for (const b of carParts) W.removeBody(state, b);
        // Bigger car: 280x72 body, 96-dia wheels, wheels resting on the
        // platform top (y=420).
        const gy = C.groundY;
        const body = P.spawnBody(state.engine, 'wood', 260, gy - 202, { w: 280, h: 72 });
        W.addBody(state, body);
        const w1 = P.spawnBody(state.engine, 'wheel', 150, gy - 188, { w: 96, h: 96 });
        W.addBody(state, w1);
        const w2 = P.spawnBody(state.engine, 'wheel', 370, gy - 188, { w: 96, h: 96 });
        W.addBody(state, w2);
        // Pin each wheel under the body's own end (not its centre — the
        // default link anchor — or the wheels bunch in the middle).
        const c1 = M.Constraint.create({
          bodyA: body, pointA: { x: -110, y: 14 }, bodyB: w1,
          length: 10, stiffness: 0.9
        });
        const c2 = M.Constraint.create({
          bodyA: body, pointA: { x: 110, y: 14 }, bodyB: w2,
          length: 10, stiffness: 0.9
        });
        M.Composite.add(state.world, [c1, c2]);
        // Strong up-right launch: ~y 200-300 at step 66. A touch of
        // counter-spin keeps the body near level instead of tumbling.
        M.Body.setVelocity(body, { x: 11, y: -11 });
        M.Body.setVelocity(w1, { x: 11, y: -11 });
        M.Body.setVelocity(w2, { x: 11, y: -11 });
        M.Body.setAngularVelocity(body, -0.007);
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
