# 문식당 — App Store Connect 입력 내용 (초안)

## 앱 정보
- 이름 (30자): 문식당
- 부제 (30자): 오늘 뭐 먹지? 메뉴 자판기
- 번들 ID: com.a2osoultracker.moonsikdang
- 기본 언어: 한국어
- 카테고리: 음식 및 음료 (보조: 라이프스타일)
- 가격: 무료
- 지원 URL: https://a2osoul-tracker.com/
- 마케팅 URL: https://a2osoul-tracker.com/menu.html
- 개인정보 처리방침 URL: https://a2osoul-tracker.com/privacy.html
- 저작권: 2026 (판매자 이름 — 개발자 계정에 등록된 이름과 같게)

## 프로모션 텍스트 (170자)
점심·저녁·야식, 고르기 힘들 땐 식권 한 장! 메뉴 월드컵과 룰렛으로 오늘 메뉴를 정하고, 매일 11시 30분 점심 알림도 받아 보세요.

## 설명
오늘 뭐 먹지? 고민될 때 여는 메뉴 자판기, 문식당이에요.

🍱 식권 뽑기
점심·저녁·야식과 한식·중식·일식 같은 종류, '국물'·'매운 거' 같은 기분을 고르고 식권 한 장 뽑으면 오늘 메뉴 끝.

🏆 메뉴 월드컵
16가지 메뉴 중 하나만 남을 때까지 골라 보세요.

🎡 룰렛
먹고 싶은 메뉴를 2~8개 넣고 돌리면 끝.

📍 근처에서 찾기
뽑은 메뉴를 바로 지도에서 근처 식당으로 찾아볼 수 있어요.

🔔 점심 알림
매일 11시 30분, 점심 고민할 시간에 알림으로 알려 드려요. (폰 안에서 예약되는 알림이라 따로 가입할 필요가 없어요)

로그인 없이 누구나 무료로 쓸 수 있어요.
문식당은 팬이 만든 비공식 앱이에요.

## 키워드 (100자, 쉼표로)
점메추,저메추,메뉴추천,점심메뉴,뭐먹지,오늘뭐먹지,메뉴룰렛,메뉴월드컵,식권,야식,저녁메뉴,먹지찬

## 스크린샷 (iPhone 6.9형, 1320×2868)
ios-app/store/01.png ~ 04.png

## 연령 등급
- 모든 문항 '없음' → 4+
- 사용자 생성 콘텐츠: 있음 (팬 추천 맛집 — 구글 로그인 후 등록, 신고 3번이면 숨김)

## 앱 개인정보 (App Privacy)
- 추적(Tracking): 안 함
- 수집 데이터
  - 사용 데이터 > 제품 상호 작용: 앱 기능(통계)용, 사용자와 연결 안 됨 (기기 수·누른 기능 하루 한 번, 날짜별 합계만)
  - 식별자 > 사용자 ID: 앱 기능용, 사용자와 연결됨 (맛집 등록 시 구글 계정 ID를 해시로만 저장)

## 심사 메모 (App Review Information → Notes)
Moon Sikdang is a free menu picker (meal-ticket draw, menu world cup, roulette, nearby search).
No login is required to use it. Google sign-in is only needed to submit a restaurant recommendation (optional).
Native features: daily 11:30 lunch reminder scheduled with local notifications (tap "점심 알림 받기"), and an offline screen when there is no connection.
This is an unofficial, non-commercial fan-made app.

- 로그인 필요: 아니요 (데모 계정 필요 없음)
- 연락처: 가을 님 이름·전화·이메일 (직접 입력)

## 수출 규정 (Export Compliance)
- Info.plist에 ITSAppUsesNonExemptEncryption = NO 넣어 둠 → 묻지 않음

---

# 문식당 — Google Play Console 입력 내용 (초안)

- 앱 이름 (30자): 문식당
- 패키지: com.a2osoultracker.moonsikdang (첫 AAB 업로드 때 고정)
- 기본 언어: 한국어 · 앱 · 무료
- 카테고리: 식음료
- 짧은 설명 (80자): 오늘 뭐 먹지? 식권 뽑기·메뉴 월드컵·룰렛으로 메뉴 정하는 메뉴 자판기
- 자세한 설명: 위 App Store '설명' 그대로
- 그래픽 이미지 (1024×500): store/play_feature.png
- 휴대전화 스크린샷: store/play_01~04.png (1080×1920, 9:16)
- 앱 아이콘 (512×512): store/play_icon.png
- 개인정보처리방침: https://a2osoul-tracker.com/privacy.html
- 광고: 없음 · 대상 연령: 13세 이상 · 데이터 수집: 없음(로그인 없음, 알림은 기기 안 예약)
- 빌드: Actions → moonsikdang-android → Run workflow (upload 체크) → 아티팩트의 .aab
