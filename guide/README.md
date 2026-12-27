# 여행 가이드 (guide/)

지역을 검색하고 조건을 고르면 여행 가이드를 자동으로 만들어 주는 페이지. 서버 없이 파일만으로 움직인다.
첫 화면 사이트(저장소 맨 위의 index.html, app.js, data.js …)와는 따로다. 서로 건드리지 않는다.

주소: https://khb44419.github.io/Make-web/guide/

| 파일 | 하는 일 |
| --- | --- |
| `app.js` | 화면과 누르기. 완성된 일정은 주소 `#/g/<코드>` 안에 모두 들어 있다 (`encode`, `decode`) |
| `engine.js` | 일정 계산만. 화면을 모른다. 쉬는 날, 여는 시간, 해 지는 시각, 이동 시간을 따져 날짜별로 나눈다 |
| `data/osaka.js` | 지역 자료. 항목 설명은 파일 맨 위 주석에 있다 |
| `regions.js` | 지역 목록과 검색에 쓰는 말, 하고 싶은 것(취향), 첫 화면의 "이런 여행은 어때요?" |
| `scenes.js`, `fx.js` | 지역별 움직이는 배경, 계절 효과(꽃잎, 눈, 단풍 …) |
| `photos.js`, `images/` | 자동으로 받은 사진 (직접 고치지 않는다) |

## 새 지역 넣기

1. `data/지역.js` 를 `data/osaka.js` 와 같은 모양으로 만든다. 여는 시간과 쉬는 날은 공식 홈페이지에서 확인하고 `src` 에 적는다.
2. `photos-src.json` 에 `candidates`(후보 모으기)와 `osm`(가게 위치)을 적어 올리면 GitHub Actions 가 후보 사진을 `preview/` 에 모아 준다.
   후보는 `file`(정확한 파일 이름), `cat`(위키미디어 공용 분류), `wiki`(일본어 위키백과 글), `q`(검색어)로 찾는다. 가게와 음식은 `cat` 이 가장 잘 맞는다.
   눈으로 보고 고른 파일 이름을 `final` 에 더한 뒤 `candidates`, `osm`, `preview/` 는 지운다. `final` 에서 빠진 사진은 지워지니 다른 지역 것도 남겨 둔다.
   다른 매장이나 다른 곳에서 찍은 사진을 쓰면 자료 파일의 `photoNote` 에 적는다. 사진 출처 옆에 함께 나온다.
3. `scenes.js` 의 그 지역 배경을 여러 장으로 나눠 움직이게 하고, `regions.js` 에서 `ready: true` 로 바꾸고, `index.html` 에 자료 파일을 더한다.
4. 검사: `for i in 1 2 3; do node scripts/check_guide.js 60 $i & done; wait`

## 고칠 때 지킬 것

- 화면을 고치면 `index.html` 의 `APP_VERSION` 과 `?v=`, `version.txt` 의 숫자를 함께 올린다. 휴대폰에 남은 옛 화면이 저절로 새로 고쳐진다.
- 두 글자 코드 `k`, 취향 글자 `c`, `groups` 와 `bases` 의 순서는 이미 보낸 링크에 들어 있으니 바꾸지 않는다. 새것은 뒤에 더한다.
- 이동 시간은 어림값이고, 위치는 오픈스트리트맵에서 확인했다. 요금과 쉬는 날을 확인한 날짜는 `checked` 에 적는다.
