// GRAVITY YARD — physics.js
// Owns the Matter.js engine and every body factory: blocks, balls, wheels,
// TNT, pins, ropes and constraints. Keeps a registry of "game bodies" (the
// ones the player can grab, erase or undo) separate from static scenery.

(function () {
  const M = window.Matter;
  const C = window.GY_CONFIG;

  function makeEngine() {
    const engine = M.Engine.create({ enableSleeping: false });
    engine.gravity.y = C.gravity.default;
    engine.positionIterations = 8;
    engine.velocityIterations = 6;
    return engine;
  }

  function tag(body, kind, extra) {
    body.label = 'gy-' + kind;
    body.plugin = body.plugin || {};
    body.plugin.gy = Object.assign({ kind: kind }, extra || {});
    return body;
  }

  function spawnBody(engine, kind, x, y, opts) {
    opts = opts || {};
    const mat = C.materials[kind] || C.materials.wood;
    let body = null;
    if (kind === 'wood') {
      body = M.Bodies.rectangle(x, y, opts.w || 64, opts.h || 64, mat);
    } else if (kind === 'plank') {
      body = M.Bodies.rectangle(x, y, opts.w || 150, opts.h || 18, mat);
    } else if (kind === 'steel') {
      body = M.Bodies.circle(x, y, (opts.w || 56) / 2, mat);
    } else if (kind === 'wheel') {
      body = M.Bodies.circle(x, y, (opts.w || 64) / 2, mat);
      body.plugin = body.plugin || {};
    } else if (kind === 'tnt') {
      body = M.Bodies.rectangle(x, y, opts.w || 52, opts.h || 52, mat);
    } else if (kind === 'pin') {
      body = M.Bodies.circle(x, y, 10, { isStatic: true, friction: 0.8 });
    } else {
      return null;
    }
    if (opts.angle) M.Body.setAngle(body, opts.angle);
    tag(body, kind, { w: opts.w, h: opts.h });
    M.Composite.add(engine.world, body);
    return body;
  }

  // A rope is a chain of small circle links joined by stiff constraints.
  // Returns { links, constraints } so the world can track and erase it.
  function spawnRope(engine, x1, y1, x2, y2, segments) {
    segments = Math.max(3, segments || 10);
    const links = [];
    const constraints = [];
    let prev = null;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      const link = M.Bodies.circle(x, y, 4, {
        density: 0.0004, frictionAir: 0.02, collisionFilter: { group: -1 }
      });
      tag(link, 'rope', { ropeId: 'r' + Date.now() + '-' + i });
      M.Composite.add(engine.world, link);
      links.push(link);
      if (prev) {
        const c = M.Constraint.create({
          bodyA: prev, bodyB: link, length: 12, stiffness: 0.9, damping: 0.05
        });
        M.Composite.add(engine.world, c);
        constraints.push(c);
      }
      prev = link;
    }
    return { links: links, constraints: constraints };
  }

  // Attach the free end of a rope (or any body) to an anchor body with a
  // short stiff constraint — used for the wrecking ball chain.
  function linkBodies(engine, bodyA, bodyB, length, stiffness) {
    const c = M.Constraint.create({
      bodyA: bodyA, bodyB: bodyB,
      length: length || 10, stiffness: stiffness == null ? 0.9 : stiffness
    });
    M.Composite.add(engine.world, c);
    return c;
  }

  // TNT blast: radial impulse on every dynamic body in range, plus a
  // particle burst description the renderer consumes.
  function explode(engine, tntBody, onBurst) {
    const pos = tntBody.position;
    const R = C.tnt.blastRadius;
    const bodies = M.Composite.allBodies(engine.world);
    for (const b of bodies) {
      if (b.isStatic || b === tntBody) continue;
      const dx = b.position.x - pos.x;
      const dy = b.position.y - pos.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > R) continue;
      const fall = 1 - d / R;
      const f = C.tnt.blastForce * fall * (b.mass || 1);
      M.Body.applyForce(b, b.position, { x: (dx / d) * f, y: (dy / d) * f - 0.01 * fall });
      M.Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.6);
    }
    M.Composite.remove(engine.world, tntBody);
    if (onBurst) onBurst(pos.x, pos.y);
  }

  function step(engine, dtMs) {
    M.Engine.update(engine, dtMs);
  }

  function bodyKind(body) {
    return body && body.plugin && body.plugin.gy ? body.plugin.gy.kind : null;
  }

  window.GY_PHYSICS = {
    makeEngine: makeEngine,
    spawnBody: spawnBody,
    spawnRope: spawnRope,
    linkBodies: linkBodies,
    explode: explode,
    step: step,
    bodyKind: bodyKind,
    tag: tag
  };
})();
