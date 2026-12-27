// 검색. "오사카"처럼 한 낱말이든 "교토 카페", "오사카맛집 3박 4일"처럼 여러 낱말이든 무엇을 찾는지 알아내 결과 목록을 만든다.
// 화면은 모른다. 찾는 말은 regions.js 의 words 와 지역 자료의 aka(우리나라에서 부르는 다른 이름)에 적는다.
(() => {
"use strict";
const node = typeof module !== "undefined", M = node ? require("./regions.js") : null;
const RG = node ? M.REGIONS : REGIONS, LK = node ? M.LIKES : LIKES, WS = node ? M.WISHES : WISHES, CO = node ? M.COMPANY : COMPANY;
const DATA = node ? { osaka: require("./data/osaka.js") } : window.GUIDE_DATA || {};
const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ", FIN = " ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ";
const norm = s => s.toLowerCase().replace(/[\s·・().,~\-'"]/g, "");
const cho = ch => { const c = ch.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; };

// ----- 표기가 달라도 찾기: 오사까, 쿄토, 타코야끼, 유니버셜 -----
const SAME = { ㄲ: "ㄱ", ㅋ: "ㄱ", ㄸ: "ㄷ", ㅌ: "ㄷ", ㅃ: "ㅂ", ㅍ: "ㅂ", ㅆ: "ㅅ", ㅉ: "ㅈ", ㅊ: "ㅈ" }, seen = new Map();
/** 된소리와 거센소리를 예사소리로 바꾼다. 글자 수는 그대로다 */
function blur(s) {
  if (!seen.has(s)) seen.set(s, s.replace(/쓰/g, "츠").replace(/[가-힣]/g, ch => {
    const c = ch.charCodeAt(0) - 0xac00, a = CHO.indexOf(SAME[cho(ch)] || cho(ch)); let v = Math.floor(c % 588 / 28);
    if (v === 1) v = 5; else if (a === 9 || a === 12) v = { 2: 0, 6: 4, 12: 8, 17: 13 }[v] || (v === 2 ? 0 : v); // ㅐ는 ㅔ로, 셔는 서로
    return String.fromCharCode(0xac00 + a * 588 + v * 28 + c % 28);
  }));
  return seen.get(s);
}
function at(text, q) { // 글자가 같거나, 초성만 쳤으면 초성이 같은 자리
  for (let i = 0; i + q.length <= text.length; i++) { let j = 0; while (j < q.length && (q[j] === text[i + j] || (CHO.includes(q[j]) && cho(text[i + j]) === q[j]))) j++; if (j === q.length) return i; }
  return -1;
}
function find(text, q) {
  const i = at(text, q), c = q.charCodeAt(q.length - 1) - 0xac00, f = c >= 0 && c < 11172 ? c % 28 : 0;
  return i >= 0 || !f || at(text, q.slice(0, -1) + String.fromCharCode(0xac00 + c - f) + FIN[f]) ? i : 0; // "옷"까지 쳤을 때도 "오사카"가 나오게
}

// ----- 한 낱말로 찾기 -----
const isFood = (R, p) => R.foods.includes(p);
const fits = (R, p, like) => isFood(R, p) ? like === "food" || (like === "cafe" && /카페|디저트/.test(p.type)) : p.cats.includes(like);
const inWhere = (R, p, g, z) => (!g.size || g.has(R.zones[p.zone].group)) && (!z.size || z.has(p.zone));
/** 많이 찾는 순서대로. 먹거리를 찾을 때는 맛집부터 */
const popular = (R, eat) => { const s = R.sights.slice().sort((a, b) => b.first - a.first); return eat ? R.foods.concat(s) : s.concat(R.foods); };
const byRank = (a, b) => a.s - b.s || (b.p ? b.p.first || 0 : 0) - (a.p ? a.p.first || 0 : 0);
/** 동네 이름으로 찾은 것. "오사카"가 "오사카성" 동네로 읽히지 않게, 지역이나 근교 이름이면 뺀다 */
const areas = h => h.some(x => x.kind === "trip" || (x.kind === "region" && x.s < 2)) ? [] : h.filter(x => x.kind === "zone");
function lookup(word, soft) {
  const q = soft ? blur(norm(word)) : norm(word), out = [];
  if (!q) return out;
  const has = t => find(soft ? blur(norm(t)) : norm(t), q), inWords = words => (words || "").split(" ").some(w => { const i = has(w); return i === 0 || (i > 0 && q.length > 1); });
  RG.forEach(r => {
    const i = has(r.name), R = r.ready && DATA[r.id];
    if (i >= 0 || r.words.split(" ").some(w => has(w) === 0)) out.push({ kind: "region", s: i === 0 ? 0 : i > 0 ? 1 : 2, r });
    if (!R) return;
    Object.entries(R.groups).forEach(([g, name]) => { if (g !== R.home && (has(name) === 0 || has(g) === 0)) out.push({ kind: "trip", s: 0, r, trip: g }); });
    Object.entries(R.zones).forEach(([z, o]) => { if (o.name.split(" · ").some(n => has(n) === 0)) out.push({ kind: "zone", s: 9, r, zone: z }); });
    LK.forEach(l => { if (has(l.name) >= 0 || inWords(l.words)) out.push({ kind: "like", s: 2, r, like: l.id }); });
    CO.forEach(c => { if (inWords(c.words)) out.push({ kind: "who", s: 2, r, who: c.id }); });
    R.sights.concat(R.foods).forEach(p => { const j = has(p.name); if (j >= 0 || inWords((R.aka || {})[p.id]) || norm(p.ja || p.q).includes(q)) out.push({ kind: "place", s: (j === 0 ? 3 : 4) + (isFood(R, p) ? .5 : 0), r, p }); });
  });
  WS.forEach(w => { if (has(w.name) === 0) Object.entries(w.regions).forEach(([id, d]) => { const r = RG.find(x => x.id === id); out.push({ kind: "wish", s: r.ready ? 1 : 3, r, like: w.like, name: w.name, d }); }); });
  return out;
}
const hits = w => { const h = lookup(w); return h.length ? h : lookup(w, true); };

// ----- 여러 낱말로 찾기 -----
const SKIP = /자유여행|여행(지|코스|일정표?|가이드|계획)?|코스|일정표?|가이드|계획|추천|(가\s*볼|갈)\s*만\s*한\s*(곳|데)|(놀|볼|즐길)\s*거리|투어|근처|주변|일본|japan|\d+\s*월/g; // 결과를 가르지 않는 말
const TAIL = /(에서|으로|이랑|하고|에|로|의|와|과|랑)$/;
const spots = [...new Set(RG.flatMap(r => [r.name, ...r.words.split(" ")]).concat(Object.values(DATA).flatMap(R => Object.values(R.zones).flatMap(z => z.name.split(" · ")))))].filter(w => w.length > 1).sort((a, b) => b.length - a.length);
/** 낱말로 나눈다. 붙여 쓴 "오사카맛집"은 "오사카", "맛집"으로 */
function split(text) {
  return text.split(/[\s·,/+&]+/).filter(Boolean).flatMap(t => {
    if (hits(t).length) return [t];
    const bare = t.replace(TAIL, ""); if (bare && bare !== t && hits(bare).length) return [bare];
    const w = spots.find(n => t.length > n.length && blur(t).startsWith(blur(n.toLowerCase())));
    return w ? [t.slice(0, w.length), ...split(t.slice(w.length).replace(/^(에서|으로|에|로|의)/, ""))] : [t];
  });
}
/** 여러 낱말의 결과를 하나로: 어디(지역, 동네)와 무엇(취향, 누구와)을 함께 만족하는 것 */
function merge(found) {
  const what = found.filter(h => h.some(x => /like|who|wish/.test(x.kind)) && !h.some(x => /region|trip/.test(x.kind))), where = found.filter(h => !what.includes(h));
  const pick = (h, k) => h.filter(x => x.kind === k), ids = h => new Set(h.map(x => x.r.id));
  let regs = RG.filter(r => where.every(h => ids(h).has(r.id)));
  if (!regs.length) regs = RG.filter(r => where.some(h => ids(h).has(r.id)));
  const trips = new Set(where.flatMap(h => pick(h, "trip").map(x => x.trip)));
  const zones = new Set(where.flatMap(h => { const z = areas(h); return z.length ? z.map(x => x.zone) : h.some(x => x.kind === "region" || x.kind === "trip") ? [] : pick(h, "place").map(x => x.p.zone); }));
  regs.filter(r => r.ready).forEach(r => zones.forEach(z => { const o = DATA[r.id].zones[z]; if (o && o.group !== DATA[r.id].home) trips.add(o.group); })); // "우지 녹차"는 교토에 가는 것
  if (!what.length) return (trips.size > 1 ? [{ kind: "mix", r: regs[0], trips: [...trips], likes: [] }] : []).concat(where.flat().sort(byRank));
  const out = [];
  regs.forEach(r => {
    const mine = what.map(h => h.filter(x => x.r.id === r.id));
    if (!r.ready) { const w = mine.flat().filter(x => x.kind === "wish"); if (w.length || where.length) out.push(...(w.length ? w : [{ kind: "region", r }])); return; }
    const R = DATA[r.id], likes = [...new Set(mine.flatMap(h => pick(h, "like").map(x => x.like)))], who = mine.flatMap(h => pick(h, "who"))[0];
    if (likes.length || who) out.push({ kind: "mix", r, likes, trips: [...trips], who: who && who.who });
    const score = p => mine.reduce((s, h) => s + (pick(h, "place").some(x => x.p === p) ? 2 : pick(h, "like").some(x => fits(R, p, x.like)) ? 1 : 0), 0);
    const list = g => popular(R, likes.includes("food")).filter(p => inWhere(R, p, g, zones)).map(p => ({ p, n: score(p) })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 5);
    const near = list(trips); (near.length ? near : list(new Set())).forEach(x => out.push({ kind: "place", r, p: x.p }));
    if (where.length) out.push({ kind: "region", r });
  });
  return out;
}

// ----- 결과를 보여 줄 말로 -----
const likeName = id => LK.find(l => l.id === id).name;
function show(h, nights) {
  const { r } = h, R = DATA[r.id], len = nights && r.ready ? ` ${nights}박 ${nights + 1}일` : "", base = { go: "region", id: r.id, nights: r.ready ? nights : 0, k: r.ready ? "여행" : "준비 중" };
  if (h.kind === "region") return { ...base, t: r.name + len, d: r.sub, k: r.ready ? "지역" : "준비 중" };
  if (h.kind === "trip") return { ...base, t: R.groups[h.trip], d: `${r.name}에 묵으면서 하루 다녀오기`, k: "근교", trip: h.trip };
  if (h.kind === "wish") return { ...base, t: `${r.name} ${h.name}`, d: h.d, like: r.ready ? h.like : "" };
  if (h.kind === "like") return { ...base, t: `${r.name} ${likeName(h.like)}`, d: `${likeName(h.like)} 위주로 가이드 만들기`, like: h.like };
  if (h.kind === "who" || h.kind === "mix") {
    const likes = h.likes || [], trips = h.trips || [], w = h.who && CO.find(c => c.id === h.who).with, names = likes.map(likeName).join(", ");
    return { ...base, t: `${trips.map(g => R.groups[g]).join(" · ") || r.name}${likes.length ? " " + likes.map(likeName).join(" · ") : ""}${len}`, d: trips.length ? `${w ? w + " 함께, " : ""}${r.name}에 묵으면서 ${names ? names + " 위주로" : "하루씩"} 다녀오기` : `${w ? w + " 함께" + (names ? ", " : " 가는 ") : ""}${names ? names + " 위주로 " : ""}가이드 만들기`, like: likes.join(","), trip: trips.join(","), who: h.who };
  }
  if (h.kind === "place") {
    const p = h.p, z = R.zones[p.zone], g = R.groups[z.group].replace(" 시내", ""), food = isFood(R, p);
    return { go: "place", id: p.id, region: r.id, t: p.name, d: `${z.name.includes(g) ? z.name : `${g} ${z.name}`}${food ? ` · ${p.type}` : ""}`, k: food ? "맛집" : p.cats[0] === "shop" ? "쇼핑" : "명소" };
  }
  return null;
}

/** 찾은 것들 { list, words, unknown }. words 는 결과에서 굵게 보여 줄 말, unknown 은 찾지 못한 말 */
function search(raw) {
  const n = raw.match(/([1-9])\s*박/), nights = n && +n[1] < 5 ? +n[1] : 0, text = raw.toLowerCase().replace(/[1-9]\s*박(\s*[2-9]\s*일)?/g, " ").replace(SKIP, " ");
  if (!norm(raw)) return { list: [], words: [], unknown: [] };
  if (!norm(text)) return { list: RG.map(r => show({ kind: "region", r }, nights)), words: [], unknown: [] };
  const exact = lookup(text), words = split(text), all = words.map(hits), found = all.filter(h => h.length), one = h => {
    const like = new Set(h.filter(x => x.kind === "like").map(x => x.like)); // 취향 말이면 그 취향의 대표 장소도 함께
    const more = [...like].flatMap(l => RG.filter(r => r.ready).flatMap(r => popular(DATA[r.id], l === "food").filter(p => fits(DATA[r.id], p, l)).slice(0, 4).map(p => ({ kind: "place", s: 5, r, p }))));
    const area = areas(h).flatMap(x => popular(DATA[x.r.id]).filter(p => p.zone === x.zone).slice(0, 5).map(p => ({ kind: "place", s: 5, r: x.r, p })));
    return h.concat(more, area).sort(byRank);
  };
  let list = words.length > 1 ? (exact.some(h => h.kind !== "place") ? one(exact) : exact.sort(byRank).concat(found.length > 1 ? merge(found) : found.length ? one(found[0]) : [])) : found.length ? one(found[0]) : [];
  const done = new Set();
  list = list.filter(h => h.kind !== "zone").filter(h => !(h.kind === "like" && list.some(x => x.kind === "wish" && x.r === h.r && x.like === h.like))).map(h => show(h, nights)).filter(x => { const key = [x.go, x.id, x.like || "", x.trip || "", x.who || ""].join("|"); return !done.has(key) && done.add(key); });
  return { list: list.slice(0, 7), words: words.concat(raw.trim().toLowerCase()), unknown: exact.length ? [] : words.filter((w, i) => !all[i].length) };
}
const api = { search, norm, blur };
if (node) module.exports = api; else window.Search = api;
})();
