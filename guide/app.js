// 여행 가이드 화면. 일정 계산은 engine.js, 지역 자료는 data/, 배경은 scenes.js 와 fx.js 가 맡는다.
// 주소: #/ 첫 화면, #/osaka 질문, #/osaka/pick 찜하기, #/g/<코드> 완성된 가이드 (코드 안에 일정이 모두 들어 있어 링크만 보내면 된다)
(() => {
"use strict";
const E = window.Engine, DATA = window.GUIDE_DATA || {}, PHOTO = typeof GUIDE_PHOTOS === "undefined" ? {} : GUIDE_PHOTOS;
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $("#app"), bg = $("#bg"), body = document.body, rootStyle = document.documentElement.style;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const pad = n => String(n).padStart(2, "0"), today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, TODAY = today();
const num = n => Math.round(n).toLocaleString("ko-KR"), man = n => (Math.round(n / 1000) / 10).toLocaleString("ko-KR"); // man: 만 원 단위 (14.5)
const NTH = ["첫째", "둘째", "셋째", "넷째", "다섯째"];
const store = {
  get(k, d) { try { const v = localStorage.getItem("guide." + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("guide." + k, JSON.stringify(v)); } catch { /* 저장이 막힌 창에서도 쓸 수 있게 둔다 */ } }
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const credit = (id, R) => { const ph = PHOTO[id]; return ph ? `<a href="${esc(ph.page)}" target="_blank" rel="noopener">${esc(ph.by || "Wikimedia Commons")}</a>${ph.lic ? ` (${esc(ph.lic)})` : ""}${R.photoNote[id] ? ` · ${R.photoNote[id]}` : ""}` : ""; }; // 사진 찍은 사람과 이용 조건
const firstLine = s => { const i = s.indexOf("요. "); return i < 0 ? s : s.slice(0, i + 2); }; // 소개글의 첫 문장만
/** 받침에 맞는 조사 붙이기: josa("도톤보리", "을", "를") */
function josa(word, a, b) {
  const w = word.replace(/\s*\([^)]*\)$/, ""), c = w.charCodeAt(w.length - 1) - 0xac00;
  return word + ((c >= 0 && c < 11172 ? c % 28 : /[013678]$/.test(w)) ? a : b);
}
/** 난바로, 우메다로, 신세카이로, 도톤보리 상점가로 */
function toward(word) { const c = word.charCodeAt(word.length - 1) - 0xac00, f = c >= 0 && c < 11172 ? c % 28 : 0; return word + (f && f !== 8 ? "으로" : "로"); }
const md = s => E.kdate(s, false), mdw = s => `${md(s)} ${E.WD[E.weekday(s)]}요일`;
const gmap = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
const pic = (id, cls = "", big = false) => PHOTO[id] ? `<img class="${cls}" src="images/${big ? "" : "s/"}${id}.webp" alt="" loading="lazy" decoding="async">` : `<img class="${cls}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="">`;
const ico = {
  back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5L7.5 12l7 7"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5L12 4.5l8 7M6 10v9.5h12V10"/></svg>',
  find: '<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>',
  x: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  down: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg>',
  heart: '<svg class="ht" viewBox="0 0 24 24"><path d="M12 20.5s-7.600-4.700-9.400-9.200C1.200 7.700 3.300 4.700 6.600 4.700c2.200 0 4 1.300 5.400 3.300 1.400-2 3.200-3.300 5.400-3.300 3.300 0 5.400 3 4 6.600-1.800 4.5-9.400 9.200-9.400 9.200z"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" stroke-width="1.8"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>'
};
// 취향 그림 (ic1 진한 색, ic2 연한 색, ic3 선, ic4 흰색)
const LIKE_ICON = {
  food: '<path class="ic2" d="M5 23h30l-4 10H9z"/><circle class="ic1" cx="12" cy="18" r="6"/><circle class="ic1" cx="21" cy="16" r="6"/><circle class="ic1" cx="29.5" cy="18" r="6"/><path class="ic3" d="M27 11l6-7"/>',
  night: '<path class="ic2" d="M4 35V21h9v14zM27 35V24h9v11z"/><path class="ic1" d="M14 35V12h12v23z"/><path class="ic4" d="M17 16h2v3h-2zM21 16h2v3h-2zM17 22h2v3h-2zM21 22h2v3h-2z"/><path class="ic1" d="M33 5a6.5 6.5 0 1 0 4 10a5.5 5.5 0 0 1-4-10z"/>',
  theme: '<circle class="ic2" cx="20" cy="16" r="12"/><path class="ic3" d="M20 16v-11M20 16l9.5-5.5M20 16l9.5 5.5M20 16v11M20 16l-9.5 5.5M20 16l-9.5-5.5M13 36l7-20 7 20"/><g class="ic1"><circle cx="20" cy="4.5" r="3"/><circle cx="30" cy="10" r="3"/><circle cx="30" cy="22" r="3"/><circle cx="10" cy="22" r="3"/><circle cx="10" cy="10" r="3"/></g>',
  onsen: '<path class="ic2" d="M4 23h32c0 8-6 12-16 12S4 31 4 23z"/><path class="ic3" d="M12.5 18c-3.5-4 3.5-6 0-11M20 18c-3.5-4 3.5-6 0-11M27.5 18c-3.5-4 3.5-6 0-11"/><path class="ic3" d="M4 23h32"/>',
  shop: '<path class="ic2" d="M8 13h24l3 22H5z"/><path class="ic3" d="M14 17v-5a6 6 0 0 1 12 0v5"/><path class="ic1" d="M8 13h24l.8 5H7.200z"/>',
  nature: '<circle class="ic2" cx="20" cy="15" r="11"/><circle class="ic1" cx="14" cy="19" r="7"/><circle class="ic1" cx="26" cy="17" r="7"/><path class="ic3" d="M20 20v15M12 35h16"/>',
  history: '<path class="ic1" d="M3 8q17 5 34 0l-1.5 6q-15.5 3.5-31 0z"/><path class="ic2" d="M10 14h4v21h-4zM26 14h4v21h-4z"/><path class="ic3" d="M8 21h24M11.5 15v20M28.5 15v20"/>',
  cafe: '<path class="ic2" d="M6 16h23v7a10 10 0 0 1-10 10h-3A10 10 0 0 1 6 23z"/><path class="ic3" d="M29 18h2.5a4.5 4.5 0 0 1 0 9H28M13 11c-2.5-3 2.5-4 0-7M21 11c-2.5-3 2.5-4 0-7"/><path class="ic1" d="M6 16h23v4H6z"/>',
  art: '<rect class="ic2" x="5" y="7" width="30" height="25" rx="4"/><circle class="ic1" cx="14" cy="15" r="3.400"/><path class="ic1" d="M8 29l8-8 5 5 6-8 6 11z"/><path class="ic3" d="M5 11a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/>',
  char: '<path class="ic2" d="M12 11h16a9 9 0 0 1 9 9l1 8a4.700 4.700 0 0 1-9 2l-2-4H13l-2 4a4.700 4.700 0 0 1-9-2l1-8a9 9 0 0 1 9-9z"/><path class="ic3" d="M13 15.5v7M9.5 19h7"/><circle class="ic1" cx="25" cy="21" r="2.300"/><circle class="ic1" cx="30" cy="16.5" r="2.300"/>',
  animal: '<path class="ic2" d="M4 20c5-9 17-11 25-2l7-6c-1.5 5-1.5 11 0 16l-7-6c-8 9-20 7-25-2z"/><path class="ic1" d="M4 20c4-7 11-9 17-7-2.5 4-2.5 10 0 14-6 2-13 0-17-7z"/><circle class="ic4" cx="11.5" cy="18" r="1.900"/>'
};
const LIKE_NAME = Object.fromEntries(LIKES.map(l => [l.id, l.name]));
const NIGHTS = [1, 2, 3, 4].map(n => [n, `${n}박 ${n + 1}일`]);
const ARRIVE = [["am", "오전"], ["pm", "오후"], ["night", "밤"], ["none", "몰라요"]], LEAVE = [["am", "오전"], ["pm", "오후"], ["night", "저녁"], ["none", "몰라요"]];
const WHO = [["solo", "혼자"], ["couple", "연인"], ["friends", "친구"], ["kids", "아이"], ["parents", "부모님"]];
const WITH = { solo: "혼자", couple: "연인과", friends: "친구와", kids: "아이와", parents: "부모님과" };
const PACE = [["slow", "여유롭게", "하루 2~3곳"], ["mid", "보통", "하루 3~4곳"], ["full", "알차게", "하루 5곳쯤"]];
const HOW = { slow: "여유롭게", mid: "무리 없이", full: "알차게" };

// ===== 링크에 담는 코드 =====
// 지역.날짜.기본조건.취향.근교.날짜별장소.찜.맛집찜.뺀곳.번호   글자는 숫자와 영문, . _ - 만 쓴다 (카카오톡에서 링크가 끊기지 않게)
const A = { am: "a", pm: "p", night: "n", none: "x" }, W = { solo: "s", couple: "c", friends: "f", kids: "k", parents: "p" }, P = { slow: "s", mid: "m", full: "f" };
const flip = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k]));
function encode(o, sets) {
  const R = DATA[o.region], k = Object.fromEntries(R.sights.concat(R.foods).map(p => [p.id, p.k])), list = ids => ids.map(i => k[i]).join("") || "-";
  return [o.region, o.start.slice(2).replace(/-/g, ""), o.nights + o.from + A[o.arrive] + A[o.leave] + W[o.who] + P[o.pace] + (o.visited ? 1 : 0) + Object.keys(R.bases).indexOf(o.base),
    o.likes.map(l => LIKES.find(x => x.id === l).c).join("") || "-", o.trips ? o.trips.map(g => Object.keys(R.groups).indexOf(g)).join("") || "0" : "-",
    sets.map(s => s.length ? list(s) : "").join("_") || "_", list(o.picks), list(o.foodPicks), list(o.skip || []), (o.seed || 0).toString(36)].join(".");
}
function decode(code) {
  const v = String(code || "").split("."), R = REGIONS.some(r => r.id === v[0] && r.ready) && DATA[v[0]];
  if (!R || v.length !== 10) return null;
  const by = {}, m = v[2].match(/^([1-9])([A-Z]{3})(.)(.)(.)(.)([01])(\d)$/), d = v[1].match(/^(\d\d)(\d\d)(\d\d)$/);
  R.sights.concat(R.foods).forEach(p => { by[p.k] = p.id; });
  if (!m || !d) return null;
  const start = `20${d[1]}-${d[2]}-${d[3]}`, list = s => s === "-" ? [] : [...new Set((s.match(/../g) || []).map(k => by[k]).filter(Boolean))];
  const o = {
    region: v[0], start, nights: +m[1], from: R.from.some(f => f.code === m[2]) ? m[2] : R.from[0].code, arrive: flip(A)[m[3]] || "none", leave: flip(A)[m[4]] || "none", who: flip(W)[m[5]] || "couple", pace: flip(P)[m[6]] || "slow",
    visited: m[7] === "1", base: Object.keys(R.bases)[+m[8]] || Object.keys(R.bases)[0], likes: LIKES.filter(l => v[3].includes(l.c)).map(l => l.id),
    trips: v[4] === "-" ? null : [...v[4]].map(i => Object.keys(R.groups)[+i]).filter(g => g && g !== R.home), picks: list(v[6]), foodPicks: list(v[7]), skip: list(v[8]), seed: parseInt(v[9], 36) || 0
  };
  if (E.addDays(start, 0) !== start || o.nights > 6) return null;
  const seen = new Set(), sets = v[5].split("_").slice(0, o.nights + 1).map(s => list(s || "-").filter(id => !seen.has(id) && seen.add(id)));
  while (sets.length <= o.nights) sets.push([]);
  return { o, sets };
}

