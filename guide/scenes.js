// 지역별 움직이는 배경. 한 장면은 같은 크기의 그림 여러 장을 겹친 것이고, 움직이는 것은 그림 한 장 전체의
// 투명도(opacity)와 위치(transform)뿐이다. 그래야 아이폰에서도 끊기지 않는다. 움직임은 style.css 의 .a-* 에 있다.
// 그림은 모두 viewBox 400x440, 아래쪽에 풍경, 위쪽은 글자 자리.
const Scenes = (() => {
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let uid = 0;
const wrap = (inner, defs = "", cls = "") => `<svg class="${cls}" viewBox="0 0 400 440" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs}</defs>${inner}</svg>`;
const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
const glow = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const halo = (id, c, o) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const JP = `font-family="'Hiragino Sans','Noto Sans CJK JP','Noto Sans JP','IPAGothic',sans-serif" font-weight="700" text-anchor="middle"`;

const draw = {
  osaka() { // 밤의 도톤보리: 네온 간판, 다리, 강을 오가는 배
    const u = "os" + ++uid, r = rnd(77), neon = ["#ff4f8b", "#ffd23f", "#3fe0ff", "#8dff9a", "#ff8a3d"];
    let win = "", win2 = ""; const refl = ["", "", ""];
    [[4, 56, 178, 336], [68, 106, 214, 336], [118, 146, 244, 336], [336, 392, 160, 336], [288, 324, 206, 336], [250, 276, 238, 336]].forEach(([x0, x1, y0, y1]) => {
      for (let x = x0; x <= x1 - 7; x += 14) for (let y = y0; y < y1; y += 17) if (r() < .46) {
        const s = `<rect x="${x}" y="${y}" width="6" height="8" fill="#ffdf9a" opacity="${(.22 + r() * .45).toFixed(2)}"/>`;
        if (r() < .28) win2 += s; else win += s;
      }
    });
    for (let i = 0; i < 66; i++) {
      const y = 352 + r() * 86, t = (y - 346) / 94, half = 46 + t * 170, x = 200 + (r() * 2 - 1) * half;
      refl[i % 3] += `<rect x="${(x - 12 - t * 20).toFixed(1)}" y="${y.toFixed(1)}" width="${(18 + t * 46).toFixed(1)}" height="${(1.4 + t * 2).toFixed(1)}" rx="1.5" fill="${neon[i % 5]}" opacity="${(.35 + r() * .5).toFixed(2)}"/>`;
    }
    const stars = Array.from({ length: 26 }, () => `<circle cx="${(r() * 400).toFixed(1)}" cy="${(r() * 150).toFixed(1)}" r="${(.5 + r() * .9).toFixed(1)}" fill="#ffe9f4" opacity="${(.3 + r() * .6).toFixed(2)}"/>`).join("");
    return [
      wrap(`
      <rect width="400" height="440" fill="url(#${u}a)"/>
      <circle cx="200" cy="340" r="190" fill="url(#${u}r)"/>
      <path d="M0 150L62 166V346H0zM62 190L112 202V346H62zM112 226L152 236V346H112z" fill="#1c1240"/><path d="M62 190L112 202V346H62z" fill="#251650"/>
      <path d="M400 132L330 152V346H400zM330 184L282 198V346H330zM282 222L246 232V346H282z" fill="#1c1240"/><path d="M330 184L282 198V346H330z" fill="#251650"/>
      ${win}
      <path d="M152 346H246L400 440H0z" fill="#0c1338"/>
      <path d="M140 346Q200 318 260 346" fill="none" stroke="#6a5bb0" stroke-width="7"/>
      <g fill="#170d33" opacity=".9"><rect x="341" y="166" width="42" height="132" rx="7"/><rect x="288" y="214" width="34" height="58" rx="5"/><rect x="116" y="246" width="28" height="42" rx="4"/><path d="M22 236c0-26 14-42 32-42s32 16 32 42c0 14-4 18-8 24H30c-4-6-8-10-8-24z"/></g>`,
        grad(u + "a", [[0, "#150b2d"], [.5, "#3a1150"], [1, "#101a45"]]) + halo(u + "r", "#ff5f97", .5)),
      wrap(stars + win2, "", "a-tw s5"),
      wrap(refl[0], "", "a-tw s3"), wrap(refl[1], "", "a-tw s3 d1"), wrap(refl[2], "", "a-tw s4 d2"),
      wrap(`<path d="M140 346Q200 318 260 346" fill="none" stroke="#ffd98a" stroke-width="2.2" stroke-dasharray="2 9" stroke-linecap="round"/>
        <g filter="url(#${u}g)"><g fill="none" stroke="#ffd23f" stroke-width="3.4"><rect x="341" y="166" width="42" height="132" rx="7"/></g><g ${JP} fill="#ffd23f" font-size="25"><text x="362" y="197">た</text><text x="362" y="226">こ</text><text x="362" y="255">焼</text><text x="362" y="284">き</text></g></g>`, glow(u + "g", 4), "a-tw s4 hi"),
      wrap(`<g filter="url(#${u}h)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4" stroke="#ff5f97"><path d="M22 236c0-26 14-42 32-42s32 16 32 42c0 8-4 12-4 18M22 236c0 8 4 12 4 18M26 254c-2 14-12 12-14 20M38 256c0 12-8 14-8 24M54 256c0 12 0 14 0 26M70 256c0 12 8 14 8 24M82 254c2 14 12 12 14 20"/><circle cx="44" cy="226" r="3.4" fill="#ff5f97"/><circle cx="64" cy="226" r="3.4" fill="#ff5f97"/><circle cx="54" cy="238" r="4.4"/></g>`, glow(u + "h", 4), "a-flick"),
      wrap(`<g filter="url(#${u}i)"><g fill="none" stroke-width="3.4"><rect x="288" y="214" width="34" height="58" rx="5" stroke="#3fe0ff"/><rect x="116" y="246" width="28" height="42" rx="4" stroke="#8dff9a"/></g><g ${JP}><g fill="#3fe0ff" font-size="20"><text x="305" y="239">大</text><text x="305" y="263">阪</text></g><g fill="#8dff9a" font-size="15"><text x="130" y="273">食</text></g></g></g>`, glow(u + "i", 4), "a-flick d2"),
      wrap(`<g transform="translate(168 372)"><path d="M0 14h66l-9 15H9z" fill="#f5c543"/><rect x="8" y="2" width="50" height="12" rx="3" fill="#fff3d1"/><g fill="#ff6b6b"><circle cx="14" cy="0" r="3"/><circle cx="25" cy="0" r="3"/><circle cx="36" cy="0" r="3"/><circle cx="47" cy="0" r="3"/></g><path d="M4 32h58" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" stroke-linecap="round"/></g>`, "", "a-boat")
    ].join("");
  },

  home() { // 첫 화면: 새벽 후지산과 물결
    const u = "hm" + ++uid, r = rnd(8);
    const row = (y, k) => { let s = ""; for (let x = k % 2 ? -60 : -40; x < 470; x += 40) s += `<g fill="#2f3b78" stroke="#8d97d6" stroke-opacity=".55" stroke-width="1.4"><circle cx="${x}" cy="${y + 20}" r="20"/><circle cx="${x}" cy="${y + 20}" r="13"/><circle cx="${x}" cy="${y + 20}" r="6"/></g>`; return s; };
    const star = n => Array.from({ length: n }, () => `<circle cx="${(r() * 400).toFixed(1)}" cy="${(r() * 190).toFixed(1)}" r="${(.6 + r()).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .55).toFixed(2)}"/>`).join("");
    return [
      wrap(`<rect width="400" height="440" fill="url(#${u}a)"/><circle cx="318" cy="306" r="70" fill="url(#${u}s)"/><circle cx="318" cy="306" r="27" fill="#ffe9c9"/>
        <path d="M40 376Q118 346 168 286Q176 277 185 277H212Q221 277 229 286Q279 346 364 376z" fill="#5b5d9c"/><path d="M168 286Q176 277 185 277H212Q221 277 229 286L245 303L232 299L222 308L211 297L199 310L187 297L176 307L166 299L152 304z" fill="#fff"/>
        <path d="M-10 378Q60 350 130 364T290 360T410 352V400H-10z" fill="#3e4180"/><rect y="390" width="400" height="60" fill="#2f3b78"/>`, grad(u + "a", [[0, "#1f2c5c"], [.34, "#4b4f92"], [.62, "#b87d9d"], [.8, "#f0a894"], [1, "#ffd3ae"]]) + halo(u + "s", "#fff1d6", .7)),
      wrap(star(16), "", "a-tw s4"), wrap(star(16), "", "a-tw s5 d2"),
      wrap(row(372, 0) + row(398, 0), "", "a-wave"), wrap(row(385, 1) + row(411, 1) + row(424, 0), "", "a-wave d1")
    ].join("");
  },

  tokyo() {
    const u = "tk" + ++uid, r = rnd(41);
    const row = (y0, min, max, w0, w1, color, lit) => { let x = -10, s = ""; while (x < 410) { const w = w0 + r() * (w1 - w0), h = min + r() * (max - min), y = y0 - h; s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(h + 80).toFixed(1)}" fill="${color}"/>`; if (lit) for (let yy = y + 9; yy < y0 + 60; yy += 12) for (let xx = x + 6; xx < x + w - 7; xx += 10) if (r() < lit) s += `<rect x="${xx.toFixed(1)}" y="${yy.toFixed(1)}" width="4.6" height="6" fill="${r() < .8 ? "#ffd98a" : "#9fe3ff"}" opacity="${(.45 + r() * .5).toFixed(2)}"/>`; x += w + 2; } return s; };
    const stars = Array.from({ length: 34 }, () => `<circle cx="${(r() * 400).toFixed(1)}" cy="${(r() * 190).toFixed(1)}" r="${(.6 + r() * 1.1).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`).join("");
    return wrap(`
      <rect width="400" height="440" fill="url(#${u}a)"/>${stars}
      <path d="M330 62a30 30 0 1 0 24 44a25 25 0 0 1-24-44z" fill="#fff3d6"/>
      ${row(372, 60, 128, 24, 46, "#4a3480", .16)}
      <g filter="url(#${u}g)">
        <path d="M206 168h4l3 46h-10z" fill="#ffe3cf"/><path d="M203 214h10l8 66h-26z" fill="#ff6a3c"/><path d="M193 280h30l3 10h-36z" fill="#fff0e2"/>
        <path d="M193 290h30c4 52 16 82 34 112h-20c-10-16-20-24-29-24s-19 8-29 24h-20c18-30 30-60 34-112z" fill="#ff6a3c"/>
        <path d="M190 312h36M186 334h44M181 354h54" stroke="#fff0e2" stroke-width="3"/><path d="M198 226l14 14M214 226l-16 14M196 250l18 16M216 250l-20 16" stroke="#fff0e2" stroke-width="1.6"/>
        <rect x="200" y="206" width="16" height="7" rx="2" fill="#fff0e2"/><circle cx="208" cy="164" r="3.4" fill="#ff4d4d"/>
      </g>
      ${row(418, 34, 92, 26, 54, "#1a1440", .34)}`,
      grad(u + "a", [[0, "#0f1338"], [.42, "#3b2874"], [.72, "#b5507f"], [1, "#f0986a"]]) + glow(u + "g", 3));
  },

  fukuoka() {
    const u = "fk" + ++uid, r = rnd(19);
    const lamp = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-22v8" stroke="#3a1a22" stroke-width="2"/><rect x="-8" y="-16" width="16" height="5" rx="2" fill="#3a1a22"/><ellipse cx="0" cy="4" rx="17" ry="18" fill="#ff5a3a"/><path d="M-16-3h32M-17 4h34M-16 11h32" stroke="#d93d22" stroke-width="1.6"/><ellipse cx="-4" cy="0" rx="6" ry="10" fill="#ffd9a0" opacity=".55"/><rect x="-7" y="20" width="14" height="4" rx="2" fill="#3a1a22"/></g>`;
    let refl = ""; for (let i = 0; i < 40; i++) { const y = 392 + r() * 46; refl += `<rect x="${(r() * 400 - 15).toFixed(1)}" y="${y.toFixed(1)}" width="${(16 + r() * 44).toFixed(1)}" height="2" rx="1" fill="${r() < .6 ? "#ffb35c" : "#ff6a4a"}" opacity="${(.25 + r() * .5).toFixed(2)}"/>`; }
    return wrap(`
      <rect width="400" height="440" fill="url(#${u}a)"/>
      <circle cx="96" cy="318" r="110" fill="url(#${u}r)"/><circle cx="96" cy="318" r="44" fill="#ffd9a0"/>
      <g fill="#6d2c48"><rect x="-6" y="270" width="46" height="130"/><rect x="42" y="294" width="36" height="110"/><rect x="80" y="258" width="30" height="140"/><rect x="330" y="262" width="40" height="140"/><rect x="372" y="286" width="40" height="120"/><rect x="292" y="300" width="36" height="100"/></g>
      <g fill="#ffcf86" opacity=".7"><rect x="8" y="284" width="6" height="8"/><rect x="22" y="300" width="6" height="8"/><rect x="88" y="276" width="6" height="8"/><rect x="98" y="296" width="6" height="8"/><rect x="342" y="280" width="6" height="8"/><rect x="354" y="298" width="6" height="8"/><rect x="384" y="304" width="6" height="8"/></g>
      <rect y="384" width="400" height="60" fill="#3b1836"/>${refl}
      <path d="M-10 156Q100 214 200 184T410 150" fill="none" stroke="#3a1a22" stroke-width="2.4"/>
      <g filter="url(#${u}g)">${lamp(34, 200, .95)}${lamp(104, 220, 1.05)}${lamp(182, 214, 1)}${lamp(262, 200, 1.05)}${lamp(338, 190, .95)}</g>
      <g transform="translate(110 262)">
        <rect x="10" y="38" width="180" height="88" fill="#ffce86"/><rect x="10" y="38" width="180" height="88" fill="url(#${u}b)"/>
        <path d="M-6 40L14 4H186L206 40z" fill="#c9362c"/><g fill="#fff1dc"><path d="M14 4h24L24 40H-6z" opacity="0"/><path d="M40 4h26L58 40H26zM94 4h24l4 36H90zM146 4h24l18 36h-34z"/></g>
        <g><rect x="14" y="40" width="172" height="26" fill="#a3221f"/><path d="M57 40v26M100 40v26M143 40v26" stroke="#7e1512" stroke-width="2"/><g fill="#fff1dc" font-size="17" font-weight="700" text-anchor="middle" font-family="'Noto Sans CJK JP','IPAGothic',sans-serif"><text x="36" y="59">ラ</text><text x="79" y="59">ー</text><text x="121" y="59">メ</text><text x="164" y="59">ン</text></g></g>
        <rect x="4" y="98" width="192" height="10" rx="3" fill="#7a3b22"/><rect x="12" y="108" width="176" height="20" fill="#5b2a1a"/>
        <g fill="#2c1428"><circle cx="66" cy="84" r="11"/><path d="M48 128c0-22 6-32 18-32s18 10 18 32z"/><circle cx="104" cy="86" r="10.5"/><path d="M87 128c0-20 6-30 17-30s17 10 17 30z"/></g>
        <g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".65"><path d="M146 92c-5-6 5-9 0-16M158 92c-5-6 5-9 0-16"/></g><path d="M138 94h28c0 6-6 8-14 8s-14-2-14-8z" fill="#fff"/>
      </g>`,
      grad(u + "a", [[0, "#2b1738"], [.38, "#7c2f47"], [.7, "#e0743f"], [1, "#ffc27a"]]) + `<radialGradient id="${u}b"><stop offset="0" stop-color="#fff2cc"/><stop offset="1" stop-color="#ffb65e" stop-opacity="0"/></radialGradient><radialGradient id="${u}r"><stop offset="0" stop-color="#ffe0a6" stop-opacity=".8"/><stop offset="1" stop-color="#ffe0a6" stop-opacity="0"/></radialGradient>` + glow(u + "g", 5));
  },

  sapporo() {
    const u = "sp" + ++uid, r = rnd(5);
    const flakes = Array.from({ length: 54 }, () => `<circle cx="${(r() * 250).toFixed(1)}" cy="${(r() * 420).toFixed(1)}" r="${(1.2 + r() * 2.6).toFixed(1)}" fill="#fff" opacity="${(.6 + r() * .4).toFixed(2)}"/>`).join("");
    const rows = Array.from({ length: 9 }, (_, i) => `<path d="M${168 + i * 13} 344L${60 + i * 62} 446h34L${176 + i * 13} 344z" fill="${i % 2 ? "#8d63c9" : "#a982df"}"/>`).join("");
    const tower = `<g transform="translate(130 206)"><rect x="6" y="84" width="132" height="66" fill="#fdfdfb"/><path d="M-4 86L22 54H122L148 86z" fill="#c8413a"/><rect x="50" y="18" width="44" height="60" fill="#fdfdfb"/><path d="M42 22L72-14L102 22z" fill="#c8413a"/><path d="M72-14v-14" stroke="#8a2a26" stroke-width="3"/><circle cx="72" cy="44" r="15" fill="#fff" stroke="#8a2a26" stroke-width="3"/><path d="M72 44V34M72 44l7 5" stroke="#3b2a2f" stroke-width="2.4" stroke-linecap="round"/><g fill="#5d7fa3"><rect x="18" y="98" width="13" height="20"/><rect x="38" y="98" width="13" height="20"/><rect x="93" y="98" width="13" height="20"/><rect x="113" y="98" width="13" height="20"/></g><rect x="62" y="110" width="20" height="40" fill="#8a2a26"/><path d="M6 126h132" stroke="#d9d9d4" stroke-width="2"/></g>`;
    return wrap(`
      <g clip-path="url(#${u}L)"><rect width="400" height="440" fill="url(#${u}a)"/>
        <path d="M-10 300Q70 240 150 286T330 270V440H-10z" fill="#c3d8ec"/><g fill="#5f86a0"><path d="M24 336l20-52 20 52zM66 346l16-44 16 44z"/></g><g fill="#fff"><path d="M34 310l10-26 10 26zM74 324l8-22 8 22z"/></g>
        ${tower}<g transform="translate(130 206)" fill="#fff" stroke="#dbe8f3" stroke-width="1.2"><path d="M22 51H49V66q-5 6-11 1t-11 3-9 3L9 88q-8 6-16-1z"/><path d="M72-17L38 24q7 5 12-1 6 4 11-4 6 3 11-3z"/></g>
        <path d="M-10 356Q90 332 210 350T410 344V450H-10z" fill="#fff"/>
        <g transform="translate(62 344)"><circle cx="0" cy="34" r="21" fill="#fff" stroke="#c9dcec" stroke-width="2"/><circle cx="0" cy="4" r="14" fill="#fff" stroke="#c9dcec" stroke-width="2"/><circle cx="-5" cy="2" r="1.9" fill="#33414d"/><circle cx="5" cy="2" r="1.9" fill="#33414d"/><path d="M0 6l12 3-12 2z" fill="#ff8a3d"/><path d="M-13 13q13 8 26 0" stroke="#d9475b" stroke-width="5" fill="none" stroke-linecap="round"/></g>${flakes}</g>
      <g clip-path="url(#${u}R)"><rect width="400" height="440" fill="url(#${u}b)"/><circle cx="342" cy="150" r="24" fill="#fff0b3"/><g fill="#fff" opacity=".9"><ellipse cx="282" cy="196" rx="28" ry="8"/><ellipse cx="300" cy="190" rx="19" ry="9"/></g>
        <path d="M-10 316Q90 262 190 300T410 268V450H-10z" fill="#7cc08a"/><path d="M-10 344Q110 320 220 338T410 326V450H-10z" fill="#5fae76"/>${rows}${tower}</g>
      <path d="M262 -5L176 445" stroke="#fff" stroke-width="5"/>`,
      grad(u + "a", [[0, "#3f6c9c"], [.34, "#7ba4cb"], [.72, "#d5e6f5"], [1, "#f6fbff"]]) + grad(u + "b", [[0, "#3f9fe0"], [.7, "#cfeeff"], [1, "#eafbe9"]]) +
      `<clipPath id="${u}L"><path d="M0 0H261L176 440H0z"/></clipPath><clipPath id="${u}R"><path d="M261 0H400V440H176z"/></clipPath>`);
  },

  okinawa() {
    const u = "ok" + ++uid;
    const petal = a => `<path transform="rotate(${a})" d="M0 0C-26-16-30-50-8-60C0-52 4-52 12-60C32-48 26-16 0 0z"/>`;
    const flower = (x, y, s, c, d) => `<g transform="translate(${x} ${y}) scale(${s})"><g fill="${c}" stroke="${d}" stroke-width="1.6">${[0, 72, 144, 216, 288].map(petal).join("")}</g><g fill="${d}" opacity=".7">${[0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a})" d="M0 0l-4-20h8z"/>`).join("")}</g><path d="M0 0Q14-14 24-34" stroke="#ffe27a" stroke-width="5" fill="none" stroke-linecap="round"/><g fill="#ffc83d"><circle cx="24" cy="-36" r="4"/><circle cx="18" cy="-30" r="3"/><circle cx="29" cy="-29" r="3"/></g></g>`;
    const frond = a => `<path transform="rotate(${a})" d="M0 0Q40-26 92-14Q54-4 0 0z"/>`;
    return wrap(`
      <rect width="400" height="440" fill="url(#${u}a)"/>
      <circle cx="96" cy="190" r="24" fill="#fff6cf"/><g fill="#fff"><ellipse cx="250" cy="176" rx="40" ry="10"/><ellipse cx="270" cy="167" rx="26" ry="12"/><ellipse cx="160" cy="214" rx="24" ry="6" opacity=".8"/></g>
      <rect y="250" width="400" height="200" fill="url(#${u}b)"/><path d="M224 252q24-26 56-20 30-14 62 20z" fill="#3f9c74"/><path d="M216 252h134" stroke="#fff0c9" stroke-width="5" stroke-linecap="round"/>
      <g stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".6"><path d="M20 282q12-7 24 0t24 0M150 300q12-7 24 0t24 0M290 284q12-7 24 0t24 0M330 322q12-7 24 0t24 0M70 326q12-7 24 0t24 0"/></g>
      <g transform="translate(236 332) rotate(-18)" fill="#1c7f86" opacity=".75"><ellipse rx="25" ry="18"/><ellipse cx="32" cy="-1" rx="9" ry="7"/><path d="M14-14Q30-34 40-30Q30-20 22-8zM14 14Q26 32 36 32Q30 20 22 8zM-18-10Q-32-20-36-14Q-30-8-22-4zM-18 10Q-32 20-36 14Q-30 8-22 4z"/><path d="M-12-8L0-13L12-8V8L0 13L-12 8z" fill="none" stroke="#7fe3d6" stroke-width="1.8"/></g>
      <path d="M-10 398Q60 372 140 390T290 384T410 368V450H-10z" fill="#fff"/><path d="M-10 408Q60 384 140 401T290 396T410 380V450H-10z" fill="#ffe9c4"/>
      <g fill="#2e8f5d" transform="translate(404 128)">${[150, 172, 196, 220, 246].map(frond).join("")}</g>
      ${flower(62, 402, .98, "#ff5f7a", "#c9284a")}${flower(128, 428, .6, "#ffa14f", "#d96a1e")}`,
      grad(u + "a", [[0, "#3fb4e6"], [.6, "#c9f1ff"], [1, "#e9fbff"]]) + grad(u + "b", [[0, "#1597b8"], [.4, "#22bfc7"], [.78, "#7ce8d8"], [1, "#d6f7e6"]]));
  },

  nagoya() {
    const u = "ng" + ++uid, r = rnd(63);
    const spark = Array.from({ length: 34 }, () => { const x = r() * 400, y = 90 + r() * 300, s = 1.4 + r() * 3.4; return `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})" d="M0-2.4Q.4-.4 2.4 0Q.4.4 0 2.4Q-.4.4-2.4 0Q-.4-.4 0-2.4z" fill="#ffe08a" opacity="${(.35 + r() * .6).toFixed(2)}"/>`; }).join("");
    // 지붕 한 층: 가운데 x=0, 폭 w, 높이 h
    const roof = (y, w, h, t) => `<path d="M${-w} ${y + h}Q${-w * .82} ${y + h * .72} ${-t} ${y}H${t}Q${w * .82} ${y + h * .72} ${w} ${y + h}Q0 ${y + h - 7} ${-w} ${y + h}z" fill="#3f8f78"/><path d="M${-w} ${y + h}Q0 ${y + h - 7} ${w} ${y + h}l-3 5Q0 ${y + h - 1} ${-w + 3} ${y + h + 5}z" fill="#275e50"/>`;
    const wall = (y, w, h, n) => { let s = `<rect x="${-w}" y="${y}" width="${w * 2}" height="${h}" fill="#fdf6e6"/>`; for (let i = 0; i < n; i++) s += `<rect x="${(-w + (i + .5) * (2 * w / n) - 4.5).toFixed(1)}" y="${y + h * .3}" width="9" height="${h * .46}" fill="#4a5a55"/>`; return s; };
    const fish = d => `<g transform="translate(${d * 32} 158) scale(${d} 1)"><path d="M0 10Q-2-4 8-10Q6-20 14-28Q14-16 20-14Q14-6 12 10z" fill="#ffd34d" stroke="#c98a12" stroke-width="1.4"/><circle cx="4.5" cy="2" r="1.5" fill="#6b4300"/></g>`;
    return wrap(`
      <rect width="400" height="440" fill="url(#${u}a)"/><circle cx="200" cy="280" r="190" fill="url(#${u}r)"/>
      <path d="M-10 372Q80 330 160 356T410 338V450H-10z" fill="#1d5148"/>
      <g transform="translate(200 14)">
        <path d="M-104 398L-84 330H84L104 398z" fill="#8d877d"/><g stroke="#6e685f" stroke-width="1.8" fill="none"><path d="M-89 346H89M-94 363H94M-99 381H99M-52 330l-4 16M-14 330v16M26 330l2 16M62 330l4 16M-72 346l-5 17M-34 346l-2 17M6 346v17M44 346l3 17M-58 363l-5 18M-18 363l-1 18M22 363l2 18M66 363l6 18"/></g>
        ${wall(300, 82, 30, 7)}${roof(276, 104, 27, 74)}${wall(250, 66, 28, 6)}${roof(227, 86, 26, 58)}${wall(205, 50, 24, 5)}${roof(168, 70, 38, 32)}
        <path d="M-34 168H34" stroke="#275e50" stroke-width="6" stroke-linecap="round"/><path d="M-24 206L0 180L24 206z" fill="#fdf6e6" stroke="#275e50" stroke-width="3.4"/><circle cx="0" cy="197" r="3.6" fill="#ffd34d"/>
        <g filter="url(#${u}s)">${fish(1)}${fish(-1)}</g>
      </g>
      <path d="M-10 410Q90 384 210 402T410 394V450H-10z" fill="#143c36"/>${spark}`,
      grad(u + "a", [[0, "#0d2b30"], [.45, "#1d5a52"], [.78, "#c79a3f"], [1, "#f0cd78"]]) + `<radialGradient id="${u}r"><stop offset="0" stop-color="#ffe08a" stop-opacity=".6"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient>` + glow(u + "s", 2.4));
  }

};
// 배경 위쪽으로 이어지는 하늘색 (화면이 세로로 길 때 그림 위를 채운다)
const SKY = { osaka: "#150b2d", home: "#1f2c5c", tokyo: "#0f1338", fukuoka: "#2b1738", sapporo: "#3f6c9c", okinawa: "#3fb4e6", nagoya: "#0d2b30" };
return { html: id => (draw[id] || draw.home)(), sky: id => SKY[id] || SKY.home };
})();
if (typeof module !== "undefined") module.exports = Scenes;
