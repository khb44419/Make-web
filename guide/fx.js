// 배경 위로 흩날리는 계절 효과 (꽃잎, 눈, 단풍, 비, 불꽃놀이, 불빛). 캔버스 하나에 그린다.
const Fx = (() => {
  const cv = document.getElementById("fx"), ctx = cv.getContext("2d");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let kind = "", items = [], W = 0, H = 0, dpr = 1, raf = 0, last = 0, paused = false, next = 0;
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];

  // 움직일 때마다 다시 그리지 않도록 꽃잎 하나하나를 작은 그림으로 만들어 둔다
  const cache = {};
  function sprite(name, size, draw) {
    const key = name + size;
    if (cache[key]) return cache[key];
    const c = document.createElement("canvas"); c.width = c.height = Math.ceil(size * 2.4 * dpr);
    const g = c.getContext("2d"); g.scale(dpr, dpr); g.translate(size * 1.2, size * 1.2); draw(g, size);
    return cache[key] = c;
  }
  const shapes = {
    blossom: (c, core) => (g, s) => { g.fillStyle = c; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * .4); g.beginPath(); g.arc(0, -s * .52, s * .46, 0, 7); g.fill(); g.restore(); } g.fillStyle = core; g.beginPath(); g.arc(0, 0, s * .2, 0, 7); g.fill(); },
    petal: c => (g, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s, s * .2, -s * .7, -s, -s * .12, -s * .82); g.lineTo(0, -s * .6); g.lineTo(s * .12, -s * .82); g.bezierCurveTo(s * .7, -s, s, s * .2, 0, s); g.fill(); },
    maple: c => (g, s) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .72, r = s * (1 - Math.abs(i - 3) * .13); if (i) g.lineTo(Math.cos(a - .36) * s * .42, Math.sin(a - .36) * s * .42); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.lineTo(0, s * .3); g.closePath(); g.fill(); g.strokeStyle = c; g.lineWidth = s * .1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s); g.stroke(); },
    leaf: c => (g, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * .75, 0, 0, s); g.quadraticCurveTo(-s * .75, 0, 0, -s); g.fill(); },
    ball: c => (g, s) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, s); q.addColorStop(0, c + "ff"); q.addColorStop(.35, c + "99"); q.addColorStop(1, c + "00"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); }
  };
  const FALL = { // 위에서 아래로 떨어지는 것들: 개수, 크기, 빠르기, 흔들림
    ume: { n: 20, s: [4, 7], v: [16, 34], sway: 16, mk: () => Math.random() < .55 ? ["blossom", pick(["#ffd3e0", "#ff9dbd", "#fff1f5"]), "#e8a13a"] : ["petal", pick(["#ffc3d5", "#ffe3ec"])] },
    sakura: { n: 30, s: [4, 7], v: [22, 46], sway: 24, mk: () => ["petal", pick(["#ffd9e6", "#ffeaf1", "#ffc6da"])] },
    maple: { n: 16, s: [6, 11], v: [20, 40], sway: 26, mk: () => ["maple", pick(["#e2502f", "#f08a2c", "#c93628", "#f3b13f"])] },
    leaf: { n: 12, s: [4, 7], v: [16, 32], sway: 22, mk: () => ["leaf", pick(["#9bd68a", "#c5e88f", "#7fc49a"])] },
    snow: { n: 60, s: [1.6, 4.4], v: [18, 46], sway: 12, mk: () => ["ball", "#ffffff"] }
  };

  function spawn(top) {
    const f = FALL[kind];
    if (f) { const s = Math.round(R(...f.s)), [n, c, core] = f.mk(); return { x: R(0, W), y: top ? -14 : R(-14, H), s, v: R(...f.v) * (.6 + s / f.s[1] * .6), a: R(0, 6.3), w: R(-1.1, 1.1), p: R(0, 6.3), o: R(.7, 1), img: sprite(n + c, s, shapes[n](c, core)) }; }
    if (kind === "light") { const s = Math.round(R(6, 20)), c = pick(["#ffd98a", "#ffb0c8", "#a9d8ff"]); return { x: R(0, W), y: top ? H + 20 : R(0, H), s, v: -R(5, 14), p: R(0, 6.3), o: R(.25, .6), img: sprite("ball" + c, s, shapes.ball(c)) }; }
    if (kind === "rain") return { x: R(-20, W), y: top ? -20 : R(0, H), s: R(9, 18), v: R(420, 620), o: R(.16, .4) };
    return null;
  }
  function burst(t) {
    const c = pick(["#ff6f9f", "#ffd45e", "#74dcff", "#b69bff", "#ff9d5c"]), x = R(W * .14, W * .86), y = R(H * .12, H * .42), n = 34, v = R(46, 78);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = v * (i % 2 ? 1 : .62); items.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: 0, life: R(1.3, 1.8), c: i % 5 ? c : "#fff6dd" }); }
    next = t + R(900, 1900);
  }
  function size() {
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  function frame(t) {
    raf = 0;
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (kind === "fire") {
      if (t > next && !calm.matches) burst(t);
      items = items.filter(p => p.t < p.life);
      for (const p of items) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.vy = p.vy * .985 + 22 * dt; ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.c; ctx.fillRect(p.x - 1.2, p.y - 1.2, 2.4, 2.4); }
    } else if (kind === "rain") {
      ctx.strokeStyle = "#dcecff"; ctx.lineWidth = 1.1;
      items.forEach((p, i) => { p.y += p.v * dt; p.x += p.v * .12 * dt; if (p.y > H) items[i] = spawn(true); ctx.globalAlpha = p.o; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.s * .12, p.y - p.s); ctx.stroke(); });
    } else {
      const sway = (FALL[kind] || { sway: 5 }).sway;
      items.forEach((p, i) => {
        p.y += p.v * dt; p.p += dt; p.a = (p.a || 0) + (p.w || 0) * dt;
        if (p.y > H + 24 || p.y < -30) { items[i] = spawn(true); return; }
        const q = p.img.width / dpr;
        ctx.save(); ctx.translate(p.x + Math.sin(p.p * .9) * sway, p.y); ctx.rotate(p.a); ctx.globalAlpha = kind === "light" ? p.o * (.6 + .4 * Math.sin(p.p * 1.3)) : p.o; ctx.drawImage(p.img, -q / 2, -q / 2, q, q); ctx.restore();
      });
    }
    ctx.globalAlpha = 1;
    if (!paused && !calm.matches && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && kind && !paused) { last = 0; raf = requestAnimationFrame(frame); } };
  function fill() {
    size(); items = []; next = 0;
    const n = FALL[kind] ? FALL[kind].n : { light: 16, rain: 70 }[kind] || 0, k = Math.min(2.4, Math.max(1, W / 480));
    for (let i = 0; i < n * k; i++) items.push(spawn(false));
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  }
  addEventListener("resize", () => { const r = cv.getBoundingClientRect(); if (Math.abs(r.width - W) > 2 || Math.abs(r.height - H) > 90) { fill(); start(); } });
  document.addEventListener("visibilitychange", start);
  return {
    set(k) { if (k === kind && Math.abs(cv.getBoundingClientRect().height - H) < 4) { start(); return; } kind = k || ""; fill(); start(); },
    refit() { if (kind) { fill(); start(); } },
    pause(p) { paused = p; if (!p) start(); }
  };
})();