// ===== 만들어 둔 가이드 (이 휴대폰에만 저장) =====
const Saved = {
  all: () => store.get("list", []).filter(g => decode(g.code)),
  write: l => store.set("list", l.slice(0, 20)),
  open(code) { const l = this.all(); let g = l.find(x => x.code === code); if (!g) { g = { id: Date.now().toString(36), code }; l.unshift(g); this.write(l); } return g; },
  save(g) { const l = this.all(), i = l.findIndex(x => x.id === g.id); if (i < 0) l.unshift(g); else l[i] = g; this.write(l); },
  drop(id) { this.write(this.all().filter(g => g.id !== id)); }
};

// ===== 배경 =====
let cover = 0; // 이만큼 내리면 배경이 가려진다
function setScene(id, mode, fx) {
  body.dataset.mode = mode;
  const r = REGIONS.find(x => x.id === id), wide = innerWidth >= 760;
  cover = wide || mode === "home" || mode === "make" || mode === "soon" ? 0 : mode === "guide" ? 330 : 220;
  Object.entries(r ? { "--c": r.accent, "--cs": r.soft, "--cd": r.deep } : { "--c": "#d42f6b", "--cs": "#ffe6ee", "--cd": "#8d1c46" }).forEach(([k, v]) => rootStyle.setProperty(k, v));
  if (bg.dataset.id !== id) {
    bg.dataset.id = id; rootStyle.setProperty("--sky", Scenes.sky(id)); $("meta[name=theme-color]").content = Scenes.sky(id);
    const old = $$(".pic", bg), el = document.createElement("div");
    el.className = (old.length ? "pic in" : "pic") + (r && !r.ready ? " flat" : ""); el.innerHTML = Scenes.html(id); bg.append(el);
    if (old.length) requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove("in"); setTimeout(() => old.forEach(o => o.remove()), 950); }));
  }
  onScroll(); Fx.set(fx || "");
}
let still = false;
function onScroll() { const s = cover > 0 && scrollY > cover; if (s !== still) { still = s; bg.classList.toggle("still", s); Fx.pause(s); } }
addEventListener("scroll", onScroll, { passive: true });
const season = (R, date) => R.fx.find(f => E.inRange(date, f.from, f.to));

// ===== 알림과 아래 창 =====
let toastTimer;
function toast(text, label, fn) {
  const t = $("#toast"); clearTimeout(toastTimer);
  t.innerHTML = `<span></span>${label ? `<button type="button">${label}</button>` : ""}`; $("span", t).textContent = text; t.hidden = false;
  if (label) $("button", t).onclick = () => { t.hidden = true; fn(); };
  toastTimer = setTimeout(() => { t.hidden = true; }, label ? 6500 : 3200);
}
let backTo = null;
function openPop(html, label) {
  const m = $("#modal"), p = $(".pop", m);
  if (m.hidden) backTo = document.activeElement;
  p.innerHTML = `<button class="x" data-act="close" aria-label="닫기">${ico.x}</button>${html}`; p.setAttribute("aria-label", label);
  m.hidden = false; p.scrollTop = 0; body.style.overflow = "hidden"; app.inert = true; p.focus({ preventScroll: true });
}
function closePop() { const m = $("#modal"); if (m.hidden) return; m.hidden = true; body.style.overflow = ""; app.inert = false; if (backTo && backTo.isConnected) backTo.focus({ preventScroll: true }); }
addEventListener("keydown", e => { if (e.key === "Escape") closePop(); });

// ===== 검색 =====
const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", FIN = " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
const norm = s => s.toLowerCase().replace(/[\s·・().,~-]/g, "");
const cho = ch => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; };
function at(text, q) { // 글자가 같거나, 초성만 쳤으면 초성이 같은 자리
  for (let i = 0; i + q.length <= text.length; i++) { let j = 0; while (j < q.length && (q[j] === text[i + j] || (CHO.includes(q[j]) && cho(text[i + j]) === q[j]))) j++; if (j === q.length) return i; }
  return -1;
}
function find(text, q) {
  const t = norm(text), i = at(t, q), c = q.charCodeAt(q.length - 1) - 0xac00, f = c >= 0 && c < 11172 ? c % 28 : 0;
  return i >= 0 || !f ? i : at(t, q.slice(0, -1) + String.fromCharCode(0xac00 + c - f) + FIN[f]); // "옷"까지 쳤을 때도 "오사카"가 나오게
}
function search(raw) {
  const q = norm(raw), out = [];
  if (!q) return out;
  const inWords = (words, k) => words.split(" ").some(w => { const i = find(w, q); return i === 0 || (i > 0 && q.length > 1); });
  REGIONS.forEach(r => { const i = find(r.name, q); if (i >= 0 || inWords(r.words)) out.push({ s: i === 0 ? 0 : i > 0 ? 1 : 2, t: r.name, d: r.sub, k: r.ready ? "지역" : "준비 중", go: "region", id: r.id }); });
  WISHES.forEach(w => { if (find(w.name, q) === 0) Object.entries(w.regions).forEach(([id, d]) => { const r = REGIONS.find(x => x.id === id); out.push({ s: r.ready ? 1 : 3, t: `${r.name} ${w.name}`, d, k: r.ready ? "여행" : "준비 중", go: "region", id, like: w.like }); }); });
  REGIONS.filter(r => r.ready).forEach(r => {
    const R = DATA[r.id];
    Object.entries(R.groups).forEach(([g, name]) => { if (g !== R.home && find(name, q) === 0) out.push({ s: 0, t: name, d: `${r.name}에 묵으면서 하루 다녀오기`, k: "근교", go: "region", id: r.id, trip: g }); });
    LIKES.forEach(l => { if ((find(l.name, q) >= 0 || inWords(l.words)) && !out.some(o => o.id === r.id && o.like === l.id)) out.push({ s: 2, t: `${r.name} ${l.name}`, d: `${l.name} 위주로 가이드 만들기`, k: "여행", go: "region", id: r.id, like: l.id }); });
    const place = (p, kind) => { const i = find(p.name, q), g = R.groups[R.zones[p.zone].group], j = i < 0 ? (norm(p.ja || p.q).includes(q) ? 1 : -1) : i; if (j >= 0) out.push({ s: (j ? 4 : 3) + (kind === "맛집" ? .5 : 0), t: p.name, d: `${g.replace(" 시내", "")}에 있는 ${kind}`, k: kind, go: "place", id: p.id, region: r.id }); };
    R.sights.forEach(p => place(p, p.cats[0] === "shop" ? "쇼핑" : "명소")); R.foods.forEach(p => place(p, "맛집"));
  });
  return out.sort((a, b) => a.s - b.s).slice(0, 7);
}

