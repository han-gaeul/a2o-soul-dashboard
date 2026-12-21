"""공식 글(인스타·X 공지·피드·릴스) 전문 번역 — 사이트 9개 언어 + (한국어가 아닌 글이면) 한국어.

- build 때 reg(text)로 원문을 모아 data/tr_src.json에 (키 = 본문 해시 12자리, 카드에 tk로 붙음)
- 수집 때 run()이 새 원문만 Claude로 번역해 data/tr.json에 {키: {언어: 번역}} — 사이트가 '번역' 누를 때 받아 감
ANTHROPIC_API_KEY 필요 (없으면 건너뜀 — 사이트는 구글 번역 링크로 대신)
"""
import hashlib
import json
import os
import re

import requests

API = "https://api.anthropic.com/v1/messages"
LANGS = {"en": "English", "ja": "Japanese", "zh": "Simplified Chinese", "es": "Spanish", "id": "Indonesian",
         "th": "Thai", "pt": "Brazilian Portuguese", "fil": "Filipino", "vi": "Vietnamese", "ko": "Korean"}
PER_RUN = 8  # 수집 한 번에 새로 번역할 글 수 (비용·시간 제한)
SRC = {}

PROMPT = """You translate official posts by the K-pop group A2O SOUL and its agency for a fan site.
Translate the WHOLE post below into each target language. Keep the meaning and line breaks.
Keep unchanged: hashtags, @mentions, URLs, emoji, song/album titles in quotes, and member stage names in Latin letters
(MOON, ZET, SORA, TEO, TAI, SEOHA, ZAI, LUCIEN, GAKU, SEE-ONE, JUNE, HANSEONG, ALLURE, SONO, WOOYOUNG etc.).
Dates/times stay as written (add nothing). Do not summarize, explain, or add anything.
If the post is already in a target language, copy it as is for that language.
Answer ONLY with a JSON object whose keys are: {keys}.

Post:
\"\"\"{text}\"\"\""""


def key(text):
    return hashlib.sha1((text or "").strip().encode()).hexdigest()[:12]


def reg(text):
    """번역할 원문 등록 → 카드에 붙일 키 (짧은 글·링크만 있는 글은 None)"""
    t = (text or "").strip()
    if len(re.sub(r"https?://\S+|#\S+|\s", "", t)) < 6:
        return None
    k = key(t)
    SRC[k] = t[:3000]
    return k


def save_src(data_dir):
    (data_dir / "tr_src.json").write_text(json.dumps(SRC, ensure_ascii=False, indent=0), encoding="utf-8")


def _one(text):
    body = {"model": os.environ.get("ANTHROPIC_MODEL", "claude-haiku-5-5"), "max_tokens": 6000,
            "messages": [{"role": "user", "content": PROMPT.format(keys=", ".join(LANGS), text=text)}]}
    r = requests.post(API, json=body, timeout=90, headers={
        "x-api-key": os.environ["ANTHROPIC_API_KEY"], "anthropic-version": "2023-06-01", "content-type": "application/json"})
    r.raise_for_status()
    out = "".join(b.get("text", "") for b in r.json().get("content", []) if b.get("type") == "text")
    m = re.search(r"\{.*\}", out, re.S)
    obj = json.loads(m.group(0)) if m else {}
    return {l: str(obj[l]).strip()[:4000] for l in LANGS if isinstance(obj.get(l), str) and obj[l].strip()}


