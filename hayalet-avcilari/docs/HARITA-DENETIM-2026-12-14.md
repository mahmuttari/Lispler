# Harita denetimi ve yeniden kurulum (14 Aralık 2026)

Kapsam: Dünya Turu'nun 51 ülke haritası. Her harita mevcut haliyle (üretim + o günkü yama) açıldı, denetlendi, düzeltildi ve çakışan nesneler ayrıldı, binalara patika açıldı ve bina önlerine ülkenin kendi kitinden kısa bordür parçaları kondu. Araç: `araclar/harita_butun.mjs` (kodu Claude API, Fable 5.2 yazdı).

## Toplam

- Önce bulgu: 328 (yolun üstünde nesne 187, üst üste binen 31, görüntüsü iç içe giren 98, suda duran 2, yolun üstünde bordür 10, sınır dışı 0, köprü dibinde 0, ölçek 0).
- Sonra bulgu: 0. Taşınan nesne: 318. Düzeltilemeyen: 0.
- Kurulan bordür parçası: 476 (yalnız bina önlerinde; Türkiye'nin elle tasarlanmış kiti korundu).

## Ortak kurallar (bütünlük)

- Bordür yol boyunca sürekli döşenmez; yalnız yola yakın binaların (ev, yapı) önünde kısa parçalar halinde durur. Geçişler açık kalır.
- Yolsuz ana binalara (ülke sembolleri, 3B objeler, yapılar, evler) ana yoldan hafif kıvrımlı patika açılır; patika suya ve başka nesnelerin içine girmez, harita başına en çok 16 tane (oyun kodu: zemin-katmani.js, HB4).
- Yolun üstünde, suda, üst üste ya da görüntüsü %30'dan fazla iç içe duran nesne en yakın boş yere alındı; dere yakası değiştirilmedi.

## Ülkeler

| Ülke | Önce | Yolda | Üst üste | Suda | Taşınan | Sonra | Gövde | Uç | Direk | Lamba | Koşu |
|---|---|---|---|---|---|---|---|---|---|---|---|
| AF | 8 | 5 | 0 | 0 | 8 | 0 | 4 | 1 | 0 | 1 | 2 |
| AO | 4 | 4 | 0 | 0 | 4 | 0 | 5 | 0 | 2 | 3 | 1 |
| AR | 5 | 4 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 2 | 0 |
| BD | 3 | 3 | 0 | 0 | 3 | 0 | 6 | 1 | 3 | 2 | 2 |
| BR | 9 | 5 | 1 | 0 | 9 | 0 | 4 | 0 | 0 | 1 | 2 |
| CA | 4 | 2 | 0 | 0 | 4 | 0 | 10 | 1 | 3 | 1 | 3 |
| CD | 5 | 3 | 0 | 0 | 4 | 0 | 7 | 0 | 2 | 1 | 3 |
| CI | 6 | 4 | 0 | 1 | 6 | 0 | 6 | 0 | 1 | 1 | 3 |
| CN | 8 | 6 | 0 | 0 | 8 | 0 | 10 | 4 | 1 | 4 | 5 |
| CO | 5 | 3 | 1 | 0 | 5 | 0 | 8 | 1 | 2 | 0 | 2 |
| DE | 8 | 4 | 1 | 0 | 8 | 0 | 9 | 0 | 3 | 1 | 3 |
| DZ | 6 | 3 | 0 | 1 | 6 | 0 | 3 | 1 | 0 | 1 | 1 |
| EG | 5 | 2 | 0 | 0 | 5 | 0 | 7 | 2 | 2 | 3 | 3 |
| ES | 4 | 2 | 0 | 0 | 4 | 0 | 4 | 1 | 0 | 0 | 2 |
| ET | 3 | 1 | 1 | 0 | 3 | 0 | 4 | 2 | 1 | 1 | 2 |
| FR | 10 | 6 | 2 | 0 | 10 | 0 | 8 | 2 | 1 | 1 | 4 |
| GB | 9 | 5 | 1 | 0 | 9 | 0 | 17 | 4 | 3 | 2 | 5 |
| GH | 4 | 4 | 0 | 0 | 4 | 0 | 6 | 2 | 0 | 0 | 3 |
| ID | 6 | 4 | 0 | 0 | 6 | 0 | 0 | 0 | 0 | 1 | 0 |
| IN | 6 | 5 | 0 | 0 | 6 | 0 | 2 | 0 | 0 | 0 | 1 |
| IQ | 6 | 4 | 1 | 0 | 6 | 0 | 6 | 1 | 0 | 1 | 3 |
| IR | 8 | 3 | 1 | 0 | 8 | 0 | 12 | 0 | 2 | 3 | 4 |
| IT | 6 | 3 | 1 | 0 | 6 | 0 | 6 | 1 | 2 | 0 | 2 |
| JP | 4 | 2 | 0 | 0 | 3 | 0 | 13 | 2 | 3 | 3 | 4 |
| KE | 6 | 4 | 2 | 0 | 6 | 0 | 5 | 1 | 1 | 1 | 2 |
| KR | 10 | 6 | 1 | 0 | 10 | 0 | 14 | 3 | 4 | 3 | 6 |
| MA | 5 | 3 | 0 | 0 | 3 | 0 | 4 | 0 | 0 | 2 | 2 |
| MG | 8 | 3 | 0 | 0 | 5 | 0 | 2 | 1 | 1 | 2 | 1 |
| MM | 10 | 6 | 0 | 0 | 10 | 0 | 4 | 0 | 2 | 0 | 1 |
| MX | 7 | 4 | 0 | 0 | 7 | 0 | 12 | 0 | 3 | 3 | 5 |
| MY | 5 | 3 | 1 | 0 | 5 | 0 | 10 | 3 | 2 | 3 | 4 |
| MZ | 6 | 3 | 1 | 0 | 6 | 0 | 4 | 0 | 1 | 0 | 2 |
| NG | 4 | 3 | 1 | 0 | 4 | 0 | 2 | 0 | 0 | 0 | 1 |
| PE | 10 | 4 | 0 | 0 | 10 | 0 | 2 | 1 | 0 | 1 | 1 |
| PH | 8 | 5 | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 1 | 0 |
| PK | 8 | 5 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 1 | 0 |
| PL | 8 | 6 | 1 | 0 | 8 | 0 | 12 | 1 | 2 | 2 | 4 |
| PS | 8 | 2 | 0 | 0 | 8 | 0 | 15 | 2 | 3 | 3 | 5 |
| RU | 5 | 3 | 2 | 0 | 5 | 0 | 10 | 0 | 1 | 1 | 3 |
| SA | 7 | 3 | 1 | 0 | 7 | 0 | 5 | 2 | 0 | 3 | 2 |
| SD | 7 | 3 | 1 | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 |
| TH | 7 | 4 | 1 | 0 | 7 | 0 | 4 | 2 | 0 | 1 | 2 |
| TR | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| TZ | 8 | 5 | 0 | 0 | 8 | 0 | 2 | 0 | 1 | 2 | 1 |
| UA | 4 | 3 | 0 | 0 | 4 | 0 | 3 | 0 | 1 | 1 | 1 |
| UG | 6 | 5 | 1 | 0 | 6 | 0 | 7 | 0 | 0 | 1 | 3 |
| US | 5 | 4 | 1 | 0 | 5 | 0 | 3 | 0 | 1 | 2 | 1 |
| UZ | 8 | 3 | 1 | 0 | 8 | 0 | 6 | 1 | 1 | 1 | 3 |
| VN | 8 | 5 | 2 | 0 | 8 | 0 | 5 | 0 | 2 | 2 | 2 |
| YE | 4 | 3 | 0 | 0 | 4 | 0 | 7 | 1 | 3 | 0 | 2 |
| ZA | 12 | 2 | 4 | 0 | 12 | 0 | 5 | 1 | 1 | 1 | 2 |

## Kapsam dışı ve bilinen sınırlar

- Klasik oyunun 30 bölümü yolsuz ve tohumla üretiliyor; bu turda denetlenmedi.
- Blender'daki Türkiye sahnesi (7 bölge, 6 dere, 6 köprü) oyuna bağlı değil; bu turda ona dokunulmadı.
- Ölçek kuralı yalnız aşırı uçları (sembol > 150 px ya da < 30 px, süs > 170 px) yakalar; ince oran beğenisi gözle bakılmalı.
- Değişiklikler yerelde; web'e gönderilmedi.

Ayrıntı: `gorsel/harita-denetim/XX-once.json`, `XX-sonra.json` (taşınan nesnelerin eski ve yeni yeri), `XX-karsilastirma.png`.
