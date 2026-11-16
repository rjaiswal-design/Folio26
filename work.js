// Selected work: the two case-study mockups come alive when they scroll in.
// Wealth Tracking: the net-worth figure is a row of digit reels. They spin up into ₹16,59,878
// on arrival, then the last few digits keep ticking a little, like a live portfolio.
// Zepto Cafe: the menu drifts (CSS); every few seconds an item is added and the cart slides up.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
// the Selected Work heading is fully in once its top has risen to this share of the screen height;
// the cards only start coming in from there
const HEAD_FULL = 0.72;

function odometer(el) {
  const target = el.dataset.odometer;
  const reels = [];
  for (const ch of target) {
    if (/\d/.test(ch)) {
      const reel = document.createElement('span');
      reel.className = 'reel';
      const strip = document.createElement('span');
      // three runs of 0–9: spin-up lands in the third, live ticks move within the second
      strip.innerHTML = '<i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i>'.repeat(3);
      reel.append(strip);
      el.append(reel);
      reels.push({ strip, d: +ch });
    } else {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = ch;
      el.append(s);
    }
  }
  const set = (r, i) => r.strip.style.setProperty('--i', i);
  reels.forEach((r) => set(r, reduce ? r.d : 0));
  if (reduce) return { start() {}, stop() {}, resume() {}, running: true };

  let value = parseInt(target.replace(/\D/g, ''), 10);
  const n = reels.length;
  const show = (v, base) => {
    const digits = String(v).padStart(n, '0').slice(-n);
    reels.forEach((r, k) => { r.d = +digits[k]; set(r, base + r.d); });
  };
  const tick = () => {
    // a small market move: a few hundred rupees either way
    const next = value + Math.round((Math.random() - 0.45) * 900);
    // re-seat every reel in the middle run without animating, then roll to the new digits
    el.classList.remove('is-rolling');
    reels.forEach((r) => set(r, 10 + r.d));
    void el.offsetWidth;
    el.classList.add('is-rolling');
    reels.forEach((r, k) => { r.strip.style.setProperty('--delay', `${(n - 1 - k) * 40}ms`); r.strip.style.setProperty('--dur', '900ms'); });
    value = next; show(value, 10);
  };
  let timer = 0;
  return {
    start() {
      el.classList.add('is-rolling');
      // the big spin: left to right, each reel a beat later and a little longer
      reels.forEach((r, k) => {
        r.strip.style.setProperty('--delay', `${k * 70}ms`);
        r.strip.style.setProperty('--dur', `${1500 + k * 120}ms`);
        set(r, 20 + r.d);
      });
      timer = setInterval(tick, 3200);
    },
    stop() { clearInterval(timer); timer = 0; },
    resume() { if (!timer) timer = setInterval(tick, 3200); },
    get running() { return !!timer; },
  };
}

