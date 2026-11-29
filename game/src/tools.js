// GRAVITY YARD — tools.js
// Pointer interaction on the canvas: drag bodies with the mouse, rotate the
// selected body with a corner handle, resize it with the mouse wheel, erase
// with the eraser, draw ropes between two points, and spawn parts with a
// click when a spawn tool is active. Also handles click-to-detonate TNT.

(function () {
  const M = window.Matter;
  const P = window.GY_PHYSICS;
  const W = window.GY_WORLD;

  function pointInBody(body, x, y) {
    return M.Vertices.contains(body.vertices, { x: x, y: y });
  }

  function topBodyAt(state, x, y) {
    const bodies = M.Composite.allBodies(state.world).filter(W.isGameBody);
    for (let i = bodies.length - 1; i >= 0; i--) {
      if (pointInBody(bodies[i], x, y)) return bodies[i];
    }
    return null;
  }

  function makeTools(state, canvas, callbacks) {
    // Dragging is done by hand (setPosition on mousemove) so it never
    // fights the engine's own MouseConstraint — no MouseConstraint here.
    let drag = null;        // { body, offsetX, offsetY }
    let rotating = false;
    let ropeAnchor = null;  // first rope endpoint

    function canvasPos(e) {
      const r = canvas.getBoundingClientRect();
      const scaleX = canvas.width / r.width;
      const scaleY = canvas.height / r.height;
      return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY };
    }

    function rotateHandleOf(body) {
      if (!body) return null;
      const b = body.bounds;
      return { x: b.max.x + 18, y: b.min.y - 18 };
    }

    function onDown(e) {
      window.GY_AUDIO.unlock();
      const p = canvasPos(e);
      const tool = state.activeTool;

      // Rotate handle of the selected body.
      if (state.selected) {
        const h = rotateHandleOf(state.selected);
        if (h && Math.hypot(p.x - h.x, p.y - h.y) < 16) {
          rotating = true;
          return;
        }
      }

      if (tool === 'eraser') {
        const hit = topBodyAt(state, p.x, p.y);
        if (hit) {
          if (P.bodyKind(hit) === 'tnt') {
            P.explode(state.engine, hit, (x, y) => {
              W.burst(state, x, y, { count: 26, color: '#ff7a2f', speed: 8 });
              W.smoke(state, x, y, 16);
              window.GY_AUDIO.boom();
            });
          } else {
            W.removeBody(state, hit);
            window.GY_AUDIO.pop();
          }
        }
        return;
      }

      if (tool === 'rope') {
        if (!ropeAnchor) {
          ropeAnchor = p;
          state.ropeStart = p;
          window.GY_AUDIO.click();
        } else {
          const len = Math.hypot(p.x - ropeAnchor.x, p.y - ropeAnchor.y);
          const segs = Math.max(4, Math.min(24, Math.round(len / 16)));
          const rope = P.spawnRope(state.engine, ropeAnchor.x, ropeAnchor.y, p.x, p.y, segs);
          W.addRope(state, rope);
          ropeAnchor = null;
          state.ropeStart = null;
          window.GY_AUDIO.pop();
        }
        return;
      }

      if (tool === 'pin') {
        const pin = P.spawnBody(state.engine, 'pin', p.x, p.y);
        W.addBody(state, pin);
        window.GY_AUDIO.click();
        return;
      }

      // Spawn tools: click drops a part; dragging it moves it right away.
      if (tool === 'wood' || tool === 'plank' || tool === 'steel' || tool === 'wheel' || tool === 'tnt') {
        const spec = window.GY_CONFIG.tools.find((t) => t.id === tool);
        const body = P.spawnBody(state.engine, tool, p.x, p.y, { w: spec.w, h: spec.h });
        W.addBody(state, body);
        state.selected = body;
        drag = { body: body, offsetX: 0, offsetY: 0 };
        window.GY_AUDIO.pop();
        if (callbacks && callbacks.onSpawn) callbacks.onSpawn(body);
        return;
      }

      // Default: grab whatever is under the cursor.
      const hit = topBodyAt(state, p.x, p.y);
      if (hit) {
        state.selected = hit;
        drag = { body: hit, offsetX: hit.position.x - p.x, offsetY: hit.position.y - p.y };
      } else {
        state.selected = null;
      }
    }

    function onMove(e) {
      const p = canvasPos(e);
      if (rotating && state.selected) {
        const c = state.selected.position;
        const a = Math.atan2(p.y - c.y, p.x - c.x);
        M.Body.setAngle(state.selected, a + Math.PI / 4);
        return;
      }
      if (drag) {
        M.Body.setPosition(drag.body, { x: p.x + drag.offsetX, y: p.y + drag.offsetY });
        M.Body.setVelocity(drag.body, { x: 0, y: 0 });
        M.Body.setAngularVelocity(drag.body, 0);
      }
    }

    function onUp() {
      drag = null;
      rotating = false;
    }

    function onWheel(e) {
      e.preventDefault();
      const body = state.selected;
      if (!body || body.isStatic) return;
      const kind = P.bodyKind(body);
      if (kind === 'steel' || kind === 'wheel') {
        const r = body.circleRadius || 28;
        const nr = Math.max(14, Math.min(90, r + (e.deltaY < 0 ? 4 : -4)));
        const scale = nr / r;
        M.Body.scale(body, scale, scale);
      } else {
        const s = e.deltaY < 0 ? 1.1 : 0.9;
        const w = body.bounds.max.x - body.bounds.min.x;
        const h = body.bounds.max.y - body.bounds.min.y;
        if (w * s > 200 || h * s > 200 || w * s < 16 || h * s < 12) return;
        M.Body.scale(body, s, s);
      }
    }

    function onDblClick(e) {
      const p = canvasPos(e);
      const hit = topBodyAt(state, p.x, p.y);
      if (hit && P.bodyKind(hit) === 'tnt') {
        P.explode(state.engine, hit, (x, y) => {
          W.burst(state, x, y, { count: 26, color: '#ff7a2f', speed: 8 });
          W.smoke(state, x, y, 16);
          window.GY_AUDIO.boom();
        });
      }
    }

    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDblClick);

    return {
      rotateHandleOf: rotateHandleOf,
      cancelRope: function () { ropeAnchor = null; state.ropeStart = null; },
      destroy: function () {
        canvas.removeEventListener('mousedown', onDown);
        canvas.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        canvas.removeEventListener('wheel', onWheel);
        canvas.removeEventListener('dblclick', onDblClick);
      }
    };
  }

  window.GY_TOOLS = { makeTools: makeTools, topBodyAt: topBodyAt };
})();
