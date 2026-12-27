// 여행 일정을 자동으로 짜는 부분. 화면과 상관없는 계산만 한다 (scripts/check_guide.js 로 검사할 수 있게).
// 지역 자료(guide/data/지역.js)와 고른 조건(opts)을 받아 날짜별 코스를 돌려준다.
(function (root, make) {
  if (typeof module !== "undefined" && module.exports) module.exports = make();
  else root.Engine = make();
})(typeof self !== "undefined" ? self : this, function () {
  // ===== 날짜 =====
  const DAY_MS = 86400000;
  const WD = ["일", "월", "화", "수", "목", "금", "토"];
  const pad = n => String(n).padStart(2, "0");
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const toDate = s => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const fromDate = t => iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  const addDays = (s, n) => fromDate(new Date(+toDate(s) + n * DAY_MS));
  const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY_MS);
  const weekday = s => toDate(s).getUTCDay();
  const kdate = (s, wd = true) => { const [, m, d] = s.split("-").map(Number); return `${m}월 ${d}일${wd ? ` (${WD[weekday(s)]})` : ""}`; };

  // 일본 공휴일 (대체 휴일과 '휴일 사이에 낀 날'까지)
  const holidayCache = {};
  function holidays(y) {
    if (holidayCache[y]) return holidayCache[y];
    const base = {};
    const set = (m, d, n) => { base[iso(y, m, d)] = n; };
    const nthMon = (m, n) => 1 + (1 - toDate(iso(y, m, 1)).getUTCDay() + 7) % 7 + (n - 1) * 7;
    const equinox = c => Math.floor(c + .242194 * (y - 1980) - Math.floor((y - 1980) / 4));
    set(1, 1, "새해 첫날"); set(1, nthMon(1, 2), "성인의 날"); set(2, 11, "건국기념일"); set(2, 23, "일왕 생일");
    set(3, equinox(20.8431), "춘분"); set(4, 29, "쇼와의 날"); set(5, 3, "헌법기념일"); set(5, 4, "녹색의 날"); set(5, 5, "어린이날");
    set(7, nthMon(7, 3), "바다의 날"); set(8, 11, "산의 날"); set(9, nthMon(9, 3), "경로의 날"); set(9, equinox(23.2488), "추분");
    set(10, nthMon(10, 2), "스포츠의 날"); set(11, 3, "문화의 날"); set(11, 23, "근로감사의 날");
    const all = { ...base };
    Object.keys(base).forEach(d => {
      if (weekday(d) === 0) { let n = addDays(d, 1); while (base[n]) n = addDays(n, 1); all[n] = "대체 휴일"; }
      const mid = addDays(d, 1);
      if (base[addDays(d, 2)] && !all[mid] && weekday(mid) !== 0) all[mid] = "국민의 휴일";
    });
    return holidayCache[y] = all;
  }
  const holiday = s => holidays(+s.slice(0, 4))[s] || null;

  // "02-10" 처럼 해마다 같은 기간, "2027-01-22" 처럼 그해만의 기간 둘 다 쓴다
  function inRange(date, from, to) {
    if (from.length > 5) return date >= from && date <= to;
    const md = date.slice(5);
    return from <= to ? md >= from && md <= to : md >= from || md <= to;
  }

  // ===== 쉬는 날 =====
  function weeklyHit(r, date) {
    const t = toDate(date);
    return r.w === t.getUTCDay() && (!r.nth || r.nth.includes(Math.ceil(t.getUTCDate() / 7)))
      && (!r.months || r.months.includes(t.getUTCMonth() + 1));
  }
  const NTH = ["", "첫째", "둘째", "셋째", "넷째", "다섯째"];
  /** 그날 쉬면 이유를, 열면 null 을 돌려준다 */
  function closedOn(place, date) {
    for (const r of place.closed || []) {
      if (r.w !== undefined) {
        const label = r.why || `${r.nth ? r.nth.map(n => NTH[n]).join("·") + " " : ""}${WD[r.w]}요일은 쉬는 날이에요`;
        if (weeklyHit(r, date) && !((r.shift || r.hol) && holiday(date))) return label;
        if (r.shift && !holiday(date)) { // 정기 휴일이 공휴일이면 열고, 바로 다음 평일에 쉰다
          for (let d = addDays(date, -1); holiday(d); d = addDays(d, -1)) if (weeklyHit(r, d)) return "공휴일에 문을 연 대신 이날 쉬어요";
        }
      } else if (r.on ? r.on.some(d => (d.length > 5 ? d === date : d === date.slice(5))) : inRange(date, r.from, r.to)) {
        if (r.why) return r.why;
        return r.on ? `${kdate(date, false)}은 쉬는 날이에요` : `${rangeText(r)}에는 쉬어요`;
      }
    }
    return null;
  }
  const rangeText = r => { const f = s => { const [m, d] = s.slice(-5).split("-").map(Number); return `${m}월 ${d}일`; }; return `${f(r.from)}~${f(r.to)}`; };
  /** 여행 기간 내내 쉬는 곳인지 */
  const closedAll = (place, dates) => dates.every(d => closedOn(place, d)) ? closedOn(place, dates[0]) : null;

  // ===== 여는 시간 =====
  const min = s => { const [h, m] = s.split(":").map(Number); return h * 60 + (m || 0); };
  const clock = t => `${pad(Math.floor(t / 60) % 24)}:${pad(Math.round(t % 60))}`;
  function hoursOn(place, date) {
    let h = place.hours;
    if (!h) return { open: 0, close: 1440, last: 1440, always: true };
    if (!Array.isArray(h) || typeof h[0] !== "string") {
      const m = +date.slice(5, 7), w = weekday(date), off = w === 0 || w === 6 || !!holiday(date);
      h = h.find(r => (!r.m || r.m.includes(m)) && (r.off === undefined || r.off === off) && (!r.w || r.w.includes(w)) && (!r.from || inRange(date, r.from, r.to))).h;
    }
    const open = min(h[0]), close = min(h[1]);
    return { open, close, last: h[2] ? min(h[2]) : close - Math.min(30, place.dur / 2) };
  }

  /** 해 지는 시각 (일본 시간, 분) */
  function sunset(date, [lat, lon]) {
    const rad = Math.PI / 180, n = diffDays(date.slice(0, 4) + "-01-01", date) + 1;
    const g = 2 * Math.PI / 365 * (n - 1 + .25);
    const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
    const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
    const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
    return Math.round(720 - 4 * (lon - ha) - eq + 540);
  }

  // ===== 이동 =====
  const RIDE_OVERLAP = 5; // 갈아탈 때 기다리는 시간이 겹쳐 계산되는 만큼 뺀다
  function network(region) {
    if (region._net) return region._net;
    const ids = Object.keys(region.zones), D = {}, N = {};
    ids.forEach(a => { D[a] = {}; N[a] = {}; ids.forEach(b => { D[a][b] = a === b ? 0 : Infinity; }); });
    const edge = {};
    region.links.forEach(([a, b, m, mode, yen]) => {
      [[a, b], [b, a]].forEach(([x, y]) => { if (m < D[x][y]) { D[x][y] = m; N[x][y] = y; edge[x + ">" + y] = { m, mode, yen }; } });
    });
    for (const k of ids) for (const i of ids) for (const j of ids) {
      if (i === j || i === k || j === k) continue;
      const via = D[i][k] + D[k][j] - RIDE_OVERLAP;
      if (via < D[i][j]) { D[i][j] = via; N[i][j] = N[i][k]; }
    }
    Object.defineProperty(region, "_net", { value: { D, N, edge }, enumerable: false });
    return region._net;
  }
  function meters([a, b], [c, d]) {
    const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r;
    return 6371000 * Math.hypot(x, y);
  }
  const legCache = new WeakMap();
  /** 두 곳 사이 이동: { min, modes, yen } */
  function travel(region, a, b) {
    let c = legCache.get(region);
    if (!c) legCache.set(region, c = {});
    const key = a.id + ">" + b.id;
    if (c[key]) return c[key];
    let out;
    if (a.zone === b.zone) {
      const walk = Math.max(3, Math.round(meters(a.pos, b.pos) * 1.3 / 72));
      const ride = region.zones[a.zone].ride;
      out = walk > 24 && ride ? { min: Math.round(walk * .4 + 10), modes: [ride[0]], yen: ride[1] } : { min: walk, modes: ["걸어서"], yen: 0 };
    } else {
      const { D, N, edge } = network(region);
      if (D[a.zone][b.zone] === Infinity) throw new Error(`길이 없어요: ${a.zone} → ${b.zone}`);
      const modes = []; let yen = 0;
      for (let z = a.zone; z !== b.zone;) { const n = N[z][b.zone], e = edge[z + ">" + n]; yen += e.yen; e.mode.split(" · ").forEach(m => { if (!modes.includes(m)) modes.push(m); }); z = n; }
      out = { min: D[a.zone][b.zone] + (a.acc || 0) + (b.acc || 0), modes: modes.length > 1 ? modes.filter(m => m !== "걸어서") : modes, yen };
    }
    out.near = out.min <= 14 && out.modes[0] === "걸어서";
    return c[key] = out;
  }
  const round5 = n => Math.max(5, Math.round(n / 5) * 5);
  function timeText(m) {
    const r = round5(m);
    return r < 60 ? `${r}분` : `${Math.floor(r / 60)}시간${r % 60 ? ` ${r % 60}분` : ""}`;
  }
  const legText = l => l.modes[0] === "걸어서" && l.modes.length === 1 && l.min <= 6 ? "걸어서 5분 안쪽" : `${l.modes.join(" · ")} 약 ${timeText(l.min)}`;

  // ===== 여행 날짜와 하루 시간 =====
  // 하루 일정 빠르기: 시작·끝 시각, 편하게 볼 수 있는 양(soft)과 최대(max), 곳 수(most), 한 곳에 쓰는 시간, 머무는 시간 배율, 이동할 때마다 쉬는 시간, 이동 1분을 얼마나 싫어하는지
  const PACE = {
    slow: { start: 600, end: 1230, soft: 2.1, max: 3.1, most: 3, per: 3.2, stretch: 1.15, rest: 15, ride: .055 },
    mid: { start: 570, end: 1275, soft: 3, max: 4, most: 4, per: 2.6, stretch: 1, rest: 10, ride: .045 },
    full: { start: 530, end: 1320, soft: 4.6, max: 5.8, most: 6, per: 1.9, stretch: .9, rest: 5, ride: .035 }
  };
  // 한 곳이 하루에서 차지하는 양. 80분짜리가 1쯤이다 (잠깐 들르는 곳은 가볍고, 수족관이나 온천은 두 곳 몫)
  const weight = p => p.full ? 9 : Math.min(1.8, .3 + p.dur / 115);
  // 공항을 나서는 시각 / 공항에 도착해야 하는 시각. 시간을 모르면 오후로 보고 여유 있게 짠다
  const ARRIVE = { am: 730, pm: 990, night: 1215, none: 990 };
  const LEAVE = { am: 510, pm: 790, night: 975, none: 790 };

  function tripDates(opts) { return Array.from({ length: opts.nights + 1 }, (_, i) => addDays(opts.start, i)); }

  function buildDays(region, opts, extra = 0) {
    const p = PACE[opts.pace], base = baseOf(region, opts), access = region.bases[opts.base].airportMin;
    return tripDates(opts).map((date, i) => {
      const first = i === 0, last = i === opts.nights;
      let start = p.start, end = p.end;
      if (first) start = ARRIVE[opts.arrive] + access + 20;
      if (last) end = LEAVE[opts.leave] - access - 15;
      const late = first && opts.arrive === "night";
      if (late) end = 1410;
      const hours = Math.max(0, end - start) / 60;
      const soft = late ? .9 : Math.min(p.soft, hours / p.per);
      return {
        i, date, first, last, late, start, end, soft, max: (late ? 1.4 : Math.min(p.max, soft + 1)) + extra,
        airportBy: last ? LEAVE[opts.leave] : null, sun: sunset(date, base.pos),
        off: weekday(date) === 0 || weekday(date) === 6 || !!holiday(date)
      };
    });
  }
  const baseOf = (region, opts) => ({ id: "@" + opts.base, zone: opts.base, pos: region.zones[opts.base].pos });

  // ===== 얼마나 추천할 곳인지 =====
  function seasonOf(place, date) { return (place.season || []).filter(s => inRange(date, s.from, s.to)); }
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function baseValue(place, opts) {
    const big = place.full ? 3 : 1;
    let v = opts.visited ? place.again : place.first;
    const likes = opts.likes || [];
    if (likes.length) {
      const hit = place.cats.filter(c => likes.includes(c)).length;
      v += hit ? (3 + (hit - 1)) * big : place.full ? -12 : -1.5; // 하루를 다 쓰는 곳은 취향에 맞을 때만
    }
    v += ((place.who || {})[opts.who] || 0) * big;
    // 표를 몇 달 전에 추첨하는 곳은 신청이 끝났을 수 있어서, 직접 찜했을 때만 넣는다
    if (place.book && place.book.lottery && opts.today && diffDays(opts.today, opts.start) < place.book.days) v -= 30;
    return v;
  }

  // ===== 하루 코스 평가 =====
  const LUNCH = [700, 60], DINNER = [1095, 70]; // [먹기 시작할 만한 시각, 걸리는 시간]
  const NEAR = 1.8, EVE = 3; // 걸어서 이어질 때, 저녁까지 볼 것이 있을 때 더하는 점수

  /** extra: 손으로 고칠 때는 권장량을 그만큼 넘겨도 된다 */
  function planner(region, opts, extra = 0) {
    const places = {}, P = PACE[opts.pace], base = baseOf(region, opts);
    region.sights.forEach(p => { places[p.id] = p; });
    const days = buildDays(region, opts, extra), picks = new Set((opts.picks || []).filter(id => places[id]));
    const skip = new Set(opts.skip || []); // 직접 뺀 곳은 새로 짤 때 다시 넣지 않는다
    const rand = rng((opts.seed || 0) * 7919 + 17);
    const value = {};
    region.sights.forEach(p => { value[p.id] = baseValue(p, opts) + (opts.seed ? (rand() - .5) * 5 * (p.full ? 2.4 : 1) : 0); });
    // 찜한 맛집이 있는 동네에 가고 싶어지게
    const foodPull = {};
    (region.foods || []).forEach(f => { if ((opts.foodPicks || []).includes(f.id)) (foodPull[f.zone] = foodPull[f.zone] || []).push(f); });

    const info = days.map(d => {
      const m = {};
      region.sights.forEach(p => {
        if (closedOn(p, d.date)) return;
        if (d.late && !(p.late && p.zone === opts.base)) return;
        const h = hoursOn(p, d.date), s = seasonOf(p, d.date).reduce((a, x) => a + (x.add || 0), 0);
        const best = p.best === "sunset" ? [d.sun - 45, d.sun + 150] : p.best === "night" ? [d.sun - 15, 1350] : p.best || null;
        m[p.id] = { p, h, best, glow: p.best === "sunset" || p.best === "night", dur: p.full ? p.dur : Math.round(p.dur * P.stretch), v: value[p.id] + s + (p.busy && d.off ? (p.full ? -5 : -2) : 0) };
      });
      return m;
    });

    const spots = region.sights.concat(base), ix = {}, legs = spots.map(() => []);
    spots.forEach((p, i) => { ix[p.id] = i; });
    const legOf = (a, b) => legs[a][b] || (legs[a][b] = travel(region, spots[a], spots[b]));
    /** 한 날의 장소 묶음을 가장 좋은 순서로 놓아 본다. 불가능하면 null */
    const memo = new Map();
    function bestOrder(di, list) {
      const ids = list.slice().sort(), key = di + "|" + ids.join(",");
      if (memo.has(key)) return memo.get(key);
      const d = days[di], I = info[di];
      let best = null;
      const total = ids.reduce((s, id) => s + (I[id] ? weight(I[id].p) : 99), 0);
      const full = ids.some(id => I[id] && I[id].p.full);
      if (ids.every(id => I[id]) && (total <= d.max + (ids.every(id => picks.has(id)) ? 1 : 0) || (full && ids.length === 1 && d.end - d.start > 420))) {
        // cost 는 순서에 따라 달라지는 손해만 센다. 남은 곳에서 얻을 수 있는 이득(NEAR, EVE)을 다 받아도 지금 최고보다 못하면 그만둔다
        let least = Infinity;
        const n = ids.length, used = Array(n).fill(false), seq = [], X = ids.map(id => I[id]), at0 = ids.map(id => ix[id]);
        const walk = (t, loc, lunch, dinner, cost) => {
          if (cost - NEAR * (n - seq.length) - EVE >= least) return;
          if (seq.length === n) {
            const back = finish(d, spots[loc], t);
            if (!back) return;
            // 저녁까지 볼 것이 있으면 조금 더 좋게 본다 (낮에 일정이 끝나 버리지 않게)
            const c = cost + back.min * P.ride + back.late * .05 - (!d.last && n > 1 && seq[n - 1].at >= d.sun - 60 ? EVE : 0);
            if (c < least) { least = c; best = { seq: seq.slice(), back, ride: seq.reduce((s, x) => s + x.leg.min, back.min) }; }
            return;
          }
          for (let k = 0; k < n; k++) {
            if (used[k]) continue;
            const x = X[k], p = x.p, h = x.h, b = x.best, dur = x.dur, first = !seq.length, leg = legOf(loc, at0[k]);
            let at = t + leg.min + (first ? 0 : P.rest), L = lunch, N = dinner;
            if (!p.full) {
              if (!L && at >= LUNCH[0] + 35 && !p.meal) { at += LUNCH[1]; L = true; }
              if (!N && at >= DINNER[0] + 45 && !p.meal) { at += DINNER[1]; N = true; }
            }
            const wait = Math.max(0, h.open - at), glow = x.glow;
            at += wait;
            // 노을이나 야경을 볼 곳에 일찍 닿으면 근처에서 쉬었다 간다
            const idle = glow && at < b[0] && !first ? Math.min(b[0] - at, 80) : 0;
            at += idle;
            if (at > h.last || wait > 100) continue;
            let until = at + dur;
            if (until > h.close) { if (h.close - at < dur * .65) continue; until = h.close; }
            if (until > d.end + 45) continue;
            if (p.meal || p.full) { if (until >= LUNCH[0]) L = true; if (until >= DINNER[0]) N = true; }
            let c = cost + leg.min * P.ride + wait * .03 + idle * .012;
            if (!first && leg.near) c -= NEAR; // 걸어서 이어지는 곳끼리 묶는다
            if (b) c += Math.min(glow ? 9 : 5, (at < b[0] ? b[0] - at : at > b[1] ? at - b[1] : 0) * (glow ? .05 : .025));
            used[k] = true; seq.push({ id: p.id, at, until, leg, idle: wait + idle });
            walk(until, at0[k], L, N, c);
            seq.pop(); used[k] = false;
          }
        };
        walk(d.start, ix[base.id], d.start > 760, d.start > 1140, 0);
        if (best) best.score = ids.reduce((s, id) => s + I[id].v, 0) - least;
      }
      if (best) best.score += dayBonus(d, ids.map(id => places[id]), total);
      memo.set(key, best);
      return best;
    }
    // 하루를 마치고 숙소(마지막 날은 짐을 찾아 공항)로 돌아가는 길
    function finish(d, loc, t) {
      if (d.last) {
        const direct = loc.zone !== base.zone && region.zones[loc.zone].airport;
        const m = direct ? region.zones[loc.zone].airport : travel(region, loc, base).min;
        const slack = direct ? d.airportBy - (t + m) : d.end - (t + m);
        return slack < -10 ? null : { min: m, late: Math.max(0, -slack), direct: !!direct, yen: direct ? 0 : travel(region, loc, base).yen };
      }
      const leg = loc.id === base.id ? { min: 0, yen: 0 } : travel(region, loc, base), over = t + leg.min - d.end - 45;
      return over > 45 ? null : { min: leg.min, late: Math.max(0, over), yen: leg.yen, leg };
    }
    function dayBonus(d, list, w) {
      let b = 0;
      const over = w - d.soft;
      if (over > 0 && !list.some(p => p.full)) b -= 5.5 * over * over;
      if (list.length > P.most) b -= 9 * (list.length - P.most);
      const groups = new Set(list.map(p => region.zones[p.zone].group));
      const far = [...groups].filter(g => g !== region.home);
      if (far.length) {
        // 근교에 간 날은 근교만. 시내는 저녁에 숙소 근처를 걷는 정도만 섞는다
        list.forEach(p => { if (region.zones[p.zone].group === region.home && !(p.zone === base.zone && (p.best === "night" || p.dur <= 45))) b -= 7; });
        if (far.length > 1) b -= (region.pairs || []).some(q => far.every(g => q.includes(g))) ? 12 : 90; // 하루에 근교 두 곳은 무리
        if (d.first || d.last) b -= 14;
        if (!tripOk(list, far[0])) b -= 6; // 멀리 가서 한 곳만 보고 오지 않게
      }
      if (d.last) list.forEach(p => { if (region.zones[p.zone].airport) b += 5; }); // 공항 가는 길에 있는 곳
      if (d.first && d.start > 960) list.forEach(p => { if (p.dur >= 120) b -= 16; }); // 늦게 도착하는 날에 오래 걸리는 곳은 무리
      if (d.first && !opts.visited) list.forEach(p => { if (p.zone === base.zone && p.late && p.first > 7) b += 3; }); // 첫날 밤은 숙소 앞 대표 거리부터
      const cats = {};
      list.forEach(p => { cats[p.cats[0]] = (cats[p.cats[0]] || 0) + 1; });
      Object.values(cats).forEach(n => { if (n > 1) b -= (n - 1) * 1.6; });
      Object.keys(foodPull).forEach(z => { if (list.some(p => p.zone === z) && foodPull[z].some(f => !closedOn(f, d.date))) b += 5; });
      return b;
    }

    // 근교에 하루를 쓸 만한지: 두 곳 이상 보거나, 한 곳만으로도 하루가 되는 곳
    const tripOk = (list, g) => { const L = list.filter(p => region.zones[p.zone].group === g); return L.length > 1 || L.some(p => p.alone); };
    // 직접 고른 근교는 더 엄격하게: 그 동네에서 두 곳 이상 (볼 곳이 하나뿐이거나 직접 찜한 곳이면 한 곳도 된다)
    const inGroup = g => region.sights.filter(p => region.zones[p.zone].group === g);
    const tripMet = (list, g) => { const L = list.filter(p => region.zones[p.zone].group === g); return L.length > 1 || L.some(p => p.full || picks.has(p.id)) || (L.length === 1 && inGroup(g).length === 1); };
    const wide = days.filter(d => !d.first && !d.last).length; // 온전히 쓰는 날
    function tripBonus(sets) {
      let b = 0;
      const all = sets.flat().map(id => places[id]), cats = {}, far = {};
      all.forEach(p => { cats[p.cats[0]] = (cats[p.cats[0]] || 0) + 1; });
      Object.values(cats).forEach(n => { if (n > 2) b -= (n - 2) * 1.2; });
      (opts.likes || []).forEach(l => { if (all.some(p => p.cats.includes(l))) b += 14; }); // 고른 취향은 하나라도 꼭 들어가게
      sets.forEach(s => { const L = s.map(id => places[id]), g = new Set(L.map(p => region.zones[p.zone].group)); g.delete(region.home); g.forEach(x => { if (tripOk(L, x)) far[x] = (far[x] || 0) + 1; }); });
      Object.values(far).forEach(n => { if (n > 1) b -= (n - 1) * 4; });
      if (opts.trips) { // 근교를 직접 골랐을 때
        opts.trips.forEach(g => { if (sets.some(s => tripMet(s.map(id => places[id]), g))) b += 70; });
        Object.keys(far).forEach(g => { if (!opts.trips.includes(g)) b -= 25; });
      } else if (Object.keys(far).length && wide > 1) b += wide > 2 ? 8 : 2; // 날이 넉넉하면 하루쯤은 근교로
      all.forEach(p => { if (picks.has(p.id)) b += 200; });
      sets.forEach((s, i) => { if (!s.length && days[i].soft >= 1) b -= 12; });
      return b;
    }

    const scoreAll = sets => { let s = tripBonus(sets); for (let i = 0; i < sets.length; i++) { if (sets[i].length) { const r = bestOrder(i, sets[i]); if (!r) return -Infinity; s += r.score; } } return s; };

    /** 조합을 조금씩 바꿔 보며 가장 좋은 일정을 찾는다. 몇 번 새로 시작해서 그중 제일 나은 것을 쓴다 */
    function solve() {
      const n = days.length, pick = a => a[Math.floor(rand() * a.length)];
      const usable = region.sights.map(p => p.id).filter(id => days.some((_, i) => info[i][id]) && (picks.has(id) || (value[id] > 0 && !skip.has(id) && (!opts.trips || [region.home, ...opts.trips].includes(region.zones[places[id].zone].group)))));
      const whole = usable.filter(id => places[id].full), byGroup = {};
      usable.forEach(id => { const g = region.zones[places[id].zone].group; (byGroup[g] = byGroup[g] || []).push(id); });
      const put = (S, id) => {
        let best = null;
        for (let i = 0; i < n; i++) if (info[i][id]) {
          const T = S.slice(); T[i] = S[i].concat(id);
          const sc = scoreAll(T);
          if (sc > -Infinity && (!best || sc > best.sc)) best = { sc, T };
        }
        return best;
      };
      const drop = (list, k) => list.filter((_, x) => x !== k);
      /** 한 곳을 넣고, 빼고, 바꾸고, 옮기는 경우를 빠짐없이 해 보며 더 좋아지지 않을 때까지 다듬는다 */
      const polish = (sets, cur) => {
        for (let better = true; better;) {
          better = false;
          const tryIt = T => { const sc = scoreAll(T); if (sc > cur + 1e-6) { sets = T; cur = sc; better = true; return true; } return false; };
          const used = new Set(sets.flat()), free = usable.filter(id => !used.has(id));
          for (let i = 0; i < n && !better; i++) {
            for (const id of free) if (info[i][id] && places[id].full) { const T = sets.slice(); T[i] = [id]; if (tryIt(T)) break; }
            if (better) break;
            for (const id of free) if (info[i][id]) { const T = sets.slice(); T[i] = sets[i].concat(id); if (tryIt(T)) break; }
            for (let k = 0; k < sets[i].length && !better; k++) {
              const rest = drop(sets[i], k), cut = sets.slice(); cut[i] = rest;
              if (tryIt(cut)) break;
              for (const id of free) if (info[i][id]) { const T = sets.slice(); T[i] = rest.concat(id); if (tryIt(T)) break; }
              for (let j = 0; j < n && !better; j++) if (j !== i) {
                const T = cut.slice(); T[j] = sets[j].concat(sets[i][k]);
                if (tryIt(T)) break;
                for (let l = 0; l < sets[j].length; l++) { const U = cut.slice(); U[i] = rest.concat(sets[j][l]); U[j] = drop(sets[j], l).concat(sets[i][k]); if (tryIt(U)) break; }
              }
            }
          }
        }
        return { sets, cur };
      };
      /** 고른 근교마다 하루를 먼저 떼어 놓고 시작한다 (찜이 많으면 나중에 끼워 넣기 어렵다) */
      const reserve = trips => {
        const S = days.map(() => []);
        trips.forEach(g => {
          const free = days.map((_, i) => i).filter(i => !S[i].length && !days[i].first && !days[i].last), ids = (byGroup[g] || []).slice().sort((a, b) => value[b] - value[a]).slice(0, 9);
          if (!free.length || !ids.length) return;
          const i = pick(free);
          let best = null;
          const look = T => { const r = info[i] && T.every(id => info[i][id]) && bestOrder(i, T); if (r && tripMet(T.map(id => places[id]), g) && (!best || r.score > best.sc)) best = { sc: r.score, T }; };
          ids.forEach((a, x) => { look([a]); ids.slice(x + 1).forEach(b => look([a, b])); });
          if (best) { const two = best.T; ids.forEach(c => { if (!two.includes(c)) look(two.concat(c)); }); S[i] = best.T; }
        });
        return S;
      };
      const trips = opts.trips || [];
      let top = null, topScore = -Infinity;
      for (let run = 0; run < (opts.pace === "full" ? 3 : 4); run++) {
        let sets = run < 2 ? reserve(trips) : days.map(() => []), cur = scoreAll(sets);
        if (cur === -Infinity) { sets = days.map(() => []); cur = scoreAll(sets); }
        // 찜한 곳부터, 갈 수 있는 날이 적고 오래 걸리는 순서로 자리를 잡는다
        const open = id => days.filter((_, i) => info[i][id]).length;
        [...picks].filter(id => !sets.some(s => s.includes(id))).sort((a, b) => open(a) - open(b) || places[b].dur - places[a].dur).forEach(id => { const r = put(sets, id); if (r) { sets = r.T; cur = r.sc; } });
        let best = sets, bestScore = cur;
        const N = 4000;
        for (let k = 0; k < N; k++) {
          const temp = 7 * Math.pow(1 - k / N, 1.6) + .04, move = rand(), i = Math.floor(rand() * n), j = Math.floor(rand() * n);
          const T = sets.slice(), at = s => Math.floor(rand() * s.length);
          if (move < .1) { // 하루를 통째로: 종일 노는 곳 하나, 또는 같은 동네권에서 두세 곳
            const id = pick(rand() < .3 && whole.length ? whole : usable), g = region.zones[places[id].zone].group;
            if (sets.some((s, x) => x !== i && s.includes(id))) continue;
            T[i] = [id];
            for (let m = places[id].full ? 0 : 1 + Math.floor(rand() * 2); m > 0; m--) { const o = pick(byGroup[g]); if (!T.some(s => s.includes(o))) T[i] = T[i].concat(o); }
          }
          else if (move < .3) { const id = pick(usable); if (sets.some(s => s.includes(id))) continue; T[i] = T[i].concat(id); }
          else if (move < .4) { if (!T[i].length) continue; T[i] = drop(T[i], at(T[i])); }
          else if (move < .68) { const id = pick(usable); if (!T[i].length || sets.some(s => s.includes(id))) continue; T[i] = drop(T[i], at(T[i])).concat(id); }
          else if (i === j) continue;
          else if (move < .82) { if (!T[i].length) continue; const k = at(T[i]), id = T[i][k]; T[i] = drop(T[i], k); T[j] = T[j].concat(id); }
          else if (move < .92) { if (!T[i].length || !T[j].length) continue; const a = at(T[i]), b = at(T[j]), x = T[i][a], y = T[j][b]; T[i] = drop(T[i], a).concat(y); T[j] = drop(T[j], b).concat(x); }
          else [T[i], T[j]] = [T[j], T[i]];
          const sc = scoreAll(T);
          if (sc === -Infinity) continue;
          if (sc >= cur || rand() < Math.exp((sc - cur) / temp)) { sets = T; cur = sc; if (sc > bestScore) { best = T; bestScore = sc; } }
        }
        const done = polish(best, bestScore);
        if (done.cur > topScore) { top = done.sets; topScore = done.cur; }
      }
      return top || days.map(() => []);
    }
    return { days, info, places, picks, value, bestOrder, scoreAll, solve, base };
  }

  // ===== 결과로 내보내기 =====
  function slotName(at, sun) {
    if (at < 690) return "오전";
    if (at < 810) return "점심 무렵";
    if (at < sun - 50) return "오후";
    if (at < sun + 25) return "해 질 무렵";
    return at < 1215 ? "저녁" : "밤";
  }
  function toPlan(region, opts, pl, sets) {
    const used = new Set(sets.flat());
    const days = pl.days.map((d, i) => {
      const r = sets[i].length ? pl.bestOrder(i, sets[i]) : null, items = r ? r.seq : [];
      return {
        ...d, ids: items.map(x => x.id), back: r && r.back, ride: r ? r.ride : 0,
        items: items.map(x => ({ ...x, slot: slotName(x.at, d.sun), pick: pl.picks.has(x.id), season: seasonOf(pl.places[x.id], d.date).filter(s => s.note) })),
        yen: items.reduce((s, x) => s + x.leg.yen, 0) + (r ? r.back.yen || 0 : 0)
      };
    });
    const dates = pl.days.map(d => d.date);
    const missed = [...pl.picks].filter(id => !used.has(id)).map(id => ({
      id, why: closedAll(pl.places[id], dates) || (pl.places[id].full ? "하루를 통째로 비워야 하는 곳이라 넣지 못했어요" : "다른 곳과 시간이 겹쳐서 넣지 못했어요")
    }));
    const unmet = (opts.likes || []).filter(l => !days.some(d => d.ids.some(id => pl.places[id].cats.includes(l))));
    const noTrip = (opts.trips || []).filter(g => !days.some(d => d.ids.some(id => region.zones[pl.places[id].zone].group === g))); // 골랐지만 못 넣은 근교
    return { opts: { ...opts }, days, missed, unmet, noTrip };
  }

  /** 조건을 받아 일정을 새로 짠다 */
  function plan(region, opts) {
    const o = normalize(region, opts), pl = planner(region, o);
    return toPlan(region, o, pl, pl.solve());
  }
  const HAND = 2; // 손으로 넣고 뺄 때는 권장량을 두 곳 몫까지 넘겨도 된다
  /** 이미 정해진 날짜별 장소로 일정을 되살린다 (저장·공유한 가이드). 못 가게 된 곳은 뺀다 */
  function restore(region, opts, sets) {
    const o = normalize(region, opts), pl = planner(region, { ...o, seed: 0 }, HAND), dropped = [];
    const ok = pl.days.map((_, i) => {
      let ids = (sets[i] || []).filter(id => pl.places[id]);
      while (ids.length && !pl.bestOrder(i, ids)) { const gone = ids.slice().sort((a, b) => pl.value[a] - pl.value[b])[0]; dropped.push(gone); ids = ids.filter(x => x !== gone); }
      return ids;
    });
    return { ...toPlan(region, o, pl, ok), dropped };
  }

  /** 한 곳을 바꾸거나(id) 한 곳을 더 넣을 때(id=null) 그날 갈 수 있는 후보. 고른 취향인데 일정에 아직 없는 것(like)을 맨 앞에 둔다 */
  function options(region, plan, di, id) {
    const pl = planner(region, { ...plan.opts, seed: 0, picks: [] }, HAND);
    const used = new Set(plan.days.flatMap(d => d.ids)), rest = plan.days[di].ids.filter(x => x !== id);
    const now = rest.length ? pl.bestOrder(di, rest) : { score: 0, ride: 0 };
    const lack = (plan.opts.likes || []).filter(l => ![...used].some(x => x !== id && pl.places[x].cats.includes(l)));
    const out = [];
    region.sights.forEach(p => {
      if (used.has(p.id)) return;
      const r = pl.bestOrder(di, rest.concat(p.id));
      if (!r) return;
      const it = r.seq.find(x => x.id === p.id);
      out.push({ id: p.id, score: r.score - (now ? now.score : 0), extra: r.ride - (now ? now.ride : 0), slot: slotName(it.at, pl.days[di].sun), season: seasonOf(p, pl.days[di].date).find(s => s.note), like: lack.find(l => p.cats.includes(l)) });
    });
    out.sort((a, b) => b.score - a.score);
    const first = out.filter(x => x.like).slice(0, 4);
    return first.concat(out.filter(x => !first.includes(x)));
  }
  /** 손으로 고친 뒤 그날의 순서와 시간을 다시 맞춘다 */
  function edit(region, plan, di, ids) {
    const pl = planner(region, { ...plan.opts, seed: 0 }, HAND);
    const sets = plan.days.map((d, i) => i === di ? ids : d.ids);
    if (sets[di].length && !pl.bestOrder(di, sets[di])) return null;
    return toPlan(region, plan.opts, pl, sets);
  }

  const DEFAULTS = { nights: 3, arrive: "none", leave: "none", who: "couple", pace: "slow", visited: false, likes: [], picks: [], foodPicks: [], skip: [], seed: 0 };
  const normalize = (region, o) => ({ ...DEFAULTS, base: Object.keys(region.bases)[0], ...o });

  return {
    WD, addDays, diffDays, weekday, kdate, holiday, holidays, inRange, closedOn, closedAll, hoursOn, clock, sunset, travel, legText, timeText,
    tripDates, buildDays, seasonOf, baseValue, plan, restore, options, edit, normalize, PACE, meters
  };
});
