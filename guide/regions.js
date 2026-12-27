// 지역 목록과 검색에 쓰는 말들. ready 가 없는 지역은 "준비 중"으로 보인다.
// words: 이 말로 검색해도 그 지역이 나온다 / fx: 자료가 없는 지역의 배경 효과
const REGIONS = [
  { id: "osaka", name: "오사카", kanji: "大阪", sub: "교토 · 나라 · 고베까지 함께", ready: true, accent: "#d42f6b", soft: "#ffe6ee", deep: "#8d1c46",
    words: "osaka 大阪 오오사카 칸사이 교토 京都 kyoto 나라 奈良 nara 고베 神戸 kobe 히메지 姫路 himeji 간사이 関西 kansai 난바 우메다" },
  { id: "tokyo", name: "도쿄", kanji: "東京", sub: "반짝이는 야경과 골목 산책", accent: "#d9502c", soft: "#ffebe4", deep: "#8a2c14", fx: "light",
    words: "tokyo 東京 동경 시부야 신주쿠 아사쿠사 디즈니랜드 디즈니씨 하코네 요코하마 가마쿠라 긴자 하네다 나리타" },
  { id: "fukuoka", name: "후쿠오카", kanji: "福岡", sub: "포장마차 불빛과 온천 마을", accent: "#d2492a", soft: "#ffe9e2", deep: "#86290f", fx: "light",
    words: "fukuoka 福岡 하카타 博多 유후인 벳푸 규슈 큐슈 다자이후 텐진" },
  { id: "sapporo", name: "삿포로", kanji: "札幌", sub: "겨울엔 눈, 여름엔 라벤더", accent: "#2f6fb0", soft: "#e6f0fa", deep: "#1d4670", fx: "snow",
    words: "sapporo 札幌 홋카이도 北海道 북해도 오타루 비에이 후라노 하코다테 노보리베츠" },
  { id: "okinawa", name: "오키나와", kanji: "沖縄", sub: "따뜻한 바다와 산호", accent: "#0f8a95", soft: "#def5f4", deep: "#0a5961", fx: "leaf",
    words: "okinawa 沖縄 나하 츄라우미 추라우미 미야코지마 이시가키 아메리칸빌리지" },
  { id: "nagoya", name: "나고야", kanji: "名古屋", sub: "금빛 성과 지브리파크", accent: "#1f7a63", soft: "#e2f3ec", deep: "#114a3b", fx: "light",
    words: "nagoya 名古屋 지브리파크 시라카와고 다카야마 게로 주부 이누야마 레고랜드" }
];

// 하고 싶은 것(취향). id 는 장소 자료의 cats 와 같다. c 는 공유 링크에 쓰는 글자 (바꾸지 않는다)
const LIKES = [
  { id: "food", c: "f", name: "먹방", words: "먹거리 맛집 음식 먹기 시장 식당 간식 야식 술집 이자카야 맥주 라멘 라면 우동 초밥 스시 규카츠 돈카츠 튀김 텐동 덮밥 돈까스 고기 회 꼬치 스테이크 와규 고베규 타코야키 오코노미야키 쿠시카츠" },
  { id: "night", c: "n", name: "야경", words: "밤 전망대 노을 석양 일몰 관람차 네온 조명" },
  { id: "theme", c: "t", name: "테마파크", words: "놀이공원 놀이기구 유니버설 usj 닌텐도월드 해리포터 미니언즈" },
  { id: "onsen", c: "o", name: "온천", words: "스파 료칸 목욕탕 노천탕 대욕장 찜질방 사우나" },
  { id: "shop", c: "s", name: "쇼핑", words: "아울렛 백화점 쇼핑몰 기념품 선물 상점가 돈키호테 드럭스토어" },
  { id: "nature", c: "g", name: "자연", words: "산책 공원 숲 꽃 벚꽃 단풍 매화 정원 식물원 풍경" },
  { id: "history", c: "h", name: "신사 · 역사", words: "신사 절 성 역사 사찰 유적 전통 문화재 세계유산" },
  { id: "cafe", c: "k", name: "카페 · 골목", words: "카페 골목 커피 디저트 빵집 케이크 푸딩 말차 녹차 빈티지" },
  { id: "art", c: "a", name: "전시 · 체험", words: "미술관 박물관 전시 체험 팀랩 기모노 갤러리" },
  { id: "char", c: "p", name: "캐릭터", words: "포켓몬 닌텐도 마리오 피규어 게임 애니메이션 만화 굿즈 피카츄" },
  { id: "animal", c: "w", name: "동물", words: "수족관 사슴 아쿠아리움 고래상어 펭귄 물고기" }
];

// 누구와 가는지. id 는 질문 화면의 "누구와"와 같다
const COMPANY = [
  { id: "couple", with: "연인과", words: "커플 연인 데이트 여자친구 여친 남자친구 남친 신혼 기념일" },
  { id: "solo", with: "혼자", words: "혼자 혼여 나홀로" },
  { id: "friends", with: "친구와", words: "친구들 우정" },
  { id: "kids", with: "아이와", words: "아이들 아기 애기 자녀 가족" },
  { id: "parents", with: "부모님과", words: "부모님 효도 엄마 아빠 가족" }
];

// 첫 화면의 "이런 여행은 어때요?" — 지역마다 잘 맞는 것
const WISHES = [
  { name: "온천", like: "onsen", regions: { osaka: "도심 온천과 아리마 온천 마을", fukuoka: "유후인과 벳푸 온천 마을", sapporo: "눈 내리는 노천탕", nagoya: "산속 온천 마을 게로" } },
  { name: "눈 구경", regions: { sapporo: "눈 축제와 하얀 들판", nagoya: "눈 덮인 시라카와고 마을" } },
  { name: "바다", regions: { okinawa: "에메랄드빛 바다와 산호", fukuoka: "이토시마 바닷가 드라이브" } },
  { name: "테마파크", like: "theme", regions: { osaka: "유니버설 스튜디오 재팬", tokyo: "디즈니랜드와 디즈니시", nagoya: "지브리파크와 레고랜드" } }
];
if (typeof module !== "undefined") module.exports = { REGIONS, LIKES, COMPANY, WISHES };
