# CLAUDE.md — A2O SOUL Tracker (a2osoul-tracker.com)

A2O SOUL 팬 정보 사이트. 운영자 1명(가을)이 Claude와 함께 만든다. 이 파일은 새 대화가 바로 이어서 일할 수 있게 쓰는 작업 규칙.

## 대화 규칙
- 답은 항상 한국어 존댓말, 짧고 바로 행동. 영어는 남에게 보낼 초안 안에서만.
- 디자인(화면 모양)을 바꾸기 전엔 미리보기 스크린샷 먼저 보여 주기.
- 요청하지 않은 내용은 마음대로 고치지 않기. 애매하면 물어보기.
- 공식 출처(소속사·방송사·공식 계정) 우선, 팬 계정 정보는 출처 표기. 지어내지 않기(모르면 비워 두기).
- 소속사 비판에 동조하지 않기. 초안에서 @A2O_SOUL 태그 금지.
- 비밀번호 입력·결제·토큰 붙여넣기는 운영자가 직접.
- 문구를 새로 넣으면 translations.yml 번역(en·ja·zh·es·id·th·pt)까지 같이 넣기.

## 구조
- `collector/collect.py` — 수집·빌드 본체. `data/dashboard.json`을 만들고 사이트(`site/`)가 읽음.
  - 개별 수집기: youtube, xposts(X API, 비용 주의), instagram, radio(KBS·SBS·MBC·CBS 선곡표), kcharts(멜론·지니·벅스·FLO·써클), spotify, faces(공식 사진 얼굴 인식), sales, photocards 등.
  - `webpush.py` — 푸시 알림 + 트윗 초안/자동 업로드 후보(candidates → tweet_text).
- 설정 YAML: `members.yml`(멤버), `schedule.yml`, `votes.yml`, `info.yml`, `howto.yml`, `support.yml`, `targets.yml`(영상 분류 지정), `charts.yml`, `translations.yml`.
- `site/` — GitHub Pages 정적 사이트(app.js, i18n.js 9개 언어, style.css, tweet.html = 운영자용 트윗 초안 페이지, privacy.html).
- `push-worker/worker.js` — Cloudflare Worker `a2o-push` (push.a2osoul-tracker.com): 웹푸시 구독, 트윗 올리기/예약, 기기 수 집계(D1), 매분 cron → 10분마다 update.yml 실행. **운영자가 worker.js를 Cloudflare에 직접 붙여넣어 배포** — 바꾸면 파일을 보내고 배포 요청.
- `.github/workflows/update.yml` — 수집 실행(워커가 10분마다 dispatch, 예비 cron 매시 7분). 봇 커밋이 계속 쌓이는 게 정상.

## 작업 흐름
- main에서 브랜치 → 커밋(작성자 han-gaeul, 기존 커밋과 같은 이름·메일) → `gh api`로 PR 생성 → 바로 merge.
  - 연달아 고칠 땐 PR 하나에 모으기.
  - 머지 직후 수동 dispatch 하지 않기(10분 안에 자동 반영).
  - 봇 커밋(github-actions) 때문에 'Unverified' 경고가 떠도 이력 고쳐 쓰지 않기.
- 빌드 확인: `python3 collector/collect.py --build` 후 `git checkout -q data && rm -f data/health.md`.
- 미리보기: `site/` + `data/dashboard.json`을 임시 폴더에 복사 → `python3 -m http.server` → Playwright 스크린샷.
- 이 컨테이너에서 막힌 사이트(트위터 이미지, 국내 음원 사이트 등)는 임시 브랜치에 push 트리거 워크플로를 올려 Actions에서 받기 → 끝나면 워크플로 파일 지우고 머지.
- 한글 파일 이름은 NFC/NFD가 섞여 있음 — 비교할 땐 `unicodedata.normalize('NFC', ...)`.

