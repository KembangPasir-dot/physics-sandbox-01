// GRAVITY YARD — audio.js
// All sounds are synthesized with WebAudio — no audio files. A tiny synth
// kit: thud (filtered noise + sine drop), creak (sawtooth wobble), boom
// (noise burst + low sine), click (short square blip) and pop.

(function () {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noiseBuffer(c, seconds) {
    const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function play(fn) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    try { fn(c); } catch (e) { /* audio is best-effort */ }
  }

  function thud(strength) {
    play((c) => {
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      gain.gain.setValueAtTime(0.25 * (strength || 1), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(c.destination);
      osc.start(t); osc.stop(t + 0.18);
    });
  }

  function creak() {
    play((c) => {
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, t);
      osc.frequency.linearRampToValueAtTime(140, t + 0.25);
      lfo.frequency.value = 11;
      lfoGain.gain.value = 30;
      lfo.connect(lfoGain).connect(osc.frequency);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain).connect(c.destination);
      osc.start(t); osc.stop(t + 0.32);
      lfo.start(t); lfo.stop(t + 0.32);
    });
  }

  function boom() {
    play((c) => {
      const t = c.currentTime;
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c, 0.6);
      const filt = c.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(900, t);
      filt.frequency.exponentialRampToValueAtTime(80, t + 0.5);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.7, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      src.connect(filt).connect(gain).connect(c.destination);
      src.start(t); src.stop(t + 0.6);
      const osc = c.createOscillator();
      const og = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(90, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.5);
      og.gain.setValueAtTime(0.5, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(og).connect(c.destination);
      osc.start(t); osc.stop(t + 0.55);
    });
  }

  function click() {
    play((c) => {
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'square';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain).connect(c.destination);
      osc.start(t); osc.stop(t + 0.07);
    });
  }

  function pop() {
    play((c) => {
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(720, t + 0.08);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain).connect(c.destination);
      osc.start(t); osc.stop(t + 0.11);
    });
  }

  window.GY_AUDIO = {
    thud: thud, creak: creak, boom: boom, click: click, pop: pop,
    unlock: ensure,
    setEnabled: function (v) { enabled = !!v; },
    isEnabled: function () { return enabled; }
  };
})();
