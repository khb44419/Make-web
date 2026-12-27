"""여행 가이드(guide/)에 쓸 사진과 위치를 받아 온다 (GitHub Actions 에서 실행).

첫 화면 사이트의 사진(images/, photos.js)과는 완전히 별개다.

guide/photos-src.json
- "candidates": {키: {"file": [공용 파일 이름], "cat": [공용 분류 이름], "wiki": [일본어 위키백과 제목], "q": [공용 검색어]}}
    → 후보 사진을 모아 guide/preview/ 에 한눈에 보는 표로 저장한다. 사람이 보고 고른다.
- "osm": [{"names": "이름|이름", "box": [남, 서, 북, 동]}]
    → 오픈스트리트맵에서 가게 위치를 찾아 guide/preview/osm.json 에 적는다.
- "final": {키: "위키미디어 공용 파일 이름"}
    → 고른 사진을 guide/images/ 에 저장하고 guide/photos.js 에 찍은 사람과 이용 조건을 적는다.

위키미디어는 한꺼번에 많이 물으면 막으므로 한 번에 하나씩, 쉬어 가며 받는다.
찾기(api.php)는 1분에 열 번쯤까지만 받아 주고, 원본 사진은 거의 막으니 미리 줄여 둔 크기(1280, 960, 500)로 받는다.
"""
import html, io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageDraw

UA = {"User-Agent": "TripGuidePhotoPicker/1.0 (personal trip planner; python-urllib)"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GUIDE = os.path.join(ROOT, "guide")
PREVIEW = os.path.join(GUIDE, "preview")
COMMONS = "https://commons.wikimedia.org/w/api.php?format=json&action=query"
JAWIKI = "https://ja.wikipedia.org/w/api.php?format=json&action=query"
INFO = "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName|LicenseUrl"
START, BUDGET = time.time(), 21 * 60  # 이 시간이 지나면 모은 데까지만 저장한다
LOG, last = [], {}


class Busy(Exception):
    pass


def log(text):
    line = f"{time.time() - START:6.0f}s {text}"
    LOG.append(line)
    print(line, flush=True)


def late():
    return time.time() - START > BUDGET


def get(url, binary=False, data=None, gap=6.0, tries=7):
    """한 번에 하나씩 받는다. 서버가 쉬라고 하면(429) 쉬었다가 다시 묻는다. gap 은 같은 종류의 요청 사이에 쉬는 시간."""
    for i in range(tries):
        time.sleep(max(0, last.get(binary, 0) + gap - time.time()))
        last[binary] = time.time()
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=100 if data else 40) as r:
                body = r.read()
            if binary:
                return body
            out = json.loads(body)
            if "error" in out:  # 바쁠 때는 200 으로 답하면서 내용에만 오류를 적어 보낸다
                raise Busy(out["error"].get("code", "?"))
            return out
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or i == tries - 1 or late():
                raise
            after = e.headers.get("Retry-After", "")
            wait = min(70, int(after) if after.isdigit() else 6 * (i + 1))
            log(f"    {e.code}: {wait}초 쉬기 ({url[8:60]})")
            time.sleep(wait)
        except Busy as e:
            if i == tries - 1 or late():
                raise
            log(f"    {e}: {6 * (i + 1)}초 쉬기")
            time.sleep(6 * (i + 1))
        except (urllib.error.URLError, TimeoutError):
            if i == tries - 1 or late():
                raise
            time.sleep(3 * (i + 1))


def quote(s):
    return urllib.parse.quote(s, safe="")


def to_info(page, least=700):
    ii = (page.get("imageinfo") or [{}])[0]
    if ii.get("mime") not in ("image/jpeg", "image/webp") or ii.get("width", 0) < least:
        return None
    meta = ii.get("extmetadata", {})
    text = lambda k: html.unescape(re.sub(r"<[^>]+>", "", meta.get(k, {}).get("value", ""))).strip()
    return {"file": page["title"].split(":", 1)[1], "thumb": ii.get("thumburl", ii["url"]), "url": ii["url"],
            "w": ii["width"], "h": ii["height"], "page": ii.get("descriptionurl", ""),
            "by": re.sub(r"\s+", " ", text("Artist"))[:80], "lic": text("LicenseShortName")}


def usable(pages, limit):
    out = [i for i in map(to_info, pages) if i and i["w"] >= i["h"] * 1.05 and not re.search(r"logo|map|icon|diagram|route", i["file"], re.I)]
    return out[:limit]


def search(query, limit=7):
    pages = get(f"{COMMONS}&generator=search&gsrnamespace=6&gsrlimit=24&gsrsearch={quote('filetype:bitmap ' + query)}{INFO}&iiurlwidth=330")
    return usable(sorted(pages.get("query", {}).get("pages", {}).values(), key=lambda p: p.get("index", 0)), limit)


