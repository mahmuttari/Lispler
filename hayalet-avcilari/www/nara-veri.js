// NARA1/NARA2: avcı coşku ve iddia sözleri (kullanıcı: "Her karakter hikayede arasına katıldığı ülke dilinde coşku cümleleri kullansın";
// "Bunları arttıralım iddialı konuşmalarla ... çocuklara uygun, hafif gençlere uygun"). Metin: Gemini (12 Ara 2026), denetim ve 5 dile
// anlam çevirisi: Claude API; ses: ElevenLabs eleven_v3, avcıya özgü ses. an: yaklasma | elit | iddia | zafer | baslangic.
// dil: sözün dili (ISO); anlam: oyun dillerinde anlamı. Bu dosya üretilir; elle düzenleme.
const NARA_VERI = {
 "kinkin": [
  {
   "yazi": "Haydi bakalım!",
   "tr": "Haydi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-1.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Haydi bakalım!",
    "en": "Here we go!",
    "es": "¡Vamos allá!",
    "zh": "来吧！",
    "hi": "चलो शुरू करें!",
    "ar": "هيا بنا!"
   }
  },
  {
   "yazi": "Beni yakalayamazsın!",
   "tr": "Beni yakalayamazsın!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-2.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Beni yakalayamazsın!",
    "en": "You can't catch me!",
    "es": "¡No puedes atraparme!",
    "zh": "你抓不到我！",
    "hi": "तुम मुझे नहीं पकड़ सकते!",
    "ar": "لن تمسك بي!"
   }
  },
  {
   "yazi": "Şimşek gibi geldim!",
   "tr": "Şimşek gibi geldim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-3.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Şimşek gibi geldim!",
    "en": "Here like lightning!",
    "es": "¡Llegué como un rayo!",
    "zh": "我像闪电一样来了！",
    "hi": "बिजली जैसी रफ़्तार से हाज़िर!",
    "ar": "جئتُ كالبرق!"
   }
  },
  {
   "yazi": "Sıra bende!",
   "tr": "Sıra bende!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-4.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Sıra bende!",
    "en": "My turn!",
    "es": "¡Me toca!",
    "zh": "轮到我了！",
    "hi": "अब मेरी बारी!",
    "ar": "دوري الآن!"
   }
  },
  {
   "yazi": "Işık hızında!",
   "tr": "Işık hızında!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-5.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Işık hızında!",
    "en": "At light speed!",
    "es": "¡A la velocidad de la luz!",
    "zh": "光速前进！",
    "hi": "रोशनी की रफ़्तार से!",
    "ar": "بسرعة الضوء!"
   }
  },
  {
   "yazi": "Hodri meydan!",
   "tr": "Hodri meydan!",
   "an": "elit",
   "ses": "sfx/nara/kinkin-6.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Hodri meydan!",
    "en": "Bring it on!",
    "es": "¡A ver quién puede!",
    "zh": "放马过来！",
    "hi": "आ जाओ मैदान में!",
    "ar": "هيا، أرني ما لديك!"
   }
  },
  {
   "yazi": "Büyük şimşek zamanı!",
   "tr": "Büyük şimşek zamanı!",
   "an": "elit",
   "ses": "sfx/nara/kinkin-7.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Büyük şimşek zamanı!",
    "en": "Big lightning time!",
    "es": "¡Hora del gran rayo!",
    "zh": "大闪电时间到！",
    "hi": "बड़ी बिजली का समय!",
    "ar": "حان وقت البرق الكبير!"
   }
  },
  {
   "yazi": "Şimşek fırtınası!",
   "tr": "Şimşek fırtınası!",
   "an": "elit",
   "ses": "sfx/nara/kinkin-8.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Şimşek fırtınası!",
    "en": "Lightning storm!",
    "es": "¡Tormenta de rayos!",
    "zh": "闪电风暴！",
    "hi": "बिजली का तूफ़ान!",
    "ar": "عاصفة البرق!"
   }
  },
  {
   "yazi": "Bu kadar mıydı?",
   "tr": "Bu kadar mıydı?",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-9.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Bu kadar mıydı?",
    "en": "Was that it?",
    "es": "¿Eso fue todo?",
    "zh": "就这样？",
    "hi": "बस इतना ही?",
    "ar": "أهذا كل شيء؟"
   }
  },
  {
   "yazi": "Çok yavaşsın, hayalet!",
   "tr": "Çok yavaşsın, hayalet!",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-10.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Çok yavaşsın, hayalet!",
    "en": "Too slow, ghost!",
    "es": "¡Eres muy lento, fantasma!",
    "zh": "你太慢了，幽灵！",
    "hi": "तुम बहुत धीमे हो, भूत!",
    "ar": "أنت بطيء جدًا أيها الشبح!"
   }
  },
  {
   "yazi": "Göz açıp kapayana kadar!",
   "tr": "Göz açıp kapayana kadar!",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-11.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Göz açıp kapayana kadar!",
    "en": "In the blink of an eye!",
    "es": "¡En un abrir y cerrar de ojos!",
    "zh": "眨眼之间！",
    "hi": "पलक झपकते ही!",
    "ar": "في لمح البصر!"
   }
  },
  {
   "yazi": "Kolay lokma oldun!",
   "tr": "Kolay lokma oldun!",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-12.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Kolay lokma oldun!",
    "en": "You were an easy catch!",
    "es": "¡Fuiste pan comido!",
    "zh": "你太好对付了！",
    "hi": "तुम तो बड़े आसान निकले!",
    "ar": "كنت لقمة سهلة!"
   }
  },
  {
   "yazi": "Tozumu yutarsın, hayalet!",
   "tr": "Tozumu yutarsın, hayalet!",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-13.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Tozumu yutarsın, hayalet!",
    "en": "Eat my dust, ghost!",
    "es": "¡Come mi polvo, fantasma!",
    "zh": "吃我的灰吧，幽灵！",
    "hi": "मेरी धूल फाँको, भूत!",
    "ar": "لن ترى إلا غباري أيها الشبح!"
   }
  },
  {
   "yazi": "Sıradaki gelsin, ısındım!",
   "tr": "Sıradaki gelsin, ısındım!",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-14.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Sıradaki gelsin, ısındım!",
    "en": "Bring on the next one, I'm warmed up!",
    "es": "¡Que venga el siguiente, ya calenté!",
    "zh": "下一个来吧，我热好身了！",
    "hi": "अगला आओ, मेरा वार्म-अप हो गया!",
    "ar": "ليأتِ التالي، لقد أحميتُ عضلاتي!"
   }
  },
  {
   "yazi": "Rekor yine bende!",
   "tr": "Rekor yine bende!",
   "an": "zafer",
   "ses": "sfx/nara/kinkin-15.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Rekor yine bende!",
    "en": "The record's mine again!",
    "es": "¡El récord es mío otra vez!",
    "zh": "纪录又是我的！",
    "hi": "रिकॉर्ड फिर से मेरा!",
    "ar": "الرقم القياسي لي مرة أخرى!"
   }
  },
  {
   "yazi": "Terlemedim bile, şaka gibi!",
   "tr": "Terlemedim bile, şaka gibi!",
   "an": "zafer",
   "ses": "sfx/nara/kinkin-16.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Terlemedim bile, şaka gibi!",
    "en": "Didn't even break a sweat, too easy!",
    "es": "¡Ni sudé, parece broma!",
    "zh": "我都没出汗，简直像开玩笑！",
    "hi": "पसीना तक नहीं आया, मज़ाक जैसा!",
    "ar": "لم أعرق حتى، كأنها مزحة!"
   }
  },
  {
   "yazi": "Şimşek hızıyla temiz iş!",
   "tr": "Şimşek hızıyla temiz iş!",
   "an": "zafer",
   "ses": "sfx/nara/kinkin-17.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Şimşek hızıyla temiz iş!",
    "en": "Lightning fast, clean work!",
    "es": "¡Trabajo limpio a la velocidad del rayo!",
    "zh": "闪电般的速度，干净利落！",
    "hi": "बिजली जैसी तेज़ी, साफ़ काम!",
    "ar": "عمل نظيف بسرعة البرق!"
   }
  },
  {
   "yazi": "Ayakkabılarımı bağladım, kaçın!",
   "tr": "Ayakkabılarımı bağladım, kaçın!",
   "an": "baslangic",
   "ses": "sfx/nara/kinkin-18.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Ayakkabılarımı bağladım, kaçın!",
    "en": "Shoes tied, run for it!",
    "es": "¡Ya até mis zapatos, corran!",
    "zh": "鞋带系好了，快逃吧！",
    "hi": "जूते के फीते बाँध लिए, भागो!",
    "ar": "ربطتُ حذائي، اهربوا!"
   }
  },
  {
   "yazi": "Yarış başlasın, ilk ben!",
   "tr": "Yarış başlasın, ilk ben!",
   "an": "baslangic",
   "ses": "sfx/nara/kinkin-19.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Yarış başlasın, ilk ben!",
    "en": "Let the race begin, I'm first!",
    "es": "¡Que empiece la carrera, yo primero!",
    "zh": "比赛开始，我第一！",
    "hi": "दौड़ शुरू हो, मैं सबसे पहले!",
    "ar": "ليبدأ السباق، أنا الأول!"
   }
  },
  {
   "yazi": "Enerjim tavan, hayalet kalmasın!",
   "tr": "Enerjim tavan, hayalet kalmasın!",
   "an": "baslangic",
   "ses": "sfx/nara/kinkin-20.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Enerjim tavan, hayalet kalmasın!",
    "en": "Energy maxed out, no ghost left behind!",
    "es": "¡Energía al máximo, que no quede ningún fantasma!",
    "zh": "能量满满，一个幽灵也别留！",
    "hi": "मेरी ऊर्जा चरम पर, कोई भूत न बचे!",
    "ar": "طاقتي في القمة، لن يبقى أي شبح!"
   }
  },
  {
   "yazi": "Ensendeyim, hayalet!",
   "tr": "Ensendeyim, hayalet!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-21.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Ensendeyim, hayalet!",
    "en": "Right behind you, ghost!",
    "es": "¡Justo detrás, fantasma!",
    "zh": "幽灵，我就在你身后！",
    "hi": "तेरे पीछे हूँ, भूत!",
    "ar": "أنا خلفك يا شبح!"
   }
  },
  {
   "yazi": "İşte dişime göre biri!",
   "tr": "İşte dişime göre biri!",
   "an": "elit",
   "ses": "sfx/nara/kinkin-22.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "İşte dişime göre biri!",
    "en": "Finally, a worthy rival!",
    "es": "¡Por fin un buen rival!",
    "zh": "总算碰到对手了！",
    "hi": "अब मिला असली मुकाबला!",
    "ar": "أخيرًا خصم يليق بي!"
   }
  },
  {
   "yazi": "Hop, bu taraftayım!",
   "tr": "Hop, bu taraftayım!",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-23.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Hop, bu taraftayım!",
    "en": "Hey, over here!",
    "es": "¡Eh, por aquí!",
    "zh": "嘿，我在这边！",
    "hi": "अरे, इधर हूँ!",
    "ar": "هيه، أنا هنا!"
   }
  },
  {
   "yazi": "Sana bir tur avans!",
   "tr": "Sana bir tur avans!",
   "an": "iddia",
   "ses": "sfx/nara/kinkin-24.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Sana bir tur avans!",
    "en": "A one-lap head start!",
    "es": "¡Una vuelta de ventaja!",
    "zh": "让你先跑一圈！",
    "hi": "चल, एक चक्कर की बढ़त ले!",
    "ar": "سأدعك تسبقني بلفة!"
   }
  },
  {
   "yazi": "Açık ara kazandım!",
   "tr": "Açık ara kazandım!",
   "an": "zafer",
   "ses": "sfx/nara/kinkin-25.m4a",
   "dil": "tr",
   "anlam": {
    "tr": "Açık ara kazandım!",
    "en": "I won by miles!",
    "es": "¡Gané de lejos!",
    "zh": "我赢了一大截！",
    "hi": "बड़े फ़र्क से जीता!",
    "ar": "فزت بفارق كبير!"
   }
  }
 ],
 "veryi": [
  {
   "yazi": "Do dzieła!",
   "tr": "İş başına!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-1.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "İş başına!",
    "en": "Let's get to work!",
    "es": "¡Manos a la obra!",
    "zh": "开工啦！",
    "hi": "काम पर लग जाओ!",
    "ar": "إلى العمل!"
   }
  },
  {
   "yazi": "No to jazda!",
   "tr": "Hadi başlayalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-2.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Hadi başlayalım!",
    "en": "Let's roll!",
    "es": "¡En marcha!",
    "zh": "出发吧！",
    "hi": "चलो, शुरू करते हैं!",
    "ar": "هيا ننطلق!"
   }
  },
  {
   "yazi": "Czas na młot!",
   "tr": "Çekiç zamanı!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-3.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Çekiç zamanı!",
    "en": "Hammer time!",
    "es": "¡Hora del martillo!",
    "zh": "锤子时间！",
    "hi": "हथौड़े का समय!",
    "ar": "حان وقت المطرقة!"
   }
  },
  {
   "yazi": "Mocne uderzenie!",
   "tr": "Güçlü vuruş!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-4.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Güçlü vuruş!",
    "en": "Mighty hit!",
    "es": "¡Golpe fuerte!",
    "zh": "强力一击！",
    "hi": "ज़ोरदार वार!",
    "ar": "ضربة قوية!"
   }
  },
  {
   "yazi": "Uwaga, idę!",
   "tr": "Dikkat, geliyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-5.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Dikkat, geliyorum!",
    "en": "Look out, here I come!",
    "es": "¡Cuidado, allá voy!",
    "zh": "小心，我来了！",
    "hi": "सावधान, रास्ता दो!",
    "ar": "انتبهوا، ها أنا ذا!"
   }
  },
  {
   "yazi": "Teraz prawdziwa siła!",
   "tr": "Şimdi gerçek güç!",
   "an": "elit",
   "ses": "sfx/nara/veryi-6.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Şimdi gerçek güç!",
    "en": "Now for real power!",
    "es": "¡Ahora, fuerza de verdad!",
    "zh": "现在是真正的力量！",
    "hi": "अब असली ताकत!",
    "ar": "الآن القوة الحقيقية!"
   }
  },
  {
   "yazi": "Wielki młot!",
   "tr": "Dev çekiç!",
   "an": "elit",
   "ses": "sfx/nara/veryi-7.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Dev çekiç!",
    "en": "Giant hammer!",
    "es": "¡Martillo gigante!",
    "zh": "巨型锤子！",
    "hi": "विशाल हथौड़ा!",
    "ar": "المطرقة العملاقة!"
   }
  },
  {
   "yazi": "Siła młota!",
   "tr": "Çekicin gücü!",
   "an": "elit",
   "ses": "sfx/nara/veryi-8.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Çekicin gücü!",
    "en": "Hammer power!",
    "es": "¡El poder del martillo!",
    "zh": "锤子之力！",
    "hi": "हथौड़े की ताकत!",
    "ar": "قوة المطرقة!"
   }
  },
  {
   "yazi": "To wszystko, duchu?",
   "tr": "Hepsi bu mu, hayalet?",
   "an": "iddia",
   "ses": "sfx/nara/veryi-9.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Hepsi bu mu, hayalet?",
    "en": "Is that all, ghost?",
    "es": "¿Eso es todo, fantasma?",
    "zh": "就这点本事吗，幽灵？",
    "hi": "बस इतना ही, भूत?",
    "ar": "أهذا كل ما لديك أيها الشبح؟"
   }
  },
  {
   "yazi": "Bułka z masłem!",
   "tr": "Çocuk oyuncağı!",
   "an": "iddia",
   "ses": "sfx/nara/veryi-10.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Çocuk oyuncağı!",
    "en": "Piece of cake!",
    "es": "¡Pan comido!",
    "zh": "小菜一碟！",
    "hi": "बाएँ हाथ का खेल!",
    "ar": "أمر في غاية السهولة!"
   }
  },
  {
   "yazi": "Z drogi, bo lecę!",
   "tr": "Çekil yoldan, geliyorum!",
   "an": "iddia",
   "ses": "sfx/nara/veryi-11.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Çekil yoldan, geliyorum!",
    "en": "Out of my way, here I come!",
    "es": "¡Aparta, que voy volando!",
    "zh": "让开，我来了！",
    "hi": "रास्ते से हटो, मैं आ रहा हूँ!",
    "ar": "ابتعد عن طريقي، أنا قادم!"
   }
  },
  {
   "yazi": "Poczuj ciężar młota!",
   "tr": "Çekicin ağırlığını hisset!",
   "an": "iddia",
   "ses": "sfx/nara/veryi-12.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Çekicin ağırlığını hisset!",
    "en": "Feel the weight of the hammer!",
    "es": "¡Siente el peso del martillo!",
    "zh": "感受锤子的分量吧！",
    "hi": "हथौड़े का वज़न महसूस करो!",
    "ar": "اشعر بثقل المطرقة!"
   }
  },
  {
   "yazi": "Nawet się nie spociłem!",
   "tr": "Terlemedim bile!",
   "an": "iddia",
   "ses": "sfx/nara/veryi-13.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Terlemedim bile!",
    "en": "Didn't even break a sweat!",
    "es": "¡Ni siquiera sudé!",
    "zh": "我连汗都没出！",
    "hi": "पसीना तक नहीं आया!",
    "ar": "لم أعرق حتى!"
   }
  },
  {
   "yazi": "Kto następny w kolejce?",
   "tr": "Sırada kim var?",
   "an": "iddia",
   "ses": "sfx/nara/veryi-14.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Sırada kim var?",
    "en": "Who's next in line?",
    "es": "¿Quién sigue en la fila?",
    "zh": "下一个是谁？",
    "hi": "कतार में अगला कौन?",
    "ar": "من التالي في الدور؟"
   }
  },
  {
   "yazi": "Mistrzowska robota, jak zawsze!",
   "tr": "Her zamanki gibi ustaca iş!",
   "an": "zafer",
   "ses": "sfx/nara/veryi-15.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Her zamanki gibi ustaca iş!",
    "en": "Masterful work, as always!",
    "es": "¡Trabajo de maestro, como siempre!",
    "zh": "一如既往的大师级表现！",
    "hi": "हमेशा की तरह उस्तादी काम!",
    "ar": "عمل متقن كالعادة!"
   }
  },
  {
   "yazi": "I po sprawie, czysta robota!",
   "tr": "İş bitti, tertemiz iş!",
   "an": "zafer",
   "ses": "sfx/nara/veryi-16.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "İş bitti, tertemiz iş!",
    "en": "Done and dusted, clean work!",
    "es": "¡Y listo, trabajo limpio!",
    "zh": "搞定，干净利落！",
    "hi": "काम खत्म, एकदम साफ़!",
    "ar": "انتهى الأمر، عمل نظيف!"
   }
  },
  {
   "yazi": "Młot zawsze wygrywa!",
   "tr": "Çekiç her zaman kazanır!",
   "an": "zafer",
   "ses": "sfx/nara/veryi-17.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Çekiç her zaman kazanır!",
    "en": "The hammer always wins!",
    "es": "¡El martillo siempre gana!",
    "zh": "锤子永远是赢家！",
    "hi": "हथौड़ा हमेशा जीतता है!",
    "ar": "المطرقة تفوز دائمًا!"
   }
  },
  {
   "yazi": "Czas na rozgrzewkę!",
   "tr": "Isınma zamanı!",
   "an": "baslangic",
   "ses": "sfx/nara/veryi-18.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Isınma zamanı!",
    "en": "Time to warm up!",
    "es": "¡Hora de calentar!",
    "zh": "热身时间到！",
    "hi": "वार्म-अप का समय!",
    "ar": "حان وقت الإحماء!"
   }
  },
  {
   "yazi": "Duchy, szykujcie się!",
   "tr": "Hayaletler, hazırlanın!",
   "an": "baslangic",
   "ses": "sfx/nara/veryi-19.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Hayaletler, hazırlanın!",
    "en": "Ghosts, get ready!",
    "es": "¡Fantasmas, prepárense!",
    "zh": "幽灵们，准备好！",
    "hi": "भूतों, तैयार हो जाओ!",
    "ar": "أيتها الأشباح، استعدي!"
   }
  },
  {
   "yazi": "Powoli, ale skutecznie!",
   "tr": "Yavaş ama etkili!",
   "an": "baslangic",
   "ses": "sfx/nara/veryi-20.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Yavaş ama etkili!",
    "en": "Slow but effective!",
    "es": "¡Lento, pero eficaz!",
    "zh": "虽慢但有效！",
    "hi": "धीमा पर असरदार!",
    "ar": "ببطء ولكن بفعالية!"
   }
  },
  {
   "yazi": "Mam cię na oku!",
   "tr": "Gözüm üstünde!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-21.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Gözüm üstünde!",
    "en": "Got my eye on you!",
    "es": "¡Te tengo fichado!",
    "zh": "我盯上你了！",
    "hi": "तुझ पर नज़र है!",
    "ar": "عيني عليك!"
   }
  },
  {
   "yazi": "Oho, ale wielkolud!",
   "tr": "Vay, ne devmiş!",
   "an": "elit",
   "ses": "sfx/nara/veryi-22.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Vay, ne devmiş!",
    "en": "Whoa, what a giant!",
    "es": "¡Vaya gigante!",
    "zh": "哇，好大的家伙！",
    "hi": "अरे, कितना बड़ा है!",
    "ar": "يا له من عملاق!"
   }
  },
  {
   "yazi": "Kto tu kogo straszy?",
   "tr": "Kim kimi korkutuyor?",
   "an": "iddia",
   "ses": "sfx/nara/veryi-23.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Kim kimi korkutuyor?",
    "en": "Who's scaring who?",
    "es": "¿Quién asusta a quién?",
    "zh": "谁吓唬谁呀？",
    "hi": "कौन किसे डरा रहा है?",
    "ar": "من يخيف من؟"
   }
  },
  {
   "yazi": "Nawet nie drgnę!",
   "tr": "Kılım bile kıpırdamaz!",
   "an": "iddia",
   "ses": "sfx/nara/veryi-24.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Kılım bile kıpırdamaz!",
    "en": "I won't even flinch!",
    "es": "¡Ni me inmuto!",
    "zh": "我动都不会动一下！",
    "hi": "मैं हिलूँगा भी नहीं!",
    "ar": "لن أتحرك قيد شعرة!"
   }
  },
  {
   "yazi": "Bum! W dziesiątkę!",
   "tr": "Güm! Tam isabet!",
   "an": "zafer",
   "ses": "sfx/nara/veryi-25.m4a",
   "dil": "pl",
   "anlam": {
    "tr": "Güm! Tam isabet!",
    "en": "Boom! Bullseye!",
    "es": "¡Pum! ¡En el blanco!",
    "zh": "砰！正中靶心！",
    "hi": "धड़ाम! सही निशाना!",
    "ar": "بوم! في الصميم!"
   }
  }
 ],
 "kornet": [
  {
   "yazi": "Forza!",
   "tr": "Haydi!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-1.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Haydi!",
    "en": "Come on!",
    "es": "¡Ánimo!",
    "zh": "加油！",
    "hi": "चलो!",
    "ar": "هيا!"
   }
  },
  {
   "yazi": "Andiamo!",
   "tr": "Gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-2.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Gidelim!",
    "en": "Let's go!",
    "es": "¡Vamos!",
    "zh": "我们走！",
    "hi": "चलो चलें!",
    "ar": "لننطلق!"
   }
  },
  {
   "yazi": "Luce di cristallo!",
   "tr": "Kristal ışığı!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-3.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Kristal ışığı!",
    "en": "Crystal light!",
    "es": "¡Luz de cristal!",
    "zh": "水晶之光！",
    "hi": "क्रिस्टल की रोशनी!",
    "ar": "نور الكريستال!"
   }
  },
  {
   "yazi": "Ecco la magia!",
   "tr": "İşte sihir!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-4.m4a",
   "dil": "it",
   "anlam": {
    "tr": "İşte sihir!",
    "en": "Here's the magic!",
    "es": "¡Aquí está la magia!",
    "zh": "魔法来啦！",
    "hi": "ये रहा जादू!",
    "ar": "ها هو السحر!"
   }
  },
  {
   "yazi": "Ci penso io!",
   "tr": "Bunu ben hallederim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-5.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Bunu ben hallederim!",
    "en": "Leave it to me!",
    "es": "¡Déjamelo a mí!",
    "zh": "交给我吧！",
    "hi": "ये मुझ पर छोड़ दो!",
    "ar": "اتركوا الأمر لي!"
   }
  },
  {
   "yazi": "Magia della notte!",
   "tr": "Gecenin sihri!",
   "an": "elit",
   "ses": "sfx/nara/kornet-6.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Gecenin sihri!",
    "en": "Magic of the night!",
    "es": "¡Magia de la noche!",
    "zh": "夜晚的魔法！",
    "hi": "रात का जादू!",
    "ar": "سحر الليل!"
   }
  },
  {
   "yazi": "Brilla, cristallo!",
   "tr": "Parla, kristal!",
   "an": "elit",
   "ses": "sfx/nara/kornet-7.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Parla, kristal!",
    "en": "Shine, crystal!",
    "es": "¡Brilla, cristal!",
    "zh": "闪耀吧，水晶！",
    "hi": "चमको, क्रिस्टल!",
    "ar": "تألّق يا كريستال!"
   }
  },
  {
   "yazi": "Avanti tutta!",
   "tr": "Tam gaz ileri!",
   "an": "elit",
   "ses": "sfx/nara/kornet-8.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Tam gaz ileri!",
    "en": "Full speed ahead!",
    "es": "¡A toda máquina!",
    "zh": "全速前进！",
    "hi": "पूरी रफ़्तार से आगे!",
    "ar": "إلى الأمام بأقصى سرعة!"
   }
  },
  {
   "yazi": "Tutto qui, fantasma?",
   "tr": "Hepsi bu mu, hayalet?",
   "an": "iddia",
   "ses": "sfx/nara/kornet-9.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Hepsi bu mu, hayalet?",
    "en": "Is that all, ghost?",
    "es": "¿Eso es todo, fantasma?",
    "zh": "就这样吗，幽灵？",
    "hi": "बस इतना ही, भूत?",
    "ar": "أهذا كل شيء أيها الشبح؟"
   }
  },
  {
   "yazi": "Un gioco da ragazzi!",
   "tr": "Çocuk oyuncağı!",
   "an": "iddia",
   "ses": "sfx/nara/kornet-10.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Çocuk oyuncağı!",
    "en": "Child's play!",
    "es": "¡Es un juego de niños!",
    "zh": "小孩子的把戏！",
    "hi": "बच्चों का खेल!",
    "ar": "لعب أطفال!"
   }
  },
  {
   "yazi": "Sparisci nella luce!",
   "tr": "Işığın içinde kaybol!",
   "an": "iddia",
   "ses": "sfx/nara/kornet-11.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Işığın içinde kaybol!",
    "en": "Vanish into the light!",
    "es": "¡Desaparece en la luz!",
    "zh": "消失在光芒中吧！",
    "hi": "रोशनी में गायब हो जाओ!",
    "ar": "اختفِ في النور!"
   }
  },
  {
   "yazi": "Troppo facile per me!",
   "tr": "Benim için fazla kolay!",
   "an": "iddia",
   "ses": "sfx/nara/kornet-12.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Benim için fazla kolay!",
    "en": "Too easy for me!",
    "es": "¡Demasiado fácil para mí!",
    "zh": "对我来说太简单了！",
    "hi": "मेरे लिए बहुत आसान!",
    "ar": "سهل جدًا عليّ!"
   }
  },
  {
   "yazi": "Guarda questo trucco!",
   "tr": "Şu numaraya bak!",
   "an": "iddia",
   "ses": "sfx/nara/kornet-13.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Şu numaraya bak!",
    "en": "Watch this trick!",
    "es": "¡Mira este truco!",
    "zh": "看我这招！",
    "hi": "यह करतब देखो!",
    "ar": "شاهد هذه الخدعة!"
   }
  },
  {
   "yazi": "La magia non sbaglia!",
   "tr": "Sihir asla yanılmaz!",
   "an": "iddia",
   "ses": "sfx/nara/kornet-14.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Sihir asla yanılmaz!",
    "en": "Magic never misses!",
    "es": "¡La magia nunca falla!",
    "zh": "魔法从不失手！",
    "hi": "जादू कभी नहीं चूकता!",
    "ar": "السحر لا يخطئ أبدًا!"
   }
  },
  {
   "yazi": "Spettacolo finito, grazie!",
   "tr": "Gösteri bitti, teşekkürler!",
   "an": "zafer",
   "ses": "sfx/nara/kornet-15.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Gösteri bitti, teşekkürler!",
    "en": "Show's over, thank you!",
    "es": "¡Se acabó el espectáculo, gracias!",
    "zh": "表演结束，谢谢！",
    "hi": "शो खत्म, धन्यवाद!",
    "ar": "انتهى العرض، شكرًا!"
   }
  },
  {
   "yazi": "Che incantesimo perfetto!",
   "tr": "Ne kusursuz bir büyü!",
   "an": "zafer",
   "ses": "sfx/nara/kornet-16.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Ne kusursuz bir büyü!",
    "en": "What a perfect spell!",
    "es": "¡Qué hechizo tan perfecto!",
    "zh": "多么完美的咒语！",
    "hi": "कितना बेहतरीन मंत्र!",
    "ar": "يا لها من تعويذة مثالية!"
   }
  },
  {
   "yazi": "La notte è nostra!",
   "tr": "Gece bizimdir!",
   "an": "zafer",
   "ses": "sfx/nara/kornet-17.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Gece bizimdir!",
    "en": "The night is ours!",
    "es": "¡La noche es nuestra!",
    "zh": "今晚属于我们！",
    "hi": "रात हमारी है!",
    "ar": "الليل لنا!"
   }
  },
  {
   "yazi": "Che lo spettacolo cominci!",
   "tr": "Gösteri başlasın!",
   "an": "baslangic",
   "ses": "sfx/nara/kornet-18.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Gösteri başlasın!",
    "en": "Let the show begin!",
    "es": "¡Que empiece el espectáculo!",
    "zh": "表演开始！",
    "hi": "शो शुरू हो!",
    "ar": "ليبدأ العرض!"
   }
  },
  {
   "yazi": "Il cristallo è pronto!",
   "tr": "Kristal hazır!",
   "an": "baslangic",
   "ses": "sfx/nara/kornet-19.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Kristal hazır!",
    "en": "The crystal is ready!",
    "es": "¡El cristal está listo!",
    "zh": "水晶准备好了！",
    "hi": "क्रिस्टल तैयार है!",
    "ar": "البلورة جاهزة!"
   }
  },
  {
   "yazi": "Vediamo cosa sapete fare!",
   "tr": "Bakalım neler yapabiliyorsunuz!",
   "an": "baslangic",
   "ses": "sfx/nara/kornet-20.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Bakalım neler yapabiliyorsunuz!",
    "en": "Let's see what you can do!",
    "es": "¡Veamos qué saben hacer!",
    "zh": "让我们看看你们的本事！",
    "hi": "देखते हैं तुम क्या कर सकते हो!",
    "ar": "لنرَ ماذا تستطيعون أن تفعلوا!"
   }
  },
  {
   "yazi": "Esci dall'ombra!",
   "tr": "Gölgelerden çık!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-21.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Gölgelerden çık!",
    "en": "Out of the shadows!",
    "es": "¡Sal de las sombras!",
    "zh": "从阴影里出来！",
    "hi": "साये से बाहर आ!",
    "ar": "اخرج من الظلال!"
   }
  },
  {
   "yazi": "Non mi fai paura!",
   "tr": "Senden korkmam!",
   "an": "elit",
   "ses": "sfx/nara/kornet-22.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Senden korkmam!",
    "en": "You don't scare me!",
    "es": "¡No me das miedo!",
    "zh": "我才不怕你！",
    "hi": "मैं तुझसे नहीं डरता!",
    "ar": "أنت لا تخيفني!"
   }
  },
  {
   "yazi": "Al buio comando io!",
   "tr": "Karanlıkta söz benim!",
   "an": "iddia",
   "ses": "sfx/nara/kornet-23.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Karanlıkta söz benim!",
    "en": "I rule the dark!",
    "es": "¡A oscuras mando yo!",
    "zh": "黑暗里我说了算！",
    "hi": "अँधेरे में मेरा राज है!",
    "ar": "في الظلام أنا الآمر!"
   }
  },
  {
   "yazi": "Tremi già, fantasma?",
   "tr": "Titredin bile, hayalet?",
   "an": "iddia",
   "ses": "sfx/nara/kornet-24.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Titredin bile, hayalet?",
    "en": "Shaking already, ghost?",
    "es": "¿Ya tiemblas, fantasma?",
    "zh": "幽灵，这就发抖了？",
    "hi": "अभी से काँप रहा है, भूत?",
    "ar": "أترتجف من الآن يا شبح؟"
   }
  },
  {
   "yazi": "Preso al volo!",
   "tr": "Havada kaptım!",
   "an": "zafer",
   "ses": "sfx/nara/kornet-25.m4a",
   "dil": "it",
   "anlam": {
    "tr": "Havada kaptım!",
    "en": "Caught you midair!",
    "es": "¡Te atrapé al vuelo!",
    "zh": "半空中就抓住你了！",
    "hi": "हवा में ही पकड़ लिया!",
    "ar": "أمسكت بك في الهواء!"
   }
  }
 ],
 "mark": [
  {
   "yazi": "On est ensemble!",
   "tr": "Birlikteyiz!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-1.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Birlikteyiz!",
    "en": "We're in this together!",
    "es": "¡Estamos juntos!",
    "zh": "我们在一起！",
    "hi": "हम साथ हैं!",
    "ar": "نحن معًا!"
   }
  },
  {
   "yazi": "Allons-y!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-2.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Haydi gidelim!",
    "en": "Let's go!",
    "es": "¡Vamos!",
    "zh": "出发吧！",
    "hi": "चलो चलें!",
    "ar": "هيا بنا!"
   }
  },
  {
   "yazi": "C'est parti!",
   "tr": "Başlıyoruz!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-3.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Başlıyoruz!",
    "en": "Here we go!",
    "es": "¡Allá vamos!",
    "zh": "开始啦！",
    "hi": "शुरू हो गए!",
    "ar": "لنبدأ!"
   }
  },
  {
   "yazi": "En avant!",
   "tr": "İleri!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-4.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "İleri!",
    "en": "Forward!",
    "es": "¡Adelante!",
    "zh": "前进！",
    "hi": "आगे बढ़ो!",
    "ar": "إلى الأمام!"
   }
  },
  {
   "yazi": "J'ai la piste!",
   "tr": "İzi buldum!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-5.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "İzi buldum!",
    "en": "I've got the trail!",
    "es": "¡Tengo la pista!",
    "zh": "我找到线索了！",
    "hi": "मुझे सुराग मिल गया!",
    "ar": "وجدتُ الأثر!"
   }
  },
  {
   "yazi": "On gère ça!",
   "tr": "Bunu hallederiz!",
   "an": "elit",
   "ses": "sfx/nara/mark-6.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Bunu hallederiz!",
    "en": "We've got this!",
    "es": "¡Lo tenemos controlado!",
    "zh": "我们搞得定！",
    "hi": "हम संभाल लेंगे!",
    "ar": "سنتولّى الأمر!"
   }
  },
  {
   "yazi": "Le grand trésor!",
   "tr": "Büyük hazine!",
   "an": "elit",
   "ses": "sfx/nara/mark-7.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Büyük hazine!",
    "en": "The great treasure!",
    "es": "¡El gran tesoro!",
    "zh": "大宝藏！",
    "hi": "बड़ा खज़ाना!",
    "ar": "الكنز العظيم!"
   }
  },
  {
   "yazi": "C'est chaud, allons-y!",
   "tr": "Ortam kızıştı, haydi!",
   "an": "elit",
   "ses": "sfx/nara/mark-8.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Ortam kızıştı, haydi!",
    "en": "It's heating up, let's go!",
    "es": "¡Esto se pone emocionante, vamos!",
    "zh": "越来越热闹了，冲啊！",
    "hi": "माहौल गरम है, चलो!",
    "ar": "الأجواء تشتعل، هيا بنا!"
   }
  },
  {
   "yazi": "C'est tout ce que t'as?",
   "tr": "Elinden gelen bu kadar mı?",
   "an": "iddia",
   "ses": "sfx/nara/mark-9.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Elinden gelen bu kadar mı?",
    "en": "Is that all you've got?",
    "es": "¿Eso es todo lo que tienes?",
    "zh": "你就这点本事？",
    "hi": "बस इतना ही दम है?",
    "ar": "أهذا كل ما لديك؟"
   }
  },
  {
   "yazi": "Trop facile, vraiment!",
   "tr": "Gerçekten çok kolay!",
   "an": "iddia",
   "ses": "sfx/nara/mark-10.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Gerçekten çok kolay!",
    "en": "Way too easy, really!",
    "es": "¡Demasiado fácil, en serio!",
    "zh": "真的太简单了！",
    "hi": "सच में, बहुत आसान!",
    "ar": "سهل جدًا حقًا!"
   }
  },
  {
   "yazi": "Tu peux pas me rattraper!",
   "tr": "Beni yakalayamazsın!",
   "an": "iddia",
   "ses": "sfx/nara/mark-11.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Beni yakalayamazsın!",
    "en": "You can't catch me!",
    "es": "¡No me puedes alcanzar!",
    "zh": "你追不上我！",
    "hi": "तुम मुझे पकड़ नहीं सकते!",
    "ar": "لا يمكنك اللحاق بي!"
   }
  },
  {
   "yazi": "Dans la poche, hop!",
   "tr": "Cepte sayılır, hop!",
   "an": "iddia",
   "ses": "sfx/nara/mark-12.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Cepte sayılır, hop!",
    "en": "In the bag, hop!",
    "es": "¡En el bolsillo, hop!",
    "zh": "稳稳到手，嘿！",
    "hi": "पक्का जीत गए, हॉप!",
    "ar": "في الجيب، هوب!"
   }
  },
  {
   "yazi": "Même pas fatigué!",
   "tr": "Yorulmadım bile!",
   "an": "iddia",
   "ses": "sfx/nara/mark-13.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Yorulmadım bile!",
    "en": "Not even tired!",
    "es": "¡Ni siquiera estoy cansado!",
    "zh": "一点都不累！",
    "hi": "थका तक नहीं!",
    "ar": "لم أتعب حتى!"
   }
  },
  {
   "yazi": "Ma boussole dit qu'on gagne!",
   "tr": "Pusulam kazandığımızı söylüyor!",
   "an": "iddia",
   "ses": "sfx/nara/mark-14.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Pusulam kazandığımızı söylüyor!",
    "en": "My compass says we're winning!",
    "es": "¡Mi brújula dice que ganamos!",
    "zh": "我的指南针说我们赢了！",
    "hi": "मेरा कंपास कहता है हम जीत रहे हैं!",
    "ar": "بوصلتي تقول إننا نفوز!"
   }
  },
  {
   "yazi": "Pause goûter bien méritée!",
   "tr": "Hak edilmiş atıştırmalık molası!",
   "an": "zafer",
   "ses": "sfx/nara/mark-15.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Hak edilmiş atıştırmalık molası!",
    "en": "Snack break, well earned!",
    "es": "¡Merienda bien merecida!",
    "zh": "该吃点心啦，这是应得的！",
    "hi": "नाश्ते का ब्रेक, पूरा हक़ बनता है!",
    "ar": "استراحة وجبة خفيفة مستحقة!"
   }
  },
  {
   "yazi": "Mission accomplie, trop stylé!",
   "tr": "Görev tamam, çok havalı!",
   "an": "zafer",
   "ses": "sfx/nara/mark-16.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Görev tamam, çok havalı!",
    "en": "Mission accomplished, so cool!",
    "es": "¡Misión cumplida, qué genial!",
    "zh": "任务完成，太酷了！",
    "hi": "मिशन पूरा, बहुत बढ़िया!",
    "ar": "المهمة أُنجزت، رائع جدًا!"
   }
  },
  {
   "yazi": "On a tout nettoyé!",
   "tr": "Her yeri temizledik!",
   "an": "zafer",
   "ses": "sfx/nara/mark-17.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Her yeri temizledik!",
    "en": "We cleaned up everything!",
    "es": "¡Lo limpiamos todo!",
    "zh": "我们全清理干净了！",
    "hi": "हमने सब साफ़ कर दिया!",
    "ar": "نظّفنا كل شيء!"
   }
  },
  {
   "yazi": "Carte en main, on y va!",
   "tr": "Harita elde, haydi!",
   "an": "baslangic",
   "ses": "sfx/nara/mark-18.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Harita elde, haydi!",
    "en": "Map in hand, let's go!",
    "es": "¡Mapa en mano, vamos!",
    "zh": "地图在手，出发！",
    "hi": "नक्शा हाथ में, चलो!",
    "ar": "الخريطة في يدي، هيا بنا!"
   }
  },
  {
   "yazi": "À la chasse aux trésors!",
   "tr": "Hazine avına!",
   "an": "baslangic",
   "ses": "sfx/nara/mark-19.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Hazine avına!",
    "en": "Off to hunt for treasure!",
    "es": "¡A la caza del tesoro!",
    "zh": "去寻宝吧！",
    "hi": "खज़ाने की खोज पर!",
    "ar": "إلى البحث عن الكنز!"
   }
  },
  {
   "yazi": "Qui veut jouer aujourd'hui?",
   "tr": "Bugün kim oynamak istiyor?",
   "an": "baslangic",
   "ses": "sfx/nara/mark-20.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Bugün kim oynamak istiyor?",
    "en": "Who wants to play today?",
    "es": "¿Quién quiere jugar hoy?",
    "zh": "今天谁想玩？",
    "hi": "आज कौन खेलना चाहता है?",
    "ar": "من يريد أن يلعب اليوم؟"
   }
  },
  {
   "yazi": "Je t'ai repéré !",
   "tr": "Seni gördüm!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-21.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Seni gördüm!",
    "en": "I've spotted you!",
    "es": "¡Ya te vi!",
    "zh": "发现你了！",
    "hi": "तुम्हें देख लिया!",
    "ar": "لمحتك!"
   }
  },
  {
   "yazi": "Ah, du costaud !",
   "tr": "Vay, dişli biri!",
   "an": "elit",
   "ses": "sfx/nara/mark-22.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Vay, dişli biri!",
    "en": "Whoa, a tough one!",
    "es": "¡Vaya, uno fuerte!",
    "zh": "哇，来了个厉害的！",
    "hi": "वाह, दमदार है!",
    "ar": "واو، هذا قوي!"
   }
  },
  {
   "yazi": "Tu te dégonfles ?",
   "tr": "Korktun mu yoksa?",
   "an": "iddia",
   "ses": "sfx/nara/mark-23.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Korktun mu yoksa?",
    "en": "Chickening out?",
    "es": "¿Te acobardas?",
    "zh": "你怕了？",
    "hi": "डर गए क्या?",
    "ar": "هل خفت؟"
   }
  },
  {
   "yazi": "Raté, fantôme !",
   "tr": "Iskaladın, hayalet!",
   "an": "iddia",
   "ses": "sfx/nara/mark-24.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Iskaladın, hayalet!",
    "en": "You missed, ghost!",
    "es": "¡Fallaste, fantasma!",
    "zh": "没打中，幽灵！",
    "hi": "चूक गए, भूत!",
    "ar": "أخطأت يا شبح!"
   }
  },
  {
   "yazi": "À moi le butin !",
   "tr": "Ganimet benim!",
   "an": "zafer",
   "ses": "sfx/nara/mark-25.m4a",
   "dil": "fr",
   "anlam": {
    "tr": "Ganimet benim!",
    "en": "The loot is mine!",
    "es": "¡El botín es mío!",
    "zh": "宝藏归我了！",
    "hi": "खज़ाना मेरा है!",
    "ar": "الغنيمة لي!"
   }
  }
 ],
 "kent": [
  {
   "yazi": "Bora lá!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-1.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Haydi gidelim!",
    "en": "Let's go!",
    "es": "¡Vámonos!",
    "zh": "走吧！",
    "hi": "चलो चलें!",
    "ar": "هيا بنا!"
   }
  },
  {
   "yazi": "Vamos nessa!",
   "tr": "Hadi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-2.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Hadi bakalım!",
    "en": "Let's do this!",
    "es": "¡Vamos a ello!",
    "zh": "来吧，开干！",
    "hi": "चलो, करते हैं!",
    "ar": "هيا نفعلها!"
   }
  },
  {
   "yazi": "Tudo sob controlo!",
   "tr": "Her şey kontrol altında!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-3.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Her şey kontrol altında!",
    "en": "Everything's under control!",
    "es": "¡Todo bajo control!",
    "zh": "一切尽在掌握！",
    "hi": "सब कुछ काबू में है!",
    "ar": "كل شيء تحت السيطرة!"
   }
  },
  {
   "yazi": "Na calma!",
   "tr": "Sakin ol!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-4.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Sakin ol!",
    "en": "Nice and easy!",
    "es": "¡Con calma!",
    "zh": "别急，慢慢来！",
    "hi": "आराम से!",
    "ar": "بهدوء!"
   }
  },
  {
   "yazi": "Sombra rápida!",
   "tr": "Hızlı gölge!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-5.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Hızlı gölge!",
    "en": "Swift shadow!",
    "es": "¡Sombra veloz!",
    "zh": "疾速之影！",
    "hi": "तेज़ परछाईं!",
    "ar": "ظلٌّ سريع!"
   }
  },
  {
   "yazi": "Agora é sério!",
   "tr": "Şimdi ciddileşiyoruz!",
   "an": "elit",
   "ses": "sfx/nara/kent-6.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Şimdi ciddileşiyoruz!",
    "en": "Now it's serious!",
    "es": "¡Ahora va en serio!",
    "zh": "现在要认真了！",
    "hi": "अब बात गंभीर है!",
    "ar": "الآن بجدّ!"
   }
  },
  {
   "yazi": "Força das sombras!",
   "tr": "Gölgelerin gücü!",
   "an": "elit",
   "ses": "sfx/nara/kent-7.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Gölgelerin gücü!",
    "en": "Power of the shadows!",
    "es": "¡El poder de las sombras!",
    "zh": "暗影之力！",
    "hi": "परछाइयों की ताकत!",
    "ar": "قوة الظلال!"
   }
  },
  {
   "yazi": "Sem medo!",
   "tr": "Korkusuzca!",
   "an": "elit",
   "ses": "sfx/nara/kent-8.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Korkusuzca!",
    "en": "No fear!",
    "es": "¡Sin miedo!",
    "zh": "无所畏惧！",
    "hi": "कोई डर नहीं!",
    "ar": "بلا خوف!"
   }
  },
  {
   "yazi": "É só isso mesmo?",
   "tr": "Gerçekten hepsi bu mu?",
   "an": "iddia",
   "ses": "sfx/nara/kent-9.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Gerçekten hepsi bu mu?",
    "en": "Is that really all?",
    "es": "¿De verdad eso es todo?",
    "zh": "真的就这样？",
    "hi": "सच में बस इतना ही?",
    "ar": "أهذا كل شيء حقًا؟"
   }
  },
  {
   "yazi": "Fácil demais para mim!",
   "tr": "Benim için fazla kolay!",
   "an": "iddia",
   "ses": "sfx/nara/kent-10.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Benim için fazla kolay!",
    "en": "Too easy for me!",
    "es": "¡Demasiado fácil para mí!",
    "zh": "对我来说太简单了！",
    "hi": "मेरे लिए बहुत आसान!",
    "ar": "سهل جدًا عليّ!"
   }
  },
  {
   "yazi": "Nem me mexi direito!",
   "tr": "Doğru düzgün kıpırdamadım bile!",
   "an": "iddia",
   "ses": "sfx/nara/kent-11.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Doğru düzgün kıpırdamadım bile!",
    "en": "I barely even moved!",
    "es": "¡Ni me moví en serio!",
    "zh": "我都没怎么动！",
    "hi": "मैं तो ठीक से हिला भी नहीं!",
    "ar": "لم أتحرك تقريبًا!"
   }
  },
  {
   "yazi": "Tenta outra vez, fantasma!",
   "tr": "Bir daha dene, hayalet!",
   "an": "iddia",
   "ses": "sfx/nara/kent-12.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Bir daha dene, hayalet!",
    "en": "Try again, ghost!",
    "es": "¡Inténtalo otra vez, fantasma!",
    "zh": "再试一次吧，幽灵！",
    "hi": "फिर से कोशिश करो, भूत!",
    "ar": "حاول مرة أخرى أيها الشبح!"
   }
  },
  {
   "yazi": "Já vi fantasmas mais rápidos!",
   "tr": "Daha hızlı hayaletler gördüm!",
   "an": "iddia",
   "ses": "sfx/nara/kent-13.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Daha hızlı hayaletler gördüm!",
    "en": "I've seen faster ghosts!",
    "es": "¡He visto fantasmas más rápidos!",
    "zh": "我见过更快的幽灵！",
    "hi": "मैंने इससे तेज़ भूत देखे हैं!",
    "ar": "رأيت أشباحًا أسرع منك!"
   }
  },
  {
   "yazi": "Próximo, por favor!",
   "tr": "Sıradaki lütfen!",
   "an": "iddia",
   "ses": "sfx/nara/kent-14.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Sıradaki lütfen!",
    "en": "Next, please!",
    "es": "¡El siguiente, por favor!",
    "zh": "下一位，请！",
    "hi": "अगला, कृपया!",
    "ar": "التالي من فضلك!"
   }
  },
  {
   "yazi": "Limpo, rápido e elegante!",
   "tr": "Temiz, hızlı ve havalı!",
   "an": "zafer",
   "ses": "sfx/nara/kent-15.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Temiz, hızlı ve havalı!",
    "en": "Clean, fast and stylish!",
    "es": "¡Limpio, rápido y elegante!",
    "zh": "干净、快速又优雅！",
    "hi": "साफ़, तेज़ और शानदार!",
    "ar": "نظيف وسريع وأنيق!"
   }
  },
  {
   "yazi": "Jogo ganho sem esforço!",
   "tr": "Zorlanmadan kazanılan oyun!",
   "an": "zafer",
   "ses": "sfx/nara/kent-16.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Zorlanmadan kazanılan oyun!",
    "en": "Game won without effort!",
    "es": "¡Partida ganada sin esfuerzo!",
    "zh": "毫不费力就赢了！",
    "hi": "बिना मेहनत के जीत गए!",
    "ar": "فوز بلا أي جهد!"
   }
  },
  {
   "yazi": "As sombras venceram outra vez!",
   "tr": "Gölgeler yine kazandı!",
   "an": "zafer",
   "ses": "sfx/nara/kent-17.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Gölgeler yine kazandı!",
    "en": "The shadows win again!",
    "es": "¡Las sombras ganaron otra vez!",
    "zh": "暗影又赢了！",
    "hi": "परछाइयाँ फिर जीत गईं!",
    "ar": "انتصرت الظلال مرة أخرى!"
   }
  },
  {
   "yazi": "Chegou a minha vez!",
   "tr": "Benim sıram geldi!",
   "an": "baslangic",
   "ses": "sfx/nara/kent-18.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Benim sıram geldi!",
    "en": "My turn has come!",
    "es": "¡Llegó mi turno!",
    "zh": "轮到我了！",
    "hi": "मेरी बारी आ गई!",
    "ar": "جاء دوري!"
   }
  },
  {
   "yazi": "Vamos despachar isto!",
   "tr": "Şu işi çabucak halledelim!",
   "an": "baslangic",
   "ses": "sfx/nara/kent-19.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Şu işi çabucak halledelim!",
    "en": "Let's get this done quickly!",
    "es": "¡Acabemos con esto rápido!",
    "zh": "我们速战速决吧！",
    "hi": "चलो, यह काम जल्दी निपटाएँ!",
    "ar": "لننهِ هذا بسرعة!"
   }
  },
  {
   "yazi": "Prontos para desaparecer?",
   "tr": "Kaybolmaya hazır mısınız?",
   "an": "baslangic",
   "ses": "sfx/nara/kent-20.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Kaybolmaya hazır mısınız?",
    "en": "Ready to disappear?",
    "es": "¿Listos para desaparecer?",
    "zh": "准备好消失了吗？",
    "hi": "गायब होने के लिए तैयार?",
    "ar": "هل أنتم مستعدون للاختفاء؟"
   }
  },
  {
   "yazi": "Aí vou eu!",
   "tr": "Geliyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-21.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Geliyorum!",
    "en": "Here I come!",
    "es": "¡Allá voy!",
    "zh": "我来啦！",
    "hi": "मैं आ रहा हूँ!",
    "ar": "ها أنا قادم!"
   }
  },
  {
   "yazi": "Este dá luta!",
   "tr": "Bu iyi kapışır!",
   "an": "elit",
   "ses": "sfx/nara/kent-22.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Bu iyi kapışır!",
    "en": "This one's a fighter!",
    "es": "¡Este da batalla!",
    "zh": "这家伙有两下子！",
    "hi": "ये टक्कर देगा!",
    "ar": "هذا خصم عنيد!"
   }
  },
  {
   "yazi": "Consegues ver-me?",
   "tr": "Beni görebiliyor musun?",
   "an": "iddia",
   "ses": "sfx/nara/kent-23.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Beni görebiliyor musun?",
    "en": "Can you see me?",
    "es": "¿Puedes verme?",
    "zh": "看得见我吗？",
    "hi": "मैं दिख रहा हूँ?",
    "ar": "هل تراني؟"
   }
  },
  {
   "yazi": "No escuro, mando eu!",
   "tr": "Karanlıkta ben hükmederim!",
   "an": "iddia",
   "ses": "sfx/nara/kent-24.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Karanlıkta ben hükmederim!",
    "en": "I rule the dark!",
    "es": "¡En la oscuridad mando yo!",
    "zh": "黑暗中我说了算！",
    "hi": "अँधेरे में मेरा राज!",
    "ar": "في الظلام أنا السيد!"
   }
  },
  {
   "yazi": "Nem um escapou!",
   "tr": "Bir tanesi bile kaçamadı!",
   "an": "zafer",
   "ses": "sfx/nara/kent-25.m4a",
   "dil": "pt",
   "anlam": {
    "tr": "Bir tanesi bile kaçamadı!",
    "en": "Not one got away!",
    "es": "¡Ni uno escapó!",
    "zh": "一个都没跑掉！",
    "hi": "एक भी नहीं बचा!",
    "ar": "لم يفلت أحد!"
   }
  }
 ],
 "ponko": [
  {
   "yazi": "Twende!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-1.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Haydi gidelim!",
    "en": "Let's go!",
    "es": "¡Vamos!",
    "zh": "走吧！",
    "hi": "चलो चलें!",
    "ar": "هيا بنا!"
   }
  },
  {
   "yazi": "Haya sasa!",
   "tr": "Haydi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-2.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Haydi bakalım!",
    "en": "Come on, now!",
    "es": "¡Venga, ya!",
    "zh": "现在就来！",
    "hi": "चलो, अभी!",
    "ar": "هيا الآن!"
   }
  },
  {
   "yazi": "Haraka sana!",
   "tr": "Çok hızlı!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-3.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Çok hızlı!",
    "en": "Super fast!",
    "es": "¡Rapidísimo!",
    "zh": "超级快！",
    "hi": "बहुत तेज़!",
    "ar": "سريع جدًا!"
   }
  },
  {
   "yazi": "Mimi niko tayari!",
   "tr": "Ben hazırım!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-4.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Ben hazırım!",
    "en": "I'm ready!",
    "es": "¡Todo listo!",
    "zh": "我准备好了！",
    "hi": "मैं तैयार हूँ!",
    "ar": "أنا جاهز!"
   }
  },
  {
   "yazi": "Niko hapa!",
   "tr": "Buradayım!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-5.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Buradayım!",
    "en": "I'm here!",
    "es": "¡Aquí estoy!",
    "zh": "我在这儿！",
    "hi": "मैं यहाँ हूँ!",
    "ar": "أنا هنا!"
   }
  },
  {
   "yazi": "Kazi imeanza!",
   "tr": "İş başladı!",
   "an": "elit",
   "ses": "sfx/nara/ponko-6.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "İş başladı!",
    "en": "The job has begun!",
    "es": "¡El trabajo ha comenzado!",
    "zh": "开工了！",
    "hi": "काम शुरू हो गया!",
    "ar": "بدأ العمل!"
   }
  },
  {
   "yazi": "Nguvu zote!",
   "tr": "Tüm güçle!",
   "an": "elit",
   "ses": "sfx/nara/ponko-7.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Tüm güçle!",
    "en": "Full power!",
    "es": "¡Con toda la fuerza!",
    "zh": "全力以赴！",
    "hi": "पूरी ताकत से!",
    "ar": "بكل القوة!"
   }
  },
  {
   "yazi": "Tunaweza!",
   "tr": "Başarabiliriz!",
   "an": "elit",
   "ses": "sfx/nara/ponko-8.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Başarabiliriz!",
    "en": "We can do it!",
    "es": "¡Podemos lograrlo!",
    "zh": "我们能做到！",
    "hi": "हम कर सकते हैं!",
    "ar": "نستطيع فعلها!"
   }
  },
  {
   "yazi": "Hiyo tu? Kweli?",
   "tr": "Hepsi bu mu? Cidden mi?",
   "an": "iddia",
   "ses": "sfx/nara/ponko-9.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Hepsi bu mu? Cidden mi?",
    "en": "That's it? Really?",
    "es": "¿Eso es todo? ¿En serio?",
    "zh": "就这样？真的吗？",
    "hi": "बस इतना ही? सच में?",
    "ar": "هذا كل شيء؟ حقًا؟"
   }
  },
  {
   "yazi": "Rahisi kama mchezo!",
   "tr": "Oyun kadar kolay!",
   "an": "iddia",
   "ses": "sfx/nara/ponko-10.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Oyun kadar kolay!",
    "en": "Easy as a game!",
    "es": "¡Fácil como un juego!",
    "zh": "简单得像玩游戏！",
    "hi": "खेल जितना आसान!",
    "ar": "سهل كاللعب!"
   }
  },
  {
   "yazi": "Pole sana, umeshikwa!",
   "tr": "Kusura bakma, yakalandın!",
   "an": "iddia",
   "ses": "sfx/nara/ponko-11.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Kusura bakma, yakalandın!",
    "en": "Sorry, you're caught!",
    "es": "¡Lo siento, te atrapé!",
    "zh": "抱歉，你被抓住了！",
    "hi": "माफ़ करना, तुम पकड़े गए!",
    "ar": "آسف، لقد أُمسِكت!"
   }
  },
  {
   "yazi": "Kofia yangu bado ipo!",
   "tr": "Şapkam hâlâ yerinde!",
   "an": "iddia",
   "ses": "sfx/nara/ponko-12.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Şapkam hâlâ yerinde!",
    "en": "My hat is still on!",
    "es": "¡Mi sombrero sigue en su sitio!",
    "zh": "我的帽子还在！",
    "hi": "मेरी टोपी अब भी अपनी जगह है!",
    "ar": "قبعتي ما زالت في مكانها!"
   }
  },
  {
   "yazi": "Haraka kuliko kivuli!",
   "tr": "Gölgeden bile hızlı!",
   "an": "iddia",
   "ses": "sfx/nara/ponko-13.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Gölgeden bile hızlı!",
    "en": "Faster than a shadow!",
    "es": "¡Más rápido que una sombra!",
    "zh": "比影子还快！",
    "hi": "परछाई से भी तेज़!",
    "ar": "أسرع من الظل!"
   }
  },
  {
   "yazi": "Mwingine aje sasa!",
   "tr": "Sıradaki gelsin şimdi!",
   "an": "iddia",
   "ses": "sfx/nara/ponko-14.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Sıradaki gelsin şimdi!",
    "en": "Let the next one come now!",
    "es": "¡Que venga el siguiente ya!",
    "zh": "下一个快来！",
    "hi": "अब अगला आए!",
    "ar": "ليأتِ التالي الآن!"
   }
  },
  {
   "yazi": "Mlinzi mdogo ameshinda!",
   "tr": "Küçük koruyucu kazandı!",
   "an": "zafer",
   "ses": "sfx/nara/ponko-15.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Küçük koruyucu kazandı!",
    "en": "The little guardian wins!",
    "es": "¡El pequeño guardián ganó!",
    "zh": "小守护者赢了！",
    "hi": "नन्हा रक्षक जीत गया!",
    "ar": "الحارس الصغير فاز!"
   }
  },
  {
   "yazi": "Kazi safi kabisa!",
   "tr": "Tertemiz iş!",
   "an": "zafer",
   "ses": "sfx/nara/ponko-16.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Tertemiz iş!",
    "en": "Totally clean work!",
    "es": "¡Trabajo impecable!",
    "zh": "干得漂亮！",
    "hi": "एकदम साफ़ काम!",
    "ar": "عمل نظيف تمامًا!"
   }
  },
  {
   "yazi": "Mji uko salama sasa!",
   "tr": "Kasaba artık güvende!",
   "an": "zafer",
   "ses": "sfx/nara/ponko-17.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Kasaba artık güvende!",
    "en": "The town is safe now!",
    "es": "¡El pueblo ya está a salvo!",
    "zh": "小镇现在安全了！",
    "hi": "अब शहर सुरक्षित है!",
    "ar": "البلدة آمنة الآن!"
   }
  },
  {
   "yazi": "Mlinzi wa mji amefika!",
   "tr": "Kasabanın koruyucusu geldi!",
   "an": "baslangic",
   "ses": "sfx/nara/ponko-18.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Kasabanın koruyucusu geldi!",
    "en": "The town's guardian is here!",
    "es": "¡Llegó el guardián del pueblo!",
    "zh": "小镇守护者来了！",
    "hi": "शहर का रक्षक आ गया!",
    "ar": "وصل حارس البلدة!"
   }
  },
  {
   "yazi": "Kofia tayari, tuanze!",
   "tr": "Şapka hazır, başlayalım!",
   "an": "baslangic",
   "ses": "sfx/nara/ponko-19.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Şapka hazır, başlayalım!",
    "en": "Hat ready, let's start!",
    "es": "¡Sombrero listo, empecemos!",
    "zh": "帽子戴好，开始吧！",
    "hi": "टोपी तैयार, शुरू करें!",
    "ar": "القبعة جاهزة، لنبدأ!"
   }
  },
  {
   "yazi": "Nani anataka kukimbizwa?",
   "tr": "Kim kovalanmak istiyor?",
   "an": "baslangic",
   "ses": "sfx/nara/ponko-20.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Kim kovalanmak istiyor?",
    "en": "Who wants to be chased?",
    "es": "¿Quién quiere que lo persigan?",
    "zh": "谁想被追？",
    "hi": "कौन पीछा करवाना चाहता है?",
    "ar": "من يريد أن يُطارَد؟"
   }
  },
  {
   "yazi": "Huyo hapo!",
   "tr": "İşte orada!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-21.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "İşte orada!",
    "en": "There he is!",
    "es": "¡Ahí está!",
    "zh": "就在那儿！",
    "hi": "वो रहा!",
    "ar": "ها هو هناك!"
   }
  },
  {
   "yazi": "Huyu ni mkali!",
   "tr": "Bu bayağı dişli!",
   "an": "elit",
   "ses": "sfx/nara/ponko-22.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Bu bayağı dişli!",
    "en": "This one's fierce!",
    "es": "¡Este es bravo!",
    "zh": "这家伙真猛！",
    "hi": "ये तो बड़ा दमदार है!",
    "ar": "هذا شرس حقًا!"
   }
  },
  {
   "yazi": "Acha mbwembwe!",
   "tr": "Bırak şu havaları!",
   "an": "iddia",
   "ses": "sfx/nara/ponko-23.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Bırak şu havaları!",
    "en": "Quit showing off!",
    "es": "¡Deja de presumir!",
    "zh": "别耍威风了！",
    "hi": "अकड़ दिखाना छोड़ो!",
    "ar": "كفاك استعراضًا!"
   }
  },
  {
   "yazi": "Raundi nyingine?",
   "tr": "Bir tur daha?",
   "an": "iddia",
   "ses": "sfx/nara/ponko-24.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Bir tur daha?",
    "en": "Another round?",
    "es": "¿Otra ronda?",
    "zh": "再来一局？",
    "hi": "एक और राउंड?",
    "ar": "جولة أخرى؟"
   }
  },
  {
   "yazi": "Ushindi ni wetu!",
   "tr": "Zafer bizim!",
   "an": "zafer",
   "ses": "sfx/nara/ponko-25.m4a",
   "dil": "sw",
   "anlam": {
    "tr": "Zafer bizim!",
    "en": "Victory is ours!",
    "es": "¡La victoria es nuestra!",
    "zh": "胜利属于我们！",
    "hi": "जीत हमारी है!",
    "ar": "النصر لنا!"
   }
  }
 ],
 "gul": [
  {
   "yazi": "يلا بينا!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-1.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Haydi gidelim!",
    "en": "Let's go!",
    "es": "¡Vámonos!",
    "zh": "我们走吧！",
    "hi": "चलो चलें!",
    "ar": "هيا بنا!"
   }
  },
  {
   "yazi": "تمام التمام!",
   "tr": "Harika, tamamdır!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-2.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Harika, tamamdır!",
    "en": "Perfect, all good!",
    "es": "¡Perfecto, todo bien!",
    "zh": "完美，没问题！",
    "hi": "बिलकुल बढ़िया!",
    "ar": "ممتاز تمامًا!"
   }
  },
  {
   "yazi": "جاهزة!",
   "tr": "Hazırım!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-3.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Hazırım!",
    "en": "Ready!",
    "es": "¡Lista!",
    "zh": "准备好了！",
    "hi": "मैं तैयार हूँ!",
    "ar": "جاهزة!"
   }
  },
  {
   "yazi": "في الهدف!",
   "tr": "Tam hedefte!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-4.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Tam hedefte!",
    "en": "Right on target!",
    "es": "¡Justo en el blanco!",
    "zh": "正中目标！",
    "hi": "ठीक निशाने पर!",
    "ar": "في الهدف تمامًا!"
   }
  },
  {
   "yazi": "يلا بسرعة!",
   "tr": "Hadi çabuk!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-5.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Hadi çabuk!",
    "en": "Come on, quick!",
    "es": "¡Vamos, rápido!",
    "zh": "快点快点！",
    "hi": "चलो, जल्दी!",
    "ar": "هيا بسرعة!"
   }
  },
  {
   "yazi": "نقدر عليها!",
   "tr": "Bunun üstesinden geliriz!",
   "an": "elit",
   "ses": "sfx/nara/gul-6.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bunun üstesinden geliriz!",
    "en": "We can handle it!",
    "es": "¡Podemos con esto!",
    "zh": "我们能搞定！",
    "hi": "हम कर लेंगे!",
    "ar": "نستطيع التغلب عليها!"
   }
  },
  {
   "yazi": "رمية واحدة!",
   "tr": "Tek atış!",
   "an": "elit",
   "ses": "sfx/nara/gul-7.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Tek atış!",
    "en": "Just one throw!",
    "es": "¡Un solo tiro!",
    "zh": "就一投！",
    "hi": "बस एक वार!",
    "ar": "رمية واحدة!"
   }
  },
  {
   "yazi": "ما في خوف!",
   "tr": "Korku yok!",
   "an": "elit",
   "ses": "sfx/nara/gul-8.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Korku yok!",
    "en": "No fear!",
    "es": "¡Sin miedo!",
    "zh": "不害怕！",
    "hi": "कोई डर नहीं!",
    "ar": "لا خوف!"
   }
  },
  {
   "yazi": "بس كدا؟",
   "tr": "Bu kadar mı?",
   "an": "iddia",
   "ses": "sfx/nara/gul-9.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bu kadar mı?",
    "en": "That's it?",
    "es": "¿Eso es todo?",
    "zh": "就这样？",
    "hi": "बस इतना?",
    "ar": "هل هذا كل شيء؟"
   }
  },
  {
   "yazi": "دي ساهلة شديد!",
   "tr": "Bu çok kolay!",
   "an": "iddia",
   "ses": "sfx/nara/gul-10.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bu çok kolay!",
    "en": "This is super easy!",
    "es": "¡Esto es facilísimo!",
    "zh": "这太简单了！",
    "hi": "यह तो बहुत आसान है!",
    "ar": "هذا سهل جدًا!"
   }
  },
  {
   "yazi": "ما بتفوت مني!",
   "tr": "Benden kaçamazsın!",
   "an": "iddia",
   "ses": "sfx/nara/gul-11.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Benden kaçamazsın!",
    "en": "You can't escape me!",
    "es": "¡No te me escapas!",
    "zh": "你逃不掉的！",
    "hi": "तुम मुझसे बच नहीं सकते!",
    "ar": "لن تفلت مني!"
   }
  },
  {
   "yazi": "الجاي منو؟ تعال!",
   "tr": "Sıradaki kim? Gel!",
   "an": "iddia",
   "ses": "sfx/nara/gul-12.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Sıradaki kim? Gel!",
    "en": "Who's next? Come on!",
    "es": "¿Quién sigue? ¡Ven!",
    "zh": "下一个是谁？来吧！",
    "hi": "अगला कौन? आओ!",
    "ar": "من التالي؟ تعال!"
   }
  },
  {
   "yazi": "حاول تاني يا بطيء!",
   "tr": "Tekrar dene, yavaş şey!",
   "an": "iddia",
   "ses": "sfx/nara/gul-13.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Tekrar dene, yavaş şey!",
    "en": "Try again, slowpoke!",
    "es": "¡Inténtalo otra vez, lentito!",
    "zh": "再试一次吧，慢吞吞！",
    "hi": "फिर कोशिश करो, सुस्त!",
    "ar": "حاول مجددًا يا بطيء!"
   }
  },
  {
   "yazi": "نيشان مية في المية!",
   "tr": "Yüzde yüz isabet!",
   "an": "iddia",
   "ses": "sfx/nara/gul-14.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Yüzde yüz isabet!",
    "en": "A hundred percent bullseye!",
    "es": "¡Puntería al cien por cien!",
    "zh": "百发百中！",
    "hi": "सौ फ़ीसदी निशाना!",
    "ar": "إصابة مئة بالمئة!"
   }
  },
  {
   "yazi": "خلصنا الموضوع بسهولة!",
   "tr": "İşi kolayca bitirdik!",
   "an": "zafer",
   "ses": "sfx/nara/gul-15.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "İşi kolayca bitirdik!",
    "en": "We finished it easily!",
    "es": "¡Lo terminamos fácilmente!",
    "zh": "轻松搞定！",
    "hi": "हमने आसानी से काम निपटा दिया!",
    "ar": "أنهينا الأمر بسهولة!"
   }
  },
  {
   "yazi": "شغل نضيف شديد!",
   "tr": "Çok temiz iş!",
   "an": "zafer",
   "ses": "sfx/nara/gul-16.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Çok temiz iş!",
    "en": "Super clean work!",
    "es": "¡Trabajo súper limpio!",
    "zh": "干得非常漂亮！",
    "hi": "बहुत साफ़ काम!",
    "ar": "عمل نظيف جدًا!"
   }
  },
  {
   "yazi": "الأميرة دايماً بتفوز!",
   "tr": "Prenses her zaman kazanır!",
   "an": "zafer",
   "ses": "sfx/nara/gul-17.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Prenses her zaman kazanır!",
    "en": "The princess always wins!",
    "es": "¡La princesa siempre gana!",
    "zh": "公主总是赢！",
    "hi": "राजकुमारी हमेशा जीतती है!",
    "ar": "الأميرة تفوز دائمًا!"
   }
  },
  {
   "yazi": "القوس جاهز، يلا نبدأ!",
   "tr": "Yay hazır, haydi başlayalım!",
   "an": "baslangic",
   "ses": "sfx/nara/gul-18.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Yay hazır, haydi başlayalım!",
    "en": "Bow ready, let's start!",
    "es": "¡Arco listo, empecemos!",
    "zh": "弓已备好，开始吧！",
    "hi": "धनुष तैयार, चलो शुरू करें!",
    "ar": "القوس جاهز، هيا نبدأ!"
   }
  },
  {
   "yazi": "ورونا عندكم شنو!",
   "tr": "Gösterin bakalım neyiniz var!",
   "an": "baslangic",
   "ses": "sfx/nara/gul-19.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Gösterin bakalım neyiniz var!",
    "en": "Show us what you've got!",
    "es": "¡Muéstrennos lo que tienen!",
    "zh": "让我们看看你们的本事！",
    "hi": "दिखाओ तुम्हारे पास क्या है!",
    "ar": "أرونا ما لديكم!"
   }
  },
  {
   "yazi": "اليوم يومنا، يا جماعة!",
   "tr": "Bugün bizim günümüz, millet!",
   "an": "baslangic",
   "ses": "sfx/nara/gul-20.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bugün bizim günümüz, millet!",
    "en": "Today is our day, everyone!",
    "es": "¡Hoy es nuestro día, amigos!",
    "zh": "大家，今天是我们的日子！",
    "hi": "आज हमारा दिन है, दोस्तों!",
    "ar": "اليوم يومنا يا جماعة!"
   }
  },
  {
   "yazi": "أقيف محلك!",
   "tr": "Dur bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-21.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Dur bakalım!",
    "en": "Hold it right there!",
    "es": "¡Alto ahí!",
    "zh": "站住！",
    "hi": "वहीं रुक जाओ!",
    "ar": "قف مكانك!"
   }
  },
  {
   "yazi": "دا تقيل عديل!",
   "tr": "Bu bayağı dişli!",
   "an": "elit",
   "ses": "sfx/nara/gul-22.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bu bayağı dişli!",
    "en": "This one's really tough!",
    "es": "¡Este sí que es fuerte!",
    "zh": "这家伙真厉害！",
    "hi": "ये तो बड़ा दमदार है!",
    "ar": "هذا قوي حقًا!"
   }
  },
  {
   "yazi": "خفت ولّا شنو؟",
   "tr": "Korktun mu yoksa?",
   "an": "iddia",
   "ses": "sfx/nara/gul-23.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Korktun mu yoksa?",
    "en": "Scared or what?",
    "es": "¿Te asustaste o qué?",
    "zh": "怎么，怕了？",
    "hi": "डर गए क्या?",
    "ar": "خفت أم ماذا؟"
   }
  },
  {
   "yazi": "سابقني لو بتقدر!",
   "tr": "Sıkıysa yarış benimle!",
   "an": "iddia",
   "ses": "sfx/nara/gul-24.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Sıkıysa yarış benimle!",
    "en": "Race me if you dare!",
    "es": "¡Mídete conmigo si puedes!",
    "zh": "有本事跟我赛跑！",
    "hi": "दम है तो दौड़ लगाओ!",
    "ar": "سابقني إن استطعت!"
   }
  },
  {
   "yazi": "غلبناك يا شبح!",
   "tr": "Seni yendik, hayalet!",
   "an": "zafer",
   "ses": "sfx/nara/gul-25.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Seni yendik, hayalet!",
    "en": "We beat you, ghost!",
    "es": "¡Te vencimos, fantasma!",
    "zh": "幽灵，我们打败你了！",
    "hi": "हमने तुझे हरा दिया, भूत!",
    "ar": "هزمناك يا شبح!"
   }
  }
 ],
 "rani": [
  {
   "yazi": "يلا يا حلوين!",
   "tr": "Haydi tatlılar!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-1.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Haydi tatlılar!",
    "en": "Come on, sweeties!",
    "es": "¡Vamos, cariños!",
    "zh": "来吧，小可爱们！",
    "hi": "चलो, प्यारे दोस्तों!",
    "ar": "هيا يا أحبائي!"
   }
  },
  {
   "yazi": "ما تخافوا!",
   "tr": "Korkmayın!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-2.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Korkmayın!",
    "en": "Don't be afraid!",
    "es": "¡No tengan miedo!",
    "zh": "别害怕！",
    "hi": "डरो मत!",
    "ar": "لا تخافوا!"
   }
  },
  {
   "yazi": "أنا معكم!",
   "tr": "Ben yanınızdayım!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-3.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Ben yanınızdayım!",
    "en": "I'm with you!",
    "es": "¡Estoy con ustedes!",
    "zh": "我和你们在一起！",
    "hi": "मैं तुम्हारे साथ हूँ!",
    "ar": "أنا معكم!"
   }
  },
  {
   "yazi": "شوي شوي!",
   "tr": "Yavaş yavaş, sakin!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-4.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Yavaş yavaş, sakin!",
    "en": "Easy does it!",
    "es": "¡Poco a poco!",
    "zh": "慢慢来！",
    "hi": "धीरे-धीरे!",
    "ar": "رويدًا رويدًا!"
   }
  },
  {
   "yazi": "النور معنا!",
   "tr": "Işık bizimle!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-5.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Işık bizimle!",
    "en": "The light is with us!",
    "es": "¡La luz está con nosotros!",
    "zh": "光明与我们同在！",
    "hi": "रोशनी हमारे साथ है!",
    "ar": "النور معنا!"
   }
  },
  {
   "yazi": "مع بعض أقوى!",
   "tr": "Birlikte daha güçlüyüz!",
   "an": "elit",
   "ses": "sfx/nara/rani-6.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Birlikte daha güçlüyüz!",
    "en": "Stronger together!",
    "es": "¡Juntos somos más fuertes!",
    "zh": "团结更强大！",
    "hi": "साथ मिलकर हम ज़्यादा ताकतवर!",
    "ar": "معًا نحن أقوى!"
   }
  },
  {
   "yazi": "قدها وقدود!",
   "tr": "Bunun üstesinden geliriz!",
   "an": "elit",
   "ses": "sfx/nara/rani-7.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bunun üstesinden geliriz!",
    "en": "We're more than up to it!",
    "es": "¡Estamos a la altura!",
    "zh": "我们完全能行！",
    "hi": "हम इसके लिए पूरी तरह तैयार हैं!",
    "ar": "نحن أهلٌ لها!"
   }
  },
  {
   "yazi": "ما في مستحيل!",
   "tr": "İmkânsız diye bir şey yok!",
   "an": "elit",
   "ses": "sfx/nara/rani-8.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "İmkânsız diye bir şey yok!",
    "en": "Nothing is impossible!",
    "es": "¡Nada es imposible!",
    "zh": "没有不可能！",
    "hi": "कुछ भी नामुमकिन नहीं!",
    "ar": "لا شيء مستحيل!"
   }
  },
  {
   "yazi": "بس هيك؟ ولا إشي!",
   "tr": "Bu kadar mı? Hiç sayılmaz!",
   "an": "iddia",
   "ses": "sfx/nara/rani-9.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bu kadar mı? Hiç sayılmaz!",
    "en": "That's it? That's nothing!",
    "es": "¿Eso es todo? ¡No es nada!",
    "zh": "就这样？小意思！",
    "hi": "बस इतना? यह तो कुछ भी नहीं!",
    "ar": "أهذا كل شيء؟ لا شيء!"
   }
  },
  {
   "yazi": "سهل كتير علينا!",
   "tr": "Bizim için çok kolay!",
   "an": "iddia",
   "ses": "sfx/nara/rani-10.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bizim için çok kolay!",
    "en": "So easy for us!",
    "es": "¡Muy fácil para nosotros!",
    "zh": "对我们来说太简单了！",
    "hi": "हमारे लिए बहुत आसान!",
    "ar": "سهل جدًا علينا!"
   }
  },
  {
   "yazi": "صغير بس شاطر!",
   "tr": "Küçüğüm ama çok becerikliyim!",
   "an": "iddia",
   "ses": "sfx/nara/rani-11.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Küçüğüm ama çok becerikliyim!",
    "en": "Small but clever!",
    "es": "¡Pequeño pero listo!",
    "zh": "我虽小但很能干！",
    "hi": "छोटा हूँ पर होशियार!",
    "ar": "صغير لكنني ماهر!"
   }
  },
  {
   "yazi": "النور أسرع منك!",
   "tr": "Işık senden daha hızlı!",
   "an": "iddia",
   "ses": "sfx/nara/rani-12.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Işık senden daha hızlı!",
    "en": "The light is faster than you!",
    "es": "¡La luz es más rápida que tú!",
    "zh": "光比你快！",
    "hi": "रोशनी तुमसे तेज़ है!",
    "ar": "النور أسرع منك!"
   }
  },
  {
   "yazi": "يلا، مين بعده؟",
   "tr": "Hadi, sırada kim var?",
   "an": "iddia",
   "ses": "sfx/nara/rani-13.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Hadi, sırada kim var?",
    "en": "Come on, who's next?",
    "es": "¡Vamos! ¿Quién sigue?",
    "zh": "来吧，下一个是谁？",
    "hi": "चलो, अगला कौन?",
    "ar": "هيا، من التالي؟"
   }
  },
  {
   "yazi": "ما بتقدروا علينا!",
   "tr": "Bize gücünüz yetmez!",
   "an": "iddia",
   "ses": "sfx/nara/rani-14.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bize gücünüz yetmez!",
    "en": "You can't beat us!",
    "es": "¡No pueden con nosotros!",
    "zh": "你们打不过我们！",
    "hi": "तुम हमें हरा नहीं सकते!",
    "ar": "لا تقدرون علينا!"
   }
  },
  {
   "yazi": "فزنا ولسا فينا حيل!",
   "tr": "Kazandık ve hâlâ enerjimiz var!",
   "an": "zafer",
   "ses": "sfx/nara/rani-15.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Kazandık ve hâlâ enerjimiz var!",
    "en": "We won and we've still got energy!",
    "es": "¡Ganamos y aún tenemos energía!",
    "zh": "我们赢了，还精力充沛！",
    "hi": "हम जीत गए और अब भी दम बाकी है!",
    "ar": "فزنا وما زالت لدينا طاقة!"
   }
  },
  {
   "yazi": "شغل ممتاز يا أبطال!",
   "tr": "Harika iş, kahramanlar!",
   "an": "zafer",
   "ses": "sfx/nara/rani-16.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Harika iş, kahramanlar!",
    "en": "Excellent work, heroes!",
    "es": "¡Excelente trabajo, héroes!",
    "zh": "干得好，英雄们！",
    "hi": "शानदार काम, हीरो!",
    "ar": "عمل ممتاز يا أبطال!"
   }
  },
  {
   "yazi": "رجع الهدوء للمكان!",
   "tr": "Ortalık yeniden sakinleşti!",
   "an": "zafer",
   "ses": "sfx/nara/rani-17.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Ortalık yeniden sakinleşti!",
    "en": "Peace is back again!",
    "es": "¡Volvió la calma!",
    "zh": "这里又恢复平静了！",
    "hi": "फिर से शांति लौट आई!",
    "ar": "عاد الهدوء إلى المكان!"
   }
  },
  {
   "yazi": "جاهزين للمغامرة؟ يلا!",
   "tr": "Maceraya hazır mısınız? Hadi!",
   "an": "baslangic",
   "ses": "sfx/nara/rani-18.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Maceraya hazır mısınız? Hadi!",
    "en": "Ready for adventure? Let's go!",
    "es": "¿Listos para la aventura? ¡Vamos!",
    "zh": "准备好冒险了吗？出发！",
    "hi": "रोमांच के लिए तैयार? चलो!",
    "ar": "مستعدون للمغامرة؟ هيا!"
   }
  },
  {
   "yazi": "خلونا نضوي المكان!",
   "tr": "Haydi burayı aydınlatalım!",
   "an": "baslangic",
   "ses": "sfx/nara/rani-19.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Haydi burayı aydınlatalım!",
    "en": "Let's light this place up!",
    "es": "¡Iluminemos este lugar!",
    "zh": "让我们点亮这里！",
    "hi": "चलो, इस जगह को रोशन करें!",
    "ar": "هيا ننير المكان!"
   }
  },
  {
   "yazi": "ابتسموا، اللعبة بلشت!",
   "tr": "Gülümseyin, oyun başladı!",
   "an": "baslangic",
   "ses": "sfx/nara/rani-20.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Gülümseyin, oyun başladı!",
    "en": "Smile, the game has begun!",
    "es": "¡Sonrían, el juego empezó!",
    "zh": "笑一笑，游戏开始了！",
    "hi": "मुस्कुराओ, खेल शुरू हो गया!",
    "ar": "ابتسموا، بدأت اللعبة!"
   }
  },
  {
   "yazi": "هيّني جاية!",
   "tr": "İşte geliyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-21.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "İşte geliyorum!",
    "en": "Here I come!",
    "es": "¡Allá voy!",
    "zh": "我来啦！",
    "hi": "मैं आ रही हूँ!",
    "ar": "ها أنا قادمة!"
   }
  },
  {
   "yazi": "هالعملاق إلي!",
   "tr": "Bu dev benim!",
   "an": "elit",
   "ses": "sfx/nara/rani-22.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Bu dev benim!",
    "en": "This giant's mine!",
    "es": "¡Este gigante es mío!",
    "zh": "这个巨人交给我！",
    "hi": "ये दानव मेरा है!",
    "ar": "هذا العملاق لي!"
   }
  },
  {
   "yazi": "لوين؟ لسا بكّير!",
   "tr": "Nereye? Daha erken!",
   "an": "iddia",
   "ses": "sfx/nara/rani-23.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Nereye? Daha erken!",
    "en": "Leaving so soon?",
    "es": "¿Ya te vas?",
    "zh": "这么快就想走？",
    "hi": "इतनी जल्दी कहाँ चले?",
    "ar": "إلى أين؟ ما زال مبكرًا!"
   }
  },
  {
   "yazi": "هسّا دوري أنا!",
   "tr": "Şimdi sıra bende!",
   "an": "iddia",
   "ses": "sfx/nara/rani-24.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Şimdi sıra bende!",
    "en": "Now it's my turn!",
    "es": "¡Ahora me toca a mí!",
    "zh": "现在轮到我了！",
    "hi": "अब मेरी बारी है!",
    "ar": "الآن حان دوري!"
   }
  },
  {
   "yazi": "مسكناهم كلّهم!",
   "tr": "Hepsini yakaladık!",
   "an": "zafer",
   "ses": "sfx/nara/rani-25.m4a",
   "dil": "ar",
   "anlam": {
    "tr": "Hepsini yakaladık!",
    "en": "We caught them all!",
    "es": "¡Los atrapamos a todos!",
    "zh": "全抓住了！",
    "hi": "सबको पकड़ लिया!",
    "ar": "أمسكنا بهم جميعًا!"
   }
  }
 ],
 "beti": [
  {
   "yazi": "بیا بریم!",
   "tr": "Hadi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-1.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Hadi gidelim!",
    "en": "Come on, let's go!",
    "es": "¡Ven, vámonos!",
    "zh": "来，我们走！",
    "hi": "आओ, चलें!",
    "ar": "تعالَ، لنذهب!"
   }
  },
  {
   "yazi": "زود شو!",
   "tr": "Çabuk ol!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-2.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Çabuk ol!",
    "en": "Hurry up!",
    "es": "¡Date prisa!",
    "zh": "快点！",
    "hi": "जल्दी करो!",
    "ar": "أسرِع!"
   }
  },
  {
   "yazi": "آفرین!",
   "tr": "Aferin!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-3.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Aferin!",
    "en": "Well done!",
    "es": "¡Bien hecho!",
    "zh": "干得好！",
    "hi": "शाबाश!",
    "ar": "أحسنت!"
   }
  },
  {
   "yazi": "شیرینی تیار!",
   "tr": "Şekerler hazır!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-4.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Şekerler hazır!",
    "en": "Sweets are ready!",
    "es": "¡Los dulces están listos!",
    "zh": "糖果准备好了！",
    "hi": "मिठाइयाँ तैयार!",
    "ar": "الحلوى جاهزة!"
   }
  },
  {
   "yazi": "نوش جان!",
   "tr": "Afiyet olsun!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-5.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Afiyet olsun!",
    "en": "Enjoy!",
    "es": "¡Buen provecho!",
    "zh": "吃得开心！",
    "hi": "मज़े से खाओ!",
    "ar": "بالهناء والشفاء!"
   }
  },
  {
   "yazi": "بسیار عالی!",
   "tr": "Çok harika!",
   "an": "elit",
   "ses": "sfx/nara/beti-6.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Çok harika!",
    "en": "Simply wonderful!",
    "es": "¡Maravilloso!",
    "zh": "太棒了！",
    "hi": "बहुत बढ़िया!",
    "ar": "رائع جدًا!"
   }
  },
  {
   "yazi": "ما می‌توانیم!",
   "tr": "Biz yapabiliriz!",
   "an": "elit",
   "ses": "sfx/nara/beti-7.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Biz yapabiliriz!",
    "en": "We can do it!",
    "es": "¡Podemos hacerlo!",
    "zh": "我们能行！",
    "hi": "हम कर सकते हैं!",
    "ar": "نحن نستطيع!"
   }
  },
  {
   "yazi": "طوفان شیرینی!",
   "tr": "Şeker fırtınası!",
   "an": "elit",
   "ses": "sfx/nara/beti-8.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Şeker fırtınası!",
    "en": "Candy storm!",
    "es": "¡Tormenta de dulces!",
    "zh": "糖果风暴！",
    "hi": "मिठाइयों का तूफ़ान!",
    "ar": "عاصفة الحلوى!"
   }
  },
  {
   "yazi": "همین بود؟ خیلی آسان!",
   "tr": "Hepsi bu mu? Çok kolay!",
   "an": "iddia",
   "ses": "sfx/nara/beti-9.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Hepsi bu mu? Çok kolay!",
    "en": "That's it? So easy!",
    "es": "¿Eso es todo? ¡Qué fácil!",
    "zh": "就这样？太简单了！",
    "hi": "बस इतना? बहुत आसान!",
    "ar": "هذا كل شيء؟ سهل جدًا!"
   }
  },
  {
   "yazi": "یک دانه دیگر!",
   "tr": "Bir tane daha!",
   "an": "iddia",
   "ses": "sfx/nara/beti-10.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Bir tane daha!",
    "en": "One more!",
    "es": "¡Uno más!",
    "zh": "再来一个！",
    "hi": "एक और!",
    "ar": "واحدة أخرى!"
   }
  },
  {
   "yazi": "مزهٔ شیرینی چطور است؟",
   "tr": "Şekerin tadı nasıl?",
   "an": "iddia",
   "ses": "sfx/nara/beti-11.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Şekerin tadı nasıl?",
    "en": "How does the candy taste?",
    "es": "¿Qué tal sabe el dulce?",
    "zh": "糖果的味道怎么样？",
    "hi": "मिठाई का स्वाद कैसा है?",
    "ar": "ما طعم الحلوى؟"
   }
  },
  {
   "yazi": "بگیر، این هم شیرینی!",
   "tr": "Yakala, bu da şeker!",
   "an": "iddia",
   "ses": "sfx/nara/beti-12.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Yakala, bu da şeker!",
    "en": "Catch, here's a sweet!",
    "es": "¡Toma, aquí tienes un dulce!",
    "zh": "接着，这是糖果！",
    "hi": "लो, यह रही मिठाई!",
    "ar": "خذ، هذه حلوى!"
   }
  },
  {
   "yazi": "خیلی سست استی، شبح!",
   "tr": "Çok yavaşsın, hayalet!",
   "an": "iddia",
   "ses": "sfx/nara/beti-13.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Çok yavaşsın, hayalet!",
    "en": "Too slow, ghost!",
    "es": "¡Muy lento, fantasma!",
    "zh": "太慢了，幽灵！",
    "hi": "बहुत धीमे हो, भूत!",
    "ar": "أنت بطيء جدًا أيها الشبح!"
   }
  },
  {
   "yazi": "نوبت بعدی کیست؟",
   "tr": "Sıradaki kim?",
   "an": "iddia",
   "ses": "sfx/nara/beti-14.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Sıradaki kim?",
    "en": "Whose turn is next?",
    "es": "¿A quién le toca ahora?",
    "zh": "下一个轮到谁？",
    "hi": "अगली बारी किसकी?",
    "ar": "من صاحب الدور التالي؟"
   }
  },
  {
   "yazi": "بردیم! وقت جشن شیرینی!",
   "tr": "Kazandık! Şeker partisi zamanı!",
   "an": "zafer",
   "ses": "sfx/nara/beti-15.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Kazandık! Şeker partisi zamanı!",
    "en": "We won! Candy party time!",
    "es": "¡Ganamos! ¡Hora de la fiesta de dulces!",
    "zh": "我们赢了！糖果派对时间！",
    "hi": "हम जीत गए! मिठाई पार्टी का समय!",
    "ar": "فزنا! حان وقت حفلة الحلوى!"
   }
  },
  {
   "yazi": "خیلی شیرین و عالی!",
   "tr": "Çok tatlı ve harika!",
   "an": "zafer",
   "ses": "sfx/nara/beti-16.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Çok tatlı ve harika!",
    "en": "So sweet and awesome!",
    "es": "¡Muy dulce y genial!",
    "zh": "又甜又棒！",
    "hi": "बहुत मीठा और शानदार!",
    "ar": "حلو جدًا ورائع!"
   }
  },
  {
   "yazi": "همه تمام شد، هورا!",
   "tr": "Hepsi bitti, yaşasın!",
   "an": "zafer",
   "ses": "sfx/nara/beti-17.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Hepsi bitti, yaşasın!",
    "en": "All done, hooray!",
    "es": "¡Todo terminado, hurra!",
    "zh": "全部搞定，万岁！",
    "hi": "सब खत्म, हुर्रे!",
    "ar": "انتهى كل شيء، مرحى!"
   }
  },
  {
   "yazi": "بازی شیرین شروع شد!",
   "tr": "Tatlı oyun başladı!",
   "an": "baslangic",
   "ses": "sfx/nara/beti-18.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Tatlı oyun başladı!",
    "en": "The sweet game has begun!",
    "es": "¡Empezó el juego dulce!",
    "zh": "甜蜜的游戏开始了！",
    "hi": "मीठा खेल शुरू हो गया!",
    "ar": "بدأت اللعبة الحلوة!"
   }
  },
  {
   "yazi": "کی شیرینی می‌خواهد؟",
   "tr": "Kim şeker istiyor?",
   "an": "baslangic",
   "ses": "sfx/nara/beti-19.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Kim şeker istiyor?",
    "en": "Who wants candy?",
    "es": "¿Quién quiere dulces?",
    "zh": "谁想要糖果？",
    "hi": "किसे मिठाई चाहिए?",
    "ar": "من يريد الحلوى؟"
   }
  },
  {
   "yazi": "بریم که ساعت‌تیری کنیم!",
   "tr": "Gidelim de eğlenelim!",
   "an": "baslangic",
   "ses": "sfx/nara/beti-20.m4a",
   "dil": "fa",
   "anlam": {
    "tr": "Gidelim de eğlenelim!",
    "en": "Let's go have some fun!",
    "es": "¡Vamos a divertirnos!",
    "zh": "我们去玩个痛快吧！",
    "hi": "चलो, मज़े करें!",
    "ar": "هيا بنا نستمتع!"
   }
  }
 ],
 "fanatik": [
  {
   "yazi": "သွားကြစို့!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-1.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Haydi gidelim!",
    "en": "Let's go!",
    "es": "¡Vamos!",
    "zh": "走吧！",
    "hi": "चलो चलें!",
    "ar": "هيا بنا!"
   }
  },
  {
   "yazi": "အဆင်သင့်ပဲ!",
   "tr": "Hazırım!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-2.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Hazırım!",
    "en": "All set!",
    "es": "¡Todo listo!",
    "zh": "准备就绪！",
    "hi": "बिलकुल तैयार!",
    "ar": "جاهز تمامًا!"
   }
  },
  {
   "yazi": "လာခဲ့!",
   "tr": "Gel bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-3.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Gel bakalım!",
    "en": "Come on!",
    "es": "¡Ven aquí!",
    "zh": "过来吧！",
    "hi": "आ जाओ!",
    "ar": "تعال!"
   }
  },
  {
   "yazi": "မြန်မြန်လေး!",
   "tr": "Hızlıca!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-4.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Hızlıca!",
    "en": "Quick, quick!",
    "es": "¡Rapidito!",
    "zh": "快快快！",
    "hi": "जल्दी-जल्दी!",
    "ar": "بسرعة بسرعة!"
   }
  },
  {
   "yazi": "ကြည့်ထား!",
   "tr": "İyi izle!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-5.m4a",
   "dil": "my",
   "anlam": {
    "tr": "İyi izle!",
    "en": "Watch this!",
    "es": "¡Mira esto!",
    "zh": "看好了！",
    "hi": "ध्यान से देखो!",
    "ar": "راقب جيدًا!"
   }
  },
  {
   "yazi": "အစွမ်းကုန်!",
   "tr": "Tüm gücümle!",
   "an": "elit",
   "ses": "sfx/nara/fanatik-6.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Tüm gücümle!",
    "en": "Full power!",
    "es": "¡A toda potencia!",
    "zh": "使出全力！",
    "hi": "पूरी ताकत से!",
    "ar": "بكامل قوتي!"
   }
  },
  {
   "yazi": "လွယ်လွယ်လေး!",
   "tr": "Çocuk oyuncağı!",
   "an": "elit",
   "ses": "sfx/nara/fanatik-7.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Çocuk oyuncağı!",
    "en": "Easy peasy!",
    "es": "¡Pan comido!",
    "zh": "小菜一碟！",
    "hi": "बाएँ हाथ का खेल!",
    "ar": "سهلة جدًا!"
   }
  },
  {
   "yazi": "အားလုံးအတူတူ!",
   "tr": "Hep birlikte!",
   "an": "elit",
   "ses": "sfx/nara/fanatik-8.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Hep birlikte!",
    "en": "All together!",
    "es": "¡Todos juntos!",
    "zh": "大家一起！",
    "hi": "सब एक साथ!",
    "ar": "جميعًا معًا!"
   }
  },
  {
   "yazi": "ဒါပဲလား? မြန်လိုက်တာ!",
   "tr": "Hepsi bu mu? Ne çabuk!",
   "an": "iddia",
   "ses": "sfx/nara/fanatik-9.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Hepsi bu mu? Ne çabuk!",
    "en": "That's it? So fast!",
    "es": "¿Eso es todo? ¡Qué rápido!",
    "zh": "就这样？真快！",
    "hi": "बस इतना? कितनी जल्दी!",
    "ar": "هذا كل شيء؟ ما أسرع ذلك!"
   }
  },
  {
   "yazi": "အေးဆေးပဲ၊ မပူနဲ့!",
   "tr": "Çok rahat, dert etme!",
   "an": "iddia",
   "ses": "sfx/nara/fanatik-10.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Çok rahat, dert etme!",
    "en": "Easy-going, no worries!",
    "es": "¡Tranquilo, no te preocupes!",
    "zh": "轻松搞定，别担心！",
    "hi": "आराम से, फ़िक्र मत करो!",
    "ar": "بكل هدوء، لا تقلق!"
   }
  },
  {
   "yazi": "နောက်တစ်ယောက် လာခဲ့!",
   "tr": "Sıradaki gelsin!",
   "an": "iddia",
   "ses": "sfx/nara/fanatik-11.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Sıradaki gelsin!",
    "en": "Next one, come on!",
    "es": "¡Que venga el siguiente!",
    "zh": "下一个，过来！",
    "hi": "अगला, आ जाओ!",
    "ar": "التالي، تعال!"
   }
  },
  {
   "yazi": "ချွေးတောင် မထွက်ဘူး!",
   "tr": "Terlemedim bile!",
   "an": "iddia",
   "ses": "sfx/nara/fanatik-12.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Terlemedim bile!",
    "en": "Didn't even break a sweat!",
    "es": "¡Ni siquiera sudé!",
    "zh": "我连汗都没出！",
    "hi": "पसीना तक नहीं निकला!",
    "ar": "لم أعرق حتى!"
   }
  },
  {
   "yazi": "မြန်လွန်းလို့ မမြင်ဘူးလား?",
   "tr": "Çok hızlıyım, göremedin mi?",
   "an": "iddia",
   "ses": "sfx/nara/fanatik-13.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Çok hızlıyım, göremedin mi?",
    "en": "Too fast to see, huh?",
    "es": "¿Demasiado rápido para verme?",
    "zh": "太快了，看不见吧？",
    "hi": "इतना तेज़ कि दिखा ही नहीं?",
    "ar": "أسرع من أن تراني، أليس كذلك؟"
   }
  },
  {
   "yazi": "ဒီလောက်ကတော့ အသေးအဖွဲ့!",
   "tr": "Bu kadarı çocuk oyuncağı!",
   "an": "iddia",
   "ses": "sfx/nara/fanatik-14.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Bu kadarı çocuk oyuncağı!",
    "en": "That's child's play!",
    "es": "¡Esto es un juego de niños!",
    "zh": "这点小事不算什么！",
    "hi": "यह तो बच्चों का खेल है!",
    "ar": "هذا لعب أطفال!"
   }
  },
  {
   "yazi": "ဒါမှ တကယ့်ပညာရှင်!",
   "tr": "İşte gerçek usta budur!",
   "an": "zafer",
   "ses": "sfx/nara/fanatik-15.m4a",
   "dil": "my",
   "anlam": {
    "tr": "İşte gerçek usta budur!",
    "en": "Now that's a true master!",
    "es": "¡Eso es un verdadero maestro!",
    "zh": "这才是真正的高手！",
    "hi": "यह होता है असली उस्ताद!",
    "ar": "هكذا يكون المعلّم الحقيقي!"
   }
  },
  {
   "yazi": "အောင်ပွဲက ငါ့အတွက်!",
   "tr": "Zafer benim!",
   "an": "zafer",
   "ses": "sfx/nara/fanatik-16.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Zafer benim!",
    "en": "Victory is mine!",
    "es": "¡La victoria es mía!",
    "zh": "胜利属于我！",
    "hi": "जीत मेरी है!",
    "ar": "النصر لي!"
   }
  },
  {
   "yazi": "ကောင်းလိုက်တဲ့ ကစားပွဲ!",
   "tr": "Ne harika bir oyundu!",
   "an": "zafer",
   "ses": "sfx/nara/fanatik-17.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Ne harika bir oyundu!",
    "en": "What a great game!",
    "es": "¡Qué gran partida!",
    "zh": "多棒的比赛！",
    "hi": "क्या शानदार खेल था!",
    "ar": "يا لها من لعبة رائعة!"
   }
  },
  {
   "yazi": "ပွဲစပြီ၊ ကြည့်ထားကြ!",
   "tr": "Oyun başladı, iyi izleyin!",
   "an": "baslangic",
   "ses": "sfx/nara/fanatik-18.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Oyun başladı, iyi izleyin!",
    "en": "The game's on, watch closely!",
    "es": "¡Empezó el juego, miren bien!",
    "zh": "比赛开始了，看好了！",
    "hi": "खेल शुरू, ध्यान से देखो!",
    "ar": "بدأت اللعبة، شاهدوا جيدًا!"
   }
  },
  {
   "yazi": "ငါ့အလှည့် ရောက်ပြီ!",
   "tr": "Benim sıram geldi!",
   "an": "baslangic",
   "ses": "sfx/nara/fanatik-19.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Benim sıram geldi!",
    "en": "It's my turn now!",
    "es": "¡Ya es mi turno!",
    "zh": "轮到我了！",
    "hi": "मेरी बारी आ गई!",
    "ar": "جاء دوري!"
   }
  },
  {
   "yazi": "အားလုံး အဆင်သင့်ပဲလား?",
   "tr": "Herkes hazır mı?",
   "an": "baslangic",
   "ses": "sfx/nara/fanatik-20.m4a",
   "dil": "my",
   "anlam": {
    "tr": "Herkes hazır mı?",
    "en": "Is everyone ready?",
    "es": "¿Todos listos?",
    "zh": "大家准备好了吗？",
    "hi": "सब तैयार हैं?",
    "ar": "هل الجميع مستعد؟"
   }
  }
 ],
 "silsen": [
  {
   "yazi": "Tara na!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-1.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Haydi gidelim!",
    "en": "Let's go!",
    "es": "¡Vamos!",
    "zh": "走吧！",
    "hi": "चलो चलें!",
    "ar": "هيا بنا!"
   }
  },
  {
   "yazi": "Kaya natin 'to!",
   "tr": "Bunu başarabiliriz!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-2.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Bunu başarabiliriz!",
    "en": "We can do this!",
    "es": "¡Podemos con esto!",
    "zh": "我们做得到！",
    "hi": "हम ये कर सकते हैं!",
    "ar": "نستطيع فعل هذا!"
   }
  },
  {
   "yazi": "Sige na!",
   "tr": "Haydi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-3.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Haydi bakalım!",
    "en": "Go on!",
    "es": "¡Dale!",
    "zh": "冲吧！",
    "hi": "चलो, आगे!",
    "ar": "هيا، تابع!"
   }
  },
  {
   "yazi": "Liwanag ng araw!",
   "tr": "Güneşin ışığı!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-4.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Güneşin ışığı!",
    "en": "Sunlight!",
    "es": "¡Luz del sol!",
    "zh": "阳光！",
    "hi": "सूरज की रोशनी!",
    "ar": "نور الشمس!"
   }
  },
  {
   "yazi": "Ngiti lang!",
   "tr": "Sadece gülümse!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-5.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Sadece gülümse!",
    "en": "Just smile!",
    "es": "¡Solo sonríe!",
    "zh": "笑一笑就好！",
    "hi": "बस मुस्कुराओ!",
    "ar": "ابتسم فقط!"
   }
  },
  {
   "yazi": "Laban lang!",
   "tr": "Pes etme, devam!",
   "an": "elit",
   "ses": "sfx/nara/silsen-6.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Pes etme, devam!",
    "en": "Keep fighting!",
    "es": "¡Sigue luchando!",
    "zh": "坚持下去！",
    "hi": "हार मत मानो!",
    "ar": "لا تستسلم!"
   }
  },
  {
   "yazi": "Sabay-sabay tayo!",
   "tr": "Hep birlikte!",
   "an": "elit",
   "ses": "sfx/nara/silsen-7.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Hep birlikte!",
    "en": "All together now!",
    "es": "¡Todos a la vez!",
    "zh": "大家一起来！",
    "hi": "सब साथ मिलकर!",
    "ar": "كلنا معًا!"
   }
  },
  {
   "yazi": "Kaya ko 'to!",
   "tr": "Bunu yapabilirim!",
   "an": "elit",
   "ses": "sfx/nara/silsen-8.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Bunu yapabilirim!",
    "en": "I can do this!",
    "es": "¡Yo puedo!",
    "zh": "我能行！",
    "hi": "ये मुझसे हो जाएगा!",
    "ar": "أستطيع فعلها!"
   }
  },
  {
   "yazi": "'Yun lang ba?",
   "tr": "Hepsi bu kadar mı?",
   "an": "iddia",
   "ses": "sfx/nara/silsen-9.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Hepsi bu kadar mı?",
    "en": "Is that all?",
    "es": "¿Eso es todo?",
    "zh": "就这些吗？",
    "hi": "बस इतना ही?",
    "ar": "أهذا كل شيء؟"
   }
  },
  {
   "yazi": "Ang dali lang pala!",
   "tr": "Meğer ne kadar kolaymış!",
   "an": "iddia",
   "ses": "sfx/nara/silsen-10.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Meğer ne kadar kolaymış!",
    "en": "That was so easy!",
    "es": "¡Resultó tan fácil!",
    "zh": "原来这么简单！",
    "hi": "यह तो बहुत आसान निकला!",
    "ar": "تبيّن أنه سهل جدًا!"
   }
  },
  {
   "yazi": "Huli ka, multo!",
   "tr": "Yakalandın, hayalet!",
   "an": "iddia",
   "ses": "sfx/nara/silsen-11.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Yakalandın, hayalet!",
    "en": "Gotcha, ghost!",
    "es": "¡Te atrapé, fantasma!",
    "zh": "抓到你了，幽灵！",
    "hi": "पकड़ लिया, भूत!",
    "ar": "أمسكتك أيها الشبح!"
   }
  },
  {
   "yazi": "Sisiw lang 'yan!",
   "tr": "Çocuk oyuncağı!",
   "an": "iddia",
   "ses": "sfx/nara/silsen-12.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Çocuk oyuncağı!",
    "en": "That's child's play!",
    "es": "¡Es pan comido!",
    "zh": "小菜一碟！",
    "hi": "बच्चों का खेल!",
    "ar": "هذا لعب أطفال!"
   }
  },
  {
   "yazi": "Pahinga ka muna!",
   "tr": "Sen biraz dinlen bakalım!",
   "an": "iddia",
   "ses": "sfx/nara/silsen-13.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Sen biraz dinlen bakalım!",
    "en": "Take a little rest!",
    "es": "¡Descansa un poquito!",
    "zh": "你先歇会儿吧！",
    "hi": "थोड़ा आराम कर लो!",
    "ar": "استرح قليلًا!"
   }
  },
  {
   "yazi": "Sino pa ang susunod?",
   "tr": "Sırada başka kim var?",
   "an": "iddia",
   "ses": "sfx/nara/silsen-14.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Sırada başka kim var?",
    "en": "Who else is next?",
    "es": "¿Quién más sigue?",
    "zh": "下一个还有谁？",
    "hi": "अगला और कौन है?",
    "ar": "من التالي أيضًا؟"
   }
  },
  {
   "yazi": "Panalo na naman tayo!",
   "tr": "Yine biz kazandık!",
   "an": "zafer",
   "ses": "sfx/nara/silsen-15.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Yine biz kazandık!",
    "en": "We won again!",
    "es": "¡Ganamos otra vez!",
    "zh": "我们又赢了！",
    "hi": "हम फिर जीत गए!",
    "ar": "فزنا مرة أخرى!"
   }
  },
  {
   "yazi": "Ang ganda ng panalo!",
   "tr": "Ne güzel bir zafer!",
   "an": "zafer",
   "ses": "sfx/nara/silsen-16.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Ne güzel bir zafer!",
    "en": "What a beautiful win!",
    "es": "¡Qué bonita victoria!",
    "zh": "多么漂亮的胜利！",
    "hi": "कितनी सुंदर जीत!",
    "ar": "يا له من فوز جميل!"
   }
  },
  {
   "yazi": "Masaya na ulit dito!",
   "tr": "Burası yine neşelendi!",
   "an": "zafer",
   "ses": "sfx/nara/silsen-17.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Burası yine neşelendi!",
    "en": "It's happy here again!",
    "es": "¡Aquí vuelve a haber alegría!",
    "zh": "这里又快乐起来了！",
    "hi": "यहाँ फिर से खुशी लौट आई!",
    "ar": "عادت البهجة إلى هنا!"
   }
  },
  {
   "yazi": "Simulan na ang saya!",
   "tr": "Eğlence başlasın!",
   "an": "baslangic",
   "ses": "sfx/nara/silsen-18.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Eğlence başlasın!",
    "en": "Let the fun begin!",
    "es": "¡Que empiece la diversión!",
    "zh": "开心时刻开始！",
    "hi": "मस्ती शुरू हो!",
    "ar": "لتبدأ المتعة!"
   }
  },
  {
   "yazi": "Dala ko ang mga bulaklak!",
   "tr": "Çiçekleri getirdim!",
   "an": "baslangic",
   "ses": "sfx/nara/silsen-19.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Çiçekleri getirdim!",
    "en": "I brought the flowers!",
    "es": "¡Traje las flores!",
    "zh": "我带来了花朵！",
    "hi": "मेरे साथ फूल आए हैं!",
    "ar": "أحضرتُ الزهور!"
   }
  },
  {
   "yazi": "Handa na ba kayo?",
   "tr": "Hazır mısınız?",
   "an": "baslangic",
   "ses": "sfx/nara/silsen-20.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Hazır mısınız?",
    "en": "Are you ready?",
    "es": "¿Están listos?",
    "zh": "你们准备好了吗？",
    "hi": "क्या तुम तैयार हो?",
    "ar": "هل أنتم مستعدون؟"
   }
  },
  {
   "yazi": "Tabi, ako na!",
   "tr": "Çekilin, ben hallederim!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-21.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Çekilin, ben hallederim!",
    "en": "Move, I've got this!",
    "es": "¡Paso, yo me encargo!",
    "zh": "让开，我来！",
    "hi": "हटो, मैं संभालूँगी!",
    "ar": "تنحّوا، أنا لها!"
   }
  },
  {
   "yazi": "Aba, malakas 'to!",
   "tr": "Vay, bu güçlü!",
   "an": "elit",
   "ses": "sfx/nara/silsen-22.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Vay, bu güçlü!",
    "en": "Whoa, this one's strong!",
    "es": "¡Vaya, este es fuerte!",
    "zh": "哟，这个够强！",
    "hi": "अरे, ये तो ताकतवर है!",
    "ar": "أوه، هذا قوي!"
   }
  },
  {
   "yazi": "Nanginginig ka ba?",
   "tr": "Titriyor musun?",
   "an": "iddia",
   "ses": "sfx/nara/silsen-23.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Titriyor musun?",
    "en": "Are you shaking?",
    "es": "¿Estás temblando?",
    "zh": "你在发抖吗？",
    "hi": "काँप रहे हो क्या?",
    "ar": "هل ترتجف؟"
   }
  },
  {
   "yazi": "Kita pa rin kita!",
   "tr": "Seni hâlâ görüyorum!",
   "an": "iddia",
   "ses": "sfx/nara/silsen-24.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Seni hâlâ görüyorum!",
    "en": "Still see you!",
    "es": "¡Todavía te veo!",
    "zh": "我还看得见你！",
    "hi": "अब भी दिख रहे हो!",
    "ar": "ما زلت أراك!"
   }
  },
  {
   "yazi": "Sinong panalo? Ako!",
   "tr": "Kim kazandı? Ben!",
   "an": "zafer",
   "ses": "sfx/nara/silsen-25.m4a",
   "dil": "fil",
   "anlam": {
    "tr": "Kim kazandı? Ben!",
    "en": "Who won? Me!",
    "es": "¿Quién ganó? ¡Yo!",
    "zh": "谁赢了？我！",
    "hi": "कौन जीती? मैं!",
    "ar": "من فاز؟ أنا!"
   }
  }
 ],
 "sercin": [
  {
   "yazi": "行くよ！",
   "tr": "Gidiyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-1.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Gidiyorum!",
    "en": "Here I go!",
    "es": "¡Allá voy!",
    "zh": "我来了！",
    "hi": "अब चलते हैं!",
    "ar": "ها أنا ذا!"
   }
  },
  {
   "yazi": "よーし！",
   "tr": "Pekâlâ!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-2.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Pekâlâ!",
    "en": "Alright!",
    "es": "¡Muy bien!",
    "zh": "好嘞！",
    "hi": "ठीक है!",
    "ar": "حسنًا!"
   }
  },
  {
   "yazi": "風と一緒に！",
   "tr": "Rüzgârla birlikte!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-3.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Rüzgârla birlikte!",
    "en": "With the wind!",
    "es": "¡Con el viento!",
    "zh": "与风同行！",
    "hi": "हवा के साथ!",
    "ar": "مع الريح!"
   }
  },
  {
   "yazi": "せーの！",
   "tr": "Bir, iki, üç!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-4.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Bir, iki, üç!",
    "en": "One, two, three!",
    "es": "¡A la de tres!",
    "zh": "一、二、三！",
    "hi": "एक, दो, तीन!",
    "ar": "واحد، اثنان، ثلاثة!"
   }
  },
  {
   "yazi": "飛ぶよ！",
   "tr": "Uçuyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-5.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Uçuyorum!",
    "en": "I'm flying!",
    "es": "¡Estoy volando!",
    "zh": "我要飞啦！",
    "hi": "ये देखो, उड़ान!",
    "ar": "سأطير!"
   }
  },
  {
   "yazi": "全力で行くよ！",
   "tr": "Tüm gücümle gidiyorum!",
   "an": "elit",
   "ses": "sfx/nara/sercin-6.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Tüm gücümle gidiyorum!",
    "en": "Going all out!",
    "es": "¡Voy con todo!",
    "zh": "全力出击！",
    "hi": "पूरी ताकत से!",
    "ar": "بكل قوتي!"
   }
  },
  {
   "yazi": "負けないよ！",
   "tr": "Kaybetmeyeceğim!",
   "an": "elit",
   "ses": "sfx/nara/sercin-7.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Kaybetmeyeceğim!",
    "en": "I won't lose!",
    "es": "¡No voy a perder!",
    "zh": "我不会输的！",
    "hi": "हार मेरी नहीं होगी!",
    "ar": "لن أخسر!"
   }
  },
  {
   "yazi": "風の力！",
   "tr": "Rüzgârın gücü!",
   "an": "elit",
   "ses": "sfx/nara/sercin-8.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Rüzgârın gücü!",
    "en": "Power of the wind!",
    "es": "¡El poder del viento!",
    "zh": "风之力！",
    "hi": "हवा की ताकत!",
    "ar": "قوة الريح!"
   }
  },
  {
   "yazi": "えっ、もう終わり？",
   "tr": "Aa, şimdiden bitti mi?",
   "an": "iddia",
   "ses": "sfx/nara/sercin-9.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Aa, şimdiden bitti mi?",
    "en": "Huh, over already?",
    "es": "¿Eh, ya se acabó?",
    "zh": "诶，已经结束了？",
    "hi": "अरे, इतनी जल्दी खत्म?",
    "ar": "ماذا، انتهى بالفعل؟"
   }
  },
  {
   "yazi": "楽勝すぎるよ！",
   "tr": "Fazlasıyla kolay!",
   "an": "iddia",
   "ses": "sfx/nara/sercin-10.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Fazlasıyla kolay!",
    "en": "Way too easy!",
    "es": "¡Demasiado fácil!",
    "zh": "太轻松了！",
    "hi": "बहुत ही आसान!",
    "ar": "سهل للغاية!"
   }
  },
  {
   "yazi": "おそい、おそい！",
   "tr": "Çok yavaşsın, çok yavaş!",
   "an": "iddia",
   "ses": "sfx/nara/sercin-11.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Çok yavaşsın, çok yavaş!",
    "en": "Slow, so slow!",
    "es": "¡Lento, muy lento!",
    "zh": "慢死了，慢死了！",
    "hi": "धीमे, बहुत धीमे!",
    "ar": "بطيء، بطيء جدًا!"
   }
  },
  {
   "yazi": "風より速いんだから！",
   "tr": "Rüzgârdan bile hızlıyım!",
   "an": "iddia",
   "ses": "sfx/nara/sercin-12.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Rüzgârdan bile hızlıyım!",
    "en": "I'm faster than the wind!",
    "es": "¡Soy más veloz que el viento!",
    "zh": "我比风还快！",
    "hi": "मैं हवा से भी तेज़ हूँ!",
    "ar": "أنا أسرع من الريح!"
   }
  },
  {
   "yazi": "はい、次のおばけ！",
   "tr": "Haydi, sıradaki hayalet!",
   "an": "iddia",
   "ses": "sfx/nara/sercin-13.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Haydi, sıradaki hayalet!",
    "en": "Okay, next ghost!",
    "es": "¡Venga, siguiente fantasma!",
    "zh": "好，下一个幽灵！",
    "hi": "चलो, अगला भूत!",
    "ar": "هيا، الشبح التالي!"
   }
  },
  {
   "yazi": "つかまえられないよ！",
   "tr": "Beni yakalayamazsın!",
   "an": "iddia",
   "ses": "sfx/nara/sercin-14.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Beni yakalayamazsın!",
    "en": "You can't catch me!",
    "es": "¡No puedes atraparme!",
    "zh": "你抓不到我！",
    "hi": "तुम मुझे पकड़ नहीं सकते!",
    "ar": "لا يمكنك الإمساك بي!"
   }
  },
  {
   "yazi": "やった、完全勝利！",
   "tr": "Yaşasın, kusursuz zafer!",
   "an": "zafer",
   "ses": "sfx/nara/sercin-15.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Yaşasın, kusursuz zafer!",
    "en": "Yay, total victory!",
    "es": "¡Bien, victoria total!",
    "zh": "耶，完胜！",
    "hi": "वाह, पूरी जीत!",
    "ar": "مرحى، نصر كامل!"
   }
  },
  {
   "yazi": "すっきりしたね！",
   "tr": "Oh be, tertemiz oldu!",
   "an": "zafer",
   "ses": "sfx/nara/sercin-16.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Oh be, tertemiz oldu!",
    "en": "Ahh, all clear!",
    "es": "¡Ah, qué limpio quedó!",
    "zh": "好清爽啊！",
    "hi": "आह, सब साफ़!",
    "ar": "آه، صار كل شيء نظيفًا!"
   }
  },
  {
   "yazi": "空まで飛べそう！",
   "tr": "Gökyüzüne uçacak gibiyim!",
   "an": "zafer",
   "ses": "sfx/nara/sercin-17.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Gökyüzüne uçacak gibiyim!",
    "en": "I could fly up to the sky!",
    "es": "¡Siento que podría volar hasta el cielo!",
    "zh": "感觉能飞上天！",
    "hi": "लगता है आसमान तक उड़ जाऊँ!",
    "ar": "أشعر أنني أستطيع الطيران إلى السماء!"
   }
  },
  {
   "yazi": "さあ、競争しよう！",
   "tr": "Haydi, yarışalım!",
   "an": "baslangic",
   "ses": "sfx/nara/sercin-18.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Haydi, yarışalım!",
    "en": "Come on, let's race!",
    "es": "¡Vamos, echemos una carrera!",
    "zh": "来吧，比一比！",
    "hi": "चलो, रेस लगाएँ!",
    "ar": "هيا، لنتسابق!"
   }
  },
  {
   "yazi": "今日もいい風だね！",
   "tr": "Bugün de harika bir rüzgâr var!",
   "an": "baslangic",
   "ses": "sfx/nara/sercin-19.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Bugün de harika bir rüzgâr var!",
    "en": "Nice wind again today!",
    "es": "¡Hoy también sopla un viento genial!",
    "zh": "今天的风也很棒！",
    "hi": "आज भी क्या बढ़िया हवा है!",
    "ar": "الريح رائعة اليوم أيضًا!"
   }
  },
  {
   "yazi": "準備はばっちりだよ！",
   "tr": "Hazırlıklar tamamdır!",
   "an": "baslangic",
   "ses": "sfx/nara/sercin-20.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Hazırlıklar tamamdır!",
    "en": "All set and ready!",
    "es": "¡Todo listo!",
    "zh": "准备得妥妥的！",
    "hi": "पूरी तैयारी है!",
    "ar": "كل شيء جاهز تمامًا!"
   }
  },
  {
   "yazi": "突撃っ！",
   "tr": "Hücum!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-21.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Hücum!",
    "en": "Charge!",
    "es": "¡Al ataque!",
    "zh": "冲啊！",
    "hi": "धावा बोलो!",
    "ar": "هجوم!"
   }
  },
  {
   "yazi": "大物が来た！",
   "tr": "İri olan geldi!",
   "an": "elit",
   "ses": "sfx/nara/sercin-22.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "İri olan geldi!",
    "en": "Big one's here!",
    "es": "¡Llegó el grandote!",
    "zh": "来了个大家伙！",
    "hi": "बड़ा वाला आ गया!",
    "ar": "جاء العملاق!"
   }
  },
  {
   "yazi": "どこ見てるの？",
   "tr": "Nereye bakıyorsun?",
   "an": "iddia",
   "ses": "sfx/nara/sercin-23.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Nereye bakıyorsun?",
    "en": "Where are you looking?",
    "es": "¿Adónde miras?",
    "zh": "往哪儿看呢？",
    "hi": "किधर देख रहे हो?",
    "ar": "أين تنظر؟"
   }
  },
  {
   "yazi": "すきありっ！",
   "tr": "Açık verdin!",
   "an": "iddia",
   "ses": "sfx/nara/sercin-24.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Açık verdin!",
    "en": "Caught you off guard!",
    "es": "¡Bajaste la guardia!",
    "zh": "有破绽！",
    "hi": "मौका मिल गया!",
    "ar": "وجدت ثغرة!"
   }
  },
  {
   "yazi": "みんなつかまえた！",
   "tr": "Hepsini yakaladım!",
   "an": "zafer",
   "ses": "sfx/nara/sercin-25.m4a",
   "dil": "ja",
   "anlam": {
    "tr": "Hepsini yakaladım!",
    "en": "Caught them all!",
    "es": "¡Los atrapé a todos!",
    "zh": "全抓到了！",
    "hi": "सबको पकड़ लिया!",
    "ar": "أمسكت بهم جميعًا!"
   }
  }
 ]
};
if (typeof window !== "undefined") window.NARA_VERI = NARA_VERI;
