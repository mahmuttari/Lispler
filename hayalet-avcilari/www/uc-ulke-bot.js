// Hayalet Avcıları: Dünya Turu ülke botlarının sıra numarası (saf veri).
// MSH5 (4 Aralık 2026): ülke botlarının koddan kurulan giysileri (aksesuar tablosu) kaldırıldı; avcılar yalnız Meshy modelidir.
// Ülke botu, bot'un Meshy modelini (avci-bot) kullanır. Bu dosya yalnız 3D önbellek anahtarındaki kostüm numarasını verir
// (1 tabanlı; 0 = ülkesiz genel bot): aynı ülke aynı numarayı alır, ülkeler önbellekte ayrı duruşlarla tutulur.
export const ULKE_BOT_KODLARI = ["TR", "UA", "PL", "DE", "GB", "FR", "IT", "ES", "MA", "DZ", "CI", "GH", "NG", "CD", "AO", "ZA", "MZ", "MG", "TZ", "UG", "KE", "ET", "SD", "EG", "YE", "SA", "PS", "IQ", "IR", "UZ", "AF", "PK", "IN", "BD", "MM", "TH", "MY", "ID", "PH", "VN", "CN", "KR", "JP", "RU", "CA", "US", "MX", "CO", "PE", "BR", "AR"];
export function ulkeBotNo(kod) {
  const i = ULKE_BOT_KODLARI.indexOf(String(kod || "").toUpperCase());
  return i < 0 ? 0 : i + 1;
}
export function ulkeBotKodu(no) { return ULKE_BOT_KODLARI[no - 1] || null; }