## 트윗·알림 규칙 (@A2OSOUL_Tracker)
- 음방 트윗은 생방송 시작 시각에 '지금 생방송 중' 하나만 (5분 전 '곧 시작' 없음). 방송사·매체가 그 시간대에 생방송 글을 올리면 그걸 리트윗하고 우리 글은 취소.
- X 읽기는 빈 결과 요청도 1건으로 과금 → 수집 주기: @A2O_SOUL 10분, 판매처·매체·팬 정보·총공팀 30분(`x_slow`). 같은 주기 검색은 from: 묶어 한 번에.
- X 비용: 글 읽기 $0.005, 글 올리기 $0.015, 링크 있는 글 $0.20 — 링크 없어도 되는 글(생일·차트·MV 돌파)은 링크 빼기, 공식 글 리트윗으로 대신할 수 있으면 대신.
- 예약 트윗(음방 3시간 전부터, 새 영상·직캠 묶음)은 트윗 페이지 ⏰ 예약됨에 뜸 → 취소 안 하면 그 시각에 올라감. 조회수·구독자·생일·차트는 예약 없이 바로. 공식 글이 나와 리트윗으로 대신하면 수집기가 예약 자동 취소(워커 cancel).
- 자동 업로드: MV 조회수(100만 단위)·구독자 돌파, 생일, 음방 등 데이터로 확실한 것, 음원 차트 매일 9시 요약·새 차트 첫 진입(국내 차트라 한국어만).
- 음반 판매량: 한터 일간(15위 안·500장 이상)·주간(15위 안, 월요일 발표 · `sales.HANTEO_TOP`)·월간, 써클 주간 앨범 10위 안(`sales.CIRCLE_TOP`) 또는 누적 10만 단위 돌파 → 카드 이미지 + 한국어 트윗 (써클 주는 일~토, 목요일쯤 발표).
- 음원 총공: 우리 글 대신 시작 시각(수집 10분 주기)에 총공팀 공지를 리트윗. MV 조회수 돌파 글은 링크 없이(이미지+해시태그). 초안 → 안 보면 자동: 해외 팬 콜라보(스테이션헤드 등, 한국어+영어)는 시작 전(10분 전)·진행 중(20분 뒤).
- 공식 계정·매체·방송사 계정(targets.yml x_media)의 A2O SOUL X 글은 확인 없이 바로 리트윗(3시간 안 글). 목록에 없는 인증 계정 자동 찾기(is:verified 검색)는 X 비용 때문에 꺼 둠(`X_AUTO_VERIFIED`) — 새 매체 계정은 x_media에 추가. 음방 검색은 사진·영상(풀캠·직캠) 글 모두.
- 새 영상(MV·무대·콘텐츠): 올라오고 30분 뒤로 예약, 그사이 같은 영상의 공식·매체 X 글이 나오면 예약 취소하고 그 글 리트윗.
- 팬 주최 일정(credit)은 푸시 없음. 리트윗은 '올렸어요' 알림 제외.
- support.yml 항목은 X 공지 글 사진을 자동으로 붙임(수집 30분 주기에 처음 한 번만 받아 data/support_img.json, 글씨 옆 첫 장 +n). 사진을 직접 고르려면 `image:`.
- 예외: support.yml(팬 이벤트·서포트: 생일카페·광고 등)은 시작하는 날 10시 이후 'fan' 주제로 알림(생일카페·컵홀더, 그리고 하루만 하는 것(시작=끝)은 일주일 전 20시에도 미리 한 번) — 멤버 항목은 그 멤버가 최애인 사람 + 최애 없는 사람, 단체 항목은 모두. 날짜 모르는 광고는 넣지 않기.
- 트윗은 X 가중치 280자 이내(`webpush.x_weight`).
- 트윗 초안 해시태그 기본: `#A2OSOUL #A2O_SOUL #에이투오소울 #에투소` (280자 넘으면 그때만 줄이기).
- 팬에게 나가는 사과·정정 문구만 ~입니다체 (평소 알림·트윗 문구는 지금처럼 ~요체).
- 小红书(샤오홍슈, 계정 SOUL Tracker): `tools/make_xhs.py`가 이번 주 일정(월~일, KST+베이징 시간)·판매량(트윗과 같은 기준) 중국어 카드(1080×1440)+글을 site/img/xhs/에 만듦 → tweet.html 📕 탭에서 복사해 운영자가 직접 올림(원创声明 끄기). 제목 20자 이내. **사이트·앱 이름·주소·앱 소개·후원/결제 안내 금지** — 2026-12-17 앱 이름 투표·사이트 안내 글 뒤 계정 노출 제한(站外引流). 카드·글은 정보만. 사이트 화면 캡처도 금지('다른 플랫폼 캡처' = 导流), VPN(翻墙) 언급 금지, 멤버 사진·직캠 캡처 넣지 않기(초상·저작권), 짧은 시간에 여러 개 올리지 않기(高频发布), 새 계정 만들지 않기(多账号). 근거: 小红书社区规范 3.2·4.4·5.2, 社区公约 2.0 有序经营.
- 小红书(샤오홍슈, 계정 SOUL Tracker): `tools/make_xhs.py`가 이번 주 일정(일~토, 목요일부터 다음 주 카드도, KST+베이징 시간)·판매량(트윗과 같은 기준) 중국어 카드(1080×1440)+글을 site/img/xhs/에 만듦 → tweet.html 📕 탭에서 복사해 운영자가 직접 올림(원创声明 끄기, 외부 링크 넣지 않기). 제목 20자 이내.
- 사이트 업데이트 공지 초안을 쓸 때는 항상 공지 이미지(1200×675, 바뀐 화면 캡처 포함)도 같이 만들어 보내기.
- 사이트 업데이트 공지를 쓰면 `info.yml` `site_news` 맨 위에도 추가(date·title·body·url, go=바로 가기 주소, image=공지 이미지 site/img/news/, detail=[제목, 설명] 목록, 번역은 translations.yml) → '🆕 업데이트' 탭, 누르면 상세 창.
- 해외 매체 기사(info.yml `press_lists`, 응원 탭 현황): 하루 한 번 구글 뉴스에서 찾아 관리자 알림만(`webpush.press_check`). 원문을 확인한 언론 매체 기사만 넣기 — 개인 블로그·논란 기사 X, 나라·국기 표시 X.
- 생일·MV 조회수 돌파 트윗엔 이미지(site/img/tw/, `tools/make_tw_cards.py`로 미리 만듦). 항상 최신 컨셉 포토(멤버 프로필 사진) — 프로필 사진이나 tw_card.html이 바뀌면 Actions가 알아서 다시 만듦.
- 같은 채널·같은 무대의 멤버별 직캠·페이스캠이 2개 이상이면 한 글로 묶음(`#멤버: 링크`, 5명씩). 방송사 공식 계정(kpop_sbs 등 targets.yml x_media)이 같은 영상 링크로 묶음 글을 올리면 그걸 자동 리트윗, 마지막 영상 30분 뒤까지 안 올리면 우리 글 업로드. 직캠 1개짜리도 새 영상처럼 30분 예약(그사이 묶음이 되거나 공식 글 나오면 취소).