// ===== 고른 조건 =====
const FIRST = "2027-02-15";
let draft = store.get("draft", null);
function draftFor(id) {
  const R = DATA[id];
  if (!draft || draft.region !== id || draft.start < TODAY) {
    draft = { nights: 3, from: "TAE", arrive: "none", leave: "none", who: "couple", pace: "slow", visited: false, likes: [], trips: null, base: Object.keys(R.bases)[0], picks: [], foodPicks: [], skip: [], seed: 0, ...(draft && draft.region === id ? draft : {}), region: id, start: TODAY < FIRST ? FIRST : E.addDays(TODAY, 30) };
  }
  return draft;
}
const saveDraft = () => store.set("draft", draft);
/** 고른 범위(시내만, 교토만 …) 안에 있는 찜만 센다 */
function hearts(d) {
  const R = DATA[d.region], ok = list => ids => ids.filter(id => { const p = list.find(x => x.id === id); return p && (!d.trips || [R.home, ...d.trips].includes(R.zones[p.zone].group)); });
  return { picks: ok(R.sights)(d.picks), foodPicks: ok(R.foods)(d.foodPicks) };
}

// ===== 1. 첫 화면 =====
const label = (o, long) => `${WITH[o.who]} ${HOW[o.pace]} · ${long ? mdw(o.start) : md(o.start)} 출발`;
function showHome() {
  setScene("home", "home", "sakura");
  const mine = Saved.all();
  app.innerHTML = `<main class="home">
    <h1>어디로<br>떠나볼까요?</h1>
    <form class="search" role="search"><label class="sr" for="q">지역이나 하고 싶은 것 검색</label><input id="q" type="search" placeholder="지역이나 하고 싶은 것" autocomplete="off" autocorrect="off" enterkeyhint="search"><button type="submit" aria-label="찾기">${ico.find}</button></form>
    <div id="sug" class="sug" hidden></div>
    <div id="rest">
      ${mine.length ? `<h2>만들어 둔 가이드</h2><ul class="mine">${mine.map(g => { const { o, sets } = decode(g.code), r = REGIONS.find(x => x.id === o.region), face = sets.flat().find(id => PHOTO[id]); return `<li><button class="open" data-act="open" data-code="${g.code}">${pic(face)}<span><b>${r.name} ${o.nights}박 ${o.nights + 1}일</b><span>${label(o)}</span></span></button><button class="del" data-act="drop" data-id="${g.id}" aria-label="${r.name} ${md(o.start)} 가이드 지우기">지우기</button></li>`; }).join("")}</ul>` : ""}
      <h2>많이 찾는 지역</h2><div class="glass">${REGIONS.map(r => `<button data-act="region" data-id="${r.id}"${r.ready ? ' class="on"' : ""}>${r.name}${r.ready ? "" : "<small>준비 중</small>"}</button>`).join("")}</div>
      <h2>이런 여행은 어때요?</h2><div class="glass">${WISHES.map(w => `<button data-act="wish" data-w="${w.name}">${w.name}</button>`).join("")}</div>
    </div></main>`;
  const q = $("#q");
  q.addEventListener("input", () => suggest(q.value));
  $(".search").addEventListener("submit", e => { e.preventDefault(); const b = $("#sug button"); if (b) b.click(); else q.focus(); });
}
function suggest(text) {
  const box = $("#sug"), list = search(text), raw = text.trim();
  box.hidden = !raw; $("#rest").hidden = !!raw;
  const mark = t => { const i = t.toLowerCase().indexOf(raw.toLowerCase()); return i < 0 ? t : `${t.slice(0, i)}<em>${t.slice(i, i + raw.length)}</em>${t.slice(i + raw.length)}`; };
  box.innerHTML = list.length ? list.map(x => `<button type="button" data-act="${x.go}" data-id="${x.id}"${x.like ? ` data-like="${x.like}"` : ""}${x.trip ? ` data-trip="${x.trip}"` : ""}${x.region ? ` data-region="${x.region}"` : ""}><b>${mark(x.t)}</b><small>${x.d}</small><i>${x.k}</i></button>`).join("") : `<p>아직 없는 곳이에요. 지금은 오사카, 교토, 나라, 고베를 찾아볼 수 있어요.</p>`;
}

function showSoon(r) {
  setScene(r.id, "soon", r.fx);
  app.innerHTML = `<main class="soon"><a class="rnd" href="#/" aria-label="첫 화면">${ico.back}</a><h2>${r.name}<small>${r.kanji}</small></h2><p>${r.sub}</p>
    <div class="card"><p>${josa(r.name, "은", "는")} 아직 준비하고 있어요. 지금은 오사카 가이드를 만들 수 있어요.</p><button class="go" data-act="region" data-id="osaka">오사카로 만들어 보기</button></div></main>`;
}

// ===== 2. 질문 =====
const radio = (name, v, on, text, small, type = "radio") => `<label class="o"><input type="${type}" name="${name}" value="${v}"${on ? " checked" : ""}><span>${text}${small ? `<small>${small}</small>` : ""}</span></label>`;
const group = (title, name, list, value, cls = "seg") => `<fieldset class="rw"><legend>${title}</legend><div class="${cls}">${list.map(([v, t, s]) => radio(name, v, String(v) === String(value), t, s)).join("")}</div></fieldset>`;
function hint(R, d) {
  const [hi, lo] = R.weather[+d.start.slice(5, 7) - 1], off = E.tripDates(d).find(x => E.holiday(x));
  return `${josa(season(R, d.start).label, "이에요", "예요")}. 낮 ${hi}도, 밤 ${lo}도쯤이에요.${off ? ` ${md(off)}은 일본 공휴일이라 붐빌 수 있어요.` : ""}`;
}
function showForm(r) {
  const R = DATA[r.id], d = draftFor(r.id);
  setScene(r.id, "form", season(R, d.start).fx);
  const trips = [["auto", "알아서 추천"], ["none", "시내만"], ...Object.entries(R.groups).filter(([g]) => g !== R.home)];
  app.innerHTML = `<header class="top"><a class="rnd" href="#/" aria-label="첫 화면">${ico.back}</a></header>
  <main class="sheet"><h2>${r.name}</h2><p class="lead">몇 가지만 골라 주세요</p><form id="f">
    <section class="ask"><h3>언제 떠나요?</h3>
      ${group("며칠 동안", "nights", NIGHTS, d.nights)}
      <div class="two"><div><span class="lab" id="l-start">떠나는 날</span><label class="fld"><span id="start-t">${md(d.start)} ${E.WD[E.weekday(d.start)]}</span>${ico.down}<input type="date" name="start" value="${d.start}" min="${TODAY}" max="${E.addDays(TODAY, 700)}" required aria-labelledby="l-start"></label></div>
      <div><span class="lab" id="l-from">출발 공항</span><label class="fld"><span id="from-t">${R.from.find(f => f.code === d.from).name}</span>${ico.down}<select name="from" aria-labelledby="l-from">${R.from.map(f => `<option value="${f.code}"${f.code === d.from ? " selected" : ""}>${f.name}</option>`).join("")}</select></label></div></div>
      <p class="hint" id="hint">${hint(R, d)}</p>
      ${group("첫날 도착", "arrive", ARRIVE, d.arrive)}${group("마지막 날 출발", "leave", LEAVE, d.leave)}</section>
    <section class="ask"><h3>어떤 여행이 좋아요?</h3>
      <fieldset class="rw"><legend>하고 싶은 것 (여러 개 골라도 돼요)</legend><div class="likes">${LIKES.map(l => radio("likes", l.id, d.likes.includes(l.id), `<svg viewBox="0 0 40 40" aria-hidden="true">${LIKE_ICON[l.id]}</svg>${l.name}`, "", "checkbox")).join("")}</div></fieldset>
      ${group("누구와", "who", WHO, d.who)}${group("하루 일정은", "pace", PACE, d.pace)}${group(`${josa(r.name, "은", "는")}`, "visited", [["0", "처음이에요"], ["1", "가 본 적 있어요"]], d.visited ? "1" : "0")}</section>
    <section class="ask"><h3>어디까지 갈까요?</h3>
      <fieldset class="rw"><legend>근교도 다녀올까요?</legend><div class="wrapseg">${trips.map(([g, t]) => radio("trips", g, tripOn(d, g), t, "", "checkbox")).join("")}</div></fieldset>
      ${group("숙소는 어느 쪽이 좋아요?", "base", Object.entries(R.bases).map(([b, x]) => [b, x.name, x.desc]), d.base)}</section>
  </form></main><div class="dock"><div><button class="go" data-act="next">다음</button></div></div>`;
  $("#f").addEventListener("change", e => {
    const { name, value, checked } = e.target;
    if (name === "nights") d.nights = +value;
    else if (name === "visited") d.visited = value === "1";
    else if (name === "likes") d.likes = LIKES.map(l => l.id).filter(id => id === value ? checked : d.likes.includes(id));
    else if (name === "trips") {
      if (value === "auto") d.trips = null; else if (value === "none") d.trips = checked ? [] : null;
      else { const s = new Set(d.trips || []); if (checked) s.add(value); else s.delete(value); d.trips = s.size ? Object.keys(R.groups).filter(g => s.has(g)) : null; }
      $$("[name=trips]").forEach(i => { i.checked = tripOn(d, i.value); });
    }
    else if (name === "start") { d.start = !value ? d.start : value < TODAY ? TODAY : value; if (value !== d.start) e.target.value = d.start; $("#start-t").textContent = `${md(d.start)} ${E.WD[E.weekday(d.start)]}`; Fx.set(season(R, d.start).fx); }
    else { d[name] = value; if (name === "from") $("#from-t").textContent = R.from.find(f => f.code === value).name; }
    d.seed = 0; saveDraft(); $("#hint").textContent = hint(R, d);
  });
  const di = $("[name=start]"); di.addEventListener("click", () => { try { di.showPicker(); } catch { /* 아이폰은 누르면 바로 열린다 */ } });
}
const tripOn = (d, g) => g === "auto" ? d.trips === null : g === "none" ? !!d.trips && !d.trips.length : !!d.trips && d.trips.includes(g);

