"""포카 리스트 템플릿(@soultemplates) → 카드 한 장씩 잘라 site/img/photocards/버전_라벨_멤버.webp 로 저장.

    python3 collector/pc_crop.py 템플릿폴더

- 멤버 템플릿(파일 이름에 멤버 이름): 카드 아래 글자(OCR)로 라벨, 줄 위치로 버전(앨범/예판 특전/팬사인·영통/방송/럭키드로우)
- 단체 템플릿(CARABINER·BROADCAST·OLIVE YOUNG): 카드 아래 멤버 이름 순서(알파벳)로 매칭
- 아직 공개 안 된 '?' 카드는 건너뜀. 같은 판매처·멤버 카드 중 사진이 같은 게 이미 있으면 건너뜀(이름이 달라도 — 이미지 지문 비교).
필요: tesseract, pytesseract, scipy, Pillow
"""
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import pytesseract
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site" / "img" / "photocards"
MEMBERS = ["ALURE", "AYDEN", "GAKU", "HANSUNG", "JUNE", "LUCIEN", "MOON",
           "SEE-ONE", "SEOHA", "SONO", "SORA", "TAI", "TEO", "ZAI", "ZET"]  # 단체 템플릿 순서
STORES = {"APPLEMUSIC": "Apple Music", "APPLE MUSIC": "Apple Music", "MUSIC PLANT": "Music Plant", "MAKESTAR": "Makestar",
          "WITHMUU": "Withmuu", "JUMPUP": "Jumpup", "NEMOZ": "Nemoz", "JINGDONG": "Jingdong", "MUSINA": "Musina",
          "MNET": "Mnet", "MUSICART": "Musicart", "OLIVE YOUNG": "Olive Young", "MUSINSA": "Musinsa", "KAKAOTALK": "KakaoTalk",
          "KAKAO TALK": "KakaoTalk"}
KINDS = {"PHOTOBOOK": "Photobook", "PB": "Photobook", "CARABINER": "Carabiner", "FANSIGN": "Fansign",
         "VIDEOCALL": "Videocall", "VC": "Videocall", "FS": "Fansign"}
GROUP = {"CARABINER": ("앨범", "CARABINER Ver."), "BROADCAST-SUPERSTAR": ("방송", "SUPERSTAR"),
         "BROADCAST-DITD": ("방송", "Dancing in the Dark"), "BROADCAST-SBSGAYO": ("방송", "SBS 가요대전"), "OLIVEYOUNG": ("럭키드로우", "Olive Young"),
         "LD-APPLEMUSIC": ("럭키드로우", "Apple Music")}
# 판매처 단체 템플릿 'POB-<판매처>' (예: SUPERSTAR_POB-NEMOZ) → 예판 특전. 카드가 30장이면 앞 15장 A, 뒤 15장 B 버전


