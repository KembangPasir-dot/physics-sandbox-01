// GRAVITY YARD — world.js
// Owns the sandbox state: engine, static scenery (ground + walls), the undo
// stack, particle effects (debris + smoke) and the "what is on screen"
// bookkeeping that scenes, tools and the renderer all share.

(function () {
  const M = window.Matter;
  const C = window.GY_CONFIG;
  const P = window.GY_PHYSICS;

  function createWorld() {
    const engine = P.makeEngine();
    const world = engine.world;
    const W = C.canvas.width;
    const H = C.canvas.height;
    const T = C.wallThickness;

    // Static scenery: floor, ceiling, left + right walls.
    const scenery = [
      M.Bodies.rectangle(W / 2, C.groundY + T / 2, W + T * 2, T, { isStatic: true, friction: 0.9, label: 'gy-ground' }),
      M.Bodies.rectangle(W / 2, -T / 2, W + T * 2, T, { isStatic: true, label: 'gy-ceiling' }),
      M.Bodies.rectangle(-T / 2, H / 2, T, H + T * 2, { isStatic: true, label: 'gy-wall' }),
      M.Bodies.rectangle(W + T / 2, H / 2, T, H + T * 2, { isStatic: true, label: 'gy-wall' })
    ];
    M.Composite.add(world, scenery);

    const state = {
      engine: engine,
      world: world,
      scenery: scenery,
      undoStack: [],
      particles: [],
      playing: true,
      slowMo: false,
      gravity: C.gravity.default,
      flipped: false,
      selected: null,
      activeTool: 'wood',
      ropeStart: null,
      bodyCount: 0
    };
    return state;
  }

  function isGameBody(body) {
    return !!body && body.label && body.label.indexOf('gy-') === 0 &&
      body.label !== 'gy-ground' && body.label !== 'gy-wall' && body.label !== 'gy-ceiling';
  }

  function countBodies(state) {
    return M.Composite.allBodies(state.world).filter(isGameBody).length;
  }

  function addBody(state, body) {
    if (!body) return null;
    state.undoStack.push({ type: 'body', body: body });
    if (state.undoStack.length > 200) state.undoStack.shift();
    return body;
  }

  function addRope(state, rope) {
    state.undoStack.push({ type: 'rope', rope: rope });
    if (state.undoStack.length > 200) state.undoStack.shift();
    return rope;
  }

  function removeBody(state, body) {
    if (!body) return;
    M.Composite.remove(state.world, body);
    if (state.selected === body) state.selected = null;
  }

  function undo(state) {
    const entry = state.undoStack.pop();
    if (!entry) return false;
    if (entry.type === 'body') {
      removeBody(state, entry.body);
    } else if (entry.type === 'rope') {
      for (const l of entry.rope.links) M.Composite.remove(state.world, l);
      for (const c of entry.rope.constraints) M.Composite.remove(state.world, c);
    } else if (entry.type === 'constraint') {
      M.Composite.remove(state.world, entry.constraint);
    }
    return true;
  }

  function clearDynamic(state) {
    const bodies = M.Composite.allBodies(state.world).filter(isGameBody);
    for (const b of bodies) M.Composite.remove(state.world, b);
    const cons = M.Composite.allConstraints(state.world);
    for (const c of cons) M.Composite.remove(state.world, c);
    state.undoStack.length = 0;
    state.particles.length = 0;
    state.selected = null;
    state.ropeStart = null;
  }

  // --- particles -----------------------------------------------------------
  function burst(state, x, y, opts) {
    opts = opts || {};
    const n = opts.count || 24;
    for (let i = 0; i < n; i++) {
      if (state.particles.length >= C.particles.max) break;
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 6) * (0.3 + Math.random() * 0.9);
      state.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.lift || 1),
        life: 1, decay: 0.012 + Math.random() * 0.02,
        size: 2 + Math.random() * (opts.size || 5),
        color: opts.color || '#ffcf3f',
        kind: opts.kind || 'debris',
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.3
      });
    }
  }

  function smoke(state, x, y, count) {
    for (let i = 0; i < (count || 10); i++) {
      if (state.particles.length >= C.particles.max) break;
      state.particles.push({
        x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 0.6, vy: -0.4 - Math.random() * 0.8,
        life: 1, decay: 0.008 + Math.random() * 0.008,
        size: 8 + Math.random() * 16,
        color: '#8d8fa3', kind: 'smoke',
        rot: 0, vr: 0
      });
    }
  }

  function updateParticles(state) {
    const ps = state.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.kind === 'debris') p.vy += 0.25;
      else p.vy -= 0.02;
      p.life -= p.decay;
      if (p.life <= 0 || p.y > C.canvas.height + 40) ps.splice(i, 1);
    }
  }

  function setGravity(state, value) {
    state.gravity = value;
    state.engine.gravity.y = value;
  }

  function flipGravity(state) {
    state.flipped = !state.flipped;
    setGravity(state, state.flipped ? -Math.abs(state.gravity || 1) : Math.abs(state.gravity || 1));
    return state.engine.gravity.y;
  }

  window.GY_WORLD = {
    createWorld: createWorld,
    isGameBody: isGameBody,
    countBodies: countBodies,
    addBody: addBody,
    addRope: addRope,
    removeBody: removeBody,
    undo: undo,
    clearDynamic: clearDynamic,
    burst: burst,
    smoke: smoke,
    updateParticles: updateParticles,
    setGravity: setGravity,
    flipGravity: flipGravity
  };
})();
