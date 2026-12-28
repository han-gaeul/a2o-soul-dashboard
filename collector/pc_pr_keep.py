"""열려 있는 포카 PR(photocards-auto)에 이미 있던 카드를 이번 실행 결과에 합침.

    python3 collector/pc_pr_keep.py PR번호   # photocards.yml 'Open PR' 단계에서 (FETCH_HEAD = PR 브랜치)

예전엔 새 카드가 나올 때마다 PR 브랜치를 통째로 덮어써서, 아직 머지 안 한 앞 카드가 사라졌음
(12/21~28 PR #800: 가요대전 방송 7장·위드뮤 럭드 15장·점프업 영통 13장·올리브영 스캔 등). 이번 실행에서 나온 파일이 우선.
PR에서 사람이 지운 파일은 PR 파일 목록에 없으니 다시 넣지 않음.
"""
import json
import os
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PC = "site/img/photocards/"
MAN = "collector/pc_manual.json"


def nfc(s):
    return unicodedata.normalize("NFC", s)


def git(*a):
    return subprocess.run(["git", "-C", str(ROOT), "-c", "core.quotepath=off", *a], check=True, capture_output=True, text=True).stdout


def pr_files(num):
    repo = os.environ.get("GITHUB_REPOSITORY") or "han-gaeul/a2o-soul-dashboard"
    out = subprocess.run(["gh", "api", "--paginate", f"repos/{repo}/pulls/{num}/files?per_page=100",
                          "--jq", '.[] | select(.status != "removed") | .filename'], check=True, capture_output=True, text=True).stdout
    return [x for x in out.splitlines() if x.startswith(PC)]


def keep(files, ref="FETCH_HEAD"):
    """이번 실행에서 안 바뀐 파일만 PR 브랜치 것으로 되살림 → 되살린 파일 이름들"""
    now = {nfc(x[3:]) for x in git("status", "--porcelain", "-uall", "-z", "--no-renames", "--", PC).split("\0") if x}
    kept = [f for f in files if nfc(f) not in now]
    for i in range(0, len(kept), 100):
        git("checkout", ref, "--", *kept[i:i + 100])
    if kept:  # 출처 기록(pc_manual.json)도 되살린 카드 것만 같이
        names = {nfc(Path(f).name) for f in kept}
        try:
            old = [x for x in json.loads(git("show", f"{ref}:{MAN}")) if nfc(x["file"]) in names]
        except (subprocess.CalledProcessError, ValueError):
            old = []
        if old:
            p = ROOT / MAN
            have = {nfc(x["file"]) for x in old}
            cur = [x for x in json.loads(p.read_text()) if nfc(x["file"]) not in have]
            p.write_text(json.dumps(cur + old, ensure_ascii=False, indent=1))
    return kept


if __name__ == "__main__":
    print(f"[포카 PR] 앞서 올린 카드 {len(keep(pr_files(sys.argv[1])))}개 유지")