// The deal-in: as the pair scrolls up into view, each case-study card slides up from below
// face down and turns over in one continuous motion, landing flat and face up exactly as it
// arrives. Scroll drives it both ways; no lift, no twist, no settle. The second card runs a
// step behind the first. Resolves dealt(card) once the front is up, so the mockup's own
// animation (the net-worth reels) waits for the card to land.
const dealt = new WeakMap();
{
  const cards = [...document.querySelectorAll('.pcard')];
  cards.forEach((card, i) => {
    let resolve;
    dealt.set(card, new Promise((r) => { resolve = r; }));
    card.dealResolve = resolve;
    if (reduce) { resolve(); return; }
    const [brand, ...rest] = (card.querySelector('.card__over')?.textContent || '').split('·').map((t) => t.trim());
    const back = document.createElement('div');
    back.className = 'pcard__back';
    back.setAttribute('aria-hidden', 'true');
    back.innerHTML = `<span class="pcard__back-top mono">Case study 0${i + 1} / 0${cards.length}</span>
      <span class="pcard__back-word">${brand}</span>
      <span class="pcard__back-bot mono">${rest.join(' · ') || 'Selected work'}</span>`;
    card.append(back);
  });

  if (!reduce && cards.length) {
    const pair = cards[0].parentElement;
    const band = document.querySelector('.work .marquee');
    // the second card replays the first card's run 300ms later (a time delay, still scroll-led):
    // a short history of the run's progress, read back at now − DELAY
    const DELAY = 300, hist = [];
    const delayed = (now, v) => {
      hist.push([now, v]);
      while (hist.length > 2 && hist[1][0] <= now - DELAY) hist.shift();
      const at = now - DELAY;
      if (hist[0][0] >= at) return hist[0][1];
      const [t0, v0] = hist[0], [t1, v1] = hist[1] || hist[0];
      return t1 === t0 ? v1 : v0 + (v1 - v0) * Math.min(1, (at - t0) / (t1 - t0));
    };
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // ease-in-out
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const tracks = cards.map((card) => ({ card, back: card.querySelector('.pcard__back'), cur: -1, shown: -1, done: false, gl: null }));
    let on = false, lastT = 0, vh = innerHeight, navH = 0, gap = 0;
    pair.style.position = 'relative';

    // The landing spot: the cards finish when the heading reaches the top, under the nav, and at
    // that moment the whole card has to be on screen, so the mockup area is sized to the room left.
    const fit = () => {
      vh = innerHeight;
      navH = document.querySelector('.bar--top')?.offsetHeight || 0;
      gap = pair.getBoundingClientRect().top - band.getBoundingClientRect().top;   // heading top → cards top
      const stage = cards[0].querySelector('.pcard__stage');
      const info = cards[0].offsetHeight - stage.offsetHeight;
      const room = vh - navH - gap - info - 24;
      pair.style.setProperty('--stage-h', `${Math.round(Math.max(300, Math.min(680, room)))}px`);
      tracks.forEach((t) => { t.shown = -1; });
    };

    // The turn twists, like a card flipped between fingers: the bottom edge leads and the top
    // trails, so halfway the bottom already shows the front while the top still shows the back,
    // pinched in the middle; then the top catches up and it lands flat. A DOM element can't bend,
    // so while it turns the card is drawn in WebGL as one finely divided, continuous surface,
    // textured with snapshots of its front and back taken ahead of time. If the snapshots
    // aren't ready (or WebGL is missing) it falls back to a plain, unbent turn.
    const LEAD = 0.4, MARGIN = 0.32;   // MARGIN: room around the card for its edges swinging out
    let THREE = null, toCanvas = null;
    const libs = Promise.all([import('three'), import('html-to-image')])
      .then(([three, h2i]) => { THREE = three; toCanvas = h2i.toCanvas; })
      .catch(() => {});

    // The snapshot library can't read the cross-origin Google Fonts sheet, and without the real
    // fonts the frozen card wouldn't match the live one. So build the font CSS here: the latin
    // faces of the page's Google Fonts plus Basier, each file inlined, handed to every snapshot.
    let fontCSS = null;
    const toData = (url) => fetch(url).then((r) => r.blob()).then((b) => new Promise((res) => {
      const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b);
    }));
    async function fonts() {
      if (fontCSS !== null) return fontCSS;
      let css = '';
      try {
        const link = document.querySelector('link[href*="fonts.googleapis.com/css"]');
        if (link) {
          const text = await fetch(link.href).then((r) => r.text());
          // keep the latin blocks only (each block is preceded by a /* subset */ comment)
          const blocks = text.split(/(?=\/\*\s*[\w-]+\s*\*\/)/).filter((b) => /^\/\*\s*latin\s*\*\//.test(b));
          for (const b of blocks) {
            const m = b.match(/url\((https:[^)]+)\)/);
            css += m ? b.replace(m[1], await toData(m[1])) : '';
          }
        }
        css += `@font-face { font-family: "Basier"; src: url(${await toData('wealth-tracking/fonts/basier-semibold.ttf')}) format("truetype"); font-weight: 600; }`;
      } catch (e) { /* the snapshot falls back to whatever fonts it can find */ }
      fontCSS = css;
      return css;
    }

    async function snapshot(t) {
      await libs;
      if (!THREE || !toCanvas) return;
      const fontEmbedCSS = await fonts();
      const W = t.card.offsetWidth, H = t.card.offsetHeight;
      const pixelRatio = Math.min(2, devicePixelRatio || 1);
      try {
        const [front, back] = await Promise.all([
          toCanvas(t.card, { pixelRatio, width: W, height: H, cacheBust: false, fontEmbedCSS,
            style: { transform: 'none', rotate: '0deg', filter: 'none', visibility: 'visible', opacity: '1', backgroundColor: '#141515', margin: '0' },
            filter: (n) => !(n.classList && n.classList.contains('pcard__back')) }),
          toCanvas(t.back, { pixelRatio, width: W, height: H, cacheBust: false, fontEmbedCSS,
            style: { transform: 'none', opacity: '1', visibility: 'visible', position: 'static', inset: 'auto', width: `${W}px`, height: `${H}px` } }),
        ]);
        build(t, front, back, W, H, pixelRatio);
      } catch (e) { /* stays on the plain turn */ }
    }

    function build(t, front, back, W, H, pr) {
      t.gl?.renderer.dispose(); t.gl?.el.remove();
      const mx = W * MARGIN, my = H * MARGIN;
      const CW = W + 2 * mx, CH = H + 2 * my;
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true });
      renderer.setPixelRatio(pr);
      renderer.setSize(CW, CH, false);
      const el = renderer.domElement;
      el.className = 'pcard-twist';
      el.setAttribute('aria-hidden', 'true');
      Object.assign(el.style, { left: `${t.card.offsetLeft - mx}px`, top: `${t.card.offsetTop - my}px`, width: `${CW}px`, height: `${CH}px` });
      pair.append(el);
      // a camera matching a CSS perspective of 1600px, in pixel units
      const D = 1600;
      const camera = new THREE.PerspectiveCamera(2 * Math.atan(CH / 2 / D) * 180 / Math.PI, CW / CH, 10, 5000);
      camera.position.set(0, 0, D);
      const tex = (c) => { const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
      const material = new THREE.ShaderMaterial({
        transparent: true, side: THREE.DoubleSide, depthWrite: false,
        uniforms: { uF: { value: 0 }, uLead: { value: LEAD }, uFront: { value: tex(front) }, uBack: { value: tex(back) }, uH: { value: H } },
        vertexShader: `
          uniform float uF, uLead, uH;
          varying vec2 vUv; varying float vShade;
          float ease(float t) { return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0; }
          void main() {
            vUv = uv;
            float yb = 1.0 - uv.y;                                     // 0 at the top edge, 1 at the bottom
            float local = clamp((uF - (1.0 - yb) * uLead) / (1.0 - uLead), 0.0, 1.0);
            float a = 3.14159265 * (1.0 - ease(local));                // this row's turn, PI = face down
            vec3 p = position;
            p = vec3(p.x * cos(a), p.y, -p.x * sin(a));
            vShade = 0.78 + 0.22 * abs(cos(a));                        // a touch darker as it goes edge-on
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: `
          uniform sampler2D uFront, uBack;
          varying vec2 vUv; varying float vShade;
          void main() {
            // the back is seen from behind: mirror it so it reads the right way round
            vec4 c = gl_FrontFacing ? texture2D(uFront, vUv) : texture2D(uBack, vec2(1.0 - vUv.x, vUv.y));
            gl_FragColor = vec4(c.rgb * vShade, c.a);
          }`,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 1, 160), material);
      const scene = new THREE.Scene();
      scene.add(mesh);
      t.gl = { el, renderer, scene, camera, mesh, material, W, H };
    }

    const snapAll = () => tracks.forEach((t) => { snapshot(t); });

    // p 0 → 1 over the run: the card slides up and turns over with the twist at the same time
    function paint(t, p) {
      // one motion over the whole run: the card comes up from the bottom of the screen already
      // twisting and turning, and lands flat and face up exactly at the end
      const s = 1 - Math.pow(1 - clamp(p), 2);
      const f = p >= 1 ? 1 : 0.22 + 0.78 * clamp(p);   // already part-way into the twist as it appears
      const stacked = innerWidth <= 900;
      // desktop: 300px further down than its place (400px below the heading instead of 100px);
      // stacked: from just under the screen
      const below = (1 - s) * (stacked ? vh - (pair.getBoundingClientRect().top + t.card.offsetTop) + 10 : 300);
      // nothing shows before the run starts; it fades up over the first moment of it
      const appear = clamp(p * 12);
      t.card.style.opacity = appear >= 1 ? '' : appear.toFixed(3);
      if (t.gl) t.gl.el.style.opacity = appear.toFixed(3);
      const lift = `translate3d(0, ${below.toFixed(1)}px, 0)`;
      if (f <= 0 || f >= 1) {
        if (t.gl) t.gl.el.style.display = 'none';
        t.card.style.visibility = '';
        t.card.style.opacity = '';
        t.card.style.transform = p >= 1 ? '' : `perspective(1600px) ${lift} rotateY(${f >= 1 ? 0 : 180}deg)`;
        t.back.style.opacity = f >= 1 ? 0 : 1;
        t.card.style.backgroundColor = p >= 1 ? '' : (f >= 1 ? '' : 'rgb(20, 21, 21)');
        return;
      }
      const arc = Math.sin(Math.PI * f);
      if (!t.gl) {
        // no snapshot yet: a plain turn of the whole card
        const ry = 180 * (1 - ease(f));
        t.card.style.visibility = '';
        t.card.style.transform = `perspective(1600px) ${lift} rotateZ(${(-4 * arc).toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
        t.back.style.opacity = ry > 90 ? 1 : 0;
        t.card.style.backgroundColor = 'rgb(20, 21, 21)';
        return;
      }
      // the twist finishes a little early (TW); over the last stretch the flat snapshot hands over
      // to the live card at the same spot, one fading out as the other fades in, so there's no swap
      const TW = 0.86;
      const g = clamp(f / TW), x = clamp((f - TW) / (1 - TW));
      const lean = Math.sin(Math.PI * g);
      t.gl.el.style.display = 'block';
      t.gl.el.style.opacity = ((1 - x) * appear).toFixed(3);
      t.gl.el.style.transform = `${lift} rotateZ(${(-4 * lean).toFixed(3)}deg)`;
      if (x > 0) {
        t.card.style.visibility = '';
        t.card.style.opacity = x.toFixed(3);
        t.card.style.transform = `perspective(1600px) ${lift}`;
        t.card.style.backgroundColor = '';
        t.back.style.opacity = 0;
      } else {
        t.card.style.visibility = 'hidden';
        t.card.style.opacity = '';
      }
      t.gl.material.uniforms.uF.value = g;
      t.gl.renderer.render(t.gl.scene, t.gl.camera);
    }

    const frame = (now = performance.now()) => {
      const dt = lastT ? Math.min(4, (now - lastT) / 16.667) : 1;
      lastT = now;
      // the run: from the cards' top entering at the bottom of the screen to the heading under the nav
      // the run: from the heading being fully in (its top at HEAD_FULL of the screen) to the heading
      // under the nav; the cards start 400px below the heading and land 100px below it
      const top = pair.getBoundingClientRect().top, bandTop = band.getBoundingClientRect().top;
      const startTop = vh * HEAD_FULL;
      const base = clamp((startTop - bandTop) / Math.max(1, startTop - navH));
      const k = 1 - Math.pow(1 - 0.14, dt);
      const stacked = innerWidth <= 900;   // one column: each card runs as it comes up the screen
      const lagged = delayed(now, base);
      tracks.forEach((t, i) => {
        const target = stacked ? clamp((vh - (top + t.card.offsetTop)) / (vh * 0.65)) : (i === 0 ? base : lagged);
        t.cur = t.cur < 0 ? target : t.cur + (target - t.cur) * k;
        if (Math.abs(target - t.cur) < 1e-4) t.cur = target;
        if (t.cur !== t.shown) { paint(t, t.cur); t.shown = t.cur; }
        if (t.cur >= 1 && !t.done) { t.done = true; t.card.dealResolve(); }
      });
      if (on) requestAnimationFrame(frame);
    };
    fit();
    let rs = 0;
    addEventListener('resize', () => { fit(); clearTimeout(rs); rs = setTimeout(snapAll, 250); });
    // snapshot once the page has settled (fonts and images in), well before the cards are reached
    (document.fonts?.ready || Promise.resolve()).then(() => (document.readyState === 'complete' ? null : new Promise((r) => addEventListener('load', r, { once: true })))).then(() => setTimeout(snapAll, 300));
    frame();
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; lastT = 0; hist.length = 0; requestAnimationFrame(frame); }
      else if (!e.isIntersecting) on = false;
    }, { rootMargin: '20% 0px 20% 0px' }).observe(pair);
  }
}

