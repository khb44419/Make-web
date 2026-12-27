// 오사카 일대(교토 · 나라 · 고베 · 히메지) 여행 자료. 영업시간 · 요금 · 쉬는 날은 checked 날짜에 확인한 내용이다.
//
// 장소 한 곳의 항목
//   k 공유 링크에 쓰는 두 글자 코드 (한 번 정하면 바꾸지 않는다. 바꾸면 전에 보낸 링크가 깨진다)
//   zone 동네(zones) / cats 취향(첫 번째가 대표) / dur 머무는 시간(분) / hours ["여는 시각","닫는 시각","마지막 입장"] (없으면 언제나 열림)
//     hours 를 달마다 다르게: [{ m:[11,12], h:[...] }, { off:true(주말·공휴일), h:[...] }, { h:[...] }] 처음 맞는 것을 쓴다
//   closed 쉬는 날: { w:요일(0=일), nth:[몇째], months:[달], shift:공휴일이면 열고 다음 평일에 쉼, hol:공휴일에는 엶 } / { on:[날짜] } / { from, to }
//     why 그날 쉬는 까닭 / say 장소 소개에 적는 말 (없으면 why 나 날짜로 만든다)
//   partial 일부만 쉬는 날(일정에는 넣고 알려 주기만) — closed 와 같은 모양
//   first / again 처음 가는 사람 · 가 본 사람에게 추천하는 정도(0~10) / who 동행별 더하고 빼기
//   best 가기 좋은 때: [분, 분] 또는 "sunset" "night" / season 계절에 따라 더하고 빼기
//   shoes 안에서 신발을 벗는 곳 / full 하루를 통째로 쓰는 곳 / late 밤늦게도 가는 곳 / meal 거기서 밥을 먹는 곳 / alone 한 곳만 보러 가도 되는 곳 / busy 주말에 붐비는 곳
(function () {
  const APR_SEP = [4, 5, 6, 7, 8, 9], WINTER = [12, 1, 2], NOV_MAR = [11, 12, 1, 2, 3];
  const SAKURA = (add, note = "벚꽃이 피는 때예요") => ({ from: "03-26", to: "04-08", add, note });
  const MOMIJI = (add, note = "단풍이 드는 때예요") => ({ from: "11-12", to: "12-04", add, note });

  const REGION = {
    id: "osaka", name: "오사카", kanji: "大阪", home: "osaka", checked: "2026-12-27",
    line: "먹고 걷고 놀다 보면 밤이 와요",
    center: [34.6687, 135.5013],
    aka: { // 우리나라에서 부르는 다른 이름. 검색에 쓴다
      dotonbori: "글리코상 구리코 도톰보리 도톤부리", shinsaibashi: "신사이바시", kuromon: "흑문시장", yasaka: "사자신사 사자머리", cruise: "유람선 도톤보리크루즈", amemura: "미국촌 구제거리 오렌지스트리트", denden: "피규어 오타쿠 애니메이션", pokedx: "피카츄",
      pokecenter: "피카츄", donki: "동키호테", skyb: "공중정원 전망대", ggo: "우메키타공원", hep: "헵파이브 햅파이브", nintendo: "마리오", konjaku: "기모노체험", tenjinbashi: "텐진바시", nakanoshima: "중앙공회당", castle: "천수각 히데요시",
      shinsekai: "통천각 쓰텐카쿠 빌리켄", harukas: "하루카스300 전망대", shitennoji: "사천왕사", spaworld: "찜질방 스파월드", kaiyukan: "해유관 아쿠아리움 고래상어", tempozan: "관람차", solaniwa: "소라니와 유카타", usj: "유니버설스튜디오 닌텐도월드 해리포터 미니언즈 마리오",
      sumiyoshi: "스미요시대사", expo70: "만박공원 엑스포", cupnoodle: "컵라면박물관 라면박물관", katsuoji: "다루마 승미사", rinku: "프리미엄아울렛", inari: "여우신사 천본도리이 토리이", kiyomizu: "청수사", sannenzaka: "니넨자카 삼년고개 스타벅스 야사카탑",
      gion: "하나미코지 게이샤 마이코", arashiyama: "대나무숲 치쿠린 도게츠교", tenryuji: "천룡사", torokko: "도롯코 로맨틱열차 기차", kinkaku: "킨카쿠지", ginkaku: "긴카쿠지", nijo: "이조성", byodoin: "평등원 녹차", nmuseum: "닌텐도박물관", narapark: "사슴공원 사슴",
      todaiji: "동대사 대불", kasuga: "춘일대사", kitano: "이인관 스타벅스", harbor: "모자이크 하버랜드 관람차", nankin: "중화거리 차이나타운", herb: "허브정원 케이블카", arima: "아리마온천 금탕 은탕 료칸", atoa: "아쿠아리움", himeji: "백로성", "f-mizuno": "부침개",
      "f-kinryu": "금룡라멘 라면", "f-551": "만두 부타만 고기만두", "f-rikuro": "치즈케익", "f-hokkyoku": "북극성", "f-meoto": "단팥죽 팥죽", "f-kiji": "모던야키", "f-hanadako": "타코야키", "f-timeout": "푸드코트", "f-ikayaki": "오징어구이",
      "f-daruma": "꼬치튀김", "f-yaekatsu": "꼬치튀김", "f-sennariya": "믹스주스 과일주스", "f-okutan": "두부", "f-tsujiri": "녹차 빙수", "f-arabica": "응커피 퍼센트커피", "f-inarizushi": "초밥", "f-nakamura": "녹차젤리", "f-nakatanido": "떡 모찌",
      "f-daibutsupudding": "대불푸딩 나라푸딩", "f-shizuka": "가마메시", "f-roshoki": "고기만두 만두", "f-steakland": "스테이크 와규 소고기", "f-tansan": "탄산전병 과자"
    },
    photoNote: { // 다른 곳에서 찍었거나 설명이 필요한 사진. 사진 출처 옆에 나온다
      ...Object.fromEntries("f-wanaka f-mizuno f-meoto f-kiji f-hanadako f-okutan f-nishikifood f-inarizushi f-nakatanido f-daibutsupudding f-shizuka f-roshoki".split(" ").map(id => [id, "같은 음식을 찍은 참고 사진이에요"])),
      nintendo: "도쿄 매장에서 찍은 사진이에요", teamlab: "도쿄 팀랩에서 찍은 사진이에요", solaniwa: "온천이 들어 있는 오사카 베이 타워예요",
      pokedx: "9층에 매장이 있는 다이마루 건물이에요", kitahama: "기타하마에 있는 오사카 거래소 건물이에요", botanical: "낮에 찍은 식물원이에요. 밤에는 빛 작품이 켜져요",
      "f-yaekatsu": "신세카이에서 찍은 쿠시카츠예요", "f-takomuseum": "오사카에서 찍은 타코야키예요", "f-butterbeer": "미국 해리포터 마을에서 찍은 사진이에요",
      "f-nakazakicafe": "다른 카페에서 찍은 참고 사진이에요", "f-sennariya": "다른 가게의 믹스주스예요", "f-steakland": "고베에서 찍은 철판 스테이크예요", "f-nishimura": "기타노자카 지점이에요"
    },
    bases: {
      namba: { name: "난바", desc: "도톤보리까지 걸어가요", airportMin: 50, airportText: "난카이 라피트 약 40분", airportYen: 1520 },
      umeda: { name: "우메다", desc: "교토 · 고베 가기 편해요", airportMin: 70, airportText: "JR 관공쾌속 약 1시간 10분", airportYen: 1180 }
    },
    airport: { name: "간사이국제공항", code: "KIX", pos: [34.432, 135.2304], q: "関西国際空港" },
    from: [
      { code: "TAE", name: "대구", time: "약 1시간 35분" }, { code: "PUS", name: "부산 김해", time: "약 1시간 25분" },
      { code: "ICN", name: "인천", time: "약 1시간 50분" }, { code: "GMP", name: "김포", time: "약 1시간 50분" },
      { code: "CJJ", name: "청주", time: "약 1시간 40분" }, { code: "CJU", name: "제주", time: "약 1시간 40분" }
    ],
    groups: { osaka: "오사카 시내", kyoto: "교토", nara: "나라", kobe: "고베", himeji: "히메지" },
    pairs: [["kyoto", "nara"], ["kobe", "himeji"]], // 하루에 묶어도 되는 근교
    zones: {
      namba: { name: "난바", group: "osaka", pos: [34.6663, 135.5012], ride: ["지하철", 190] },
      umeda: { name: "우메다", group: "osaka", pos: [34.7025, 135.4959], ride: ["지하철", 190] },
      nakazaki: { name: "나카자키초", group: "osaka", pos: [34.7076, 135.5055] },
      tenma: { name: "덴마", group: "osaka", pos: [34.7105, 135.5111] },
      nakanoshima: { name: "나카노시마", group: "osaka", pos: [34.6929, 135.5018], ride: ["지하철", 190] },
      castle: { name: "오사카성", group: "osaka", pos: [34.6873, 135.5262] },
      tennoji: { name: "신세카이 · 덴노지", group: "osaka", pos: [34.6497, 135.5085], ride: ["지하철", 190] },
      bay: { name: "덴포잔", group: "osaka", pos: [34.6545, 135.4289] },
      bentencho: { name: "벤텐초", group: "osaka", pos: [34.669, 135.4615] },
      usj: { name: "유니버설 시티", group: "osaka", pos: [34.6654, 135.4323] },
      sumiyoshi: { name: "스미요시", group: "osaka", pos: [34.6125, 135.4929] },
      nagai: { name: "나가이", group: "osaka", pos: [34.611, 135.522] },
      expo: { name: "만박기념공원", group: "osaka", pos: [34.8095, 135.5325] },
      ikeda: { name: "이케다", group: "osaka", pos: [34.8182, 135.4269] },
      minoh: { name: "미노오", group: "osaka", pos: [34.8657, 135.4912] },
      rinku: { name: "린쿠타운", group: "osaka", pos: [34.407, 135.2945], airport: 10 },
      kyotoeki: { name: "교토역", group: "kyoto", pos: [34.9858, 135.7588] },
      inari: { name: "후시미", group: "kyoto", pos: [34.9671, 135.7727] },
      higashiyama: { name: "기온 · 기요미즈", group: "kyoto", pos: [35.0037, 135.775], ride: ["버스", 230] },
      arashiyama: { name: "아라시야마", group: "kyoto", pos: [35.0129, 135.6778], ride: ["버스", 230] },
      kinkaku: { name: "금각사", group: "kyoto", pos: [35.0394, 135.7292] },
      ginkaku: { name: "은각사", group: "kyoto", pos: [35.027, 135.7982] },
      nijo: { name: "니조성", group: "kyoto", pos: [35.0142, 135.7481] },
      uji: { name: "우지", group: "kyoto", pos: [34.8893, 135.8077] },
      ogura: { name: "우지 오구라", group: "kyoto", pos: [34.89257, 135.7842] },
      nara: { name: "나라", group: "nara", pos: [34.6829, 135.828], ride: ["버스", 250] },
      sannomiya: { name: "고베 산노미야", group: "kobe", pos: [34.6946, 135.1955], ride: ["버스", 260] },
      kobeharbor: { name: "고베항", group: "kobe", pos: [34.6826, 135.1867], ride: ["버스", 260] },
      arima: { name: "아리마", group: "kobe", pos: [34.7975, 135.2477] },
      himeji: { name: "히메지", group: "himeji", pos: [34.8394, 134.6939] }
    },
    // 동네 사이 이동: [동네, 동네, 문 앞에서 문 앞까지 걸리는 분(어림), 이동 수단, 요금(엔, 어림)]
    links: [
      ["namba", "umeda", 20, "지하철", 240], ["namba", "tennoji", 15, "지하철", 240], ["namba", "castle", 25, "지하철", 240],
      ["namba", "nakanoshima", 15, "지하철", 240], ["namba", "bentencho", 25, "지하철", 290], ["namba", "bay", 30, "지하철", 290],
      ["namba", "usj", 35, "전철", 400], ["namba", "sumiyoshi", 20, "난카이 전철", 240], ["namba", "nagai", 25, "지하철", 290],
      ["umeda", "castle", 25, "JR", 190], ["umeda", "nakanoshima", 12, "지하철", 190], ["umeda", "nakazaki", 12, "걸어서", 0],
      ["umeda", "tenma", 15, "지하철", 190], ["nakazaki", "tenma", 10, "지하철", 190], ["umeda", "tennoji", 25, "지하철", 290],
      ["umeda", "bentencho", 20, "JR", 190], ["umeda", "usj", 20, "JR", 200], ["bentencho", "bay", 12, "지하철", 240],
      ["bentencho", "usj", 20, "JR", 190], ["tennoji", "castle", 25, "지하철", 240], ["tennoji", "nagai", 15, "지하철", 240],
      ["tennoji", "sumiyoshi", 25, "노면전차", 240], ["nakanoshima", "castle", 15, "지하철", 190], ["umeda", "ikeda", 35, "한큐 전철", 280],
      ["umeda", "expo", 45, "지하철 · 모노레일", 640], ["umeda", "minoh", 60, "지하철 · 버스", 1240], ["namba", "rinku", 45, "난카이 전철", 820],
      ["umeda", "higashiyama", 55, "한큐 전철", 410], ["umeda", "kyotoeki", 40, "JR 신쾌속", 580], ["umeda", "arashiyama", 60, "한큐 전철", 410],
      ["nakanoshima", "higashiyama", 60, "게이한 전철", 490], ["nakanoshima", "inari", 60, "게이한 전철", 490],
      ["kyotoeki", "inari", 15, "JR", 150], ["kyotoeki", "higashiyama", 25, "버스", 230], ["kyotoeki", "arashiyama", 30, "JR", 240],
      ["kyotoeki", "nijo", 20, "지하철", 260], ["kyotoeki", "kinkaku", 45, "버스", 230], ["kyotoeki", "ginkaku", 45, "버스", 230],
      ["kyotoeki", "uji", 30, "JR", 240], ["kyotoeki", "ogura", 25, "긴테쓰 전철", 360], ["kyotoeki", "nara", 55, "긴테쓰 전철", 760],
      ["inari", "higashiyama", 25, "게이한 전철", 220], ["inari", "uji", 30, "게이한 전철", 320], ["higashiyama", "ginkaku", 25, "버스", 230],
      ["higashiyama", "nijo", 25, "버스", 230], ["higashiyama", "kinkaku", 45, "버스", 230], ["higashiyama", "arashiyama", 40, "한큐 전철", 240],
      ["higashiyama", "uji", 45, "게이한 전철", 360], ["arashiyama", "kinkaku", 35, "버스", 230], ["kinkaku", "nijo", 25, "버스", 230],
      ["kinkaku", "ginkaku", 40, "버스", 230], ["uji", "ogura", 12, "JR", 150], ["uji", "nara", 45, "JR", 510], ["ogura", "nara", 40, "긴테쓰 전철", 680],
      ["namba", "nara", 50, "긴테쓰 전철", 680], ["namba", "sannomiya", 50, "한신 전철", 420], ["umeda", "sannomiya", 35, "한큐 전철", 330],
      ["sannomiya", "kobeharbor", 20, "버스", 260], ["sannomiya", "arima", 40, "버스", 710], ["sannomiya", "himeji", 55, "JR 신쾌속", 990],
      ["umeda", "himeji", 75, "JR 신쾌속", 1520]
    ],

    sights: [
      // ----- 난바 -----
      { id: "dotonbori", k: "do", name: "도톤보리", ja: "道頓堀", q: "道頓堀 グリコサイン", zone: "namba", pos: [34.66893, 135.50105], cats: ["night", "food"], dur: 75, best: "night", late: true, meal: true, first: 10, again: 4,
        head: "네온 불빛 아래, 도톤보리의 밤", desc: "글리코 간판과 네온이 강물에 비치는 오사카의 대표 밤거리예요.", tip: "간판에 불이 켜지는 해 질 무렵부터가 예뻐요." },
      { id: "hozenji", k: "ho", name: "호젠지 요코초", ja: "法善寺横丁", q: "法善寺横丁", zone: "namba", pos: [34.66785, 135.5026], cats: ["history", "night"], dur: 30, best: [960, 1350], late: true, first: 4, again: 5, who: { couple: 2, kids: -2 },
        head: "돌길 골목의 작은 소원", desc: "이끼로 덮인 부처상과 등불 켜진 돌길 골목이에요. 도톤보리 바로 뒤에 있어요.", tip: "물을 끼얹으며 소원을 비는 곳이에요. 하나씩 빌어 보세요." },
      { id: "shinsaibashi", k: "sh", name: "신사이바시스지 상점가", ja: "心斎橋筋商店街", q: "心斎橋筋商店街", zone: "namba", pos: [34.6727, 135.5013], cats: ["shop"], dur: 90, hours: ["11:00", "20:30", "20:00"], best: [780, 1200], indoor: true, first: 6, again: 5,
        head: "비가 와도 좋은 쇼핑 거리", desc: "지붕이 있어서 비가 와도 편한 580m 쇼핑 거리예요. 도톤보리까지 이어져요.", tip: "가게마다 다르지만 저녁 8시쯤부터 문을 닫아요." },
      { id: "kuromon", k: "ku", name: "구로몬 시장", ja: "黒門市場", q: "黒門市場", zone: "namba", pos: [34.6657, 135.5068], cats: ["food"], dur: 70, hours: ["09:00", "18:00", "16:30"], best: [570, 840], meal: true, first: 5, again: 3,
        head: "시장에서 시작하는 하루", desc: "꼬치, 해산물, 과일을 조금씩 맛보는 ‘오사카의 부엌’이에요.", tip: "점심 전후가 가장 활기차요. 쉬는 날은 가게마다 달라요.", src: "https://www.walkerplus.com/spot/ar0727s567033/price.html" },
      { id: "yasaka", k: "ya", name: "난바 야사카 신사", ja: "難波八阪神社", q: "難波八阪神社", zone: "namba", pos: [34.66148, 135.49673], cats: ["history"], dur: 30, hours: ["06:00", "17:00", "16:40"], first: 5, again: 5,
        head: "커다란 사자가 지키는 신사", desc: "입을 크게 벌린 12m 사자 무대가 있는 신사예요. 나쁜 기운을 삼켜 준대요.", tip: "무료예요. 부적과 도장은 오후 4시 50분까지 받아요.", src: "https://www.walkerplus.com/spot/ar0727s30771/" },
      { id: "cruise", k: "cr", name: "톤보리 리버 크루즈", ja: "とんぼりリバークルーズ", q: "とんぼりリバークルーズ", zone: "namba", pos: [34.66914, 135.50271], cats: ["night"], dur: 40, hours: [{ off: true, h: ["11:00", "21:00", "20:30"] }, { h: ["13:00", "21:00", "20:30"] }], closed: [{ on: ["07-13", "07-24", "07-25"] }],
        yen: 2000, best: "night", first: 3.5, again: 3, who: { couple: 2, kids: 1 },
        head: "강 위에서 올려다보는 네온", desc: "도톤보리강을 20분 동안 도는 배예요. 네온 간판을 물 위에서 올려다봐요.", tip: "저녁 배는 일찍 마감될 수 있어요. 낮에 표를 먼저 사 두면 편해요.", src: "https://rurubu.jp/andmore/spot/80028625" },
      { id: "amemura", k: "am", name: "아메리카무라 · 호리에", ja: "アメリカ村", q: "アメリカ村 三角公園", zone: "namba", pos: [34.67208, 135.49796], cats: ["cafe", "shop"], dur: 90, hours: ["11:00", "20:00", "19:00"], best: [720, 1080], first: 3, again: 7, who: { friends: 1, parents: -2 },
        head: "빈티지 골목과 작은 카페", desc: "빈티지 옷 가게와 편집숍, 작은 카페가 모인 동네예요.", tip: "호리에의 오렌지 스트리트까지 이어서 걸으면 좋아요." },
      { id: "denden", k: "de", name: "덴덴타운", ja: "でんでんタウン", q: "でんでんタウン 日本橋", zone: "namba", pos: [34.6594, 135.5059], cats: ["char", "shop"], dur: 80, hours: ["11:00", "20:00", "19:00"], best: [720, 1140], first: 2, again: 5, who: { friends: 2, parents: -4, kids: -1 },
        head: "피규어와 게임의 거리", desc: "피규어, 게임, 카드 가게가 모인 오사카의 전자상가 거리예요.", tip: "중고 피규어 가게는 같은 물건도 값이 달라서 몇 군데 비교해 보세요." },
      { id: "pokedx", k: "po", name: "포켓몬센터 오사카 DX", ja: "ポケモンセンターオーサカDX", q: "ポケモンセンターオーサカDX", zone: "namba", pos: [34.67296, 135.50077], cats: ["char", "shop"], who: { parents: -3, kids: 1 }, dur: 45, hours: ["10:00", "20:00", "19:30"], indoor: true, first: 3.5, again: 3.5,
        head: "포켓몬 만나러 가는 날", desc: "신사이바시 다이마루 9층에 있는 큰 포켓몬 매장이에요.", tip: "옆에 있는 포켓몬 카페는 인터넷으로 미리 예약해야 들어갈 수 있어요.", src: "https://iko-yo.net/facilities/176525" },
      { id: "donki", k: "dn", name: "돈키호테 도톤보리점", ja: "ドン・キホーテ", q: "ドン・キホーテ 道頓堀店", zone: "namba", pos: [34.66929, 135.50273], cats: ["shop"], who: { parents: -2 }, dur: 40, best: [1080, 1430], late: true, indoor: true, first: 3, again: 3,
        head: "밤늦게까지 여는 쇼핑", desc: "24시간 여는 할인점이에요. 과자, 화장품, 기념품을 한 번에 살 수 있어요.", tip: "늦은 밤에도 열어서 하루를 마치고 들르기 좋아요." },
      // ----- 우메다 -----
      { id: "skyb", k: "sk", name: "우메다 스카이빌딩", ja: "空中庭園", q: "梅田スカイビル 空中庭園展望台", zone: "umeda", pos: [34.70529, 135.49053], cats: ["night"], dur: 75, hours: ["09:30", "22:30", "22:00"], yen: 2000, best: "sunset", first: 9.5, again: 5, who: { couple: 2 },
        head: "하늘 정원에서 보는 노을", desc: "지붕이 뚫린 173m 공중정원에서 오사카를 한 바퀴 둘러봐요.", tip: "해 지기 30분 전에 올라가면 노을과 야경을 다 볼 수 있어요.", src: "https://www.walkerplus.com/spot/ar0727s03877/data.html" },
      { id: "ggo", k: "gg", name: "그랑그린 오사카", ja: "うめきた公園", q: "グラングリーン大阪 うめきた公園", zone: "umeda", pos: [34.70367, 135.4924], cats: ["nature", "cafe"], dur: 60, best: [600, 1080], first: 4, again: 7,
        head: "도심 한가운데 새로 생긴 숲", desc: "오사카역 바로 앞에 생긴 큰 공원이에요. 2026년 11월에 ‘우메키타의 숲’이 새로 열렸어요.", tip: "공원은 24시간 열려 있고 무료예요.", src: "https://umekita.com/faq/" },
      { id: "hep", k: "he", name: "HEP FIVE 관람차", ja: "HEP FIVE", q: "HEP FIVE 観覧車", zone: "umeda", pos: [34.704, 135.5005], cats: ["night"], dur: 30, hours: ["11:00", "23:00", "22:45"], yen: 1000, best: "sunset", first: 3, again: 3, who: { couple: 2, kids: 1 },
        head: "빌딩 위 빨간 관람차", desc: "쇼핑몰 지붕 위에 있는 빨간 관람차예요. 한 바퀴에 15분쯤 걸려요.", tip: "예약 없이 바로 탈 수 있어요.", src: "https://enjoy-osaka-kyoto-kobe.com/ja/article/hep-five-ferris-wheel-review/" },
      { id: "nintendo", k: "ni", name: "닌텐도 오사카", ja: "ニンテンドーオオサカ", q: "ニンテンドーオオサカ", zone: "umeda", pos: [34.70191, 135.49645], cats: ["char", "shop"], who: { parents: -3, kids: 2 }, dur: 45, hours: ["10:00", "20:00", "19:30"], indoor: true, first: 4, again: 3.5,
        head: "마리오 굿즈 쇼핑", desc: "오사카역 건물 13층에 있는 닌텐도 공식 매장이에요. 마리오와 젤다 굿즈가 모여 있어요.", tip: "주말에는 들어가는 줄이 생길 수 있어요." },
      { id: "pokecenter", k: "pk", name: "포켓몬센터 오사카 (우메다)", ja: "ポケモンセンターオーサカ", q: "ポケモンセンターオーサカ", zone: "umeda", pos: [34.70191, 135.49645], cats: ["char", "shop"], who: { parents: -3, kids: 2 }, dur: 45, hours: ["10:00", "20:00", "19:30"], indoor: true, first: 4, again: 3,
        closed: [{ from: "2027-02-08", to: "2027-03-31", why: "2월 7일까지만 열고 가게를 옮겨요. 3월쯤 다시 열어요" }],
        head: "포켓몬 친구들 만나는 날", desc: "오사카역 건물에 있는 포켓몬 공식 매장이에요.", tip: "2027년 2월 8일부터 쉬고, 3월쯤 12층에서 다시 열어요.", src: "https://mediadogs.jp/2026/12/26/pokemon-center-osaka-renewal-2027/" },
      { id: "nakazaki", k: "na", name: "나카자키초 카페 골목", ja: "中崎町", q: "中崎町 カフェ", zone: "nakazaki", pos: [34.7076, 135.5055], cats: ["cafe"], dur: 90, hours: ["11:00", "19:00", "17:30"], best: [720, 1050], first: 3, again: 9, who: { couple: 1 },
        head: "옛 골목 카페에서 보내는 오후", desc: "오래된 나무집을 고친 카페와 잡화점이 이어지는 골목이에요.", tip: "쉬는 날이 가게마다 달라요. 가고 싶은 카페는 지도에서 먼저 확인하세요.", src: "https://www.gltjp.com/ko/article/item/21029/" },
      { id: "konjaku", k: "ko", name: "오사카 주거 박물관", ja: "大阪くらしの今昔館", q: "大阪くらしの今昔館", zone: "tenma", pos: [34.71047, 135.51143], cats: ["art", "history"], who: { kids: 1, parents: 1 }, dur: 75, hours: ["10:00", "17:00", "16:30"], yen: 600, indoor: true, first: 3, again: 7,
        closed: [{ from: "2026-09-01", to: "2027-01-05", why: "공사로 쉬고 2027년 1월 6일에 다시 열어요" }, { w: 2, hol: true }, { from: "12-29", to: "01-03" }],
        head: "실내에 지은 에도 시대 마을", desc: "에도 시대 오사카 거리를 실물 크기로 지어 놓은 박물관이에요.", tip: "지하철역 바로 위 건물이라 비 오는 날에도 좋아요.", src: "https://www.city.osaka.lg.jp/hodoshiryo/toshiseibi/0000691623.html" },
      { id: "tenjinbashi", k: "te", name: "덴진바시스지 상점가", ja: "天神橋筋商店街", q: "天神橋筋商店街", zone: "tenma", pos: [34.708, 135.5113], cats: ["food", "shop"], dur: 60, hours: ["10:00", "20:00", "19:00"], best: [660, 1110], meal: true, indoor: true, first: 2, again: 6,
        head: "일본에서 가장 긴 상점가", desc: "2.6km나 이어지는 지붕 있는 상점가예요. 관광객보다 동네 사람이 많아요.", tip: "고로케 같은 간식을 사 먹으며 걷기 좋아요." },
      { id: "nakanoshima", k: "nk", name: "나카노시마 강변 산책", ja: "中之島", q: "大阪市中央公会堂", zone: "nakanoshima", pos: [34.6935, 135.504], cats: ["nature", "night"], dur: 60, best: [930, 1290], first: 3, again: 7, who: { couple: 1 },
        season: [{ from: "05-08", to: "05-31", add: 3, note: "장미원에 장미가 피는 때예요" }, { from: "10-10", to: "11-02", add: 2, note: "가을 장미가 피는 때예요" }, { from: "11-03", to: "01-31", add: 2, note: "강변에 겨울 조명이 켜지는 때예요" }],
        head: "강을 따라 걷는 저녁", desc: "붉은 벽돌 공회당과 장미원이 있는, 두 강 사이의 섬이에요.", tip: "해가 지면 공회당에 조명이 켜져요.", src: "https://www.city.osaka.lg.jp/hodoshiryo/keizaisenryaku/0000678946.html" },
      { id: "nakka", k: "nb", name: "나카노시마 미술관", ja: "大阪中之島美術館", q: "大阪中之島美術館", zone: "nakanoshima", pos: [34.69238, 135.49137], cats: ["art"], dur: 90, hours: ["10:00", "17:00", "16:30"], closed: [{ w: 1, shift: true }, { from: "12-31", to: "01-01" }], yen: 1900, yenNote: "전시마다 달라요", indoor: true, first: 2, again: 5,
        head: "까만 상자 같은 미술관", desc: "검은 네모 건물이 눈에 띄는 현대 미술관이에요.", tip: "전시가 바뀌는 때에는 볼 게 적어요. 전시 일정을 먼저 확인하세요.", src: "https://myart-tools.com/exhibition/nakanoshima-museum/" },
      { id: "kitahama", k: "ki", name: "기타하마 강변 카페", ja: "北浜", q: "北浜 カフェ テラス", zone: "nakanoshima", pos: [34.6916, 135.507], cats: ["cafe"], dur: 60, hours: ["10:00", "19:00", "18:00"], best: [630, 1080], first: 3, again: 7, who: { couple: 1 },
        head: "강가 테라스에서 커피 한 잔", desc: "강을 바라보는 테라스 카페와 오래된 양옥이 모인 동네예요.", tip: "강가 자리는 주말에 금방 차요." },
      // ----- 오사카성 -----
      { id: "castle", k: "ca", name: "오사카성", ja: "大阪城", q: "大阪城天守閣", zone: "castle", pos: [34.68722, 135.52583], acc: 8, cats: ["history", "nature"], who: { parents: 1 }, dur: 110, hours: ["09:00", "18:00", "17:30"], closed: [{ from: "12-28", to: "01-01", why: "연말연시(12월 28일~1월 1일)에는 천수각이 쉬어요" }], yen: 1200, yenNote: "천수각 입장료예요. 공원은 무료예요", best: [540, 960], first: 9, again: 3,
        season: [{ from: "02-05", to: "03-12", add: 3, note: "매화원에 꽃이 피는 때예요 (무료)" }, SAKURA(4), { from: "11-10", to: "12-05", add: 2, note: "은행나무가 노랗게 물드는 때예요" }],
        head: "성 안에서 맞는 맑은 아침", desc: "도요토미 히데요시가 지은 성이에요. 꼭대기 층에서 시내가 내려다보여요.", tip: "공원이 넓어서 역에서 천수각까지 15분쯤 걸어요.", src: "https://www.japan-travel-kit.com/zh-tw/guides/attractions/osaka-castle-tickets" },
      // ----- 신세카이 · 덴노지 -----
      { id: "shinsekai", k: "si", name: "신세카이 · 츠텐카쿠", ja: "通天閣", q: "通天閣", zone: "tennoji", pos: [34.6525, 135.5063], cats: ["food", "night"], dur: 90, hours: ["10:00", "22:00", "21:00"], yen: 1500, yenNote: "전망대 요금이에요. 거리는 무료예요", best: [660, 1230], meal: true, first: 8, again: 3,
        head: "옛날 간판 가득한 신세카이", desc: "커다란 간판과 쿠시카츠 가게가 모인 옛날 분위기 거리예요.", tip: "츠텐카쿠 전망대는 표 한 장으로 바깥 전망대까지 볼 수 있어요.", src: "https://www.veltra.com/jp/japan/osaka/a/194121" },
      { id: "harukas", k: "ha", name: "아베노 하루카스 300", ja: "あべのハルカス", q: "ハルカス300 展望台", zone: "tennoji", pos: [34.6459, 135.5139], cats: ["night"], dur: 70, hours: ["09:00", "22:00", "21:30"], yen: 2200, best: "sunset", indoor: true, first: 6, again: 5, who: { couple: 1, parents: 1 },
        head: "300m 높이에서 보는 야경", desc: "높이 300m, 오사카에서 가장 높은 전망대예요. 실내라 날씨가 궂어도 괜찮아요.", tip: "해 지는 쪽 창가부터 자리를 잡으세요.", src: "https://iko-yo.net/facilities/64412/tickets" },
      { id: "shitennoji", k: "st", name: "시텐노지", ja: "四天王寺", q: "四天王寺", zone: "tennoji", pos: [34.65472, 135.5168], cats: ["history"], who: { parents: 1 }, dur: 60, hours: [{ m: APR_SEP, h: ["08:30", "16:30", "16:10"] }, { h: ["08:30", "16:00", "15:40"] }], yen: 500, first: 3, again: 6,
        head: "오래된 절에서 맞는 아침", desc: "1400년 넘은, 일본에서 가장 오래된 절 가운데 하나예요.", tip: "매달 21일에는 경내에 장이 서요.", src: "https://www.airtrip.jp/travel-column/14375" },
      { id: "spaworld", k: "sp", name: "스파월드", ja: "スパワールド", q: "スパワールド ホテル&リゾート", zone: "tennoji", pos: [34.65, 135.5056], cats: ["onsen"], dur: 170, hours: ["10:00", "24:00", "21:30"], hoursText: "10:00~다음 날 08:45", yen: 2000, yenNote: "평일 2,000엔, 주말과 공휴일 2,700엔", best: [960, 1260], indoor: true, first: 3, again: 5, who: { friends: 2, couple: -1 },
        head: "세계 여러 나라 온천 여행", desc: "유럽풍과 아시아풍 목욕탕이 층별로 나뉜 큰 온천이에요. 수영장도 있어요.", tip: "탕은 남녀 따로이고, 쓰는 층이 달마다 바뀌어요.", src: "https://metronine.osaka/spot/spa-world" },
      // ----- 바닷가 -----
      { id: "kaiyukan", k: "ka", name: "가이유칸 수족관", ja: "海遊館", q: "海遊館", zone: "bay", pos: [34.6545, 135.4289], cats: ["animal"], dur: 150, hours: ["10:00", "20:00", "19:00"], closed: [{ on: ["2027-01-13", "2027-01-14"], why: "시설 점검으로 1월 13일과 14일에 쉬어요" }], yen: 2700, yenNote: "날짜에 따라 2,700~3,500엔", indoor: true, first: 9, again: 4, who: { couple: 2, kids: 3 },
        book: { days: 30, text: "전자표는 보통 30일 전부터 살 수 있어요" },
        head: "고래상어와 눈 맞추는 날", desc: "고래상어가 헤엄치는 큰 수조를 빙 돌며 내려오는 수족관이에요.", tip: "여는 시각은 날마다 조금씩 달라요. 평일은 보통 10시에 열어요.", src: "https://www.kaiyukan.com/press/261223_newyear.pdf" },
      { id: "tempozan", k: "tm", name: "덴포잔 대관람차", ja: "天保山大観覧車", q: "天保山大観覧車", zone: "bay", pos: [34.6562, 135.431], cats: ["night"], dur: 30, hours: [{ off: true, h: ["10:00", "22:00", "21:30"] }, { h: ["10:00", "21:00", "20:30"] }], closed: [{ on: ["2027-01-13", "2027-01-14"], why: "가이유칸과 함께 쉬는 날이에요" }], yen: 1000, best: "sunset", first: 4, again: 2, who: { couple: 2 },
        head: "바다가 보이는 관람차", desc: "가이유칸 바로 옆, 바다가 내려다보이는 112m 관람차예요.", tip: "바닥까지 투명한 칸도 있어요. 바람이 세면 쉬어요.", src: "https://rurubu.jp/andmore/spot/80027916" },
      { id: "solaniwa", k: "so", name: "솔라니와 온천", ja: "空庭温泉", q: "空庭温泉 OSAKA BAY TOWER", zone: "bentencho", pos: [34.67022, 135.45985], cats: ["onsen"], dur: 170, hours: ["11:00", "23:00", "22:00"], closed: [{ on: ["2027-01-13", "2027-02-03", "2027-03-10"], why: "한 달에 한 번 쉬는 날이에요", say: "한 달에 한 번 쉬어요. 날짜는 홈페이지에서 확인하세요" }], yen: 2310, yenNote: "2,310엔부터. 날짜마다 달라요", best: [930, 1230], indoor: true, first: 4, again: 8, who: { couple: 3, friends: 1 },
        head: "유카타 입고 온천에서 쉬는 저녁", desc: "유카타를 골라 입고 정원과 족욕을 함께 즐기는 온천이에요. 탕은 남녀 따로예요.", tip: "둘만 쓰는 노천탕은 따로 예약해야 해요.", src: "https://solaniwa.com/en-us/" },
      { id: "usj", k: "us", name: "유니버설 스튜디오 재팬", ja: "USJ", q: "ユニバーサル・スタジオ・ジャパン", zone: "usj", pos: [34.6654, 135.4323], cats: ["theme", "char"], dur: 570, full: true, meal: true, busy: true, hours: ["09:00", "20:00", "13:00"], hoursText: "날마다 달라요 (보통 09:00~20:00 안팎)", yen: 9400, yenNote: "날짜에 따라 8,400~11,900엔", first: 28, again: 14, who: { friends: 1, kids: 1.4, couple: .7, parents: -2, solo: -3 },
        book: { days: 60, text: "익스프레스 패스는 보통 두 달 전부터 팔고, 붐비는 날은 일찍 매진돼요" },
        head: "마리오와 해리포터를 만나는 하루", desc: "닌텐도 월드와 해리포터 마을이 있는 테마파크예요. 하루를 통째로 쓰는 게 좋아요.", tip: "문 열기 전에 도착해서 닌텐도 월드부터 가세요.", src: "https://japanecho.com/guides/usj-tickets/" },
      // ----- 시내 바깥쪽 -----
      { id: "sumiyoshi", k: "su", name: "스미요시타이샤", ja: "住吉大社", q: "住吉大社", zone: "sumiyoshi", pos: [34.6126, 135.4933], cats: ["history"], dur: 60, hours: [{ m: APR_SEP, h: ["06:00", "17:00", "16:00"] }, { h: ["06:30", "17:00", "16:00"] }], first: 2, again: 6,
        head: "빨간 반달 다리를 건너", desc: "둥글게 휜 빨간 다리로 유명한 오래된 신사예요.", tip: "바깥문은 오후 4시에 닫으니 낮에 가세요.", src: "https://osaka-info.jp/special/universal/tourism/sumiyoshitaisha/" },
      { id: "botanical", k: "bo", name: "팀랩 보태니컬 가든", ja: "長居植物園", q: "チームラボ ボタニカルガーデン 大阪", zone: "nagai", pos: [34.611, 135.522], cats: ["art", "night"], dur: 80, hours: [{ m: [10, 11, 12, 1, 2, 3], h: ["18:00", "21:30", "20:30"] }, { m: [4, 9], h: ["18:30", "21:30", "20:30"] }, { h: ["19:30", "21:30", "20:30"] }], closed: [{ w: 1, nth: [2, 4] }], yen: 1800, best: "night", first: 3, again: 7, who: { couple: 2 },
        season: [{ from: "12-10", to: "02-28", add: -1.5 }],
        head: "빛으로 물든 밤의 식물원", desc: "해가 지면 식물원 전체가 빛으로 물드는 전시예요.", tip: "야외라 겨울에는 따뜻하게 입으세요. 여는 시각은 계절마다 달라요.", src: "https://www.jalan.net/kankou/spt_guide000000226522/" },
      { id: "expo70", k: "ex", name: "태양의 탑 · 만박기념공원", ja: "太陽の塔", q: "太陽の塔", zone: "expo", pos: [34.8095, 135.5325], cats: ["art", "nature"], who: { kids: 2 }, dur: 150, hours: ["09:30", "17:00", "16:00"], closed: [{ w: 3, shift: true }], yen: 1080, yenNote: "공원과 탑 안 묶음표예요. 공원만은 450엔", alone: true, first: 2, again: 6,
        season: [{ from: "02-07", to: "03-08", add: 2, note: "매화가 피는 때예요" }, SAKURA(3), MOMIJI(2)], book: { days: 14, text: "탑 안은 전날까지 예약해야 해요" },
        head: "태양의 탑을 만나러", desc: "1970년 만국박람회 때 세운 70m 탑이 서 있는 넓은 공원이에요.", tip: "모노레일에서도 탑이 보여요.", src: "https://taiyounotou-expo70.jp/guide/hours/" },
      { id: "cupnoodle", k: "cu", name: "컵누들 박물관", ja: "カップヌードルミュージアム", q: "カップヌードルミュージアム 大阪池田", zone: "ikeda", pos: [34.8182, 135.4269], cats: ["art", "food"], dur: 100, hours: ["09:30", "16:30", "15:30"], closed: [{ w: 2, shift: true }, { from: "12-29", to: "01-03" }], yen: 500, yenNote: "입장은 무료, 컵누들 만들기가 500엔", indoor: true, alone: true, first: 3, again: 7, who: { kids: 2, friends: 1, couple: 1 },
        head: "세상에 하나뿐인 컵라면 만들기", desc: "컵에 그림을 그리고 재료를 골라 나만의 컵누들을 만드는 곳이에요.", tip: "컵누들 만들기는 예약 없이 그날 받아요. 일찍 가면 덜 기다려요.", src: "https://www.walkerplus.com/spot/ar0727s06438/data.html" },
      { id: "katsuoji", k: "kt", name: "가츠오지", ja: "勝尾寺", q: "勝尾寺", zone: "minoh", pos: [34.8657, 135.4912], cats: ["history", "nature"], dur: 90, hours: [{ w: [6], h: ["08:00", "18:00", "17:30"] }, { h: ["08:00", "17:00", "16:30"] }], yen: 500, alone: true, first: 3, again: 8, season: [MOMIJI(4), SAKURA(2)],
        head: "다루마가 숨어 있는 산속 절", desc: "크고 작은 다루마 인형이 곳곳에 놓인 산속 절이에요.", tip: "버스가 자주 없으니 돌아오는 시간을 먼저 확인하세요.", src: "https://travel.yam.com/post/2508" },
      { id: "rinku", k: "ri", name: "린쿠 프리미엄 아울렛", ja: "りんくうアウトレット", q: "りんくうプレミアム・アウトレット", zone: "rinku", pos: [34.407, 135.2945], cats: ["shop"], dur: 140, hours: ["10:00", "20:00", "19:00"], closed: [{ w: 4, nth: [3], months: [2], why: "1년에 한 번, 2월 셋째 목요일에 쉬어요" }], meal: true, first: 3, again: 5, who: { parents: 1 },
        head: "비행기 타기 전 마지막 쇼핑", desc: "공항에서 전철로 한 정거장, 바다 옆에 있는 큰 아울렛이에요.", tip: "짐은 보관함에 맡기고 둘러보세요.", src: "https://www.walkerplus.com/spot/ar0727s04601/data.html" },

      // ===== 교토 =====
      { id: "inari", k: "in", name: "후시미 이나리 신사", ja: "伏見稲荷大社", q: "伏見稲荷大社", zone: "inari", pos: [34.9671, 135.7727], cats: ["history", "nature"], dur: 100, best: [480, 700], busy: true, first: 10, again: 3,
        head: "붉은 도리이 속을 걷는 아침", desc: "붉은 도리이 수천 개가 산길을 따라 터널처럼 이어져요.", tip: "24시간 열려 있고 무료예요. 오전 일찍 가면 한적해요." },
      { id: "kiyomizu", k: "ky", name: "기요미즈데라", ja: "清水寺", q: "清水寺", zone: "higashiyama", pos: [34.9949, 135.785], cats: ["history"], who: { parents: 1 }, dur: 75, hours: ["06:00", "18:00", "17:30"], yen: 500, best: [540, 1020], busy: true, first: 10, again: 3, season: [{ from: "03-27", to: "04-05", add: 4, note: "벚꽃이 피고 밤에도 여는 때예요" }, { from: "11-18", to: "11-30", add: 4, note: "단풍이 들고 밤에도 여는 때예요" }],
        head: "교토가 내려다보이는 절", desc: "절벽 위 나무 무대에서 교토 시내가 내려다보여요. 세계유산이에요.", tip: "절까지 오르막길이에요. 편한 신발이 좋아요.", src: "https://kiyomizudera.or.jp/" },
      { id: "sannenzaka", k: "sa", name: "산넨자카 · 야사카의 탑", ja: "産寧坂", q: "産寧坂", zone: "higashiyama", pos: [34.9973, 135.7808], cats: ["cafe", "history"], dur: 70, hours: ["09:30", "18:00", "17:00"], best: [600, 1020], first: 8, again: 5, who: { couple: 1 },
        head: "돌계단 따라 옛 교토 골목", desc: "기념품 가게와 찻집이 이어지는 돌계단 골목이에요. 탑이 보이는 길이 예뻐요.", tip: "가게는 대부분 오후 6시쯤 닫아요." },
      { id: "gion", k: "gi", name: "기온 · 야사카 신사", ja: "祇園", q: "花見小路通", zone: "higashiyama", pos: [35.0032, 135.775], cats: ["night", "history"], dur: 60, best: [960, 1230], first: 7, again: 5, who: { couple: 1 },
        head: "등불 켜진 기온의 저녁", desc: "오래된 찻집 거리와 밤에도 등불이 켜진 신사예요.", tip: "들어가거나 사진 찍는 게 금지된 좁은 골목이 있어요. 안내판을 확인하세요." },
      { id: "nishiki", k: "ns", name: "니시키 시장", ja: "錦市場", q: "錦市場", zone: "higashiyama", pos: [35.00502, 135.76557], cats: ["food"], dur: 60, hours: ["10:00", "18:00", "17:00"], best: [660, 1020], meal: true, indoor: true, first: 6, again: 4,
        head: "교토의 부엌 구경", desc: "두유 도넛, 계란말이, 절임을 맛보는 오래된 시장이에요.", tip: "걸으면서 먹는 건 금지예요. 가게 앞이나 안에서 드세요.", src: "https://www.mapple.net/article/37026/" },
      { id: "arashiyama", k: "ar", name: "아라시야마 대숲", ja: "嵐山", q: "嵐山 竹林の小径", zone: "arashiyama", pos: [35.017, 135.6717], cats: ["nature"], dur: 90, best: [510, 900], busy: true, first: 9, again: 4, season: [SAKURA(3), MOMIJI(4)],
        head: "대숲 바람 소리를 들으며", desc: "하늘을 가린 대나무 숲길과 강을 건너는 긴 도게츠교가 있어요.", tip: "대숲은 오전 일찍이 가장 한적해요." },
      { id: "tenryuji", shoes: true, k: "tn", name: "텐류지 정원", ja: "天龍寺", q: "天龍寺", zone: "arashiyama", pos: [35.0157, 135.6738], cats: ["history", "nature"], dur: 50, hours: ["08:30", "17:00", "16:50"], yen: 500, yenNote: "정원 요금이에요. 건물 안은 300엔을 더 내요", first: 5, again: 6, season: [MOMIJI(2), SAKURA(2)],
        head: "연못 정원에서 쉬어 가기", desc: "산을 배경으로 한 연못 정원이 아름다운 절이에요. 세계유산이에요.", tip: "대숲 바로 옆이라 함께 보기 좋아요.", src: "https://www.walkerplus.com/spot/ar0726s05238/price.html" },
      { id: "torokko", k: "to", name: "사가노 토롯코 열차", ja: "嵯峨野トロッコ列車", q: "トロッコ嵯峨駅", zone: "arashiyama", pos: [35.0186, 135.681], cats: ["nature"], dur: 80, hours: ["09:00", "16:30", "15:30"], closed: [{ from: "12-30", to: "02-29", why: "겨울(12월 30일~2월 말)에는 다니지 않아요" }, { w: 3, hol: true, why: "수요일은 다니지 않는 날이 많아요", say: "봄부터 가을까지는 수요일에 쉬는 날이 많아요" }], yen: 1500, yenNote: "2027년 3월부터 새 열차예요. 좌석 요금 포함", first: 5, again: 7, season: [SAKURA(3), MOMIJI(4)],
        book: { days: 30, text: "표는 타는 날 30일 전 0시부터 인터넷에서 팔아요" },
        head: "강을 따라 달리는 작은 열차", desc: "강 계곡을 따라 25분쯤 달리는 관광 열차예요.", tip: "창이 없는 칸은 바람이 차요. 겉옷을 챙기세요.", src: "https://tinpanblog.com/sagano-torokko-current-train-retire-dec29-2026-new-train-fares-march1-2027/" },
      { id: "kinkaku", k: "kn", name: "금각사", ja: "金閣寺", q: "金閣寺", zone: "kinkaku", pos: [35.0394, 135.7292], cats: ["history"], dur: 50, hours: ["09:00", "17:00", "16:40"], yen: 500, best: [540, 990], busy: true, first: 9, again: 2,
        head: "연못에 비친 금빛 누각", desc: "금박을 입힌 누각이 연못에 비치는 교토의 상징이에요.", tip: "시내에서 버스로 40분쯤 걸려요. 오전이 덜 붐벼요.", src: "https://www.walkerplus.com/spot/ar0726s588001/data.html" },
      { id: "ginkaku", k: "gn", name: "은각사 · 철학의 길", ja: "銀閣寺", q: "銀閣寺", zone: "ginkaku", pos: [35.027, 135.7982], cats: ["nature", "history"], dur: 90, hours: [{ m: WINTER, h: ["09:00", "16:30", "16:00"] }, { h: ["08:30", "17:00", "16:30"] }], yen: 1000, first: 5, again: 7, season: [SAKURA(5, "철학의 길에 벚꽃이 피는 때예요"), MOMIJI(3)],
        head: "물길을 따라 걷는 조용한 산책", desc: "이끼 정원이 고운 절과, 물길을 따라 이어지는 산책길이에요.", tip: "입장료가 2026년 4월부터 1,000엔이에요.", src: "https://ja.kyoto.travel/event/single.php?event_id=3689" },
      { id: "nijo", shoes: true, k: "nj", name: "니조성", ja: "二条城", q: "二条城", zone: "nijo", pos: [35.0142, 135.7481], cats: ["history"], who: { parents: 1 }, dur: 80, hours: [{ m: [7, 8], h: ["08:00", "18:00", "17:00"] }, { h: ["08:45", "17:00", "16:00"] }], closed: [{ from: "12-26", to: "01-03", why: "연말연시에는 궁전 안을 볼 수 없어요", say: "연말연시" }, { w: 2, months: [1, 7, 8, 12], shift: true, why: "이달에는 화요일마다 궁전이 쉬어요", say: "1월, 7월, 8월, 12월의 화요일" }], yen: 1300, yenNote: "궁전 포함. 2027년 6월부터 2,000엔", first: 5, again: 5, season: [SAKURA(2)],
        head: "걸으면 새소리가 나는 궁전", desc: "걸을 때마다 새소리가 나는 마루로 유명한 쇼군의 성이에요.", tip: "궁전 안은 신발을 벗고 봐요. 겨울에는 두꺼운 양말이 좋아요.", src: "https://www.call3755.city.kyoto.lg.jp/faq_p/P200.aspx?FAQID=0100947" },
      { id: "teamlab", k: "ta", name: "팀랩 바이오보텍스 교토", ja: "チームラボ 京都", q: "チームラボ バイオヴォルテックス 京都", zone: "kyotoeki", pos: [34.98363, 135.76492], cats: ["art"], dur: 130, hours: ["09:00", "21:00", "19:30"], yen: 3800, yenNote: "날짜마다 달라요", indoor: true, first: 5, again: 9, who: { couple: 1, kids: 1 }, book: { days: 30, text: "날짜와 시간을 정해서 미리 예매해요. 매진되는 날도 있어요" },
        head: "빛 속으로 들어가는 전시", desc: "빛과 거품 속을 걸어 다니는 큰 전시관이에요. 교토역에서 걸어갈 수 있어요.", tip: "거품이 가득한 방이 있어요. 조금 젖어도 괜찮은 옷이 편해요.", src: "https://techgym.jp/column/teamlab-biovortex-kyoto/" },
      { id: "byodoin", shoes: true, k: "by", name: "우지 뵤도인 · 말차 거리", ja: "平等院", q: "平等院", zone: "uji", pos: [34.8893, 135.8077], cats: ["history", "cafe"], dur: 130, hours: ["08:45", "17:30", "16:45"], yen: 700, alone: true, first: 4, again: 9,
        head: "말차 향 나는 강마을, 우지", desc: "10엔 동전에 새겨진 봉황당과 말차 가게 거리예요.", tip: "봉황당 안은 300엔을 더 내고 현장에서 줄을 서요.", src: "https://rurubu.jp/andmore/spot/80027466" },
      { id: "nmuseum", k: "nm", name: "닌텐도 뮤지엄", ja: "ニンテンドーミュージアム", q: "ニンテンドーミュージアム", zone: "ogura", pos: [34.89257, 135.7842], cats: ["char", "art"], dur: 180, hours: ["10:00", "18:00", "16:00"], closed: [{ w: 2, shift: true }, { from: "12-30", to: "01-03" }], yen: 3300, indoor: true, alone: true, first: 6, again: 9, who: { friends: 2, couple: 1, kids: 2 }, book: { days: 95, lottery: true, text: "석 달 전에 추첨으로 신청해요. 남은 표가 있으면 선착순으로 팔아요" },
        head: "옛날 게임기와 노는 하루", desc: "커다란 컨트롤러를 둘이 함께 움직이며 옛날 게임을 해 보는 박물관이에요.", tip: "택시나 자가용으로는 들어갈 수 없어요. 전철을 타세요.", src: "https://tabi-hikaku.com/article-kyoto-nintendo-museum-nyukanryo.html" },

      // ===== 나라 =====
      { id: "narapark", k: "nr", name: "나라 공원", ja: "奈良公園", q: "奈良公園", zone: "nara", pos: [34.6851, 135.843], cats: ["animal", "nature"], dur: 90, best: [540, 960], first: 9, again: 5, who: { couple: 1, kids: 2 }, season: [SAKURA(2), MOMIJI(2)],
        head: "사슴이 인사하는 공원", desc: "천 마리가 넘는 사슴이 자유롭게 돌아다니는 공원이에요.", tip: "사슴 과자를 들면 사슴이 몰려와요. 종이와 비닐은 가방에 넣어 두세요." },
      { id: "todaiji", k: "td", name: "도다이지 대불전", ja: "東大寺", q: "東大寺 大仏殿", zone: "nara", pos: [34.68899, 135.83987], cats: ["history"], dur: 60, hours: [{ m: NOV_MAR, h: ["08:00", "17:00", "16:30"] }, { h: ["07:30", "17:30", "17:00"] }], yen: 800, first: 8, again: 3,
        head: "커다란 부처님을 만나러", desc: "높이 15m 대불이 앉아 있는 거대한 나무 건물이에요.", tip: "기둥 구멍을 빠져나가면 소원이 이루어진대요.", src: "https://www.tour.ne.jp/j_spot/129037/" },
      { id: "kasuga", k: "ks", name: "가스가타이샤", ja: "春日大社", q: "春日大社", zone: "nara", pos: [34.6815, 135.8484], cats: ["history", "nature"], dur: 60, hours: [{ m: [11, 12, 1, 2], h: ["07:00", "17:00", "16:30"] }, { h: ["06:30", "17:30", "17:00"] }], yen: 700, yenNote: "본전 앞 특별 참배 요금이에요. 바깥은 무료예요", first: 5, again: 5,
        head: "석등이 늘어선 숲길", desc: "이끼 낀 석등이 늘어선 숲길 끝에 있는 붉은 신사예요.", tip: "2월 세쓰분과 8월 14일, 15일 밤에는 모든 등에 불을 켜요." },
      { id: "naramachi", k: "nc", name: "나라마치 골목", ja: "ならまち", q: "ならまち", zone: "nara", pos: [34.6777, 135.831], cats: ["cafe"], dur: 70, hours: ["10:30", "17:30", "16:30"], best: [780, 1020], first: 3, again: 8, who: { couple: 1 },
        head: "격자창 집들 사이로", desc: "나무 격자창 집을 고친 카페와 잡화점이 모인 옛 동네예요.", tip: "쉬는 날이 가게마다 달라요. 가고 싶은 곳은 지도에서 먼저 확인하세요." },

      // ===== 고베 =====
      { id: "kitano", k: "kb", name: "기타노 이진칸 거리", ja: "北野異人館", q: "風見鶏の館", zone: "sannomiya", pos: [34.701, 135.19], cats: ["history", "cafe"], dur: 90, hours: ["09:00", "17:00", "16:30"], partial: [{ w: 2, nth: [3], shift: true, why: "풍향계의 집은 셋째 화요일에 쉬어요. 다른 집은 열어요" }], yen: 500, yenNote: "풍향계의 집 요금이에요", first: 6, again: 6, who: { couple: 1 },
        head: "서양식 저택이 모인 언덕", desc: "백 년 넘은 서양식 집들이 남아 있는 언덕 동네예요.", tip: "언덕길이 가팔라요. 편한 신발이 좋아요.", src: "https://kobe-kazamidori.com/guide/" },
      { id: "harbor", k: "hr", name: "고베항 야경", ja: "神戸ハーバーランド", q: "神戸ハーバーランド umie モザイク", zone: "kobeharbor", pos: [34.67961, 135.18457], cats: ["night", "shop"], dur: 80, best: "sunset", first: 8, again: 7, who: { couple: 3 },
        head: "항구 도시의 불빛", desc: "포트타워와 관람차 불빛이 바다에 비치는 항구예요.", tip: "모자이크 쇼핑몰 바깥 데크에서 보는 야경이 유명해요." },
      { id: "porttower", k: "pr", name: "고베 포트타워", ja: "神戸ポートタワー", q: "神戸ポートタワー", zone: "kobeharbor", pos: [34.6826, 135.1867], cats: ["night"], dur: 45, hours: ["09:00", "23:00", "22:00"], yen: 1200, yenNote: "옥상 데크 포함. 전망층만은 1,000엔", best: "sunset", first: 5, again: 5, who: { couple: 1 },
        head: "빨간 탑 꼭대기에서 보는 바다", desc: "2024년에 새로 단장한 빨간 탑이에요. 옥상에서 바다와 산이 함께 보여요.", tip: "겨울에는 문을 일찍 닫는다는 안내도 있어요. 가기 전에 확인하세요.", src: "https://www.mapple.net/article/15784/" },
      { id: "nankin", k: "nn", name: "난킨마치 차이나타운", ja: "南京町", q: "南京町 神戸", zone: "kobeharbor", pos: [34.6882, 135.188], cats: ["food"], dur: 45, hours: ["10:00", "20:00", "19:00"], best: [660, 1080], meal: true, first: 4, again: 4,
        head: "차이나타운 간식 산책", desc: "돼지고기 찐빵과 군만두를 사 먹으며 걷는 차이나타운이에요.", tip: "가게마다 쉬는 날이 달라요." },
      { id: "herb", k: "hb", name: "누노비키 허브원 로프웨이", ja: "神戸布引ハーブ園", q: "神戸布引ハーブ園 ロープウェイ", zone: "sannomiya", pos: [34.71506, 135.19234], cats: ["nature"], dur: 120, hours: ["10:00", "17:00", "15:45"], closed: [{ from: "2027-01-22", to: "2027-02-19", why: "로프웨이 점검으로 1월 22일~2월 19일에 쉬어요" }], yen: 2500, yenNote: "로프웨이 왕복 포함", first: 3, again: 7, who: { couple: 2 },
        season: [{ from: "05-01", to: "06-20", add: 2, note: "허브와 장미가 피는 때예요" }, { from: "10-01", to: "11-20", add: 2, note: "가을꽃이 피는 때예요" }],
        head: "로프웨이 타고 꽃밭으로", desc: "로프웨이를 타고 올라가 꽃밭과 고베 바다를 내려다보는 곳이에요.", tip: "해마다 1~2월에 3주쯤 쉬어요. 바람이 센 날도 쉬어요.", src: "https://www.kobeherb.com/infomation/hours_fare/" },
      { id: "arima", k: "ai", name: "아리마 온천 마을", ja: "有馬温泉", q: "有馬温泉 金の湯", zone: "arima", pos: [34.79679, 135.24794], cats: ["onsen", "nature"], dur: 200, hours: ["09:00", "21:00", "18:00"], closed: [{ on: ["01-01"] }], partial: [{ w: 2, nth: [2, 4], shift: true, why: "이날은 금탕이 쉬고 은탕이 열어요" }, { w: 2, nth: [1, 3], shift: true, why: "이날은 은탕이 쉬고 금탕이 열어요" }], yen: 650, yenNote: "금탕 평일 요금. 주말과 공휴일은 800엔", best: [600, 990], meal: true, alone: true, first: 4, again: 8, who: { couple: 2, parents: 3 },
        head: "산속 온천 마을로", desc: "붉은 금탕과 맑은 은탕으로 유명한 산속 온천 마을이에요. 탕은 남녀 따로예요.", tip: "골목 안 무료 족욕탕도 들러 보세요.", src: "https://www.city.kobe.lg.jp/a64051/kanko/kisyasiryo/202602/342205980651.html" },
      { id: "atoa", k: "at", name: "아토아 수족관", ja: "átoa", q: "átoa 神戸", zone: "kobeharbor", pos: [34.6832, 135.19362], cats: ["animal", "art"], dur: 90, hours: ["10:00", "19:00", "18:30"], closed: [{ from: "2027-01-12", to: "2027-01-14", why: "시설 점검으로 1월 12~14일에 쉬어요" }], yen: 2600, indoor: true, first: 3, again: 7, who: { couple: 2 },
        head: "예술 작품 같은 수족관", desc: "조명과 안개 속에 물고기가 떠다니는 것처럼 꾸민 작은 수족관이에요.", tip: "행사로 시간이 바뀌는 날이 있어요. 가기 전에 확인하세요.", src: "https://www.walkerplus.com/spot/ar0728s418447/data.html" },
      { id: "himeji", shoes: true, k: "hi", name: "히메지성", ja: "姫路城", q: "姫路城", zone: "himeji", pos: [34.8394, 134.6939], cats: ["history"], dur: 150, hours: ["09:00", "17:00", "16:00"], closed: [{ from: "12-29", to: "12-30" }], yen: 2500, alone: true, first: 4, again: 7,
        season: [SAKURA(4), { from: "2026-07-05", to: "2027-07-31", add: -2, note: "주변 공사로 가림막이 보일 수 있어요" }],
        head: "하얀 학을 닮은 성", desc: "하얀 벽이 학을 닮은, 일본에서 가장 아름다운 성으로 꼽히는 곳이에요.", tip: "성 안은 계단이 가파르고 신발을 벗고 다녀요.", src: "https://rojico.com/ja-JP/blog/himeji-castle-guide/" }
    ],

    foods: [
      { id: "f-wanaka", k: "WA", type: "간식", name: "타코야키 와나카", q: "たこ焼道楽 わなか 千日前本店", zone: "namba", pos: [34.66521, 135.5034], desc: "겉은 바삭하고 속은 촉촉한 오사카 대표 타코야키예요." },
      { id: "f-mizuno", k: "MI", type: "식사", name: "오코노미야키 미즈노", q: "お好み焼 美津の", zone: "namba", pos: [34.66837, 135.50322], desc: "1945년부터 이어 온 오코노미야키 집이에요. 줄이 길어서 문 열 때 가는 게 좋아요." },
      { id: "f-kinryu", k: "KI", type: "식사", name: "킨류 라멘", q: "金龍ラーメン 道頓堀店", zone: "namba", pos: [34.6688, 135.503], late: true, desc: "커다란 용 간판이 있는 돈코츠 라멘집이에요. 밤늦게도 열어요." },
      { id: "f-551", k: "55", type: "간식", name: "551 호라이 본점", q: "551蓬莱 本店", zone: "namba", pos: [34.66647, 135.50126], closed: [{ w: 2, nth: [1, 3] }], desc: "오사카 사람들이 사랑하는 돼지고기 찐빵이에요." },
      { id: "f-rikuro", k: "RI", type: "디저트", name: "리쿠로 아저씨 치즈케이크", q: "りくろーおじさんの店 なんば本店", zone: "namba", pos: [34.66614, 135.50151], desc: "갓 구워 찰랑찰랑 흔들리는 치즈케이크예요." },
      { id: "f-jiyuken", k: "JI", type: "식사", name: "지유켄 카레", q: "自由軒 難波本店", zone: "namba", pos: [34.66632, 135.50239], closed: [{ w: 1, shift: true }], desc: "밥과 카레를 비벼 날달걀을 올린, 1910년에 시작한 집의 명물 카레예요." },
      { id: "f-hokkyoku", k: "HO", type: "식사", name: "홋쿄쿠세이 오므라이스", q: "北極星 心斎橋本店", zone: "namba", pos: [34.66963, 135.49874], closed: [{ from: "12-31", to: "01-01" }], desc: "오므라이스를 처음 만든 집으로 알려져 있어요. 옛 일본집 방에 앉아 먹어요." },
      { id: "f-meoto", k: "ME", type: "디저트", name: "메오토 젠자이", q: "夫婦善哉 法善寺", zone: "namba", pos: [34.66779, 135.5024], couple: true, desc: "단팥죽 한 그릇을 두 그릇에 나눠 줘요. 둘이 먹으면 사이가 좋아진대요." },
      { id: "f-kiji", k: "KJ", type: "식사", name: "오코노미야키 키지", q: "お好み焼 きじ 梅田スカイビル店", zone: "umeda", pos: [34.70464, 135.49072], desc: "스카이빌딩 지하 옛 골목에 있어요. 면을 넣은 모던야키가 유명해요." },
      { id: "f-hanadako", k: "HA", type: "간식", name: "하나다코 네기마요", q: "はなだこ 新梅田食道街", zone: "umeda", pos: [34.7032, 135.49799], desc: "파를 산처럼 올린 타코야키예요. 우메다역 바로 앞이에요." },
      { id: "f-timeout", k: "TI", type: "식사", name: "타임아웃 마켓 오사카", q: "タイムアウトマーケット大阪", zone: "umeda", pos: [34.7045, 135.4932], desc: "맛집 17곳이 모인 푸드홀이에요. 현금은 안 받고 카드만 돼요.", src: "https://www.timeout.jp/time-out-market-osaka/ja" },
      { id: "f-ikayaki", k: "IK", type: "간식", name: "한신백화점 이카야키", q: "阪神梅田本店 いか焼き", zone: "umeda", pos: [34.70116, 135.49861], desc: "백화점 지하에서 파는 쫀득한 오징어 부침이에요." },
      { id: "f-nakazakicafe", k: "NA", type: "카페", name: "나카자키초 옛집 카페", q: "中崎町 カフェ", zone: "nakazaki", pos: [34.7076, 135.5055], desc: "골목을 걷다가 마음에 드는 옛집 카페로 들어가 보세요." },
      { id: "f-kitahamacafe", k: "KT", type: "카페", name: "기타하마 레트로", q: "北浜レトロ", zone: "nakanoshima", pos: [34.69172, 135.50749], desc: "백 년 넘은 벽돌 건물에서 홍차와 케이크를 먹는 영국식 찻집이에요." },
      { id: "f-joterrace", k: "JO", type: "카페", name: "조 테라스 오사카", q: "ジョーテラス・オオサカ", zone: "castle", pos: [34.68868, 135.53259], desc: "오사카성 공원역 앞 카페와 식당 거리예요. 산책 뒤에 쉬기 좋아요." },
      { id: "f-daruma", k: "DA", type: "식사", name: "쿠시카츠 다루마 본점", q: "串かつだるま 新世界総本店", zone: "tennoji", pos: [34.65162, 135.50624], desc: "1929년에 시작한 쿠시카츠 집이에요. 소스는 한 번만 찍어요." },
      { id: "f-yaekatsu", k: "YA", type: "식사", name: "쿠시카츠 야에카츠", q: "八重勝 新世界", zone: "tennoji", pos: [34.64968, 135.506], closed: [{ w: 4 }, { w: 3, nth: [3] }], desc: "참마를 넣은 반죽이라 튀김옷이 폭신해요. 문 열기 전부터 줄을 서요." },
      { id: "f-sennariya", k: "SE", type: "카페", name: "센나리야 커피", q: "千成屋珈琲", zone: "tennoji", pos: [34.6512, 135.5059], desc: "과일 믹스주스로 유명한 옛날 찻집이에요." },
      { id: "f-naniwa", k: "NN", type: "식사", name: "나니와 쿠이신보 요코초", q: "なにわ食いしんぼ横丁", zone: "bay", pos: [34.65597, 135.4303], desc: "가이유칸 옆 건물 안, 옛 골목처럼 꾸민 먹자골목이에요." },
      { id: "f-kinopio", k: "KN", type: "식사", name: "키노피오 카페 (USJ)", q: "キノピオ・カフェ ユニバーサル・スタジオ・ジャパン", zone: "usj", pos: [34.6672, 135.43], desc: "닌텐도 월드 안 식당이에요. 버섯 모양 요리가 나와요." },
      { id: "f-butterbeer", k: "BU", type: "간식", name: "버터비어 (해리포터 마을)", q: "ウィザーディング・ワールド・オブ・ハリー・ポッター ユニバーサル・スタジオ・ジャパン", zone: "usj", pos: [34.664, 135.4318], desc: "해리포터 마을에서 꼭 마셔 보는 달콤한 음료예요. 술은 안 들어 있어요." },
      { id: "f-takomuseum", k: "TA", type: "식사", name: "오사카 타코야키 뮤지엄", q: "大阪たこ焼きミュージアム", zone: "usj", pos: [34.66828, 135.43759], desc: "USJ 바로 앞 건물 4층에 타코야키 맛집들이 모여 있어요." },
      // 교토
      { id: "f-okutan", k: "OK", type: "식사", name: "오쿠탄 두부 전골", q: "奥丹清水", zone: "higashiyama", pos: [34.9977, 135.7816], closed: [{ w: 4 }], desc: "정원을 보며 따뜻한 두부 전골을 먹는 오래된 집이에요.", src: "https://www.hotpepper.jp/strJ000108879/" },
      { id: "f-tsujiri", k: "TS", type: "디저트", name: "사료 쓰지리 말차 파르페", q: "茶寮都路里 祇園本店", zone: "higashiyama", pos: [35.00367, 135.77447], desc: "말차 아이스크림과 젤리를 층층이 쌓은 파르페예요." },
      { id: "f-nishikifood", k: "NI", type: "간식", name: "니시키 시장 간식", q: "錦市場", zone: "higashiyama", pos: [35.005, 135.7648], desc: "메추리알을 넣은 문어 꼬치와 갓 부친 계란말이가 인기예요." },
      { id: "f-arabica", k: "AR", type: "카페", name: "아라비카 커피 아라시야마", q: "% ARABICA 京都嵐山", zone: "arashiyama", pos: [35.0133, 135.6766], desc: "강이 바로 보이는 작은 커피집이에요. 보통 줄이 있어요." },
      { id: "f-inarizushi", k: "IN", type: "식사", name: "네자메야 유부초밥", q: "祢ざめ家", zone: "inari", pos: [34.96784, 135.77087], desc: "신사 앞 오래된 가게의 유부초밥이에요." },
      { id: "f-nakamura", k: "NK", type: "디저트", name: "나카무라 토키치 말차 젤리", q: "中村藤吉本店 宇治本店", zone: "uji", pos: [34.8893, 135.8016], desc: "대나무 통에 담긴 말차 젤리로 유명한 1854년 창업 찻집이에요.", src: "https://www.gltjp.com/ja/directory/item/14588/" },
      // 나라
      { id: "f-nakatanido", k: "NT", type: "간식", name: "나카타니도 쑥떡", q: "中谷堂", zone: "nara", pos: [34.68193, 135.82886], partial: [{ w: 2, why: "화요일에 쉰다는 안내가 있어요" }], desc: "빠른 떡메치기로 유명한 집이에요. 갓 만든 쑥떡이 따끈해요." },
      { id: "f-daibutsupudding", k: "DI", type: "디저트", name: "다이부츠 푸딩", q: "まほろば大仏プリン本舗 東大寺門前夢風ひろば店", zone: "nara", pos: [34.68454, 135.83878], desc: "부처님 그림 뚜껑이 귀여운 유리병 푸딩이에요." },
      { id: "f-shizuka", k: "SH", type: "식사", name: "시즈카 솥밥", q: "志津香 公園店", zone: "nara", pos: [34.68432, 135.83694], closed: [{ w: 2 }], desc: "주문하면 바로 짓는 솥밥 집이에요. 지어 나오는 데 20분쯤 걸려요." },
      // 고베
      { id: "f-roshoki", k: "RO", type: "간식", name: "로쇼키 부타만", q: "老祥記", zone: "kobeharbor", pos: [34.68825, 135.18823], desc: "1915년에 문을 연 돼지고기 찐빵 집이에요. 쉬는 날은 정해져 있지 않아요." },
      { id: "f-steakland", k: "ST", type: "식사", name: "스테이크랜드 고베규", q: "ステーキランド 神戸館", zone: "sannomiya", pos: [34.69291, 135.1919], desc: "점심에 고베규 철판 스테이크를 비교적 싸게 먹을 수 있어요." },
      { id: "f-freundlieb", k: "FR", type: "카페", name: "프로인드리브 카페", q: "フロインドリーブ 本店", zone: "sannomiya", pos: [34.70076, 135.19516], closed: [{ w: 3 }], desc: "옛 교회 건물을 고친 빵집 겸 카페예요. 2층의 높은 천장이 멋져요." },
      { id: "f-nishimura", k: "NS", type: "카페", name: "니시무라 커피", q: "にしむら珈琲店 中山手本店", zone: "sannomiya", pos: [34.6961, 135.1908], desc: "1948년부터 이어 온 고베의 오래된 커피집이에요." },
      { id: "f-tansan", k: "TN", type: "간식", name: "아리마 탄산 센베", q: "三津森 有馬 炭酸煎餅", zone: "arima", pos: [34.79736, 135.24729], desc: "탄산 온천물로 반죽한 얇고 바삭한 과자예요." }
    ],

    // 이 기간에 걸리면 알려 주는 행사 (해마다 날짜가 같은 것만)
    // 준비물 화면의 "알아 두면 좋아요". in 이 있으면 그 근교에 가는 일정에서만 보인다
    tips: [
      { t: "교통카드 한 장이면 충분해요", d: "지하철과 전철, 편의점에서 모두 쓸 수 있어요. 지하철을 하루에 네 번 넘게 타는 날은 1일권(평일 820엔, 주말과 공휴일 620엔)이 더 싸요." },
      { t: "면세는 나중에 돌려받아요", d: "2026년 11월부터 가게에서는 세금까지 내고, 공항에서 짐을 부치기 전에 세관 확인을 받으면 돌려줘요. 산 물건과 여권을 함께 챙겨 두세요.", src: "https://www.mlit.go.jp/kankocho/tax-free/index.html" },
      { t: "숙박세는 따로 내요", d: "오사카는 한 사람 1박 요금에 따라 200엔, 400엔, 500엔을 숙소에서 받아요. 5,000엔이 안 되는 방은 내지 않아요." },
      { t: "일본을 떠날 때 3,000엔이 붙어요", d: "2026년 7월부터 오른 출국세예요. 보통 항공권 값에 들어 있어서 따로 낼 일은 없어요." },
      { t: "공항은 두 시간 전에", d: "난바에서는 난카이 전철, 우메다에서는 JR을 타요. 급행열차 라피트는 자리가 정해져 있어서 표를 미리 사 두면 편해요." },
      { t: "식당은 조금 이르게", d: "유명한 집은 낮 12시와 저녁 7시가 가장 붐벼요. 30분만 일찍 가도 덜 기다려요." },
      { t: "교토 버스는 붐벼요", d: "큰 짐은 숙소나 역 보관함에 맡기고, 가까운 곳은 전철과 걷기를 섞는 편이 빨라요.", in: "kyoto" },
      { t: "나라 사슴에게는 전용 과자만", d: "공원에서 파는 사슴 과자만 줄 수 있어요. 종이나 비닐을 보면 물어 가니 가방을 닫아 두세요.", in: "nara" }
    ],
    events: [
      { from: "02-03", to: "02-03", text: "세쓰분: 신사와 절에서 콩을 뿌리며 봄을 맞는 날이에요" },
      { from: "02-25", to: "02-25", text: "교토 기타노텐만구 매화 축제" },
      { from: "03-01", to: "03-14", text: "나라 도다이지에서 밤마다 큰 횃불을 흔드는 행사가 열려요" },
      { from: "07-01", to: "07-31", text: "교토 기온마쓰리 (큰 가마 행렬은 17일과 24일)" },
      { from: "07-24", to: "07-25", text: "오사카 덴진마쓰리: 강에 배 행렬이 지나고 불꽃놀이를 해요" },
      { from: "08-14", to: "08-15", text: "나라 가스가타이샤의 모든 등에 불을 켜는 밤" },
      { from: "08-16", to: "08-16", text: "교토 산에 큰 글자 모양 불을 피우는 밤" },
      { from: "11-03", to: "12-31", text: "오사카 미도스지 거리 겨울 조명" }
    ],
    // 달마다 평균 최고·최저 기온
    weather: [[10, 3], [11, 3], [14, 6], [20, 11], [25, 16], [28, 20], [32, 25], [34, 26], [30, 22], [24, 16], [18, 10], [12, 5]],
    // 배경에 겹치는 계절 효과
    fx: [
      { from: "01-01", to: "01-31", fx: "light", label: "겨울밤 조명이 반짝이는 때" }, { from: "02-01", to: "03-19", fx: "ume", label: "매화가 피는 때" },
      { from: "03-20", to: "04-12", fx: "sakura", label: "벚꽃이 피는 때" }, { from: "04-13", to: "06-05", fx: "leaf", label: "초록이 짙어지는 때" },
      { from: "06-06", to: "07-15", fx: "rain", label: "비가 잦은 장마철" }, { from: "07-16", to: "09-10", fx: "fire", label: "불꽃놀이가 열리는 여름" },
      { from: "09-11", to: "10-31", fx: "leaf", label: "바람이 선선해지는 가을" }, { from: "11-01", to: "12-08", fx: "maple", label: "단풍이 드는 때" },
      { from: "12-09", to: "12-31", fx: "light", label: "연말 조명이 켜지는 때" }
    ],
    // 예산 어림값. 항공권은 비교 사이트의 왕복 평균(인천 출발), 달별 값이 있는 달만 따로 적었다
    costs: {
      flight: { avg: 300000, by: { 1: 350000, 2: 400000, 6: 260000 } },
      hotel: { avg: 145000 }, food: 55000, rate: 8.27, rateDate: "2026-12-24",
      flightSrc: "https://www.hotelscombined.co.kr/flight-routes/Incheon-Intl-ICN/Osaka-OSA.ksp",
      rateSrc: "https://statnorth.kr/exchange-rates"
    }
  };

  if (typeof module !== "undefined" && module.exports) module.exports = REGION;
  else (window.GUIDE_DATA = window.GUIDE_DATA || {}).osaka = REGION;
})();
