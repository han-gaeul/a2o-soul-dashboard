// 문식당 홈 화면 위젯 — '오늘의 메뉴' (점심·저녁·야식 시간대마다 바뀜, 같은 날·같은 시간대엔 같은 메뉴)
// 서버·앱 데이터 없이 위젯 혼자 계산 (메뉴 목록은 아래에 들어 있음). 누르면 앱이 열림.
import WidgetKit
import SwiftUI

struct Dish { let ko: String; let en: String; let emo: String }

enum Meal: String { case lunch, dinner, night
  static func at(_ d: Date) -> Meal {
    let h = Calendar.current.component(.hour, from: d)
    return (h >= 21 || h < 4) ? .night : (h >= 15 ? .dinner : .lunch)
  }
  var ko: String { switch self { case .lunch: return "점심"; case .dinner: return "저녁"; case .night: return "야식" } }
  var en: String { switch self { case .lunch: return "Lunch"; case .dinner: return "Dinner"; case .night: return "Late night" } }
}

let MENUS: [Meal: [Dish]] = [
  .lunch: [
    Dish(ko: "김치찌개", en: "Kimchi stew", emo: "🍲"), Dish(ko: "된장찌개", en: "Doenjang stew", emo: "🍲"), Dish(ko: "순두부찌개", en: "Soft tofu stew", emo: "🍲"),
    Dish(ko: "제육볶음", en: "Spicy pork", emo: "🍖"), Dish(ko: "비빔밥", en: "Bibimbap", emo: "🍚"), Dish(ko: "칼국수", en: "Kalguksu", emo: "🍜"),
    Dish(ko: "짜장면", en: "Jjajangmyeon", emo: "🍜"), Dish(ko: "짬뽕", en: "Jjamppong", emo: "🍜"), Dish(ko: "돈가스", en: "Tonkatsu", emo: "🍱"),
    Dish(ko: "초밥", en: "Sushi", emo: "🍣"), Dish(ko: "라멘", en: "Ramen", emo: "🍜"), Dish(ko: "쌀국수", en: "Pho", emo: "🍜"),
    Dish(ko: "김밥", en: "Gimbap", emo: "🍙"), Dish(ko: "떡볶이", en: "Tteokbokki", emo: "🌶️"), Dish(ko: "파스타", en: "Pasta", emo: "🍝"),
    Dish(ko: "햄버거", en: "Burger", emo: "🍔"), Dish(ko: "샌드위치", en: "Sandwich", emo: "🥪"), Dish(ko: "카레라이스", en: "Curry rice", emo: "🍛"),
    Dish(ko: "냉면", en: "Naengmyeon", emo: "🍜"), Dish(ko: "국밥", en: "Gukbap", emo: "🍲"), Dish(ko: "포케", en: "Poke bowl", emo: "🥗"),
    Dish(ko: "우동", en: "Udon", emo: "🍜"), Dish(ko: "덮밥", en: "Rice bowl", emo: "🍚"), Dish(ko: "부대찌개", en: "Budae jjigae", emo: "🍲")],
  .dinner: [
    Dish(ko: "삼겹살", en: "Samgyeopsal", emo: "🥓"), Dish(ko: "치킨", en: "Fried chicken", emo: "🍗"), Dish(ko: "피자", en: "Pizza", emo: "🍕"),
    Dish(ko: "갈비탕", en: "Galbitang", emo: "🍲"), Dish(ko: "닭갈비", en: "Dakgalbi", emo: "🍗"), Dish(ko: "마라탕", en: "Malatang", emo: "🌶️"),
    Dish(ko: "샤브샤브", en: "Shabu-shabu", emo: "🍲"), Dish(ko: "스테이크", en: "Steak", emo: "🥩"), Dish(ko: "초밥", en: "Sushi", emo: "🍣"),
    Dish(ko: "탕수육", en: "Sweet & sour pork", emo: "🍖"), Dish(ko: "족발", en: "Jokbal", emo: "🍖"), Dish(ko: "곱창", en: "Gopchang", emo: "🔥"),
    Dish(ko: "김치찜", en: "Braised kimchi", emo: "🍲"), Dish(ko: "감자탕", en: "Gamjatang", emo: "🍲"), Dish(ko: "타코", en: "Tacos", emo: "🌮"),
    Dish(ko: "커리", en: "Curry", emo: "🍛"), Dish(ko: "파스타", en: "Pasta", emo: "🍝"), Dish(ko: "불고기", en: "Bulgogi", emo: "🍖")],
  .night: [
    Dish(ko: "치킨", en: "Fried chicken", emo: "🍗"), Dish(ko: "라면", en: "Ramyeon", emo: "🍜"), Dish(ko: "떡볶이", en: "Tteokbokki", emo: "🌶️"),
    Dish(ko: "족발", en: "Jokbal", emo: "🍖"), Dish(ko: "피자", en: "Pizza", emo: "🍕"), Dish(ko: "닭발", en: "Chicken feet", emo: "🌶️"),
    Dish(ko: "순대", en: "Sundae", emo: "🌭"), Dish(ko: "컵라면", en: "Cup noodles", emo: "🍜"), Dish(ko: "핫도그", en: "Corn dog", emo: "🌭"),
    Dish(ko: "어묵탕", en: "Fish cake soup", emo: "🍢"), Dish(ko: "보쌈", en: "Bossam", emo: "🍖"), Dish(ko: "편의점 야식 세트", en: "Convenience store snacks", emo: "🏪")]
]