def article(title, limit=7):
    """일본어 위키백과 글에 실린 사진 (위키미디어 공용에 있는 것만)."""
    pages = get(f"{JAWIKI}&redirects=1&generator=images&gimlimit=40&titles={quote(title)}{INFO}&iiurlwidth=330")
    return usable([p for p in pages.get("query", {}).get("pages", {}).values() if p.get("imagerepository") == "shared"], limit)


def category(name, limit=9):
    """위키미디어 공용 분류에 들어 있는 사진."""
    pages = get(f"{COMMONS}&generator=categorymembers&gcmtype=file&gcmlimit=40&gcmtitle={quote('Category:' + name)}{INFO}&iiurlwidth=330")
    return usable(pages.get("query", {}).get("pages", {}).values(), limit)


def by_file(names, width):
    """이름을 아는 사진들. 40개씩 한꺼번에 묻는다. 세로 사진과 작은 사진도 받는다"""
    out = {}
    for n in range(0, len(names), 40):
        pages = get(f"{COMMONS}&titles={quote('|'.join('File:' + x for x in names[n:n + 40]))}{INFO}&iiurlwidth={width}")
        out.update({i["file"]: i for i in (to_info(p, 500) for p in pages.get("query", {}).get("pages", {}).values()) if i})
    return out


def sizes(i, crop=None):
    """받을 주소를 좋은 것부터. 원본은 막히기 쉬워 맨 나중에 (잘라 쓸 작은 사진만 원본부터)"""
    m = re.match(r"(https://upload\.wikimedia\.org/wikipedia/commons)/(\w/\w\w)/([^/?]+)$", i["url"])
    thumb = lambda w: f"{m[1]}/thumb/{m[2]}/{m[3]}/{w}px-{m[3]}"
    if crop and i["w"] <= 2000:
        return [i["url"]] + [u for u in sizes(i) if u != i["url"]]
    if "/thumb/" in i["thumb"]:
        return [i["thumb"], thumb(960)] if m else [i["thumb"]]
    if not m:
        return [i["url"]]
    return [thumb(960), i["url"]] if i["w"] > 960 else [i["url"], thumb(500)] if i["w"] > 500 else [i["url"]]


def candidates(key, c, known={}):
    found = []
    if c.get("file"):
        found.append([known[n] for n in c["file"] if n in known])
        gone = [n for n in c["file"] if n not in known]
        if gone:
            log(f"  - {key} 없는 이름: {gone}")
    for fn, words in ((category, c.get("cat", [])), (article, c.get("wiki", [])), (search, c.get("q", []))):
        for w in words:
            if late():
                break
            try:
                found.append(fn(w))
            except Exception as e:
                log(f"  - {key} {w}: {e}")
    seen, out = set(), []
    for n in range(7):  # 검색어마다 번갈아 하나씩
        for one in found:
            if n < len(one) and one[n]["file"] not in seen:
                seen.add(one[n]["file"])
                out.append(one[n])
    return out[:10]


W, H, COLS, ROWS = 236, 158, 8, 6