def cards(img):
    a = np.asarray(img).astype(int)
    mask = np.abs(a - a[620, 10]).sum(2) > 30
    lab, _ = ndimage.label(mask)
    out = []
    for sl in ndimage.find_objects(lab):
        y, x = sl[0].start, sl[1].start
        h, w = sl[0].stop - y, sl[1].stop - x
        if 100 < w < 260 and 1.3 < h / w < 1.7:
            hidden = a[y + 10:y + h - 10, x + 10:x + w - 10].mean() < 60  # 검은 '?' 카드
            out.append((y, x, w, h, hidden))
    rows = sorted({c[0] // 40 for c in out})
    return sorted(out, key=lambda c: (c[0] // 40, c[1])), rows


def ocr(img, box):
    x0, y0, x1, y1 = box
    t = pytesseract.image_to_string(img.crop(box).resize(((x1 - x0) * 2, (y1 - y0) * 2)), config="--psm 6")
    return re.sub(r"\s+", " ", t).strip().upper()


def album_label(t):
    for v in ("CONSTELLATION", "CARABINER", "SOUL"):
        if v in t:
            return f"{v} Ver."
    return None


def store_label(t):
    t = t.replace("|", "").strip()
    store = next((v for k, v in sorted(STORES.items(), key=lambda kv: -len(kv[0])) if k in t.replace(" ", "") or k in t), None)
    if not store:
        return None
    m = re.search(r"-\s*([AB])\b", t)
    kinds = [v for k, v in KINDS.items() if re.search(rf"\b{k}\b", t)]
    kinds = list(dict.fromkeys(kinds))
    return " ".join([store] + ([m.group(1)] if m else [])) + (f" ({'·'.join(kinds)})" if kinds else "")


ONLY_NEW = False  # True: 이미 있는 카드(같은 버전·판매처·멤버)는 건드리지 않고 새 카드만 추가 — 드라이브 자동 확인용


def base(label):
    """'Makestar A (Photobook)' → 'Makestar A' (판매처 이름만)"""
    return re.sub(r"\s*\(.*?\)\s*$", "", label).strip()


SAME = 120  # dHash(16×24) 해밍 거리 — 같은 카드는 ~100 이하(색감·자르기 차이), 다른 카드는 140 넘음


def dhash(im):
    """색감·밝기·테두리 차이에 덜 민감한 카드 지문"""
    from PIL import ImageOps
    g = ImageOps.autocontrast(im.convert("L"))
    w, h = g.size
    g = g.crop((int(w * .08), int(h * .06), int(w * .92), int(h * .94))).resize((17, 24))
    p = np.asarray(g, dtype=np.int16)
    return (p[:, 1:] > p[:, :-1]).flatten()


def existing():
    """이미 저장된 카드 → {(버전, 판매처, 멤버): [(라벨, 지문)]}"""
    out = {}
    for f in OUT.glob("*.webp"):
        parts = unicodedata.normalize("NFC", f.stem).split("_")
        if len(parts) >= 3:
            v, label, m = parts[0], "_".join(parts[1:-1]), parts[-1]
            try:
                out.setdefault((v, base(label), m), []).append((label, dhash(Image.open(f))))
            except Exception:  # noqa: BLE001
                pass
    return out


def save(img, c, version, label, member, seen):
    """같은 판매처라도 카드가 다를 수 있음 → 이름이 아니라 사진으로 비교해서, 같은 사진이 이미 있으면 건너뜀"""
    y, x, w, h, _ = c
    crop = img.crop((x + 1, y + 1, x + w - 1, y + h - 1))
    fp = dhash(crop)
    if not hasattr(save, "_have"):
        save._have = existing()
    have = save._have.setdefault((version, base(label), member), [])
    for lab, f2 in have:
        if lab == label:
            if ONLY_NEW:
                return  # 드라이브 자동 확인: 이미 있는 이름은 건드리지 않음
            continue  # 다시 자르는 중 — 같은 이름은 덮어씀
        if int((fp != f2).sum()) < SAME:
            if lab == base(lab) and label != lab and base(label) == lab:  # 'Nemoz' → 'Nemoz (Carabiner)'처럼 더 자세한 이름으로 바꿈
                old = OUT / f"{version}_{lab}_{member}.webp".replace("/", "·")
                new = OUT / f"{version}_{label}_{member}.webp".replace("/", "·")
                if old.exists() and not new.exists():
                    old.rename(new)
                    have[have.index((lab, f2))] = (label, f2)
                    print(f"  이름 바꿈: {old.name} → {new.name}")
                return
            print(f"  같은 카드라 건너뜀: {version}_{label}_{member} = {lab}")
            return
    name = f"{version}_{label}_{member}.webp".replace("/", "·")
    old = next((f for f in OUT.glob("*.webp") if unicodedata.normalize("NFC", f.name) == name), None)
    if old and Image.open(old).width > crop.width * 1.1:
        print(f"  더 큰 사진이 있어 그대로 둠: {name}")  # 고화질 스캔을 작은 템플릿 조각으로 덮어쓰지 않게
        return
    have.append((label, fp))
    crop.save(OUT / name, "WEBP", quality=92, method=6)
    print(" ", name)


def main(src):
    OUT.mkdir(parents=True, exist_ok=True)
    seen = set()
    files = sorted(Path(src).iterdir(), key=lambda f: f.name)
    # 단체 템플릿 먼저 (멤버 템플릿에서 '?'인 카드도 채워져 있음)
    for f in files:
        stem = unicodedata.normalize("NFC", f.stem).upper()
        g = next((k for k in GROUP if k in stem.replace("_", "-").replace(" ", "-")
                  or k.replace("-", "") in stem.replace("_", "").replace("-", "")), None)
        pob = re.search(r"POB-([A-Z0-9 ]+)", stem.replace("_", "-"))
        store = pob and next((v for k, v in STORES.items() if k.replace(" ", "") == pob.group(1).replace(" ", "")), None)
        if not g and not store:
            continue
        img = Image.open(f).convert("RGB")
        cs, _ = cards(img)
        print(f.name, len(cs))
        if g:
            sets = [GROUP[g]]
        else:
            sets = [("예판 특전", f"{store} {ab}") for ab in "AB"] if len(cs) >= 2 * len(MEMBERS) else [("예판 특전", store)]
        for i, (version, label) in enumerate(sets):
            for c, member in zip(cs[i * len(MEMBERS):(i + 1) * len(MEMBERS)], MEMBERS):
                if not c[4]:
                    save(img, c, version, label, member, seen)
    for f in files:
        stem = unicodedata.normalize("NFC", f.stem).upper()
        member = next((m for m in MEMBERS if stem.endswith(m) or stem.endswith(m.replace("-", ""))), None)
        if not member:
            continue
        img = Image.open(f).convert("RGB")
        cs, rows = cards(img)
        print(f.name, len(cs))
        for c in cs:
            if c[4]:
                continue
            y, x, w, h, _ = c
            t = ocr(img, (x - 25, y + h + 2, x + w + 25, y + h + 52))
            row = rows.index(y // 40)
            if row == 0:
                version, label = "앨범", album_label(t)
            elif "SUPERSTAR" in t:
                version, label = "방송", "SUPERSTAR"
            elif "DANCING" in t:
                version, label = "방송", "Dancing in the Dark"
            elif "OLIVE" in t or row == len(rows) - 1:  # 맨 아래 줄 = 방송(위에서 걸러짐) + 럭키드로우
                version, label = "럭키드로우", store_label(t)
            elif re.search(r"FANSIGN|VIDEOCALL|VC/FS", t):
                version, label = "팬사인·영통", store_label(t)
            else:
                version, label = "예판 특전", store_label(t)
            if not label:
                print("  ?? 라벨 못 읽음:", f.name, (x, y), t)
                continue
            save(img, c, version, label, member, seen)


if __name__ == "__main__":
    main(sys.argv[1])