def run(data_dir):
    src_p, tr_p = data_dir / "tr_src.json", data_dir / "tr.json"
    try:
        src = json.loads(src_p.read_text("utf-8"))
    except Exception:  # noqa: BLE001
        return
    try:
        tr = json.loads(tr_p.read_text("utf-8"))
    except Exception:  # noqa: BLE001
        tr = {}
    tr = {k: v for k, v in tr.items() if k in src}  # 화면에서 빠진 글은 정리
    todo = [k for k in src if k not in tr]
    if todo and os.environ.get("ANTHROPIC_API_KEY"):
        done = 0
        for k in todo[:PER_RUN]:
            try:
                res = _one(src[k])
                if len(res) >= 5:
                    tr[k] = res
                    done += 1
            except Exception as e:  # noqa: BLE001
                print(f"[번역] 실패 {k}: {type(e).__name__}")
                break
        print(f"[번역] 새로 {done}개 · 남은 것 {max(0, len(todo) - done)}개")
    tr_p.write_text(json.dumps(tr, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


# TR_AUTO_V1 (12/21): 사이트 문구(서포트·투표 제목·장소 등) 중 translations.yml에 번역이 없는 것 → data/tr_ui_auto.json
UI_LANGS = {"en": "English", "ja": "Japanese", "zh": "Simplified Chinese", "es": "Spanish", "id": "Indonesian",
            "th": "Thai", "pt": "Brazilian Portuguese"}
UI_PER_RUN = 60  # 한 번에 번역할 문구 수 (10개씩 묶어 요청)
UI_PROMPT = """You translate short Korean UI phrases for an unofficial K-pop fan site about the group A2O SOUL
(fan events, birthday cafes, subway/LED ads, votes, music shows). Translate each phrase into: {langs}.
Keep unchanged: member stage names in Latin letters (MOON, ZET, SORA, TEO, TAI, SEOHA, ZAI, LUCIEN, GAKU, SEE-ONE, JUNE, HANSUNG, ALURE, SONO, AYDEN),
@handles, #hashtags, URLs, numbers, dates/times, brand/app/show names already in Latin letters, and text inside 『』 or quotes.
Korean member names become their stage names: 문/문지찬=MOON, 소라=SORA, 서하=SEOHA, 테오=TEO, 가쿠=GAKU, 준=JUNE, 한성=HANSUNG,
루시엔=LUCIEN, 시원=SEE-ONE, 알루어=ALURE, 타이=TAI, 소노=SONO, 자이=ZAI, 에이든=AYDEN, 제트=ZET. 더쇼=THE SHOW, 에투소/에이투오소울=A2O SOUL.
Korean place names: romanize (e.g. 홍대입구역 -> Hongik Univ. Station) and keep the meaning short. Keep the same punctuation like · and ().
Call the save tool with one entry per phrase (n = the phrase number).

Phrases:
{items}"""


def _ui_batch(items):
    # TR_AUTO_V3 (12/21): 글로 받은 JSON이 가끔 깨져서(따옴표 등) 도구 호출(tool_use)로 받음 — 응답이 항상 올바른 JSON
    listing = "\n".join(f"{i + 1}. {t}" for i, t in enumerate(items))
    props = {"n": {"type": "integer"}, **{l: {"type": "string"} for l in UI_LANGS}}
    tool = {"name": "save", "description": "Save the translations, one entry per numbered phrase.",
            "input_schema": {"type": "object", "properties": {"items": {"type": "array", "items": {
                "type": "object", "properties": props, "required": ["n", *UI_LANGS]}}}, "required": ["items"]}}
    body = {"model": os.environ.get("ANTHROPIC_MODEL", "claude-haiku-5-5"), "max_tokens": 8000, "tools": [tool],
            "tool_choice": {"type": "tool", "name": "save"},
            "messages": [{"role": "user", "content": UI_PROMPT.format(langs=", ".join(f"{k} ({v})" for k, v in UI_LANGS.items()), items=listing)}]}
    r = requests.post(API, json=body, timeout=120, headers={
        "x-api-key": os.environ["ANTHROPIC_API_KEY"], "anthropic-version": "2023-06-01", "content-type": "application/json"})
    r.raise_for_status()
    got = next((b.get("input") or {} for b in r.json().get("content", []) if b.get("type") == "tool_use"), {})
    res = {}
    for x in got.get("items") or []:
        try:
            k = items[int(x.get("n")) - 1]
        except (TypeError, ValueError, IndexError):
            continue
        tr = {l: str(x[l]).strip()[:300] for l in UI_LANGS if isinstance(x.get(l), str) and x[l].strip()}
        if len(tr) >= 6:
            res[k] = tr
    return res


def ui_run(data_dir):
    todo_p, auto_p = data_dir / "tr_ui_todo.json", data_dir / "tr_ui_auto.json"
    try:
        todo = json.loads(todo_p.read_text("utf-8"))
    except Exception:  # noqa: BLE001
        return
    try:
        auto = json.loads(auto_p.read_text("utf-8"))
    except Exception:  # noqa: BLE001
        auto = {}
    need = [t for t in todo if isinstance(t, str) and t.strip() and set(auto.get(t, {})) < set(UI_LANGS)][:UI_PER_RUN]
    if not need or not os.environ.get("ANTHROPIC_API_KEY"):
        return
    done = 0
    for i in range(0, len(need), 10):  # 10개씩 (한 묶음이 실패해도 다음 묶음은 계속)
        try:
            got = _ui_batch(need[i:i + 10])
        except Exception as e:  # noqa: BLE001
            print(f"[문구 번역] 실패: {type(e).__name__}")
            continue
        auto.update(got)
        done += len(got)
    auto_p.write_text(json.dumps(auto, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"[문구 번역] 새로 {done}개 · 목록 {len(todo)}개")
