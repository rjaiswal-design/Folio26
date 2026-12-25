// V6 · the sound of the flight, made in the browser: a continuous bed (engines, air, a soft warm chord) that
// follows the camera, plus the shade's ratchet, its stops and the cabin chime. Browsers only allow sound after
// a click or key press, so the bed starts with the first one; the pill in the nav turns everything off.
export function cabinSound(btn) {
  let ctx = null, on = true, bed = null, noise = null, lastTick = 0;
  try { on = localStorage.getItem('v6-sound') !== 'off'; } catch { /* private window */ }
  const label = () => { btn.textContent = on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', on); };
  label();

  const ready = () => {
    try {
      if (!ctx) {
        ctx = new AudioContext();
        noise = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate);          // brown noise, a seamless six seconds
        for (let ch = 0; ch < 2; ch++) { const d = noise.getChannelData(ch); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.4; } const n = ctx.sampleRate * .3 | 0; for (let i = 0; i < n; i++) { const t = i / n; d[d.length - n + i] = d[d.length - n + i] * (1 - t) + d[i] * t; } }
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch { return null; }
  };
  function start() {
    if (!on || !ready() || bed) return;
    const out = ctx.createGain(), t = ctx.currentTime; out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + 2.5); out.connect(ctx.destination);
    const air = ctx.createBufferSource(); air.buffer = noise; air.loop = true; air.loopEnd = 5.7;
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 380; const airG = ctx.createGain(); airG.gain.value = .3; air.connect(low).connect(airG).connect(out); air.start();
    // the engines: two shafts slightly out of step, so they beat slowly
    const eng = ctx.createGain(); eng.gain.value = .03; eng.connect(out);
    const shafts = [87, 87.7, 174.6].map((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = i > 1 ? .25 : 1; o.connect(g).connect(eng); o.start(); return { o, f }; });
    // a warm chord underneath, each note swelling at its own pace
    const pad = ctx.createBiquadFilter(), padG = ctx.createGain(); pad.type = 'lowpass'; pad.frequency.value = 900; padG.gain.value = .028; pad.connect(padG).connect(out);
    [196, 246.9, 293.7, 440, 587.3].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = .5; l.frequency.value = .045 + i * .017; lg.gain.value = .42; l.connect(lg).connect(g.gain); o.connect(g).connect(pad); o.start(); l.start(); });
    bed = { out, low, airG, eng, shafts };
  }
  const first = () => { start(); };
  ['pointerdown', 'keydown', 'touchend'].forEach((e) => addEventListener(e, first, { passive: true }));
  btn.addEventListener('click', () => {
    on = !on; label(); try { localStorage.setItem('v6-sound', on ? 'on' : 'off'); } catch { /* fine */ }
    if (on) { if (bed) bed.out.gain.setTargetAtTime(1, ctx.currentTime, .3); else start(); } else bed?.out.gain.setTargetAtTime(0, ctx.currentTime, .15);
  });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (on) ctx.resume(); });

  const puff = (f, q, vol, len) => {
    if (!on || !ready()) return;
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(b).connect(g).connect(ctx.destination); s.start(t, Math.random() * 4); s.stop(t + len);
  };
  return {
    start,
    // near: 0 far off … 1 beside the engines; speed: how hard it's going; inside: behind the glass
    follow(near, speed, inside) {
      if (!bed || !on) return;
      const t = ctx.currentTime;
      bed.airG.gain.setTargetAtTime((.14 + near * .2 + speed * .22) * (1 - inside * .45), t, .25);
      bed.low.frequency.setTargetAtTime((260 + near * 340 + speed * 900) * (1 - inside * .5), t, .25);
      bed.eng.gain.setTargetAtTime(.012 + near * .03, t, .3);
      bed.shafts.forEach(({ o, f }) => o.frequency.setTargetAtTime(f * (1 + speed * .1), t, .4));
    },
    tick(v) { const n = performance.now(); if (n - lastTick < 24) return; lastTick = n; puff(1500 + Math.random() * 500, 2.2, .5 + Math.min(.6, v * .2), .035); },
    thud() { puff(210, 1.1, .9, .11); },
    chime() {
      if (!on || !ready()) return;
      [[659.3, .12], [523.3, .52]].forEach(([f, at]) => [[1, .09], [2, .022], [3.01, .009]].forEach(([m, vol]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.6);
      }));
    },
  };
}
