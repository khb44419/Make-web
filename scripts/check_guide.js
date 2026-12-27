// 여행 가이드 자료와 자동 일정을 검사한다:  node scripts/check_guide.js [무작위 횟수] [시작 숫자]
//   여러 개를 한꺼번에 돌리려면 시작 숫자를 다르게:  for i in 1 2 3 4; do node scripts/check_guide.js 100 $i & done; wait
// 자료(guide/data/*.js)나 일정 짜는 부분(guide/engine.js)을 고친 뒤에 돌린다. 문제가 있으면 목록을 찍고 실패로 끝난다.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "guide"), E = require(path.join(root, "engine.js"));
const bad = [], fail = m => { if (bad.length < 60) bad.push(m); }, ok = (c, m) => c || fail(m);
const same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

// ===== 달력 =====
const H26 = ["01-01", "01-12", "02-11", "02-23", "03-20", "04-29", "05-03", "05-04", "05-05", "05-06", "07-20", "08-11", "09-21", "09-22", "09-23", "10-12", "11-03", "11-23"];
const H27 = ["01-01", "01-11", "02-11", "02-23", "03-21", "03-22", "04-29", "05-03", "05-04", "05-05", "07-19", "08-11", "09-20", "09-23", "10-11", "11-03", "11-23"];
same(Object.keys(E.holidays(2026)).sort(), H26.map(d => "2026-" + d), "2026년 공휴일");
same(Object.keys(E.holidays(2027)).sort(), H27.map(d => "2027-" + d), "2027년 공휴일");
[["2027-02-15", 1060], ["2027-06-21", 1154], ["2027-12-05", 1007]].forEach(([d, m]) => ok(Math.abs(E.sunset(d, [34.69, 135.5]) - m) <= 3, `해 지는 시각 ${d}: ${E.clock(E.sunset(d, [34.69, 135.5]))}`));

const LIKES = ["food", "night", "theme", "onsen", "shop", "nature", "history", "cafe", "art", "char", "animal"];
const WHO = ["couple", "solo", "friends", "kids", "parents"], PACES = ["slow", "mid", "full"], T3 = ["am", "pm", "night", "none"];
let seed = 7 + (+process.argv[3] || 0) * 10007; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], some = (a, n) => a.filter(() => rnd() < n / a.length);

