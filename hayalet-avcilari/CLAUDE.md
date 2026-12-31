# Hayalet Avcıları — kalıcı kurallar (kullanıcının kararları)

- Yanıtlar Türkçe ve ayrıntılı.
- **Görseller:** Oyundaki bütün görseller ChatGPT'ye ürettirilir (yerel Claude, `gorsel/YEREL-CLAUDE-SIRA.md` ve `gorsel/CHATGPT-ISTEMI-*.md`).
  Kodla çizilmiş görsel kalmaz; kod çizimi yalnız resim yüklenemezse yedek olarak durur. Bunu kullanıcının her seferinde söylemesine
  gerek yoktur (25 Kasım 2026). Kesim: `python3 araclar/gorsel_kes.py --ek` (bütün ek paftalar; eski görsellere dokunmaz) ya da
  `--ek R47 J02` (yalnız verilen paftalar; saniyeler sürer, bütün ek kesim artık dakikalar sürüyor).
  **Bulut oturumu Codex CLI ile doğrudan üretir (kullanıcı, 28 Kasım 2026: "Codex ile GPT'ye doğrudan bağlan, daha az maliyetli"):**
  `codex exec` görsel üretme aracı kullanıcının ChatGPT hesabıyla çalışır (API kredisi gerekmez). Paftalar için
  `python3 araclar/codex_gorsel.py <KOD…>` (istem dosyasındaki blok + ekler). Mac penceresi yedek yol.
  **Kullanıcı, 20 Aralık 2026: "Sen hiçbir şekilde görsel oluşturma. Bütün görselleri ChatGPT oluştursun. Yapay zeka eforunu da yüksek tut ChatGPT'de."** `codex_gorsel.py` her üretimde `model_reasoning_effort="high"` ile çalışır.
  Eski yol `araclar/chatgpt_uret.py` (OpenAI Images API) kredi yoksa `credit_balance_exhausted` döner.
- **İş bölümü (kullanıcı, 26 Kasım 2026):** "Hiçbir görseli sen hazırlama, tüm görsel işini ChatGPT'ye yaptır; sen yalnız
  yönet ve kodlamayı yaptır, en verimli şekilde çalış; akıl yürütme Fable, kodlama uygun gördüğün modeller." Claude görsel
  üretmez ya da çizmez (PIL, SVG, kod çizimi dahil). Yaptığı yalnız şunlar: ChatGPT istemini yazmak, gelen paftayı kesmek
  ve oyuna bağlatmak. Akıl yürüten işler (şartname, inceleme, hata ayıklama planı) Fable modeliyle alt ajana verilir. Kod
  Evren'e (deepseek-v4.1-flash, glm-5.3) ya da NVIDIA modellerine yazdırılır.
  **Güncelleme (kullanıcı, 30 Kasım 2026): "Fable'ı daha az kullan, daha verimli çalış."** Alt ajanlar varsayılan olarak Sonnet;
  Fable yalnız gerçekten zor akıl yürütmede (ör. kök nedeni belirsiz ölçüm gerektiren hata ayıklama). Görev tanımları kısa ve dar tutulur.
  **Güncelleme (kullanıcı, 3 Aralık 2026): "Limit azaldı, artık Fable kullanma."** Fable hiçbir işte kullanılmaz; alt ajanlar Sonnet (gerekirse Haiku).
- **Kod:** Oyun kodunu Evren yazar; Claude şartname, inceleme, sınama, commit ve belge işini yapar. Birkaç satırlık düzeltme doğrudan.
  Evren hesabı aynı anda en çok 1 istek kabul eder (26 Kasım 2026 akşamı ölçüldü; ikinci istek "model yoğun" hatası alır).
- **Yayın:** Kullanıcı açıkça **"yayınla"** demeden Play'e hiçbir şey yüklenmez, yayınlanmaz, incelemeye gönderilmez ("gönder",
  "hazırla" yayın izni değildir).
