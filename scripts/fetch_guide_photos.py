"""여행 가이드(guide/)에 쓸 사진과 위치를 받아 온다 (GitHub Actions 에서 실행).

첫 화면 사이트의 사진(images/, photos.js)과는 완전히 별개다.

guide/photos-src.json
- "candidates": {키: {"wiki": [일본어 위키백과 제목], "q": [위키미디어 공용 검색어], "geo": 지도 검색어}}
    → 후보 사진을 모아 guide/preview/ 에 한눈에 보는 표로 저장한다. 사람이 보고 고른다.
- "final": {키: "위키미디어 공용 파일 이름"}
    → 고른 사진을 guide/images/ 에 저장하고 guide/photos.js 에 찍은 사람과 이용 조건을 적는다.
"""
import html, io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw

UA = {"User-Agent": "TripGuidePhotoPicker/1.0 (personal trip planner; python-urllib)"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GUIDE = os.path.join(ROOT, "guide")
COMMONS = "https://commons.wikimedia.org/w/api.php?format=json&action=query"
JAWIKI = "https://ja.wikipedia.org/w/api.php?format=json&action=query"
INFO = "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl"


def get(url, binary=False, tries=5):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                data = r.read()
            return data if binary else json.loads(data)
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and i < tries - 1:
                time.sleep(3 * (i + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if i == tries - 1:
                raise
            time.sleep(2 * (i + 1))


def quote(s):
    return urllib.parse.quote(s, safe="")


def to_info(page):
    ii = (page.get("imageinfo") or [{}])[0]
    if ii.get("mime") not in ("image/jpeg", "image/webp") or ii.get("width", 0) < 700:
        return None
    meta = ii.get("extmetadata", {})
    text = lambda k: html.unescape(re.sub(r"<[^>]+>", "", meta.get(k, {}).get("value", ""))).strip()
    return {"file": page["title"].split(":", 1)[1], "thumb": ii.get("thumburl", ii["url"]), "url": ii["url"],
            "w": ii["width"], "h": ii["height"], "page": ii.get("descriptionurl", ""),
            "by": re.sub(r"\s+", " ", text("Artist"))[:80], "lic": text("LicenseShortName")}


def search(query, limit=6):
    pages = get(f"{COMMONS}&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch={quote('filetype:bitmap ' + query)}{INFO}&iiurlwidth=330")
    pages = sorted(pages.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0))
    out = [i for i in map(to_info, pages) if i and i["w"] >= i["h"]]
    return out[:limit]


def by_file(names, width):
    pages = get(f"{COMMONS}&titles={quote('|'.join('File:' + n for n in names))}{INFO}&iiurlwidth={width}")
    return {i["file"]: i for i in map(to_info, pages.get("query", {}).get("pages", {}).values()) if i}


def wiki(title):
    """일본어 위키백과 문서의 대표 사진 이름과 좌표."""
    pages = get(f"{JAWIKI}&redirects=1&prop=pageimages|coordinates&piprop=name&titles={quote(title)}").get("query", {}).get("pages", {})
    page = next(iter(pages.values()), {})
    c = (page.get("coordinates") or [None])[0]
    return page.get("pageimage"), ([round(c["lat"], 5), round(c["lon"], 5)] if c else None)


def geocode(q):
    """OpenStreetMap 에서 가게 위치 찾기 (1초에 한 번만)."""
    time.sleep(1.2)
    rows = get(f"https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&countrycodes=jp&q={quote(q)}")
    return [[round(float(r["lat"]), 5), round(float(r["lon"]), 5), r.get("type", ""), r.get("display_name", "")[:90]] for r in rows]


def candidates(item):
    key, c = item
    found, geo = [], None
    for t in c.get("wiki", []):
        try:
            name, pos = wiki(t)
            geo = geo or pos
            if name:
                found += [i for i in by_file([name.replace("_", " ")], 330).values()]
        except Exception as e:
            print(f"  - {key} wiki:{t}: {e}")
    for q in c.get("q", []):
        try:
            found += search(q)
        except Exception as e:
            print(f"  - {key} q:{q}: {e}")
    seen, out = set(), []
    for i in found:
        if i["file"] in seen or re.search(r"logo|map|icon|diagram", i["file"], re.I):
            continue
        seen.add(i["file"])
        out.append(i)
    return key, out[:8], geo


def make_preview(cands):
    out_dir = os.path.join(GUIDE, "preview")
    os.makedirs(out_dir, exist_ok=True)
    for f in os.listdir(out_dir):
        os.remove(os.path.join(out_dir, f))
    with ThreadPoolExecutor(4) as ex:
        rows = list(ex.map(candidates, cands.items()))
    index, geo = {}, {}
    W, H, COLS, PER = 236, 158, 8, 7
    def thumb(info):
        try:
            im = Image.open(io.BytesIO(get(info["thumb"], binary=True))).convert("RGB")
        except Exception as e:
            print(f"  - {info['file']}: {e}")
            return None
        s = max(W / im.width, H / im.height)
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        x, y = (im.width - W) // 2, (im.height - H) // 2
        return im.crop((x, y, x + W, y + H))
    for n in range(0, len(rows), PER):
        part = rows[n:n + PER]
        sheet = Image.new("RGB", (W * COLS, (H + 20) * len(part)), "white")
        draw = ImageDraw.Draw(sheet)
        for r, (key, infos, pos) in enumerate(part):
            index[key] = [{k: i[k] for k in ("file", "w", "h", "lic")} for i in infos]
            geo[key] = {"wiki": pos}
            draw.text((6, r * (H + 20) + 4), f"{key}  (0-{len(infos) - 1})", fill="black")
            with ThreadPoolExecutor(4) as ex:
                for c, im in enumerate(ex.map(thumb, infos)):
                    if im:
                        sheet.paste(im, (c * W, r * (H + 20) + 20))
        sheet.save(os.path.join(out_dir, f"sheet-{n // PER:02d}.webp"), "WEBP", quality=62)
    for key, c in cands.items():
        if c.get("geo"):
            try:
                geo[key]["osm"] = geocode(c["geo"])
            except Exception as e:
                print(f"  - {key} geo: {e}")
    dump = lambda name, data: json.dump(data, open(os.path.join(out_dir, name), "w", encoding="utf8"), ensure_ascii=False, indent=0)
    dump("index.json", index)
    dump("geo.json", geo)
    print(f"후보: {len(index)}곳, 사진 없는 곳: {[k for k, v in index.items() if not v]}")


def save_final(final):
    img_dir = os.path.join(GUIDE, "images")
    os.makedirs(os.path.join(img_dir, "s"), exist_ok=True)
    names, infos = list(dict.fromkeys(final.values())), {}
    for n in range(0, len(names), 40):
        infos.update(by_file(names[n:n + 40], 1280))
    meta, missing = {}, []
    def one(item):
        key, name = item
        i = infos.get(name)
        if not i:
            return key, None
        big = os.path.join(img_dir, key + ".webp")
        old = PREV.get(key)
        if not (old and old.get("file") == name and os.path.exists(big)):  # 이미 받은 사진은 다시 받지 않는다
            im = None
            for url in dict.fromkeys([i["thumb"], i["url"]]):
                try:
                    im = Image.open(io.BytesIO(get(url, binary=True))).convert("RGB")
                    break
                except Exception as e:
                    print(f"  - {key}: {e}")
            if im is None:
                return key, None
            for size, path in ((1000, big), (480, os.path.join(img_dir, "s", key + ".webp"))):
                t = im.copy()
                t.thumbnail((size, size), Image.LANCZOS)
                t.save(path, "WEBP", quality=74, method=6)
        return key, {k: i[k] for k in ("file", "page", "by", "lic")}
    with ThreadPoolExecutor(4) as ex:
        for key, m in ex.map(one, final.items()):
            if m:
                meta[key] = m
            else:
                missing.append(key)
    for d in (img_dir, os.path.join(img_dir, "s")):
        for f in os.listdir(d):
            if f.endswith(".webp") and f[:-5] not in meta:
                os.remove(os.path.join(d, f))
    with open(os.path.join(GUIDE, "photos.js"), "w", encoding="utf8") as f:
        f.write("// scripts/fetch_guide_photos.py 가 자동으로 만든 파일 (직접 고치지 마세요)\n")
        f.write("var GUIDE_PHOTOS = " + json.dumps(meta, ensure_ascii=False, indent=0) + ";\n")
        f.write("if (typeof module !== 'undefined') module.exports = GUIDE_PHOTOS;\n")
    print(f"완료: {len(meta)}/{len(final)}, 못 받은 사진: {missing}")


def previous():
    try:
        text = open(os.path.join(GUIDE, "photos.js"), encoding="utf8").read()
        return json.loads(text[text.index("{"):text.rindex("};") + 1])
    except (OSError, ValueError):
        return {}


PREV = previous()

if __name__ == "__main__":
    src = json.load(open(os.path.join(GUIDE, "photos-src.json"), encoding="utf8"))
    if src.get("candidates"):
        make_preview(src["candidates"])
    if src.get("final"):
        save_final(src["final"])
    sys.exit(0)