func dish(for d: Date) -> (Meal, Dish) {
  let m = Meal.at(d)
  var day = Calendar.current.startOfDay(for: d)
  if m == .night && Calendar.current.component(.hour, from: d) < 4 { day = day.addingTimeInterval(-86400) }  // 새벽은 전날 야식
  let comps = Calendar.current.dateComponents([.year, .month, .day], from: day)
  var h: UInt64 = 1469598103934665603
  for b in "\(comps.year!)-\(comps.month!)-\(comps.day!)-\(m.rawValue)".utf8 { h = (h ^ UInt64(b)) &* 1099511628211 }
  let list = MENUS[m]!
  return (m, list[Int(h % UInt64(list.count))])
}

struct Entry: TimelineEntry { let date: Date; let meal: Meal; let dish: Dish }

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> Entry { let (m, d) = dish(for: Date()); return Entry(date: Date(), meal: m, dish: d) }
  func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(placeholder(in: context)) }
  func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
    let cal = Calendar.current, now = Date()
    var dates: [Date] = [now]
    for dayOff in 0...1 {  // 다음 바뀌는 시각들: 04시·15시·21시
      let base = cal.startOfDay(for: now).addingTimeInterval(Double(dayOff) * 86400)
      for h in [4, 15, 21] { let t = base.addingTimeInterval(Double(h) * 3600); if t > now { dates.append(t) } }
    }
    let entries = dates.prefix(6).map { d -> Entry in let (m, x) = dish(for: d); return Entry(date: d, meal: m, dish: x) }
    completion(Timeline(entries: entries, policy: .atEnd))
  }
}

let KO = (Locale.preferredLanguages.first ?? "ko").hasPrefix("ko")
let LAV = Color(red: 0.925, green: 0.902, blue: 1.0), INK = Color(red: 0.18, green: 0.12, blue: 0.48), PUR = Color(red: 0.42, green: 0.30, blue: 0.96)

struct MoonWidgetView: View {
  @Environment(\.widgetFamily) var family
  let e: Entry
  var body: some View {
    let name = KO ? e.dish.ko : e.dish.en
    let head = KO ? "오늘 \(e.meal.ko)은" : "Today's \(e.meal.en.lowercased())"
    Group {
      if family == .systemSmall {
        VStack(alignment: .leading, spacing: 4) {
          Text("🌙 " + (KO ? "문식당" : "Moon Sikdang")).font(.caption2.weight(.bold)).foregroundColor(PUR)
          Spacer(minLength: 0)
          Text(e.dish.emo).font(.system(size: 38))
          Text(head).font(.caption).foregroundColor(INK.opacity(0.7))
          Text(name).font(.system(size: 20, weight: .heavy)).foregroundColor(INK).minimumScaleFactor(0.6).lineLimit(2)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
      } else {
        HStack(spacing: 14) {
          Text(e.dish.emo).font(.system(size: 60))
          VStack(alignment: .leading, spacing: 4) {
            Text("🌙 " + (KO ? "문식당 · 오늘의 메뉴" : "Moon Sikdang · Today's pick")).font(.caption.weight(.bold)).foregroundColor(PUR)
            Text(head).font(.subheadline).foregroundColor(INK.opacity(0.7))
            Text(name).font(.system(size: 26, weight: .heavy)).foregroundColor(INK).minimumScaleFactor(0.6).lineLimit(1)
            Text(KO ? "눌러서 다시 뽑기" : "Tap to pull again").font(.caption2).foregroundColor(INK.opacity(0.55))
          }
          Spacer(minLength: 0)
        }.frame(maxWidth: .infinity, maxHeight: .infinity)
      }
    }
    .containerBackground(LAV, for: .widget)
  }
}

@main
struct MoonWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "MoonWidget", provider: Provider()) { e in MoonWidgetView(e: e) }
      .configurationDisplayName("오늘의 메뉴")
      .description("점심·저녁·야식 시간마다 메뉴를 하나 골라 드려요")
      .supportedFamilies([.systemSmall, .systemMedium])
  }
}