## 기록 동기화
- 앱 구글 로그인: tracker-app에 @capgo/capacitor-social-login (웹뷰는 구글이 웹 로그인 막음). 같은 GCP 프로젝트(978000846144)에 Web·Android(SHA-1 3개: Play 서명 62:08…, 업로드 CD:63…, 이전 서명 5F:4C…)·iOS(…slgtah2g…) 클라이언트. app.js gLogin이 앱이면 SocialLogin으로 ID 토큰 → GAUTH.save. 워커는 aud로 웹·iOS 클라이언트 둘 다 받음.
- `site/sync.js`: 더보기 → ☁️ 기록 동기화(구글 로그인 + 켜기). localStorage 키마다 바뀐 시각(_syncAt) → 최근 것 우선, seen·aff(days·votes)·aff_play는 합침. 기기 전용 키(gtoken·푸시·통계·pc_have 등)는 SKIP. 워커 `/sync`(D1 usync, POST {d,at} 저장 · {del:1} 삭제). 새 localStorage 키가 쌓이는 기록이면 sync.js MERGE에 추가.

## 멤버 정보 (members.yml)
- 본명은 멤버가 공식적으로 밝힌 것만(QQ뮤직·쿠거우뮤직 카드·공개 프로필). TMI는 notes에 "QQ뮤직 TMI: …", "쿠거우뮤직: 좋아하는 동물 · 불리고 싶은 별명". 학교·가족·거주지·신체정보·출처 없는 소문 금지.
- 준(JUNE) 포지션은 공식 확인 전까지 비워 둠(빈칸이면 카드에 아무것도 안 나옴).
- @a2osoudiary2 고화질 복원 스캔: 작성자 허락(12/17) — `pc_watch.diary_check`가 3시간마다 새 글을 보고, 있던 카드와 사진이 같으면 스캔으로 바꿔 PR(출처 pc_manual.json·info.yml photocard_credit). 못 맞춘 사진은 PR/이슈에 적힘.
- 포카(`site/img/photocards/버전_라벨_멤버.webp`): 중복은 판매처 이름이 아니라 **사진으로** 판단(`pc_crop.dhash`, 해밍 120 미만 = 같은 카드). 같은 판매처라도 다른 카드일 수 있음. 손으로 넣거나 지울 때도 사진 비교 먼저.
- 사인: `사인_이름.png`(THE KPOP) + `서명_이름.svg`. 필기체 'Lin' = 준, 사선 사인 = 시원.