fs.readdirSync(path.join(root, "data")).filter(f => f.endsWith(".js")).forEach(file => {
  const R = require(path.join(root, "data", file)), S = Object.fromEntries(R.sights.map(p => [p.id, p])), tag = `[${R.id}] `;
  // ===== 자료 =====
  const ids = R.sights.concat(R.foods).map(p => p.id);
  ok(new Set(ids).size === ids.length, tag + "아이디가 겹쳐요");
  const ks = R.sights.concat(R.foods).map(p => p.k);
  ok(ks.every(k => /^[A-Za-z0-9]{2}$/.test(k)) && new Set(ks).size === ks.length, tag + "두 글자 코드가 없거나 겹쳐요");
  const time = t => /^\d\d:\d\d$/.test(t);
  R.sights.concat(R.foods).forEach(p => {
    const at = `${tag}${p.id}: `;
    ok(R.zones[p.zone], at + "동네가 없어요 " + p.zone);
    ok(p.name && p.q && p.desc && p.pos && p.pos.length === 2, at + "빠진 항목");
    if (R.zones[p.zone]) ok(E.meters(p.pos, R.zones[p.zone].pos) < 2600, at + `동네 중심에서 ${Math.round(E.meters(p.pos, R.zones[p.zone].pos))}m 떨어져 있어요`);
    [].concat(p.closed || [], p.partial || []).forEach(r => {
      ok(r.w !== undefined || r.on || (r.from && r.to), at + "쉬는 날 모양이 이상해요");
      [].concat(r.on || [], r.from || [], r.to || []).forEach(d => ok(/^(\d{4}-)?\d\d-\d\d$/.test(d), at + "날짜 모양 " + d));
      if (r.from) ok(r.from.length === r.to.length, at + "기간의 앞뒤 모양이 달라요");
    });
  });
  R.sights.forEach(p => {
    const at = `${tag}${p.id}: `;
    ok(p.cats.length && p.cats.every(c => LIKES.includes(c)), at + "취향 " + p.cats);
    ok(p.dur >= 30 && p.first >= 0 && p.again >= 0 && p.head && p.tip && p.ja, at + "빠진 항목");
    const h = !p.hours ? [] : typeof p.hours[0] === "string" ? [p.hours] : p.hours.map(x => x.h);
    h.forEach(x => ok(x.length === 3 && x.every(time) && x[0] < x[1] && x[2] < x[1], at + "시간 " + x));
    for (let i = 0; i < 366; i += 5) { const d = E.addDays("2027-01-01", i), o = E.hoursOn(p, d); ok(o && o.open < o.close, at + "그날 여는 시간이 없어요 " + d); }
    ok(!p.src || /^https:\/\//.test(p.src), at + "출처 주소");
  });
  Object.keys(R.bases).forEach(b => { ok(R.zones[b], tag + "숙소 동네 " + b); R.sights.forEach(p => { try { const l = E.travel(R, { id: "@" + b, zone: b, pos: R.zones[b].pos }, p); ok(l.min > 0 && l.min < 130, `${tag}${b}→${p.id} ${l.min}분`); } catch (e) { fail(tag + e.message); } }); });
  for (let i = 0; i < 366; i++) { const d = E.addDays("2027-01-01", i); ok(R.fx.filter(f => E.inRange(d, f.from, f.to)).length === 1, `${tag}계절 효과가 하루에 하나가 아니에요 ${d}`); }

  // ===== 꼭 지켜야 하는 쉬는 날 =====
  if (R.id === "osaka") {
    const C = (id, d, want) => ok(!!E.closedOn(S[id], d) === want, `${tag}${id} ${d} ${want ? "쉬어야 하는데 열려" : "열어야 하는데 쉬어"} 있어요`);
    C("kaiyukan", "2027-01-13", true); C("kaiyukan", "2027-01-14", true); C("kaiyukan", "2027-02-17", false);
    C("pokecenter", "2027-02-07", false); C("pokecenter", "2027-02-08", true); C("pokecenter", "2027-04-05", false);
    C("herb", "2027-01-21", false); C("herb", "2027-01-22", true); C("herb", "2027-02-19", true); C("herb", "2027-02-20", false);
    C("nakka", "2027-01-11", false); C("nakka", "2027-01-12", true); C("nakka", "2027-02-15", true); C("nakka", "2027-03-22", false); C("nakka", "2027-03-23", true); C("nakka", "2027-05-04", false); C("nakka", "2027-05-06", true);
    C("cupnoodle", "2027-02-16", true); C("cupnoodle", "2027-02-23", false); C("cupnoodle", "2027-02-24", true); C("expo70", "2027-05-05", false); C("expo70", "2027-05-06", true);
    C("konjaku", "2027-01-05", true); C("konjaku", "2027-01-06", false); C("konjaku", "2027-02-23", false); C("konjaku", "2027-02-24", false);
    C("rinku", "2027-02-18", true); C("rinku", "2027-02-19", false); C("torokko", "2027-02-20", true); C("torokko", "2027-03-01", false); C("torokko", "2027-03-03", true); C("castle", "2026-12-30", true);
    C("solaniwa", "2027-02-03", true); C("nijo", "2027-01-05", true); C("nijo", "2027-02-02", false); C("botanical", "2027-02-08", true); C("botanical", "2027-02-15", false);
    // 지금 손으로 만들어 둔 오사카 일정과 같은 찜 → 같은 뼈대
    const p = E.plan(R, { start: "2027-02-16", nights: 3, picks: ["skyb", "kaiyukan", "usj", "dotonbori", "shinsekai"], today: "2026-12-27" });
    same(p.missed, [], tag + "찜 5곳 가운데 빠진 곳");
    const dayOf = id => p.days.findIndex(d => d.ids.includes(id));
    ok(dayOf("dotonbori") === 0 && dayOf("kaiyukan") === dayOf("skyb") && p.days[dayOf("usj")].ids.length === 1 && dayOf("shinsekai") === 3, tag + "손으로 만든 일정과 달라요 " + JSON.stringify(p.days.map(d => d.ids)));
    // 찜이 많아도 고른 근교에는 하루를 쓴다
    const q = E.plan(R, { start: "2027-02-16", nights: 3, arrive: "am", trips: ["kyoto"], picks: ["skyb", "kaiyukan", "usj", "dotonbori", "shinsekai"], today: "2026-12-27" });
    ok(!q.noTrip.length && !q.missed.length, tag + "교토를 골랐는데 " + JSON.stringify(q.days.map(d => d.ids)));
  }

  // ===== 무작위 조건 =====
  const N = +process.argv[2] || 100, seen = {}; let slowest = 0, sum = 0, missed = 0, unmet = 0, empty = 0, trips = 0;
  for (let k = 0; k < N; k++) {
    const nights = 1 + Math.floor(rnd() * 4), o = {
      start: E.addDays("2027-01-02", Math.floor(rnd() * 360)), nights, arrive: pick(T3), leave: pick(T3), who: pick(WHO), pace: pick(PACES), visited: rnd() < .4,
      likes: rnd() < .3 ? [] : some(LIKES, 3), picks: rnd() < .5 ? [] : some(Object.keys(S).filter(id => !["usj", "dotonbori", "hozenji"].includes(id)), 1 + rnd() * nights * 2), base: pick(Object.keys(R.bases)), seed: rnd() < .5 ? 0 : 1 + Math.floor(rnd() * 90), skip: rnd() < .7 ? [] : ["usj", "dotonbori", "hozenji"].filter(id => S[id]),
      trips: rnd() < .7 ? null : some(Object.keys(R.groups).filter(g => g !== R.home), 1), today: "2026-12-27"
    };
    const at = `${tag}#${k} ${JSON.stringify(o)} `, t0 = Date.now(), p = E.plan(R, o), ms = Date.now() - t0;
    slowest = Math.max(slowest, ms); sum += ms;
    same(p.days.length, nights + 1, at + "날짜 수");
    const all = p.days.flatMap(d => d.ids);
    ok(new Set(all).size === all.length, at + "같은 곳이 두 번 나와요");
    p.days.forEach((d, i) => {
      let t = d.start, w = 0;
      d.items.forEach(x => {
        const q = S[x.id], h = E.hoursOn(q, d.date);
        ok(!E.closedOn(q, d.date), at + `${x.id} 쉬는 날 ${d.date}`);
        ok(x.at >= t + x.leg.min - 1 && x.at >= h.open && x.at <= h.last && x.until <= h.close + 1, at + `${x.id} 시간이 안 맞아요 ${E.clock(x.at)}~${E.clock(x.until)}`);
        ok(x.until <= d.end + 45, at + `${x.id} 너무 늦게 끝나요`);
        t = x.until; w++; seen[x.id] = (seen[x.id] || 0) + 1;
      });
      ok(w <= E.PACE[o.pace].most + (d.ids.some(id => o.picks.includes(id)) ? 2 : 0), at + `하루에 ${w}곳`);
      if (d.last && d.ids.length) ok(d.airportBy - (t + d.back.min + (d.back.direct ? 0 : R.bases[o.base].airportMin)) >= 0, at + `공항에 늦어요 ${E.clock(t)}`);
      if (!d.ids.length && !d.last && !d.first) { empty++; fail(at + `${i + 1}일째가 비었어요`); }
      const far = new Set(d.ids.map(id => R.zones[S[id].zone].group).filter(g => g !== R.home));
      if (far.size) trips++;
      ok(far.size < 2 || o.picks.length > 1 || (R.pairs || []).some(q => [...far].every(g => q.includes(g))), at + "하루에 근교 두 곳 " + [...far]);
    });
    if (o.trips && nights > 1 && !o.picks.length) p.days.forEach(d => d.ids.forEach(id => { const g = R.zones[S[id].zone].group; ok(g === R.home || o.trips.includes(g), at + "고르지 않은 근교 " + g); }));
    if (o.trips && !o.picks.length && nights - 1 >= o.trips.length) ok(!p.noTrip.length, at + "고른 근교에 안 가요 " + p.noTrip);
    ok(!all.some(id => o.skip.includes(id)), at + "뺀 곳이 다시 나왔어요");
    p.missed.forEach(m => ok(m.why && !all.includes(m.id), at + "못 넣은 까닭"));
    ok(o.picks.every(id => all.includes(id) || p.missed.some(m => m.id === id)), at + "찜한 곳이 사라졌어요");
    missed += p.missed.length; unmet += p.unmet.length;
    // 저장했다가 되살려도 그대로인지
    const back = E.restore(R, o, p.days.map(d => d.ids));
    same(back.days.map(d => d.items.map(x => [x.id, x.at])), p.days.map(d => d.items.map(x => [x.id, x.at])), at + "되살리기");
    // 바꾸기 · 더 넣기 후보가 정말 들어가는지
    const di = Math.floor(rnd() * p.days.length), day = p.days[di], gone = day.ids.length ? pick(day.ids) : null, opt = E.options(R, p, di, gone);
    if (opt.length) {
      const c = pick(opt), q = E.edit(R, p, di, day.ids.filter(x => x !== gone).concat(c.id));
      ok(q && q.days[di].ids.includes(c.id) && !all.includes(c.id) && !E.closedOn(S[c.id], day.date), at + "바꾸기 " + c.id);
    }
  }
  console.log(`${R.name}: 장소 ${R.sights.length}곳, 맛집 ${R.foods.length}곳 · 무작위 ${N}번, 평균 ${Math.round(sum / N)}ms, 가장 느림 ${slowest}ms · 못 넣은 찜 ${missed}, 못 넣은 취향 ${unmet}, 빈 날 ${empty}, 근교 가는 날 ${trips}`);
  const rare = R.sights.filter(p => !seen[p.id]).map(p => p.id);
  if (rare.length) console.log("  한 번도 안 나온 곳: " + rare.join(", "));
  console.log("  자주 나온 곳: " + Object.entries(seen).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v}`).join(", "));
});
if (bad.length) { console.log(`\n문제 ${bad.length}건\n` + bad.map(b => "- " + b).join("\n")); process.exit(1); }
console.log("문제 없어요");