// ===== 3. 찜하기 =====
const TABS = [["all", "전체"], ["see", "명소"], ["eat", "맛집"], ["shop", "쇼핑"], ["green", "자연"]];
let pickTab = "all", pickGroup = "", redone = null;
function showPick(r) {
  const R = DATA[r.id], d = draftFor(r.id);
  setScene(r.id, "pick", season(R, d.start).fx); pickTab = "all"; pickGroup = "";
  app.innerHTML = `<header class="top"><a class="rnd" href="#/${r.id}" aria-label="뒤로">${ico.back}</a></header>
  <main class="sheet"><h2>꼭 가고 싶은 곳이<br>있나요?</h2><p class="lead">찜한 곳은 일정에 꼭 넣어 드려요. 안 골라도 알아서 채워 드려요.</p>
  <div class="tabs" role="tablist"></div><div class="pills"></div><div class="grid"></div><button class="link" data-act="credit" data-id="${r.id}">사진 출처</button></main>
  <div class="dock"><div><button class="go" data-act="make"></button></div></div>`;
  drawPick();
}
function pickList(R, d) {
  const dates = E.tripDates(d), o = E.normalize(R, { ...d, today: TODAY }), groups = d.trips ? [R.home, ...d.trips] : Object.keys(R.groups);
  const worth = p => E.baseValue(p, o) / (p.full ? 3 : 1) + E.seasonOf(p, d.start).reduce((s, x) => s + (x.add || 0), 0);
  const see = R.sights.map(p => ({ p, v: worth(p), off: E.closedAll(p, dates) })).sort((a, b) => !!a.off - !!b.off || b.v - a.v);
  return { groups, items: see.concat(R.foods.map(p => ({ p, eat: true, off: E.closedAll(p, dates) }))).filter(x => groups.includes(R.zones[x.p.zone].group)) };
}
function drawPick() {
  const R = DATA[draft.region], d = draft, { groups, items } = pickList(R, d);
  const inTab = x => pickTab === "all" || (pickTab === "eat" ? x.eat : !x.eat && (pickTab === "see" ? !["shop"].includes(x.p.cats[0]) : pickTab === "shop" ? x.p.cats.includes("shop") : x.p.cats.some(c => c === "nature" || c === "animal")));
  const show = items.filter(x => inTab(x) && (!pickGroup || R.zones[x.p.zone].group === pickGroup));
  $(".tabs").innerHTML = TABS.map(([k, t]) => `<button role="tab" aria-selected="${k === pickTab}" data-act="ptab" data-k="${k}">${t}</button>`).join("");
  $(".pills").innerHTML = groups.length > 1 ? [["", "모든 동네"], ...groups.map(g => [g, R.groups[g]])].map(([g, t]) => `<button aria-pressed="${g === pickGroup}" data-act="pgroup" data-k="${g}">${t}</button>`).join("") : "";
  $(".grid").innerHTML = show.map(({ p, eat, off }) => { const g = R.zones[p.zone].group, on = (eat ? d.foodPicks : d.picks).includes(p.id); return `<button class="pc${off ? " off" : ""}" data-act="heart" data-id="${p.id}" aria-pressed="${on}"${off ? ` data-off="${off}"` : ""}>${pic(p.id)}${off ? '<span class="rest">여행 때 쉬어요</span>' : ico.heart}<span><b>${p.name}</b><small>${eat ? p.type + " · " : ""}${g === R.home ? R.zones[p.zone].name : R.groups[g]}</small></span></button>`; }).join("") || `<p class="none" style="grid-column:1/-1">여기에는 아직 없어요</p>`;
  countPick();
}
function countPick() { const h = hearts(draft), n = h.picks.length + h.foodPicks.length; $(".dock .go").textContent = n ? `${n}곳 찜했어요 · 가이드 만들기` : "바로 가이드 만들기"; }

function make(r) {
  const R = DATA[r.id], from = draftFor(r.id), d = { ...from, ...hearts(from), skip: [], seed: 0, today: TODAY }, t0 = performance.now();
  delete d.editing;
  setScene(r.id, "make", season(R, d.start).fx); scrollTo(0, 0);
  app.innerHTML = `<main class="making" role="status"><h2>${r.name} 여행을<br>그리고 있어요</h2><ul>${["쉬는 날인 곳을 빼고 있어요", "가까운 곳끼리 묶고 있어요", "해 지는 시간에 맞추고 있어요", "맛집을 곁들이고 있어요"].map(t => `<li>${ico.ok}${t}</li>`).join("")}</ul></main>`;
  setTimeout(() => {
    let plan; try { plan = E.plan(R, d); } catch (e) { console.error(e); toast("일정을 만들지 못했어요. 조건을 조금 바꿔서 다시 해 보세요."); showPick(r); return; }
    const code = encode(plan.opts, plan.days.map(x => x.ids)), g = draft.editing && Saved.all().find(x => x.id === draft.editing);
    if (g) { redone = g.code === code ? null : { code, before: g.code }; g.code = code; Saved.save(g); } // '조건 바꾸기'로 왔으면 같은 가이드를 고친다
    setTimeout(() => { if (body.dataset.mode === "make") location.hash = "#/g/" + code; }, Math.max(0, (calm.matches ? 500 : 2300) - (performance.now() - t0)));
  }, 80);
}

