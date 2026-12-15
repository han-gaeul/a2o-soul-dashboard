"""멤버 프로필 사진의 볼 위치 → data/cheeks.json (빌드 때 dashboard.json members[].cheek로 들어감) (SOUL 놀이터 말랑이: 볼만 늘어나게)
얼굴 인식(YuNet 5점: 눈·코·입꼬리)으로 눈과 입꼬리 사이, 조금 바깥쪽을 볼로 봄. 사진이 바뀐 것만 다시 계산."""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "cheeks.json"
MODEL = Path(os.environ.get("FACE_MODELS", "/tmp/fr")) / "face_detection_yunet_2023mar.onnx"


def run(members):
    try:
        import cv2
        import numpy as np
        from PIL import Image
    except ImportError:
        return
    if not MODEL.exists() or MODEL.stat().st_size < 10000:
        return
    cur = json.loads(OUT.read_text()) if OUT.exists() else {}
    det = cv2.FaceDetectorYN.create(str(MODEL), "", (320, 320), 0.6, 0.3, 5000)
    out, changed = {}, False
    for m in members:
        p = m.get("photo")
        if not p:
            continue
        f = ROOT / "site" / p
        if not f.exists():
            continue
        if p in cur:
            out[p] = cur[p]
            continue
        img = cv2.cvtColor(np.array(Image.open(f).convert("RGB")), cv2.COLOR_RGB2BGR)
        h, w = img.shape[:2]
        det.setInputSize((w, h))
        _, faces = det.detect(img)
        if faces is None:
            continue
        r = max(faces, key=lambda x: x[2] * x[3])
        pts = [(float(r[4 + 2 * i]), float(r[5 + 2 * i])) for i in range(5)]  # 오른눈(사진 왼쪽) · 왼눈 · 코 · 오른입꼬리 · 왼입꼬리
        e1, e2, nose, m1, m2 = pts
        E = ((e2[0] - e1[0]) ** 2 + (e2[1] - e1[1]) ** 2) ** 0.5

        def cheek(eye, mouth, sign):
            return [round((eye[0] + (mouth[0] - eye[0]) * 0.62 + sign * E * 0.3) / w, 4), round((eye[1] + (mouth[1] - eye[1]) * 0.62) / h, 4)]
        out[p] = {"c": [cheek(e1, m1, -1), cheek(e2, m2, 1)], "e": round(E / w, 4), "n": [round(nose[0] / w, 4), round(nose[1] / h, 4)]}
        changed = True
    if changed or set(out) != set(cur):
        OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
        print(f"[볼 위치] {len(out)}명")


if __name__ == "__main__":
    import yaml
    run(yaml.safe_load((ROOT / "members.yml").read_text()).get("members") or [])
