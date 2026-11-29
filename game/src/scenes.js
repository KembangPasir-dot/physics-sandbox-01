// GRAVITY YARD — scenes.js
// The four preset scenes. Each one builds a starting arrangement into the
// world and returns a short description. Scenes clear the dynamic world
// first, so every preset starts from a clean yard.

(function () {
  const M = window.Matter;
  const C = window.GY_CONFIG;
  const P = window.GY_PHYSICS;
  const W = window.GY_WORLD;

  function spawn(state, kind, x, y, opts) {
    const b = P.spawnBody(state.engine, kind, x, y, opts);
    return W.addBody(state, b);
  }

  // A tall stack of wood blocks with a steel wrecking ball hanging from a
  // chain off a crane arm. Knock the tower down.
  function towerSiege(state) {
    W.clearDynamic(state);
    const cx = 820;
    const gy = C.groundY;
    // Pyramid tower of wood blocks.
    const rows = 6;
    for (let r = 0; r < rows; r++) {
      const n = rows - r;
      const y = gy - 32 - r * 64;
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * 66;
        spawn(state, 'wood', x, y, { w: 62, h: 62 });
      }
    }
    // Crane arm + chain + wrecking ball on the left.
    const arm = M.Bodies.rectangle(300, 120, 420, 18, { isStatic: true, label: 'gy-crane' });
    M.Composite.add(state.world, arm);
    W.addBody(state, arm);
    const ball = spawn(state, 'steel', 300, 300, { w: 90, h: 90 });
    const anchor = M.Bodies.circle(300, 130, 6, { isStatic: true, label: 'gy-anchor' });
    M.Composite.add(state.world, anchor);
    const chain = P.linkBodies(state.engine, anchor, ball, 170, 1);
    state.undoStack.push({ type: 'constraint', constraint: chain });
    // A couple of TNT crates at the tower base for fun.
    spawn(state, 'tnt', cx - 90, gy - 26, { w: 52, h: 52 });
    spawn(state, 'tnt', cx + 130, gy - 26, { w: 52, h: 52 });
    return 'Tower Siege — swing the wrecking ball or light the TNT!';
  }

  // A gap in the ground with a cart waiting on the left. The player builds
  // a bridge from planks, then pushes the cart across.
  function bridgeTest(state) {
    W.clearDynamic(state);
    const gy = C.groundY;
    const gapL = 470, gapR = 810;
    // Ground blocks with a real gap: left slab and right slab.
    const left = M.Bodies.rectangle(gapL / 2, gy + 30, gapL, 60, { isStatic: true, friction: 0.9, label: 'gy-ground' });
    const right = M.Bodies.rectangle((gapR + C.canvas.width) / 2, gy + 30, C.canvas.width - gapR, 60, { isStatic: true, friction: 0.9, label: 'gy-ground' });
    M.Composite.add(state.world, [left, right]);
    state.scenery.push(left, right);
    // The cart: a wood body + two wheels, loosely joined.
    const body = spawn(state, 'wood', 300, gy - 60, { w: 150, h: 50 });
    const w1 = spawn(state, 'wheel', 250, gy - 24, { w: 56, h: 56 });
    const w2 = spawn(state, 'wheel', 350, gy - 24, { w: 56, h: 56 });
    P.linkBodies(state.engine, body, w1, 52, 0.6);
    P.linkBodies(state.engine, body, w2, 52, 0.6);
    // A starter plank stack for the player to grab.
    for (let i = 0; i < 5; i++) {
      spawn(state, 'plank', 180 + i * 8, gy - 12 - i * 20, { w: 150, h: 18, angle: 0.06 * i });
    }
    // A push ball to nudge the cart.
    spawn(state, 'steel', 120, gy - 120, { w: 60, h: 60 });
    return 'Bridge Test — build a bridge over the gap, then roll the cart across!';
  }

  // A long row of dominoes with a push ball at one end.
  function dominoRun(state) {
    W.clearDynamic(state);
    const gy = C.groundY;
    const startX = 120;
    for (let i = 0; i < 18; i++) {
      spawn(state, 'plank', startX + i * 58, gy - 45, { w: 16, h: 88, angle: 0.02 });
    }
    // A couple of stair steps mid-run for extra chaos.
    spawn(state, 'wood', 700, gy - 32, { w: 90, h: 62 });
    spawn(state, 'wood', 790, gy - 32, { w: 90, h: 62 });
    spawn(state, 'plank', 745, gy - 95, { w: 170, h: 18 });
    // The push ball, rolling in from the left.
    const ball = spawn(state, 'steel', 60, gy - 200, { w: 64, h: 64 });
    M.Body.setVelocity(ball, { x: 6, y: 0 });
    return 'Domino Run — the ball is already rolling. Watch them fall!';
  }

  // A ramp on the right and a simple car (body + 2 wheels) on a platform.
  // The player drives it off the ramp; the shot catches it mid-flight.
  function cannonCar(state) {
    W.clearDynamic(state);
    const gy = C.groundY;
    // Launch ramp: a static angled plank.
    const ramp = M.Bodies.rectangle(1010, gy - 70, 340, 20, { isStatic: true, angle: -0.42, friction: 0.4, label: 'gy-ramp' });
    M.Composite.add(state.world, ramp);
    state.scenery.push(ramp);
    // Flat launch platform on the left.
    const plat = M.Bodies.rectangle(260, gy - 130, 420, 20, { isStatic: true, friction: 0.5, label: 'gy-platform' });
    M.Composite.add(state.world, plat);
    state.scenery.push(plat);
    // The car.
    const body = spawn(state, 'wood', 260, gy - 190, { w: 170, h: 46 });
    const w1 = spawn(state, 'wheel', 200, gy - 155, { w: 62, h: 62 });
    const w2 = spawn(state, 'wheel', 320, gy - 155, { w: 62, h: 62 });
    P.linkBodies(state.engine, body, w1, 56, 0.7);
    P.linkBodies(state.engine, body, w2, 56, 0.7);
    // Give it a rolling start so shots catch it mid-flight.
    M.Body.setVelocity(body, { x: 13, y: -1 });
    M.Body.setVelocity(w1, { x: 13, y: -1 });
    M.Body.setVelocity(w2, { x: 13, y: -1 });
    // A few crates to crash into at the bottom.
    spawn(state, 'wood', 1150, gy - 32, { w: 62, h: 62 });
    spawn(state, 'wood', 1150, gy - 96, { w: 62, h: 62 });
    spawn(state, 'tnt', 1080, gy - 26, { w: 52, h: 52 });
    return 'Cannon Car — the car is rolling! Build your own vehicle and drive it off the ramp.';
  }

  const SCENES = {
    tower: towerSiege,
    bridge: bridgeTest,
    domino: dominoRun,
    cannon: cannonCar
  };

  function loadScene(state, id) {
    const fn = SCENES[id];
    if (!fn) return 'Unknown scene.';
    // Scenes add their own static slabs; drop the previous scene's extras.
    // (The base ground/walls are the first 4 scenery bodies and stay.)
    const base = state.scenery.slice(0, 4);
    for (const extra of state.scenery.slice(4)) {
      M.Composite.remove(state.world, extra);
    }
    state.scenery.length = 0;
    for (const b of base) state.scenery.push(b);
    // The base ground spans the whole width, so restore it if a previous
    // Bridge Test removed it — then Bridge Test removes it again below.
    if (!M.Composite.allBodies(state.world).includes(base[0])) {
      M.Composite.add(state.world, base[0]);
    }
    if (id === 'bridge') {
      // Real gap: take the full-width floor out; the scene adds two slabs.
      M.Composite.remove(state.world, base[0]);
    }
    return fn(state);
  }

  window.GY_SCENES = { loadScene: loadScene, SCENES: SCENES };
})();