- Ses efektleri ElevenLabs ile. **Müzik YALNIZ Suno ile üretilir; ElevenLabs ile müzik üretilmez** (kullanıcı, 3 Aralık 2026: "Eleven Labs ile müzik üretme artık").
- **Müzik Suno PENCERESİNDEN üretilir ve üretimi Claude kendisi başlatır** (kullanıcı, 5 Aralık 2026: "Müzikleri pencereden üretiyorsun. Her defasında niye söylüyorum sana bunu? Suno penceresinden üreteceksin."). Tarif `araclar/SUNO-PENCERE-SIRA.md`'ye yazılır, dala gönderilir ve iş AYNI TURDA Mac'teki "Hayalet-avcıları görsel paftaları" oturumuna (Suno Chrome penceresini o kullanır) `send_message` ile iletilir. Bulut oturumunun o oturuma yazma izni yoksa bir aracı bulut oturumu (`create_session`, Sonnet) açılır, iletimi o yapar (izin kartını o çıkarır). Kullanıcıya "Mac'te üretilmeyi bekliyor" deyip bırakılmaz; Suno API'si yalnız kullanıcı isterse kullanılır.
- **Yasak çalgılar (kullanıcı, 3 Aralık 2026: "Zurna gibi bir ses var. Bütün müzikleri berbat ediyor. Bunu hiç kullanma artık."; "Başka böyle üflemeli tuhaf çalgı sesleri var, onları da kapat"):** Oyunun hiçbir müziğinde tiz, genizden, vızıltılı ya da tuhaf tınılı üflemeli çalgı olmaz. Yasak listesi: zurna, surnay/sorna/karnay, mizmar, mijwiz, mutbij, halk obuası (obua), suona, shehnai, nadaswaram, piri, taepyeongso, hichiriki, duduk, balaban, ghaita/rhaita/algaita, gayda/gaida, tulum, tulumlu ve tulumsuz her tür gayda (bagpipe, uilleann, zampogna, dudy, koza), hurdy-gurdy, launeddas, bombarde, crumhorn, shawm, kazoo, mızıka (harmonica), melodika, didgeridoo, akordeon/bandoneon ve klarnet. Suno istemine yazılmaz, **Exclude Styles**'a hepsi eklenir (`zurna, surnay, mizmar, shawm, oboe, suona, shehnai, piri, hichiriki, duduk, bagpipe, tulum, gaida, hurdy-gurdy, kazoo, harmonica, accordion, clarinet, didgeridoo, nasal reed, buzzing reed, shrill wind`). Ezgiyi telli ve yaylı yerel çalgılar taşır. Yumuşak flüt ailesi (ney, kaval, shakuhachi, quena, flüt) yalnız arka planda ve yumuşak tonda kullanılabilir. Bunlar da tiz ya da tuhaf duyulursa çıkarılır. Yasak bir çalgı duyulan müzik oyuna konmaz; oyunda varsa yeniden üretilir. **Tek istisna, Türkiye potporisi** (kullanıcı, 3 Aralık 2026: "Bağlama çok baskın. Türk müziğinde biraz daha çeşitlendir. Kemençe girsin, tulum girsin ama boğmasın."): TR'de tulum yalnız horon bölümünde kısa, uzak ve kısık bir dem olarak kullanılabilir, öncü olmaz; TR Exclude'una `tulum`/`bagpipe` yazılmaz. Zurna ve öteki yasaklar TR'de de geçerlidir. TR'de bağlama baskın olmaz; öncü çalgı bölümden bölüme değişir (kanun, ud, kemençe, tambur).
- **Kredisiz araçlar önce (kullanıcı, 3 Aralık 2026: "Bu tür görevler için araçlar oluştur, kredi tüketmeden hallet"):** tekrarlanan işler için
  betik yazılır ve kullanılır; dış hizmet (Meshy, Codex, Evren) ve alt ajan ancak araçla yapılamayan işe harcanır. Model işlerinde
  `araclar/MODEL-ARACLARI.md` (pafta kesme, renk, 6 açı render, siluet puanı, GLB denetimi). **Araçlar Meshy'siz, Blender'da** yapılır.
- Gizli anahtarlar hiçbir dosyaya, commit'e ya da sohbete yazılmaz.
- **Hareket (kullanıcı, 20 Aralık 2026: "Böyle şeyler animasyonlu olsun. Sabit hiçbir şey istemiyorum."):** süsler, simgeler ve oyundaki efektler sabit durmaz; ChatGPT resmi kodla oynatılır (büyüme, süzülme, parıltı), yeni çizim yapılmaz.