// ===== 4. 가이드 =====
let G = null;
const GT = [["course", "코스"], ["food", "먹거리"], ["spot", "관광지"], ["map", "지도"], ["money", "예산"], ["pack", "준비물"]];
function load(code) {
  const v = decode(code);
  if (!v) return false;
  const R = DATA[v.o.region], entry = Saved.open(code), same = G && G.entry.id === entry.id;
  G = { R, r: REGIONS.find(x => x.id === v.o.region), S: Object.fromEntries(R.sights.concat(R.foods).map(p => [p.id, p])), entry, code, plan: E.restore(R, { ...v.o, today: TODAY }, v.sets), tab: same ? G.tab : "course", day: same ? Math.min(G.day, v.o.nights) : Math.max(0, Math.min(v.o.nights, E.diffDays(v.o.start, TODAY))) };
  G.eats = shareFoods(); return true;
}
function showGuide(code) {
  if (!load(code)) { toast("링크를 읽지 못했어요. 다시 받아 보세요."); location.replace("#/"); return; }
  const o = G.plan.opts, left = E.diffDays(TODAY, o.start);
  document.title = `${G.r.name} ${o.nights}박 ${o.nights + 1}일 여행 가이드`;
  setScene(G.r.id, "guide", season(G.R, o.start).fx);
  app.innerHTML = `<header class="hero"><div class="bar"><a class="rnd" href="#/" aria-label="첫 화면">${ico.home}</a><button class="edit" data-act="redo">조건 바꾸기</button></div>
    <div><h2>${G.r.name} ${o.nights}박 ${o.nights + 1}일</h2><p>${label(o)}${left >= 0 ? `<span class="d">${left ? "D-" + left : "오늘 출발"}</span>` : left >= -o.nights ? '<span class="d">여행 중</span>' : ""}</p></div></header>
  <main class="guide"><div class="gtabs" role="tablist">${GT.map(([k, t]) => `<button role="tab" data-act="tab" data-k="${k}">${t}</button>`).join("")}</div><div class="panel" role="tabpanel"></div></main>
  <div class="dock"><div><button class="go2" data-act="again">다시 추천받기</button><button class="go" data-act="share">링크로 보내기</button></div></div>`;
  drawTab();
  if (redone && redone.code === code) { const { before } = redone; toast("바뀐 조건으로 다시 짰어요", "되돌리기", () => { G.entry.code = before; Saved.save(G.entry); location.replace("#/g/" + before); }); }
  redone = null;
}
function drawTab(anim) {
  $$(".gtabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.k === G.tab));
  const p = $(".panel"); p.classList.remove("in"); if (anim) { void p.offsetWidth; p.classList.add("in"); }
  if (mapView) { mapView.remove(); mapView = null; }
  p.innerHTML = VIEW[G.tab](); if (G.tab === "map") drawMap();
}
/** 직접 고치거나 다시 추천받은 일정을 반영한다. 되돌리기도 할 수 있다 */
function apply(plan, text) {
  const before = G.code;
  G.plan = plan; G.code = encode(plan.opts, plan.days.map(d => d.ids)); G.eats = shareFoods();
  const put = code => { G.code = code; G.entry.code = code; Saved.save(G.entry); history.replaceState(null, "", "#/g/" + code); };
  put(G.code); drawTab(true);
  toast(text, "되돌리기", () => { const v = decode(before); G.plan = E.restore(G.R, { ...v.o, today: TODAY }, v.sets); G.eats = shareFoods(); put(before); drawTab(true); });
}
const zoneName = z => G.R.zones[z].name;
/** 맛집을 날마다 겹치지 않게 나눈다: 그날 가는 동네의 맛집, 첫날과 마지막 날에는 숙소 근처 맛집 */
function shareFoods() {
  const { R, plan } = G, base = plan.opts.base, F = R.foods, near = z => F.filter(f => f.zone === z);
  const zones = plan.days.map(d => { const z = [...new Set(d.ids.map(id => G.S[id].zone))]; if (d.first || d.last || !z.some(x => near(x).length)) z.push(base); return [...new Set(z)].filter(x => near(x).length); });
  const out = plan.days.map(() => []);
  Object.keys(R.zones).forEach(z => {
    const days = zones.map((l, i) => l.includes(z) ? i : -1).filter(i => i >= 0), list = near(z).sort((a, b) => plan.opts.foodPicks.includes(b.id) - plan.opts.foodPicks.includes(a.id));
    if (days.length) list.forEach((f, k) => { const open = days.filter(i => !E.closedOn(f, plan.days[i].date)), pool = open.length ? open : days; out[pool.slice().sort((a, b) => out[a].filter(x => x.zone === z).length - out[b].filter(x => x.zone === z).length || a - b)[0]].push(f); });
  });
  return out;
}

const VIEW = {
  course() {
    const { plan, R, day } = G, o = plan.opts, d = plan.days[day], B = R.bases[o.base], main = d.ids.map(id => G.S[id]).sort((a, b) => (b.full ? 99 : b.first) - (a.full ? 99 : a.first))[0];
    const slot = { am: "오전", pm: "오후", night: "밤", none: "오후" };
    let last = "";
    const lab = t => { const s = t === last ? "" : t; last = t; return `<i>${s}</i>`; }, line = (t, a, b) => `<div class="st">${lab(t)}<div class="line">${a}<small>${b}</small></div></div>`;
    let h = "";
    if (d.first) h += line(o.arrive === "night" ? "밤" : slot[o.arrive], `공항에 도착해서 숙소에 짐을 맡겨요`, `${R.airport.name}에서 ${B.name}까지 ${B.airportText}${o.arrive === "none" ? "<br>비행기 시간이 정해지면 ‘조건 바꾸기’에서 고쳐 주세요" : ""}`);
    d.items.forEach((x, i) => {
      const p = G.S[x.id], note = x.season[0];
      h += `<div class="st"><p class="leg">${i ? "" : "숙소에서 "}${E.legText(x.leg)}${x.idle > 35 ? " · 근처에서 쉬었다 가요" : ""}</p></div>
      <div class="st">${lab(x.slot)}<div class="sw"><button class="stop" data-act="place" data-id="${p.id}">${pic(p.id, "", true)}${note ? `<em>${note.note}</em>` : ""}${x.pick ? ico.heart : ""}<span><b>${p.name}</b><small>${firstLine(p.desc)}</small></span></button><button class="chg" data-act="swap" data-id="${p.id}" aria-label="${p.name} 바꾸기">바꾸기</button></div></div>`;
    });
    if (d.last) h += (d.items.length ? `<div class="st"><p class="leg">${d.back.direct ? "공항까지 전철로 한 정거장이에요" : `숙소까지 ${E.legText(E.travel(R, G.S[d.ids[d.ids.length - 1]], { id: "@" + o.base, zone: o.base, pos: R.zones[o.base].pos }))}`}</p></div>` : "") + line({ am: "오전", pm: "오후", night: "저녁", none: "오후" }[o.leave], "짐을 찾아 공항으로 가요", d.back && d.back.direct ? "짐은 아침에 들고 나와서 보관함에 맡겨요" : `${B.name}에서 ${R.airport.name}까지 ${B.airportText}`);
    else if (d.items.length && d.back.leg) h += `<div class="st"><p class="leg">숙소까지 ${E.legText(d.back.leg)}</p></div>`;
    if (!d.items.length && !d.first && !d.last) h += `<p class="none">비어 있는 날이에요</p>`;
    const [hi, lo] = R.weather[+d.date.slice(5, 7) - 1], sun = d.sun, ev = R.events.filter(e => plan.days.some(x => E.inRange(x.date, e.from, e.to))), off = plan.days.filter(x => E.holiday(x.date));
    const miss = plan.missed.map(m => `<b>${G.S[m.id].name}</b> ${m.why}`).concat(plan.noTrip.map(g => `<b>${R.groups[g]}</b> 하루를 비울 날이 모자라요. 찜을 줄이거나 하루를 늘려 보세요`)).concat(plan.unmet.map(l => `<b>${LIKE_NAME[l]}</b> ${fillDay(l) < 0 ? "이번 일정에 맞는 곳을 찾지 못했어요. 찜을 줄이거나 하루를 늘려 보세요" : `하루가 꽉 차서 뺐어요. <button class="link" data-act="fill" data-k="${l}">그래도 넣어 보기</button>`}`));
    return `${miss.length ? `<div class="warn">이번에는 못 넣었어요<br>${miss.join("<br>")}</div>` : ""}
      <div class="days" role="tablist">${plan.days.map((x, i) => `<button role="tab" aria-selected="${i === day}" data-act="day" data-i="${i}">Day ${i + 1}<small>${E.WD[E.weekday(x.date)]}</small></button>`).join("")}</div>
      <div class="dayh"><span>${NTH[day]} 날 · ${mdw(d.date)}</span><h3>${main ? main.head : d.last ? "집으로 돌아가는 날" : "숙소에서 푹 쉬는 날"}</h3></div>${h}
      <div class="two btn"><button class="more" data-act="add">한 곳 더 넣기</button><button class="more" data-act="daymap">지도에서 보기</button></div>
      ${G.eats[day].length ? `<h3 class="sub">이날 먹으면 좋은 것</h3><div class="row">${G.eats[day].slice(0, 8).map(f => `<a class="fc" href="${gmap(f.q)}" target="_blank" rel="noopener">${pic(f.id)}<b>${f.name}</b><small>${zoneName(f.zone)} · ${f.type}${E.closedOn(f, d.date) ? " · 이날은 쉬어요" : ""}</small></a>`).join("")}</div>` : ""}
      <h3 class="sub">이때 ${josa(G.r.name, "은", "는")}</h3><dl class="facts"><dt>날씨</dt><dd>낮 ${hi}도, 밤 ${lo}도쯤</dd><dt>계절</dt><dd>${season(R, d.date).label}</dd><dt>해 지는 때</dt><dd>${sun >= 720 ? "오후" : "오전"} ${Math.floor(sun / 60) % 12 || 12}시 ${sun % 60}분쯤</dd>${off.map(x => `<dt>공휴일</dt><dd>${md(x.date)} ${E.holiday(x.date)}. 붐빌 수 있어요</dd>`).join("")}${ev.map(e => `<dt>행사</dt><dd>${e.from === e.to ? md("2027-" + e.from) + " " : ""}${e.text}</dd>`).join("")}</dl>
      ${day < plan.days.length - 1 ? `<button class="more" data-act="day" data-i="${day + 1}" data-top="1">${NTH[day + 1]} 날 보기</button>` : ""}
      <p class="fine">쉬는 날인 곳은 빼고 짰어요. 영업시간과 요금은 ${R.checked.slice(0, 4)}년 ${md(R.checked)}에 확인한 내용이라, 가기 전에 한 번 더 확인해 주세요.</p>`;
  },
  food() {
    const { plan, R } = G, used = new Set(G.eats.flat().map(f => f.id)), rest = R.foods.filter(f => !used.has(f.id)), far = plan.opts.foodPicks.filter(id => !used.has(id));
    const card = (f, date) => { const off = date && E.closedOn(f, date), part = date && f.partial && E.closedOn({ closed: f.partial }, date); return `<article class="fd">${pic(f.id)}<div><h4>${f.name}<span>${f.type}</span></h4><p>${f.desc}</p>${off ? `<p class="rest">이날은 쉬어요 (${off})</p>` : part ? `<p class="rest">${part}</p>` : ""}<a class="link" href="${gmap(f.q)}" target="_blank" rel="noopener">구글 지도에서 보기</a></div></article>`; };
    const by = {}; rest.forEach(f => { const g = R.zones[f.zone].group; (by[g] = by[g] || []).push(f); });
    return `${far.length ? `<div class="warn">찜한 맛집 가운데 ${far.map(id => `<b>${G.S[id].name}</b>`).join(", ")} 동네는 코스에 없어요. 아래 ‘다른 동네 맛집’에서 볼 수 있어요.</div>` : ""}
      ${plan.days.map((d, i) => G.eats[i].length ? `<section class="fgrp"><h3>${NTH[i]} 날<small>${[...new Set(G.eats[i].map(f => zoneName(f.zone)))].join(", ")}</small></h3>${G.eats[i].map(f => card(f, d.date)).join("")}</section>` : "").join("")}
      ${rest.length ? `<section class="fgrp"><h3>다른 동네 맛집</h3>${Object.entries(by).map(([g, l]) => `<details class="fold"${far.some(id => l.some(f => f.id === id)) ? " open" : ""}><summary><div><span>${R.groups[g]}<small>${l.length}곳</small></span>${ico.down}</div></summary>${l.map(f => card(f)).join("")}</details>`).join("")}</section>` : ""}
      <p class="fine">쉬는 날은 바뀔 수 있어요. 가기 전에 구글 지도에서 한 번 더 확인해 주세요. 사진 가운데 일부는 같은 종류의 음식을 찍은 참고 사진이에요.</p><button class="link" data-act="credit" data-id="${R.id}">사진 출처</button>`;
  },
  spot() {
    const { plan, R } = G, dayOf = {}; plan.days.forEach((d, i) => d.ids.forEach(id => { dayOf[id] = i + 1; }));
    const o = E.normalize(R, plan.opts), all = R.sights.filter(p => !G.spot || R.zones[p.zone].group === G.spot), mine = plan.days.flatMap(d => d.ids).map(id => G.S[id]).filter(p => all.includes(p));
    const others = all.filter(p => !dayOf[p.id]).sort((a, b) => E.baseValue(b, o) - E.baseValue(a, o)), dates = E.tripDates(plan.opts);
    const card = p => `<button class="pc" data-act="place" data-id="${p.id}">${pic(p.id)}${E.closedAll(p, dates) ? '<span class="rest">여행 때 쉬어요</span>' : dayOf[p.id] ? `<span class="rest">Day ${dayOf[p.id]}</span>` : ""}<span><b>${p.name}</b><small>${zoneName(p.zone)}</small></span></button>`;
    return `<div class="pills">${[["", "모든 동네"], ...Object.entries(R.groups)].map(([g, t]) => `<button aria-pressed="${g === (G.spot || "")}" data-act="sgroup" data-k="${g}">${t}</button>`).join("")}</div>
      ${mine.length ? `<h3 class="sub">이번 코스에 넣은 곳</h3><div class="grid">${mine.map(card).join("")}</div>` : ""}${others.length ? `<h3 class="sub">더 가 볼 만한 곳</h3><div class="grid">${(G.spot || G.allSpots ? others : others.slice(0, 12)).map(card).join("")}</div>${!G.spot && !G.allSpots && others.length > 12 ? `<button class="more" data-act="spots">${others.length - 12}곳 더 보기</button>` : ""}` : ""}`;
  },
  map() {
    const { plan } = G;
    return `<div class="pills">${[["", "모든 날"], ...plan.days.map((d, i) => [String(i), `Day ${i + 1}`])].map(([k, t]) => `<button aria-pressed="${k === (G.mapDay || "")}" data-act="mday" data-k="${k}">${t}</button>`).join("")}<button aria-pressed="${!!G.mapEat}" data-act="meat">맛집도 보기</button></div>
      <div id="map" aria-label="여행 지도"></div><ul class="legend">${plan.days.map((d, i) => (G.mapDay && +G.mapDay !== i) || !d.ids.length ? "" : `<li><i style="background:${DAYC[i]}"></i><span>Day ${i + 1}: ${d.ids.map(id => G.S[id].name).join(" → ")}</span></li>`).join("")}</ul>
      <p class="fine">숫자를 누르면 사진과 구글 지도 링크가 나와요. 선은 가는 순서예요.</p>`;
  },
  money() {
    const { plan, R } = G, o = plan.opts, C = R.costs, n = G.entry.people || { solo: 1, couple: 2, friends: 2, kids: 3, parents: 3 }[o.who], rooms = Math.ceil(n / 2), B = R.bases[o.base], yen = v => v * C.rate;
    const air = C.flight.by[+o.start.slice(5, 7)] || C.flight.avg, ride = B.airportYen * 2 + plan.days.reduce((s, d) => s + d.yen, 0), paid = plan.days.flatMap(d => d.ids).map(id => G.S[id]).filter(p => p.yen), fee = paid.reduce((s, p) => s + p.yen, 0), from = R.from.find(f => f.code === o.from).name;
    const items = [
      ["air", "항공권", `한 사람 왕복 약 ${num(air / 1e4)}만 원. 인천 출발 평균이라 ${from}에서는 다를 수 있어요.`, air * n],
      ["hotel", "숙소", `방 ${rooms}개 ${o.nights}박. 하루 약 ${man(C.hotel.avg)}만 원으로 셈했어요.`, C.hotel.avg * rooms * o.nights],
      ["ride", "교통비", `공항 왕복과 시내 이동. 한 사람 약 ${num(ride)}엔`, yen(ride) * n],
      ["fee", "입장료", paid.length ? `${paid.map(p => p.name).join(", ")}. 한 사람 약 ${num(fee)}엔` : "코스에 표를 사는 곳이 없어요.", yen(fee) * n],
      ["food", "식비", `한 사람 하루 약 ${man(C.food)}만 원`, C.food * n * (o.nights + .5)],
      ["shop", "쇼핑과 여유 자금", "마음껏 고쳐 보세요.", 1e5 * n]
    ].map(x => { const v = (G.entry.budget || {})[x[0]]; return [...x.slice(0, 3), Math.round((v === undefined ? x[3] : v) / 1000) * 1000]; });
    const sum = items.reduce((s, x) => s + x[3], 0);
    return `<div class="sum"><span>${n}명 모두 합쳐서</span><b>약 ${num(sum / 1e4)}만 원</b><span>한 사람에 약 ${num(sum / n / 1e4)}만 원</span></div>
      <div class="step"><span>몇 명이 가나요?</span><button data-act="people" data-n="${Math.max(1, n - 1)}" aria-label="한 명 빼기">−</button><b>${n}명</b><button data-act="people" data-n="${Math.min(9, n + 1)}" aria-label="한 명 더하기">+</button></div>
      <ul class="bud">${items.map(([k, t, s, v]) => `<li><span>${t}</span><small>${s}</small><label><span class="sr">${t} 금액</span><input inputmode="numeric" data-k="${k}" value="${num(v)}">원</label></li>`).join("")}</ul>
      <p><a class="link" href="https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${o.from} to ${R.airport.code} on ${o.start} through ${E.addDays(o.start, o.nights)}`)}" target="_blank" rel="noopener">구글에서 항공권 값 보기</a><br><a class="link" href="https://www.google.com/travel/search?q=${encodeURIComponent(`${G.r.name} ${B.name} 호텔`)}" target="_blank" rel="noopener">구글에서 숙소 값 보기</a></p>
      <p class="fine">칸을 눌러 실제 금액으로 고칠 수 있어요. 고친 금액은 이 휴대폰에만 저장돼요. 100엔을 ${num(C.rate * 100)}원으로 셈했어요 (${md(C.rateDate)} 환율).</p>${Object.keys(G.entry.budget || {}).length ? `<button class="more" data-act="auto">계산한 금액으로 되돌리기</button>` : ""}`;
  },
  pack() {
    const { plan, R } = G, o = plan.opts, visit = {}; plan.days.forEach(d => d.ids.forEach(id => { visit[id] = d.date; }));
    const book = Object.keys(visit).map(id => G.S[id]).filter(p => p.book).map(p => { const from = E.addDays(visit[p.id], -p.book.days); return `<li><b>${p.name}</b>${md(visit[p.id])}에 가요. ${p.book.lottery ? "" : `<em>${from > TODAY ? `${md(from)}부터 살 수 있어요.` : "지금 살 수 있어요."}</em> `}${p.book.text}.</li>`; });
    const cats = new Set(Object.keys(visit).flatMap(id => G.S[id].cats)), m = +o.start.slice(5, 7);
    const list = [
      ["꼭 챙겨요", ["여권 (남은 기간도 확인하기)", "입국 등록 QR 화면 (Visit Japan Web)", "항공권과 숙소 예약 화면 저장하기", "엔화 현금과 해외에서 쓸 수 있는 카드", "교통카드 (ICOCA, 아이폰은 지갑 앱의 Suica)", "110V 변환 플러그", "이심 또는 로밍", "보조 배터리 (부치는 짐에 넣을 수 없어요)", "먹던 약과 소화제"]],
      ["이때 필요해요", m === 12 || m < 3 ? ["두꺼운 외투", "목도리와 장갑", "핫팩", "입술 보호제와 핸드크림"] : m < 6 ? ["얇은 겉옷 (아침저녁으로 쌀쌀해요)", "접는 우산", m < 5 ? "꽃가루 알레르기 약" : "자외선 차단제"] : m < 10 ? ["양산이나 모자", "손수건과 땀 닦는 티슈", "자외선 차단제", "접는 우산"] : ["겉옷 (해가 지면 쌀쌀해요)", "접는 우산"]],
      ["이번 코스에 필요해요", ["오래 걸어도 편한 신발", Object.keys(visit).some(id => G.S[id].shoes) ? "깨끗한 양말 (신발을 벗는 곳이 있어요)" : "", cats.has("onsen") ? "갈아입을 속옷과 머리끈" : "", cats.has("onsen") ? "문신이 있으면 온천 입장 규칙 확인하기" : "", cats.has("theme") ? "USJ 앱과 표 QR 화면" : "", cats.has("shop") || cats.has("char") ? "접는 장바구니" : "", cats.has("night") ? "바람막이 (전망대는 바람이 세요)" : ""].filter(Boolean)]
    ], done = new Set(G.entry.done || []);
    return `${book.length ? `<h3 class="sub" style="margin-top:6px">미리 예약해요</h3><ul class="bk">${book.join("")}</ul>` : ""}
      ${list.map(([t, l]) => l.length ? `<h3 class="sub">${t}</h3><div class="ck">${l.map(x => `<label><input type="checkbox" data-c="${x}"${done.has(x) ? " checked" : ""}><span>${x}</span></label>`).join("")}</div>` : "").join("")}
      <h3 class="sub">알아 두면 좋아요</h3><ul class="tip">${R.tips.filter(t => !t.in || Object.keys(visit).some(id => R.zones[G.S[id].zone].group === t.in)).map(t => `<li><b>${t.t}</b>${t.d}${t.src ? ` <a href="${t.src}" target="_blank" rel="noopener">자세히</a>` : ""}</li>`).join("")}</ul>`;
  }
};

// ----- 장소 자세히 -----
function restText(p) {
  const t = r => { if (r.say || r.why) return r.say || r.why; if (r.w !== undefined) return `${r.nth ? "매달 " + r.nth.map(n => NTH[n - 1]).join("·") + " " : "매주 "}${E.WD[r.w]}요일${r.shift ? " (공휴일이면 다음 평일)" : r.hol ? " (공휴일에는 열어요)" : ""}`; const f = s => { const [m, d] = s.slice(-5).split("-").map(Number); return `${m}월 ${d}일`; }; return r.on ? r.on.map(f).join(", ") : `${f(r.from)}~${f(r.to)}`; };
  return (p.closed || []).filter(r => !(r.to || (r.on || []).slice(-1)[0] || "9").match(/^20/) || (r.to || r.on.slice(-1)[0]) >= G.plan.opts.start).map(t).join("<br>");
}
function placePop(id) {
  const p = G.S[id], di = G.plan.days.findIndex(d => d.ids.includes(id)), dates = E.tripDates(G.plan.opts), date = di >= 0 ? dates[di] : dates.find(d => !E.closedOn(p, d)) || dates[0];
  const h = E.hoursOn(p, date), rest = restText(p), part = p.partial && E.closedOn({ closed: p.partial }, date), note = E.seasonOf(p, date).find(s => s.note), off = E.closedAll(p, dates);
  const time = p.hoursText || (h.always ? "늘 열려 있어요" : `${E.clock(h.open)}~${h.close >= 1440 ? "24:00" : E.clock(h.close)}`);
  openPop(`${pic(id, "big", true)}<h3>${p.name}</h3><p class="ja" style="margin:0">${p.ja} · ${zoneName(p.zone)}</p><p>${p.desc}</p>
    <div class="box">${off ? off : p.tip}</div>${note ? `<div class="box">${note.note}</div>` : ""}
    <dl class="info"><dt>여는 시간</dt><dd>${time}</dd>${p.yen ? `<dt>요금</dt><dd>${num(p.yen)}엔 (약 ${num(Math.round(p.yen * G.R.costs.rate / 100) * 100)}원)${p.yenNote ? `<br>${p.yenNote}` : ""}</dd>` : ""}${rest ? `<dt>쉬는 날</dt><dd>${rest}</dd>` : ""}${part ? `<dt>참고</dt><dd>${part}</dd>` : ""}<dt>머무는 시간</dt><dd>${p.full ? "하루 종일" : `${E.timeText(p.dur)}쯤`}</dd>${p.book ? `<dt>예매</dt><dd>${p.book.text}</dd>` : ""}</dl>
    <div class="acts"><a class="lbtn" href="${gmap(p.q)}" target="_blank" rel="noopener">구글 지도</a>${di >= 0 ? `<button class="lbtn" data-act="cut" data-id="${id}">빼기</button><button class="lbtn on" data-act="swap" data-id="${id}">바꾸기</button>` : off ? "" : `<button class="lbtn on" data-act="put" data-id="${id}">코스에 넣기</button>`}</div>
    <p class="cr">${p.src ? `<a href="${p.src}" target="_blank" rel="noopener">정보를 확인한 곳</a> · ` : ""}${PHOTO[id] ? `사진: ${credit(id, G.R)}` : ""}</p>`, p.name);
}
// ----- 바꾸기, 더 넣기 -----
function altPop(id) {
  const di = id ? G.plan.days.findIndex(d => d.ids.includes(id)) : G.day, list = E.options(G.R, G.plan, di, id).slice(0, 16);
  if (!list.length && !id) { toast("이날은 더 넣을 시간이 없어요"); return; }
  openPop(`<h3>${id ? `${G.S[id].name} 대신 갈 곳` : `${NTH[di]} 날에 더 넣을 곳`}</h3><p class="lead">${md(G.plan.days[di].date)}에 문을 열고, 시간이 맞는 곳이에요</p>
    <div style="margin-top:14px">${list.map(x => { const p = G.S[x.id], e = Math.round(x.extra / 5) * 5; return `<button class="alt" data-act="choose" data-id="${x.id}" data-old="${id || ""}" data-day="${di}">${pic(x.id)}<span><b>${p.name}</b><small>${zoneName(p.zone)} · ${x.slot}</small><em>${x.like ? `고르신 ‘${LIKE_NAME[x.like]}’에 맞아요 · ` : ""}${x.season ? x.season.note : Math.abs(e) < 10 ? "이동 시간은 비슷해요" : e > 0 ? `이동이 ${E.timeText(e)} 늘어요` : `이동이 ${E.timeText(-e)} 줄어요`}</em></span></button>`; }).join("") || '<p class="none">바꿀 만한 곳이 없어요</p>'}</div>
    ${id ? `<div class="acts"><button class="lbtn" data-act="cut" data-id="${id}">${G.S[id].name} 빼기</button></div>` : ""}`, "다른 곳 고르기");
}
/** 일정에 빠진 취향을 넣기에 가장 좋은 날. 없으면 -1 */
function fillDay(l) {
  const best = G.plan.days.map((_, i) => E.options(G.R, G.plan, i, null).find(x => x.like === l)).map((x, i) => [x ? x.score : -Infinity, i]).sort((a, b) => b[0] - a[0])[0];
  return best && best[0] > -Infinity ? best[1] : -1;
}
/** 하루의 장소를 바꾼다. 직접 넣은 곳은 찜으로, 뺀 곳은 다시 추천하지 않을 곳으로 기억한다 */
function change(di, add, cut, text) {
  const o = G.plan.opts, ids = G.plan.days[di].ids.filter(x => x !== cut).concat(add || []);
  const next = E.edit(G.R, { ...G.plan, opts: { ...o, picks: [...new Set(o.picks.filter(x => x !== cut).concat(add || []))], skip: [...new Set((o.skip || []).filter(x => x !== add).concat(cut || []))] } }, di, ids);
  if (!next) { toast("시간이 맞지 않아서 넣지 못했어요"); return; }
  closePop(); G.day = di; apply(next, text);
}

// ----- 지도 -----
const DAYC = ["#d42f6b", "#2a78c8", "#d9811a", "#2a9068", "#8353c9", "#5f6b75", "#a8512a"];
let mapView = null, leaflet = null;
function needLeaflet() {
  if (window.L) return Promise.resolve();
  const base = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
  return leaflet = leaflet || new Promise((ok, no) => {
    const c = document.createElement("link"); c.rel = "stylesheet"; c.href = base + "leaflet.min.css"; document.head.append(c);
    const s = document.createElement("script"); s.src = base + "leaflet.min.js"; s.onload = ok; s.onerror = () => { leaflet = null; s.remove(); no(); }; document.head.append(s);
  });
}
function drawMap() {
  const el = $("#map");
  needLeaflet().then(() => {
    if (!el.isConnected || mapView) return;
    const L = window.L, m = mapView = L.map(el, { scrollWheelZoom: false }), { plan, R } = G, only = G.mapDay ? +G.mapDay : -1, box = [];
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    const mark = (p, html, s) => L.marker(p.pos, { icon: L.divIcon({ className: "", html, iconSize: [s, s], iconAnchor: [s / 2, s], popupAnchor: [0, -s] }), title: p.name }).addTo(m).bindPopup(`${pic(p.id)}<b>${p.name}</b><br><a href="${gmap(p.q)}" target="_blank" rel="noopener">구글 지도에서 보기</a>`);
    const base = R.zones[plan.opts.base].pos;
    plan.days.forEach((d, i) => {
      if (only >= 0 && only !== i) return;
      const line = [base, ...d.ids.map(id => G.S[id].pos)];
      if (d.ids.length) L.polyline(line, { color: DAYC[i], weight: 3.5, opacity: .75, dashArray: "2 8", lineCap: "round" }).addTo(m);
      d.ids.forEach((id, k) => { mark(G.S[id], `<div class="pin" style="background:${DAYC[i]}"><span>${k + 1}</span></div>`, 30); box.push(G.S[id].pos); });
      if (G.mapEat) G.eats[i].forEach(f => { mark(f, `<div class="pin eat"></div>`, 22); box.push(f.pos); });
    });
    L.marker(base, { icon: L.divIcon({ className: "", html: '<div class="pin" style="background:#2c2430"><span>숙</span></div>', iconSize: [30, 30], iconAnchor: [15, 30] }), title: "숙소 동네" }).addTo(m); box.push(base);
    m.fitBounds(L.latLngBounds(box).pad(.16), { maxZoom: 15 });
  }).catch(() => { if (el.isConnected) el.innerHTML = '<p class="none">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>'; });
}

// ===== 누르기 =====
const top = () => scrollTo({ top: 0 });
const toTabs = () => { const g = $(".guide"); if (g && scrollY > g.offsetTop) scrollTo({ top: g.offsetTop }); };
const ACT = {
  close: closePop,
  region(b) {
    const r = REGIONS.find(x => x.id === b.dataset.id);
    if (r.ready) { // 검색에서 고른 취향이나 근교는 미리 골라 둔다
      const d = draftFor(r.id), { like: l, trip: g } = b.dataset;
      delete d.editing; if (l && !d.likes.includes(l)) d.likes = d.likes.concat(l);
      if (g) d.trips = Object.keys(DATA[r.id].groups).filter(x => x === g || (d.trips || []).includes(x));
      saveDraft();
    }
    location.hash = "#/" + r.id;
  },
  place(b) {
    if (b.dataset.region) { // 검색에서 고른 장소는 찜해 두고 질문으로
      const d = draftFor(b.dataset.region), R = DATA[d.region], eat = R.foods.some(f => f.id === b.dataset.id), k = eat ? "foodPicks" : "picks", p = R.sights.concat(R.foods).find(x => x.id === b.dataset.id);
      delete d.editing; if (!d[k].includes(p.id)) d[k] = d[k].concat(p.id);
      saveDraft(); location.hash = "#/" + d.region; toast(`${josa(p.name, "을", "를")} 찜해 두었어요`);
    } else placePop(b.dataset.id);
  },
  wish(b) { const q = $("#q"); q.value = b.dataset.w; suggest(q.value); top(); },
  open(b) { location.hash = "#/g/" + b.dataset.code; },
  drop(b) { const l = Saved.all(), g = l.find(x => x.id === b.dataset.id); Saved.drop(g.id); showHome(); toast("가이드를 지웠어요", "되돌리기", () => { Saved.write(l); if (body.dataset.mode === "home") showHome(); }); },
  next() { location.hash = `#/${draft.region}/pick`; },
  ptab(b) { pickTab = b.dataset.k; drawPick(); },
  pgroup(b) { pickGroup = b.dataset.k; drawPick(); },
  heart(b) {
    const id = b.dataset.id, k = DATA[draft.region].foods.some(f => f.id === id) ? "foodPicks" : "picks", on = draft[k].includes(id);
    if (b.dataset.off && !on) { toast(b.dataset.off); return; }
    draft[k] = on ? draft[k].filter(x => x !== id) : draft[k].concat(id); saveDraft(); b.setAttribute("aria-pressed", !on); countPick();
  },
  make() { make(REGIONS.find(r => r.id === draft.region)); },
  redo() { const o = G.plan.opts; draft = { ...draftFor(o.region), ...o, picks: o.picks.slice(), start: o.start < TODAY ? TODAY : o.start, editing: G.entry.id }; delete draft.today; saveDraft(); location.hash = "#/" + o.region; },
  tab(b) { G.tab = b.dataset.k; drawTab(true); toTabs(); },
  day(b) { G.day = +b.dataset.i; drawTab(true); if (b.dataset.top) toTabs(); else { const t = $(`.days [data-i="${G.day}"]`); if (t) t.focus({ preventScroll: true }); } },
  swap(b) { altPop(b.dataset.id); },
  add() { altPop(null); },
  fill(b) { const i = fillDay(b.dataset.k); if (i >= 0) { G.day = i; drawTab(true); altPop(null); } },
  choose(b) { const { id, old, day } = b.dataset; change(+day, id, old, old ? `${toward(G.S[id].name)} 바꿨어요` : `${josa(G.S[id].name, "을", "를")} 넣었어요`); },
  cut(b) { const id = b.dataset.id; change(G.plan.days.findIndex(d => d.ids.includes(id)), null, id, `${josa(G.S[id].name, "을", "를")} 뺐어요`); },
  put(b) {
    const id = b.dataset.id, best = G.plan.days.map((d, i) => { const x = E.options(G.R, G.plan, i, null).find(v => v.id === id); return x && { i, s: x.score }; }).filter(Boolean).sort((a, c) => c.s - a.s)[0];
    if (!best) { toast("쉬는 날이거나 시간이 모자라서 넣지 못했어요. 코스에서 ‘바꾸기’를 눌러 보세요."); return; }
    change(best.i, id, null, `${NTH[best.i]} 날에 ${josa(G.S[id].name, "을", "를")} 넣었어요`);
  },
  again() {
    const now = JSON.stringify(G.plan.days.map(d => d.ids.slice().sort())); let next = null;
    for (let k = 1; k < 8; k++) { next = E.plan(G.R, { ...G.plan.opts, seed: (G.plan.opts.seed || 0) + k, today: TODAY }); if (JSON.stringify(next.days.map(d => d.ids.slice().sort())) !== now) break; }
    G.tab = "course"; G.day = 0; apply(next, "새로 짜 봤어요"); toTabs();
  },
  credit(b) {
    const R = DATA[b.dataset.id];
    openPop(`<h3>사진 출처</h3><p>위키미디어 공용에 있는 사진을 크기를 줄여서 썼어요. 이름을 누르면 원본을 볼 수 있어요.</p><ul class="cred">${R.sights.concat(R.foods).filter(p => PHOTO[p.id]).map(p => `<li><b>${p.name}</b>${credit(p.id, R)}</li>`).join("")}</ul>`, "사진 출처");
  },
  async share() {
    const o = G.plan.opts, url = location.href.split("#")[0] + "#/g/" + G.code, title = `${G.r.name} ${o.nights}박 ${o.nights + 1}일 여행 가이드`;
    if (navigator.share) { try { await navigator.share({ title, text: title, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); toast("링크를 복사했어요. 카카오톡에 붙여 넣어 보내세요."); }
    catch { openPop(`<h3>이 링크를 보내 주세요</h3><p style="overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${url}</p>`, "링크"); }
  },
  daymap() { G.tab = "map"; G.mapDay = G.plan.days[G.day].ids.length ? String(G.day) : ""; drawTab(true); toTabs(); },
  spots() { G.allSpots = true; drawTab(); },
  sgroup(b) { G.spot = b.dataset.k; drawTab(); },
  mday(b) { G.mapDay = b.dataset.k; drawTab(); }, meat() { G.mapEat = !G.mapEat; drawTab(); },
  people(b) { G.entry.people = +b.dataset.n; Saved.save(G.entry); drawTab(); },
  auto() { G.entry.budget = {}; Saved.save(G.entry); drawTab(); }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b); });
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.c) { const s = new Set(G.entry.done || []); if (t.checked) s.add(t.dataset.c); else s.delete(t.dataset.c); G.entry.done = [...s]; Saved.save(G.entry); }
  else if (t.dataset.k && t.closest(".bud")) { G.entry.budget = { ...(G.entry.budget || {}), [t.dataset.k]: +t.value.replace(/\D/g, "") || 0 }; Saved.save(G.entry); drawTab(); }
});

document.addEventListener("error", e => { if (e.target.tagName === "IMG" && !e.target.src.startsWith("data:")) e.target.src = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="; }, true); // 사진을 못 받으면 빈 칸으로

document.addEventListener("visibilitychange", () => { if (!document.hidden && today() !== TODAY) location.reload(); }); // 날이 바뀐 뒤 다시 열면 디데이를 새로 센다

const TITLE = document.title;
function route() {
  closePop(); document.title = TITLE;
  let p; try { p = decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/"); } catch { p = [""]; }
  const r = REGIONS.find(x => x.id === p[0]);
  if (mapView) { mapView.remove(); mapView = null; }
  if (p[0] === "g") showGuide(p[1]); else if (!r) showHome(); else if (!r.ready) showSoon(r); else if (p[1] === "pick") showPick(r); else showForm(r);
  scrollTo(0, 0); onScroll();
}
addEventListener("hashchange", route);
route();
})();
