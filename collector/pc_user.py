"""회원이 사이트에서 등록하고 다른 회원 3명이 '맞아요'를 누른 포카 → site/img/photocards/ 에 바로 추가.

    python3 collector/pc_user.py     # photocards 워크플로가 3시간마다 실행 → 추가한 파일은 바로 main에 올림 (PR 없이)

- Worker /pc/approved 에서 확인 끝난 것을 가져옴 (VAPID_PRIVATE_KEY 로 만든 관리 토큰)
- 사진에서 포카를 찾아 똑바로 폄 (pc_auto.find_cards) — 못 찾으면 사진 그대로 포카 비율로 가운데를 자름
- 같은 멤버의 이미 있는 카드와 사진으로 비교해서 같으면 건너뜀 (CLAUDE.md: 중복은 판매처 이름이 아니라 사진으로)
- 결과(added·dup·nocard)를 Worker /pc/imported 에 알려서 사이트 '확인 대기' 목록에 표시
"""
import base64
import json
import os
import sys
from pathlib import Path

import requests
import yaml
from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pc_auto  # noqa: E402
import pc_crop  # noqa: E402
from webpush import _admin_token  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
LOG = Path(__file__).resolve().parent / "pc_user.json"
ADDED = ROOT / "pc_user_added.txt"


def card_from(raw):
    """사진 → 포카 한 장 (PIL, 272×420)"""
    import cv2
    import numpy as np
    bgr = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
    cards = [c for c in pc_auto.find_cards(bgr) if pc_auto.ok_card(c)] if bgr is not None else []
    if cards:
        c = max(cards, key=lambda x: x.shape[0] * x.shape[1])
        return Image.fromarray(cv2.cvtColor(c, cv2.COLOR_BGR2RGB)).resize((pc_auto.W, pc_auto.H))
    im = ImageOps.exif_transpose(Image.open(__import__("io").BytesIO(raw))).convert("RGB")
    return ImageOps.fit(im, (pc_auto.W, pc_auto.H))  # 카드를 못 찾으면 가운데를 포카 비율로


def main():
    priv = os.environ.get("VAPID_PRIVATE_KEY")
    api = ((yaml.safe_load((ROOT / "targets.yml").read_text(encoding="utf-8")) or {}).get("push") or {}).get("api")
    if not priv or not api:
        print("[회원 포카] 관리 키·주소 없음 — 건너뜀")
        return
    H = {"Authorization": f"Bearer {_admin_token(priv)}"}
    try:
        items = requests.get(api.rstrip("/") + "/pc/approved", headers=H, timeout=30).json().get("items") or []
    except Exception as e:  # noqa: BLE001
        print(f"[회원 포카] 가져오기 실패 {type(e).__name__}")
        return
    if not items:
        return
    have = {}
    for f in pc_crop.OUT.glob("*.webp"):
        try:
            im = Image.open(f)
            have.setdefault(f.stem.split("_")[-1], []).append((pc_crop.dhash(im), pc_auto._feat(im)))
        except Exception:  # noqa: BLE001
            pass
    log = json.loads(LOG.read_text()) if LOG.exists() else []
    done, added = [], []
    for it in items:
        try:
            pil = card_from(base64.b64decode(it["b64"]))
        except Exception as e:  # noqa: BLE001
            done.append({"id": it["id"], "result": "nocard"})
            print(f"[회원 포카] #{it['id']} 사진 못 읽음 {type(e).__name__}")
            continue
        member = it["member"]
        fp = pc_crop.dhash(pil)
        if pc_auto._dupe(pil, fp, have.setdefault(member, [])):
            done.append({"id": it["id"], "result": "dup"})
            print(f"[회원 포카] #{it['id']} 이미 있는 카드 — {it['version']} {it['label']} {member}")
            continue
        name = f"{it['version']}_{it['label']}_{member}.webp"
        n = 2
        while (pc_crop.OUT / name).exists():  # 같은 판매처의 다른 카드 → 2, 3…
            name = f"{it['version']}_{it['label']} {n}_{member}.webp"
            n += 1
        pil.save(pc_crop.OUT / name, "WEBP", quality=90, method=6)
        have[member].append((fp, pc_auto._feat(pil)))
        added.append(name)
        log.append({"file": name, "sub": it["id"], "credit": "회원 등록"})
        done.append({"id": it["id"], "result": "added"})
        print(f"[회원 포카] #{it['id']} 추가 {name}")
    if added:
        LOG.write_text(json.dumps(log, ensure_ascii=False, indent=1) + "\n")
        ADDED.write_text("\n".join(str(pc_crop.OUT / a) for a in added) + "\n", encoding="utf-8")
    requests.post(api.rstrip("/") + "/pc/imported", headers=H, json={"items": done}, timeout=30)


if __name__ == "__main__":
    main()