document.querySelectorAll('[data-odometer]').forEach((el) => {
  const o = odometer(el);
  let started = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started) { started = true; (dealt.get(el.closest('.pcard')) || Promise.resolve()).then(() => setTimeout(() => o.start(), 150)); }
    else if (started && !e.isIntersecting) o.stop();
    else if (started && e.isIntersecting && !o.running) o.resume();
  }, { threshold: 0.5 }).observe(el);
});

document.querySelectorAll('.cafe').forEach((cafe) => {
  const list = cafe.querySelector('.cafe__list');
  list.append(...[...list.children].map((n) => n.cloneNode(true)));   // seamless drift loop
  if (reduce) { cafe.classList.add('has-cart'); return; }
  const cart = cafe.querySelector('.cafe__cart span');
  let count = 0, total = 0, timer = 0;
  const add = () => {
    const items = [...list.children].filter((it) => {
      const r = it.getBoundingClientRect(), box = cafe.getBoundingClientRect();
      return r.top > box.top + box.height * 0.2 && r.bottom < box.top + box.height * 0.7;
    });
    const it = items[Math.floor(Math.random() * items.length)];
    if (!it) return;
    it.classList.add('is-added');
    it.querySelector('em').textContent = '1 +';
    setTimeout(() => { it.classList.remove('is-added'); it.querySelector('em').textContent = 'ADD'; }, 1600);
    count = count >= 4 ? 1 : count + 1;
    total = count === 1 ? 0 : total;
    total += parseInt(it.querySelector('span').textContent.replace(/\D/g, ''), 10);
    cart.textContent = `${count} item${count > 1 ? 's' : ''} · ₹${total}`;
    cafe.classList.add('has-cart');
  };
  new IntersectionObserver(([e]) => {
    cafe.querySelector('.cafe__list').style.animationPlayState = e.isIntersecting ? 'running' : 'paused';
    if (e.isIntersecting && !timer) { setTimeout(add, 900); timer = setInterval(add, 2600); }
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = 0; }
  }, { threshold: 0.4 }).observe(cafe);
});


