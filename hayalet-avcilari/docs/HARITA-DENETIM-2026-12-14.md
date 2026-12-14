# Haritaların ChatGPT ile yeniden tasarımı (14 Aralık 2026)

Kapsam: Dünya Turu'nun 50 ülke haritası (Türkiye'nin elle tasarlanmış haritasına dokunulmadı). Her haritanın resmi ve nesne listesi ChatGPT'ye gönderildi; dizilimi, binalara giden yolları ve bina önü bordürlerini ChatGPT tasarladı. Araç (`araclar/harita_gpt.mjs`) yalnız uyguladı ve denetledi; kalan bulgular yine ChatGPT'ye düzelttirildi.

## Toplam

- Yeniden dizilen nesne: 1767. Kaldırılan süs: 277. Binalara bağlanan toprak yol: 682. Bordür parçası: 842 (yalnız bina ve meydan önlerinde, hat boyu en çok 320 px).
- Son denetimde bulgu: 0 (yolda, suda, üst üste, iç içe, sınır dışı, yolda bordür, yolsuz ana bina, kapanan geçiş).
- Düzeltme turuna giren ülke: 39.

## Ülkeler

| Ülke | Taşınan | Silinen | Yol | Bordür hattı | Bordür parçası | Red | Düzeltme turu | Bulgu |
|---|---|---|---|---|---|---|---|---|
| AF | 41 | 2 | 15 | 3 | 13 | 1 | 2 | 0 |
| AO | 36 | 4 | 14 | 5 | 17 | 0 | 1 | 0 |
| AR | 28 | 10 | 12 | 6 | 20 | 0 | 1 | 0 |
| BD | 46 | 9 | 14 | 6 | 18 | 0 | 1 | 0 |
| BR | 60 | 6 | 15 | 6 | 18 | 0 | 1 | 0 |
| CA | 36 | 5 | 14 | 6 | 18 | 0 | 1 | 0 |
| CD | 24 | 0 | 13 | 6 | 22 | 0 | 0 | 0 |
| CI | 19 | 2 | 12 | 5 | 14 | 2 | 0 | 0 |
| CN | 35 | 8 | 14 | 6 | 19 | 0 | 1 | 0 |
| CO | 36 | 2 | 14 | 3 | 11 | 0 | 1 | 0 |
| DE | 31 | 12 | 15 | 6 | 20 | 0 | 1 | 0 |
| DZ | 31 | 5 | 14 | 7 | 21 | 1 | 1 | 0 |
| EG | 31 | 1 | 12 | 4 | 13 | 1 | 1 | 0 |
| ES | 47 | 5 | 15 | 7 | 21 | 0 | 1 | 0 |
| ET | 23 | 2 | 15 | 5 | 15 | 0 | 1 | 0 |
| FR | 42 | 5 | 13 | 5 | 17 | 1 | 1 | 0 |
| GB | 22 | 0 | 13 | 7 | 21 | 2 | 1 | 0 |
| GH | 30 | 3 | 14 | 6 | 18 | 0 | 0 | 0 |
| ID | 34 | 12 | 14 | 4 | 11 | 2 | 1 | 0 |
| IN | 43 | 2 | 13 | 5 | 15 | 1 | 0 | 0 |
| IQ | 33 | 18 | 15 | 2 | 7 | 0 | 1 | 0 |
| IR | 47 | 11 | 12 | 7 | 23 | 0 | 1 | 0 |
| IT | 42 | 7 | 13 | 6 | 20 | 0 | 1 | 0 |
| JP | 19 | 2 | 12 | 4 | 19 | 0 | 0 | 0 |
| KE | 41 | 8 | 13 | 5 | 16 | 0 | 1 | 0 |
| KR | 45 | 4 | 15 | 5 | 18 | 0 | 0 | 0 |
| MA | 42 | 3 | 11 | 5 | 15 | 0 | 1 | 0 |
| MG | 32 | 10 | 15 | 5 | 15 | 0 | 1 | 0 |
| MM | 27 | 3 | 14 | 4 | 12 | 1 | 1 | 0 |
| MX | 45 | 4 | 13 | 5 | 15 | 0 | 0 | 0 |
| MY | 49 | 2 | 14 | 8 | 24 | 0 | 1 | 0 |
| MZ | 42 | 10 | 13 | 4 | 12 | 0 | 1 | 0 |
| NG | 30 | 4 | 13 | 6 | 17 | 2 | 0 | 0 |
| PE | 40 | 5 | 13 | 6 | 18 | 0 | 1 | 0 |
| PH | 43 | 4 | 15 | 6 | 19 | 0 | 1 | 0 |
| PK | 36 | 8 | 14 | 3 | 11 | 0 | 1 | 0 |
| PL | 35 | 4 | 15 | 5 | 22 | 0 | 1 | 0 |
| PS | 34 | 12 | 13 | 7 | 25 | 1 | 1 | 0 |
| RU | 21 | 3 | 15 | 5 | 15 | 1 | 1 | 0 |
| SA | 48 | 1 | 15 | 7 | 23 | 0 | 1 | 0 |
| SD | 31 | 7 | 13 | 5 | 15 | 2 | 0 | 0 |
| TH | 41 | 2 | 13 | 3 | 10 | 1 | 1 | 0 |
| TZ | 49 | 3 | 13 | 1 | 3 | 3 | 0 | 0 |
| UA | 21 | 1 | 13 | 6 | 19 | 1 | 1 | 0 |
| UG | 38 | 8 | 13 | 8 | 27 | 1 | 0 | 0 |
| US | 9 | 4 | 12 | 6 | 19 | 0 | 1 | 0 |
| UZ | 43 | 4 | 15 | 6 | 18 | 3 | 1 | 0 |
| VN | 33 | 15 | 15 | 5 | 16 | 0 | 1 | 0 |
| YE | 33 | 2 | 14 | 5 | 15 | 0 | 1 | 0 |
| ZA | 23 | 13 | 13 | 4 | 12 | 0 | 1 | 0 |

## Notlar

- Red: ChatGPT'nin verdiği ama oyunun kabul etmediği tek tek işlemler (çoğu geçit yakınına denk gelen bordür ucu); uygulanmadı.
- Yollar oyunda `zemin-katmani.js` (HB4/HB5) ile yamadaki `patikalar` alanından çizilir; kod yol seçmez.
- Klasik oyunun 30 bölümü bu tura girmedi.
- ChatGPT istemi `araclar/harita-gpt-istem.txt`; ülke başına istem, yanıt ve rapor `gorsel/harita-gpt/` altında.
