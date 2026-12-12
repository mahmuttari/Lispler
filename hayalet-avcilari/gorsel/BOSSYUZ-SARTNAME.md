# Hayalet Avcıları: boss yüz ifadeleri (BY01–BY13)

Hazırlandı: 5 Aralık 2026 (BYZ1). Kullanıcının isteği: *"Bölüm sonu boss yüz ifadesi daha sempatik ve hareketli olsun; kovalarken sempatik bir kızgınlık,
dururken farklı gibi, daha hareketli bir yapısı olsun."* İki katman: (A) kodla canlılık: `www/boss-yuz.js` (durum makinesi, yumuşak geçiş, ez-uzat, öne eğilme, nefes,
bakınma, şişme, titreme); (B) bu paftalar: boss resminin beş ifade karesi.

## Kapsam

- Her satır (51 ülke bossu + klasik boss) × 5 ifade = 52 × 5 = **260 resim**. Anahtarlar: Dünya Turu'nda `boss-<KOD>-kovala|bekle|kirp|aci|ofke`, klasikte
  `hayalet-boss-kovala|bekle|kirp|aci|ofke` (ASCII: "kırp" → kirp, "acı" → aci, "öfke" → ofke).
- **Kovalama:** sempatik kızgınlık (çatık ama sevimli kaş, kabarık yanak, somurtma; diş yok). Oyuncuya doğru hızlı giderken.
- **Bekleme:** meraklı ve haylaz (bir göz kırpık, tek kaş havada, çarpık gülümseme). Dururken ya da yavaşken.
- **Kırpma:** bekleme yüzü, iki göz mutlu kemer gibi kapalı. Hem göz kırpma hem kıkırdama sallantısı için (kovalarken boss kırpmaz: bakışı kilitli).
- **Acı:** gözler ">" "<", ağız geniş "vaay"; vurulunca 0,3 sn.
- **Öfke:** kovalamanın çok kızgın hâli (öfke evresi: can %25'in altı); yine sevimli.
- Gövde, renk, kostüm, boyut ve konum örnek resimle BİREBİR aynıdır (resim kodla örneğin yerine geçer); yalnız yüz değişir. Örnek = oyunda görünen boss resmi.
- Ülke resimleri tembel yüklenir (`gorsel.js _ULKE_TEMBEL`); uzun kenar 256 px.

## Kurallar

- Bayrak, yazı, dinî simge ve yapı, silah, insan yüzü yok; örnekteki kostüm aynen kalır (yeni öğe eklenmez; gözyaşı, ter, yıldız, kıvılcım yok).
- Pafta 1536 × 1024, saydam; **5 sütun × 4 satır** (hücre 307 × 256). Her satır bir boss; sütunlar: kovala, bekle, kirp, aci, ofke. 13 pafta × 4 satır = 52 satır
  = 51 ülke + klasik (BY13 son satırı klasik).
- Her resim tek parça, hücresinin ortasında, her kenarda en az 20 px boşluk, öğeler birbirine değmez.

## Ülke tablosu

| Kod | Ülke | Pafta |
|---|---|---|
| TR | Türkiye | BY01 |
| UA | Ukrayna | BY01 |
| PL | Polonya | BY01 |
| DE | Almanya | BY01 |
| GB | Birleşik Krallık | BY02 |
| FR | Fransa | BY02 |
| IT | İtalya | BY02 |
| ES | İspanya | BY02 |
| MA | Fas | BY03 |
| DZ | Cezayir | BY03 |
| CI | Fildişi Sahili | BY03 |
| GH | Gana | BY03 |
| NG | Nijerya | BY04 |
| CD | Kongo DC | BY04 |
| AO | Angola | BY04 |
| ZA | Güney Afrika | BY04 |
| MZ | Mozambik | BY05 |
| MG | Madagaskar | BY05 |
| TZ | Tanzanya | BY05 |
| UG | Uganda | BY05 |
| KE | Kenya | BY06 |
| ET | Etiyopya | BY06 |
| SD | Sudan | BY06 |
| EG | Mısır | BY06 |
| YE | Yemen | BY07 |
| SA | Suudi Arabistan | BY07 |
| PS | Filistin | BY07 |
| IQ | Irak | BY07 |
| IR | İran | BY08 |
| UZ | Özbekistan | BY08 |
| AF | Afganistan | BY08 |
| PK | Pakistan | BY08 |
| IN | Hindistan | BY09 |
| BD | Bangladeş | BY09 |
| MM | Myanmar | BY09 |
| TH | Tayland | BY09 |
| MY | Malezya | BY10 |
| ID | Endonezya | BY10 |
| PH | Filipinler | BY10 |
| VN | Vietnam | BY10 |
| CN | Çin | BY11 |
| KR | Güney Kore | BY11 |
| JP | Japonya | BY11 |
| RU | Rusya | BY11 |
| CA | Kanada | BY12 |
| US | ABD | BY12 |
| MX | Meksika | BY12 |
| CO | Kolombiya | BY12 |
| PE | Peru | BY13 |
| BR | Brezilya | BY13 |
| AR | Arjantin | BY13 |
| GENEL | Klasik oyun | BY13 |