// Selected Work's heading, after pxpush.com's second section, scrubbed by the scroll:
// - the band is clipped open from the left while its top rises from 90% to 70% of the screen
// - each word starts 100px back and transparent and comes forward (power4.out, 0.5 each), in a
//   random order 0.03 apart, while the band's top rises from 90% of the screen to the top
{
  const band = document.querySelector('.work .marquee');
  if (band && !reduce) {
    band.classList.add('is-scrubbed');
    const words = [...band.querySelectorAll('.marquee__track > span')];
    // a fixed shuffle, so the order is random but the same on every visit
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const order = words.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const EACH = 0.5, GAP = 0.03, TOTAL = EACH + GAP * (words.length - 1);
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const quintOut = (t) => 1 - Math.pow(1 - t, 5);
    let last = null, on = false;
    const frame = () => {
      const vh = innerHeight, top = band.getBoundingClientRect().top;
      const clip = clamp((vh * 0.9 - top) / (vh * 0.2));
      const fade = clamp((vh - top) / (vh * (1 - HEAD_FULL)));
      const key = clip.toFixed(4) + fade.toFixed(4);
      if (key !== last) {
        last = key;
        band.style.clipPath = clip >= 1 ? '' : `inset(0 ${((1 - clip) * 100).toFixed(3)}vw 0 0)`;
        words.forEach((w, i) => {
          const e = quintOut(clamp((fade * TOTAL - order[i] * GAP) / EACH));
          w.style.opacity = e >= 1 ? '' : e.toFixed(3);
          w.style.transform = e >= 1 ? '' : `translate3d(0, 0, ${(-100 * (1 - e)).toFixed(2)}px)`;
        });
      }
      if (on) requestAnimationFrame(frame);
    };
    frame();
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; requestAnimationFrame(frame); }
      else if (!e.isIntersecting) { on = false; frame(); }
    }, { rootMargin: '10% 0px 10% 0px' }).observe(band);
  }
}
