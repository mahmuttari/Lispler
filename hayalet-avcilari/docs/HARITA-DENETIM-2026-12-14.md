# Harita denetimi ve yeniden kurulum (14 Aralık 2026)

Kapsam: Dünya Turu'nun 51 ülke haritası. Her harita mevcut haliyle (üretim + o günkü yama) açıldı, denetlendi, düzeltildi ve yolun iki yanına ülkenin kendi bordür kitiyle aynı kurallarla yol sınırı kuruldu. Araç: `araclar/harita_butun.mjs` (kodu Claude API, Fable 5.2 yazdı).

## Toplam

- Önce bulgu: 230 (yolun üstünde nesne 187, üst üste binen 31, suda duran 2, yolun üstünde bordür 10, sınır dışı 0, köprü dibinde 0, ölçek 0).
- Sonra bulgu: 0. Taşınan nesne: 220. Düzeltilemeyen: 0.
- Kurulan bordür parçası: 6606 (50 ülke; Türkiye'nin elle tasarlanmış kiti korundu, yalnız yola taşan 2 parçası kaldırıldı).

## Ortak kurallar (bütünlük)

- Bordür yol kenarından 30 px dışarıda, yolu izleyerek döner; gövde `01`, her dördüncü parça çiçekli `07`, uçlarda bitiş başlığı `04`, patika girişlerinde kapı ayağı `10`, köşelerde kısa direk `08`, 520 px'te bir şaşırtmalı sokak lambası `09`.
- Dere ve köprülerin 105 px yakınında, patika girişlerinde, arena kapısında, doğuş noktasında ve yapıların önünde bordür kesilir.
- Yolun üstünde, suda ya da üst üste duran nesne en yakın boş yere alındı; dere yakası değiştirilmedi. Yuva, ev ve sandık ancak başka çare yoksa taşındı.

## Ülkeler

| Ülke | Önce | Yolda | Üst üste | Suda | Taşınan | Sonra | Gövde | Uç | Direk | Lamba | Koşu |
|---|---|---|---|---|---|---|---|---|---|---|---|
| AF | 5 | 5 | 0 | 0 | 5 | 0 | 54 | 19 | 17 | 7 | 14 |
| AO | 4 | 4 | 0 | 0 | 4 | 0 | 79 | 20 | 28 | 10 | 16 |
| AR | 4 | 4 | 0 | 0 | 4 | 0 | 59 | 24 | 15 | 9 | 18 |
| BD | 3 | 3 | 0 | 0 | 3 | 0 | 51 | 14 | 19 | 10 | 12 |
| BR | 6 | 5 | 1 | 0 | 6 | 0 | 64 | 22 | 16 | 9 | 16 |
| CA | 2 | 2 | 0 | 0 | 2 | 0 | 93 | 14 | 21 | 10 | 18 |
| CD | 4 | 3 | 0 | 0 | 3 | 0 | 99 | 23 | 24 | 10 | 20 |
| CI | 5 | 4 | 0 | 1 | 5 | 0 | 53 | 21 | 16 | 8 | 15 |
| CN | 6 | 6 | 0 | 0 | 6 | 0 | 78 | 26 | 24 | 8 | 18 |
| CO | 4 | 3 | 1 | 0 | 4 | 0 | 124 | 29 | 26 | 7 | 21 |
| DE | 5 | 4 | 1 | 0 | 5 | 0 | 110 | 20 | 31 | 10 | 19 |
| DZ | 4 | 3 | 0 | 1 | 4 | 0 | 84 | 23 | 19 | 9 | 18 |
| EG | 2 | 2 | 0 | 0 | 2 | 0 | 84 | 30 | 20 | 10 | 21 |
| ES | 2 | 2 | 0 | 0 | 2 | 0 | 62 | 25 | 22 | 8 | 18 |
| ET | 2 | 1 | 1 | 0 | 2 | 0 | 97 | 23 | 21 | 8 | 19 |
| FR | 8 | 6 | 2 | 0 | 8 | 0 | 60 | 23 | 17 | 9 | 17 |
| GB | 6 | 5 | 1 | 0 | 6 | 0 | 113 | 22 | 24 | 11 | 19 |
| GH | 4 | 4 | 0 | 0 | 4 | 0 | 83 | 19 | 23 | 7 | 16 |
| ID | 4 | 4 | 0 | 0 | 4 | 0 | 50 | 17 | 11 | 6 | 13 |
| IN | 5 | 5 | 0 | 0 | 5 | 0 | 56 | 27 | 15 | 9 | 18 |
| IQ | 5 | 4 | 1 | 0 | 5 | 0 | 73 | 20 | 15 | 7 | 17 |
| IR | 4 | 3 | 1 | 0 | 4 | 0 | 104 | 22 | 22 | 7 | 21 |
| IT | 4 | 3 | 1 | 0 | 4 | 0 | 89 | 25 | 22 | 9 | 18 |
| JP | 3 | 2 | 0 | 0 | 2 | 0 | 126 | 25 | 24 | 12 | 22 |
| KE | 6 | 4 | 2 | 0 | 6 | 0 | 91 | 24 | 22 | 9 | 16 |
| KR | 7 | 6 | 1 | 0 | 7 | 0 | 71 | 24 | 18 | 7 | 17 |
| MA | 5 | 3 | 0 | 0 | 3 | 0 | 53 | 23 | 16 | 10 | 16 |
| MG | 6 | 3 | 0 | 0 | 3 | 0 | 65 | 21 | 25 | 11 | 17 |
| MM | 6 | 6 | 0 | 0 | 6 | 0 | 77 | 22 | 21 | 10 | 19 |
| MX | 4 | 4 | 0 | 0 | 4 | 0 | 69 | 18 | 19 | 11 | 20 |
| MY | 4 | 3 | 1 | 0 | 4 | 0 | 82 | 20 | 25 | 7 | 18 |
| MZ | 4 | 3 | 1 | 0 | 4 | 0 | 85 | 23 | 22 | 10 | 19 |
| NG | 4 | 3 | 1 | 0 | 4 | 0 | 87 | 25 | 21 | 8 | 20 |
| PE | 4 | 4 | 0 | 0 | 4 | 0 | 82 | 18 | 21 | 6 | 16 |
| PH | 5 | 5 | 0 | 0 | 5 | 0 | 92 | 18 | 17 | 8 | 18 |
| PK | 6 | 5 | 0 | 0 | 5 | 0 | 92 | 27 | 21 | 10 | 21 |
| PL | 7 | 6 | 1 | 0 | 7 | 0 | 105 | 21 | 17 | 9 | 22 |
| PS | 2 | 2 | 0 | 0 | 2 | 0 | 102 | 20 | 18 | 9 | 18 |
| RU | 5 | 3 | 2 | 0 | 5 | 0 | 100 | 24 | 16 | 9 | 21 |
| SA | 4 | 3 | 1 | 0 | 4 | 0 | 75 | 25 | 15 | 9 | 16 |
| SD | 4 | 3 | 1 | 0 | 4 | 0 | 47 | 14 | 15 | 9 | 13 |
| TH | 5 | 4 | 1 | 0 | 5 | 0 | 85 | 26 | 22 | 9 | 17 |
| TR | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| TZ | 5 | 5 | 0 | 0 | 5 | 0 | 54 | 24 | 16 | 9 | 18 |
| UA | 3 | 3 | 0 | 0 | 3 | 0 | 93 | 16 | 23 | 8 | 17 |
| UG | 6 | 5 | 1 | 0 | 6 | 0 | 104 | 20 | 25 | 7 | 19 |
| US | 5 | 4 | 1 | 0 | 5 | 0 | 90 | 18 | 19 | 7 | 19 |
| UZ | 4 | 3 | 1 | 0 | 4 | 0 | 77 | 27 | 20 | 10 | 23 |
| VN | 7 | 5 | 2 | 0 | 7 | 0 | 90 | 26 | 22 | 8 | 21 |
| YE | 3 | 3 | 0 | 0 | 3 | 0 | 74 | 21 | 16 | 7 | 15 |
| ZA | 6 | 2 | 4 | 0 | 6 | 0 | 76 | 23 | 22 | 9 | 18 |

## Kapsam dışı ve bilinen sınırlar

- Klasik oyunun 30 bölümü yolsuz ve tohumla üretiliyor; bu turda denetlenmedi.
- Blender'daki Türkiye sahnesi (7 bölge, 6 dere, 6 köprü) oyuna bağlı değil; bu turda ona dokunulmadı.
- Ölçek kuralı yalnız aşırı uçları (sembol > 150 px ya da < 30 px, süs > 170 px) yakalar; ince oran beğenisi gözle bakılmalı.
- Bordür parçaları üç çeyrek bakışla çizildiği için dik inen yol parçalarında hafif şerit görünebilir.
- Değişiklikler yerelde; web'e gönderilmedi.

Ayrıntı: `gorsel/harita-denetim/XX-once.json`, `XX-sonra.json` (taşınan nesnelerin eski ve yeni yeri), `XX-karsilastirma.png`.
