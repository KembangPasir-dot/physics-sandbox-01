// GRAVITY YARD — render.js
// Custom canvas renderer (no Matter.Render): draws the yard background,
// ground and walls, every body by its kind with saturated colours, rope
// links as a sagging line, particles, the selection outline + rotate handle,
// and the in-progress rope preview. Pure drawing, no physics.

(function () {
  const C = window.GY_CONFIG;
  const P = window.GY_PHYSICS;

  // Saturated wood-block palette: [fill, dark edge]. Cycled by body id so
  // every pile reads colourful but stays deterministic run to run.
  const WOOD_COLORS = [
    ['#c98a3d', '#8a5a2b'], // classic wood orange
    ['#d0533f', '#8a2f22'], // brick red
    ['#3f8fd0', '#245a86'], // steel blue
    ['#43a85a', '#2a6b39'], // leaf green
    ['#8a5fd0', '#553a86'], // violet
    ['#d05f8a', '#863a58'], // pink
    ['#2fa8a0', '#1d6b66']  // teal
  ];

  function drawBody(ctx, body) {
    const kind = P.bodyKind(body);
    const pos = body.position;
    const col = C.colors;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(body.angle);

    if (kind === 'steel') {
      const r = body.circleRadius || 28;
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#e8f0f8');
      g.addColorStop(0.55, col.steel);
      g.addColorStop(1, col.steelDark);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3c4a5a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(60,74,90,0.7)';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.8, 0); ctx.stroke();
    } else if (kind === 'wheel') {
      const r = body.circleRadius || 32;
      ctx.fillStyle = col.wheel;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col.accent; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = col.wheelHub;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#111';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.stroke();
      }
    } else if (kind === 'tnt') {
      const w = body.bounds.max.x - body.bounds.min.x;
      const h = body.bounds.max.y - body.bounds.min.y;
      ctx.fillStyle = col.tnt;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = col.tntDark;
      ctx.fillRect(-w / 2, -h / 2, w, 8);
      ctx.fillRect(-w / 2, h / 2 - 8, w, 8);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
      ctx.strokeStyle = '#5a0d0d'; ctx.lineWidth = 2;
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      // Fuse spark.
      ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.quadraticCurveTo(6, -h / 2 - 10, 2, -h / 2 - 14); ctx.stroke();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(2, -h / 2 - 16, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'pin') {
      ctx.fillStyle = col.pin;
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a5c00'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#7a5c00';
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'rope') {
      ctx.fillStyle = col.rope;
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else {
      // wood / plank / default box. Wood blocks cycle a saturated palette
      // (deterministic by body id) so a pile never reads as one orange mass;
      // planks stay golden with a light/dark alternate.
      const w = body.bounds.max.x - body.bounds.min.x;
      const h = body.bounds.max.y - body.bounds.min.y;
      const isPlank = kind === 'plank';
      let fill, dark;
      if (isPlank) {
        const tones = [['#d9a441', '#8a5a2b'], ['#e8b64c', '#8a5a2b']];
        const t = tones[((body.id % 2) + 2) % 2];
        fill = t[0]; dark = t[1];
      } else {
        const t = WOOD_COLORS[((body.id % WOOD_COLORS.length) + WOOD_COLORS.length) % WOOD_COLORS.length];
        fill = t[0]; dark = t[1];
      }
      ctx.fillStyle = fill;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = dark; ctx.lineWidth = 2;
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 4, 0); ctx.lineTo(w / 2 - 4, 0);
      ctx.stroke();
      // Corner bolts for chunky blocks.
      if (!isPlank) {
        ctx.fillStyle = dark;
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          ctx.beginPath(); ctx.arc(sx * (w / 2 - 7), sy * (h / 2 - 7), 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  // Ground dirt is painted per ground body, so a scene with a real gap
  // (Bridge Test) shows the hole instead of a painted-over floor.
  function drawGround(ctx, state) {
    const col = C.colors;
    const W = C.canvas.width;
    const gy = C.groundY;
    const inWorld = window.Matter.Composite.allBodies(state.world);
    const grounds = state.scenery.filter((b) => b.label === 'gy-ground' && inWorld.includes(b));
    const segments = grounds.length > 0 ? grounds : [];
    for (const g of segments) {
      const x0 = Math.max(0, g.bounds.min.x);
      const x1 = Math.min(W, g.bounds.max.x);
      if (x1 <= x0) continue;
      ctx.fillStyle = col.ground;
      ctx.fillRect(x0, gy, x1 - x0, C.canvas.height - gy);
      ctx.fillStyle = col.groundTop;
      ctx.fillRect(x0, gy, x1 - x0, 10);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let x = x0 + 20; x < x1; x += 60) {
        ctx.fillRect(x, gy + 22, 30, 6);
        ctx.fillRect(x + 30, gy + 44, 30, 6);
      }
    }
    // Back wall stripes.
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let x = 0; x < W; x += 120) ctx.fillRect(x, 0, 60, gy);
  }

  // Static scene furniture the physics needs but has no game kind:
  // the launch ramp, the launch platform and the crane arm. Drawn as
  // dark steel beams with a golden edge so the player can see them.
  function drawStaticBody(ctx, body) {
    const verts = body.vertices;
    if (!verts || verts.length < 3) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(verts[0].x, verts[0].y);
    for (let i = 1; i < verts.length; i++) ctx.lineTo(verts[i].x, verts[i].y);
    ctx.closePath();
    ctx.fillStyle = '#4a5468';
    ctx.fill();
    ctx.strokeStyle = C.colors.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Hazard chevrons on ramps.
    if (body.label === 'gy-ramp') {
      ctx.fillStyle = C.colors.accent;
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.save();
      ctx.translate(body.position.x, body.position.y);
      ctx.rotate(body.angle);
      ctx.fillText('▲ ▲ ▲', 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawParticles(ctx, state) {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      if (p.kind === 'smoke') {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - p.life * 0.6), 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      }
      ctx.restore();
    }
  }

  function drawSelection(ctx, state, tools) {
    const sel = state.selected;
    if (!sel) return;
    const b = sel.bounds;
    ctx.save();
    ctx.strokeStyle = C.colors.accent;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(b.min.x - 4, b.min.y - 4, b.max.x - b.min.x + 8, b.max.y - b.min.y + 8);
    ctx.setLineDash([]);
    // Rotate handle.
    const h = tools.rotateHandleOf(sel);
    if (h) {
      ctx.beginPath(); ctx.arc(h.x, h.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = C.colors.accent; ctx.fill();
      ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('↻', h.x, h.y + 0.5);
      ctx.beginPath();
      ctx.moveTo((b.max.x + b.min.x) / 2, b.min.y - 4);
      ctx.lineTo(h.x, h.y);
      ctx.strokeStyle = 'rgba(242,183,5,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.restore();
  }

  function drawRopePreview(ctx, state) {
    if (!state.ropeStart) return;
    ctx.save();
    ctx.strokeStyle = C.colors.rope;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(state.ropeStart.x, state.ropeStart.y);
    ctx.lineTo(state._mouseX || state.ropeStart.x, state._mouseY || state.ropeStart.y);
    ctx.stroke();
    ctx.restore();
  }

  function render(ctx, state, tools) {
    const col = C.colors;
    const Wd = C.canvas.width;
    const Ht = C.canvas.height;
    // Sky — bright dusk blue so the yard reads light, not a dark void.
    const sky = ctx.createLinearGradient(0, 0, 0, Ht);
    sky.addColorStop(0, '#2e3a6e');
    sky.addColorStop(0.7, '#4b568f');
    sky.addColorStop(1, '#232a4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, Wd, Ht);
    // Stars / dust dots.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 60; i++) {
      const x = (i * 173) % Wd;
      const y = (i * 97) % 300;
      ctx.fillRect(x, y, 2, 2);
    }
    // Distant skyline silhouettes (kept light so they read as backdrop).
    ctx.fillStyle = 'rgba(10,14,34,0.28)';
    for (let i = 0; i < 12; i++) {
      const x = i * 110 + 20;
      const h = 60 + ((i * 53) % 90);
      ctx.fillRect(x, C.groundY - h, 70, h);
    }

    drawGround(ctx, state);

    // Bodies (skip the floor/walls/ceiling — drawGround paints those).
    const bodies = window.Matter.Composite.allBodies(state.world);
    for (const b of bodies) {
      const kind = P.bodyKind(b);
      if (kind === 'rope') continue; // ropes drawn as one line below
      if (!kind) {
        // Static scene furniture (ramp, platform, crane arm).
        if (b.label === 'gy-ramp' || b.label === 'gy-platform' || b.label === 'gy-crane') {
          drawStaticBody(ctx, b);
        }
        continue;
      }
      drawBody(ctx, b);
    }
    // Ropes: connect consecutive rope links.
    const ropes = {};
    for (const b of bodies) {
      if (P.bodyKind(b) !== 'rope') continue;
      const id = (b.plugin.gy.ropeId || 'r').split('-')[0];
      (ropes[id] = ropes[id] || []).push(b);
    }
    ctx.save();
    ctx.strokeStyle = C.colors.rope;
    ctx.lineWidth = 3;
    for (const id of Object.keys(ropes)) {
      const links = ropes[id].sort((a, b2) => a.position.x - b2.position.x);
      ctx.beginPath();
      links.forEach((l, i) => { if (i === 0) ctx.moveTo(l.position.x, l.position.y); else ctx.lineTo(l.position.x, l.position.y); });
      ctx.stroke();
    }
    ctx.restore();

    drawParticles(ctx, state);
    drawSelection(ctx, state, tools);
    drawRopePreview(ctx, state);
  }

  window.GY_RENDER = { render: render };
})();