def make_preview(cands):
    cells, index, sheets = [], {}, 0
    def flush():
        nonlocal cells, sheets
        sheet = Image.new("RGB", (W * COLS, (H + 18) * ((len(cells) + COLS - 1) // COLS)), "white")
        draw = ImageDraw.Draw(sheet)
        for i, (label, im) in enumerate(cells):
            x, y = i % COLS * W, i // COLS * (H + 18)
            draw.text((x + 4, y + 3), label, fill="black")
            sheet.paste(im, (x, y + 18))
        sheet.save(os.path.join(PREVIEW, f"sheet-{sheets:02d}.webp"), "WEBP", quality=66)
        cells, sheets = [], sheets + 1
    known = by_file(list(dict.fromkeys(n for c in cands.values() for n in c.get("file", []))), 330)
    for key, c in cands.items():
        if late():
            log(f"시간이 다 돼서 {key} 부터는 못 모았다")
            break
        infos = candidates(key, c, known)
        index[key] = [{k: i[k] for k in ("file", "w", "h", "lic")} for i in infos]
        for n, info in enumerate(infos):
            try:
                im = Image.open(io.BytesIO(get(info["thumb"], binary=True, gap=0.35))).convert("RGB")
            except Exception as e:
                log(f"  - {key}:{n}: {e}")
                continue
            s = max(W / im.width, H / im.height)
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
            x, y = (im.width - W) // 2, (im.height - H) // 2
            views = [(f"{key}:{n}", im.crop((x, y, x + W, y + H)))]
            if im.height > im.width:  # 세로 사진은 잘리지 않은 모습도 보여 준다
                whole = im.copy()
                whole.thumbnail((W, H), Image.LANCZOS)
                views.append((f"{key}:{n} (whole)", whole))
            for v in views:
                cells.append(v)
                if len(cells) == COLS * ROWS:
                    flush()
        dump("index.json", index)
    if cells:
        flush()
    log(f"후보: {len(index)}곳, 사진 없는 곳: {[k for k, v in index.items() if not v]}")


def find_shops(rows):
    parts = "".join(f'nwr["name"~"{r["names"]}"]({",".join(map(str, r["box"]))});' for r in rows)
    body = ("data=" + quote(f"[out:json][timeout:90];({parts});out center tags;")).encode()
    for host in ("overpass-api.de", "overpass.kumi.systems", "overpass.private.coffee"):
        try:
            found = get(f"https://{host}/api/interpreter", data=body, tries=3)["elements"]
            keep = ("name", "branch", "shop", "amenity", "tourism", "addr:block_number", "addr:quarter", "addr:neighbourhood")
            dump("osm.json", [[round(e.get("lat") or e["center"]["lat"], 5), round(e.get("lon") or e["center"]["lon"], 5)] + [f"{k}={e['tags'][k]}" for k in keep if k in e["tags"]] for e in found])
            return log(f"가게 위치: {len(found)}곳 ({host})")
        except Exception as e:
            log(f"  - {host}: {e}")


def dump(name, data):
    with open(os.path.join(PREVIEW, name), "w", encoding="utf8") as f:
        json.dump(data, f, ensure_ascii=False, indent=0)


def save_final(final, crops={}):
    img_dir = os.path.join(GUIDE, "images")
    os.makedirs(os.path.join(img_dir, "s"), exist_ok=True)
    prev, infos = previous(), by_file(list(dict.fromkeys(final.values())), 1280)
    meta, missing = {}, []
    for key, name in final.items():
        i, big = infos.get(name), os.path.join(img_dir, key + ".webp")
        if not i:
            missing.append(key)
            continue
        old, crop = prev.get(key), crops.get(key)
        if not (old and old.get("file") == name and old.get("crop") == crop and os.path.exists(big)):  # 이미 받은 사진은 다시 받지 않는다
            im = None
            urls = sizes(i, crop)
            for n, url in enumerate(urls * 2):  # 모두 안 되면 30초 쉬었다가 한 번 더
                if n == len(urls):
                    if late():
                        break
                    time.sleep(30)
                try:
                    im = Image.open(io.BytesIO(get(url, binary=True, gap=1.0, tries=2))).convert("RGB")
                    break
                except Exception as e:
                    log(f"  - {key}: {e}")
            if im is None:
                missing.append(key)
                continue
            if crop:  # 보여 줄 부분만 남긴다: [왼쪽, 위, 오른쪽, 아래] 를 0~1 로
                im = im.crop(tuple(round(c * s) for c, s in zip(crop, im.size * 2)))
            for size, path in ((1000, big), (480, os.path.join(img_dir, "s", key + ".webp"))):
                t = im.copy()
                t.thumbnail((size, size), Image.LANCZOS)
                t.save(path, "WEBP", quality=74, method=6)
        meta[key] = {**{k: i[k] for k in ("file", "page", "by", "lic")}, **({"crop": crop} if crop else {})}
    for d in (img_dir, os.path.join(img_dir, "s")):
        for f in os.listdir(d):
            if f.endswith(".webp") and f[:-5] not in final:
                os.remove(os.path.join(d, f))
    with open(os.path.join(GUIDE, "photos.js"), "w", encoding="utf8") as f:
        f.write("// scripts/fetch_guide_photos.py 가 자동으로 만든 파일 (직접 고치지 마세요)\n")
        f.write("var GUIDE_PHOTOS = " + json.dumps(meta, ensure_ascii=False, indent=0) + ";\n")
        f.write("if (typeof module !== 'undefined') module.exports = GUIDE_PHOTOS;\n")
    log(f"완료: {len(meta)}/{len(final)}, 못 받은 사진: {missing}")
    if missing:  # 까닭을 볼 수 있게 기록을 남긴다
        os.makedirs(PREVIEW, exist_ok=True)


def previous():
    try:
        text = open(os.path.join(GUIDE, "photos.js"), encoding="utf8").read()
        return json.loads(text[text.index("{"):text.rindex("};") + 1])
    except (OSError, ValueError):
        return {}


if __name__ == "__main__":
    src = json.load(open(os.path.join(GUIDE, "photos-src.json"), encoding="utf8"))
    if src.get("candidates") or src.get("osm"):
        os.makedirs(PREVIEW, exist_ok=True)
        for old_file in os.listdir(PREVIEW):
            os.remove(os.path.join(PREVIEW, old_file))
    if src.get("osm"):
        find_shops(src["osm"])
    if src.get("final"):
        save_final(src["final"], src.get("crop", {}))
    if src.get("candidates"):
        make_preview(src["candidates"])
    if os.path.isdir(PREVIEW):
        dump("log.json", LOG)
    sys.exit(0)
