// NARA1: avcı coşku naraları (kullanıcı: "Her karakter hikayede arasına katıldığı ülke dilinde coşku cümleleri kullansın").
// Metin: Gemini (12 Ara 2026), kültürel denetim: Claude API; ses: ElevenLabs eleven_v3, avcıya özgü tasarlanmış ses.
// an: "yaklasma" (hayalet yakına girince) | "elit" (elit hayalet ya da boss belirince). Bu dosya üretilir; elle düzenleme.
const NARA_VERI = {
 "kinkin": [
  {
   "yazi": "Haydi bakalım!",
   "tr": "Haydi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-1.m4a"
  },
  {
   "yazi": "Beni yakalayamazsın!",
   "tr": "Beni yakalayamazsın!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-2.m4a"
  },
  {
   "yazi": "Şimşek gibi geldim!",
   "tr": "Şimşek gibi geldim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-3.m4a"
  },
  {
   "yazi": "Sıra bende!",
   "tr": "Sıra bende!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-4.m4a"
  },
  {
   "yazi": "Işık hızında!",
   "tr": "Işık hızında!",
   "an": "yaklasma",
   "ses": "sfx/nara/kinkin-5.m4a"
  },
  {
   "yazi": "Hodri meydan!",
   "tr": "Hodri meydan!",
   "an": "elit",
   "ses": "sfx/nara/kinkin-6.m4a"
  },
  {
   "yazi": "Büyük şimşek zamanı!",
   "tr": "Büyük şimşek zamanı!",
   "an": "elit",
   "ses": "sfx/nara/kinkin-7.m4a"
  },
  {
   "yazi": "Şimşek fırtınası!",
   "tr": "Şimşek fırtınası!",
   "an": "elit",
   "ses": "sfx/nara/kinkin-8.m4a"
  }
 ],
 "veryi": [
  {
   "yazi": "Do dzieła!",
   "tr": "İş başına!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-1.m4a"
  },
  {
   "yazi": "No to jazda!",
   "tr": "Hadi başlayalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-2.m4a"
  },
  {
   "yazi": "Czas na młot!",
   "tr": "Çekiç zamanı!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-3.m4a"
  },
  {
   "yazi": "Mocne uderzenie!",
   "tr": "Güçlü vuruş!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-4.m4a"
  },
  {
   "yazi": "Uwaga, idę!",
   "tr": "Dikkat, geliyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/veryi-5.m4a"
  },
  {
   "yazi": "Teraz prawdziwa siła!",
   "tr": "Şimdi gerçek güç!",
   "an": "elit",
   "ses": "sfx/nara/veryi-6.m4a"
  },
  {
   "yazi": "Wielki młot!",
   "tr": "Dev çekiç!",
   "an": "elit",
   "ses": "sfx/nara/veryi-7.m4a"
  },
  {
   "yazi": "Siła młota!",
   "tr": "Çekicin gücü!",
   "an": "elit",
   "ses": "sfx/nara/veryi-8.m4a"
  }
 ],
 "kornet": [
  {
   "yazi": "Forza!",
   "tr": "Haydi!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-1.m4a"
  },
  {
   "yazi": "Andiamo!",
   "tr": "Gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-2.m4a"
  },
  {
   "yazi": "Luce di cristallo!",
   "tr": "Kristal ışığı!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-3.m4a"
  },
  {
   "yazi": "Ecco la magia!",
   "tr": "İşte sihir!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-4.m4a"
  },
  {
   "yazi": "Ci penso io!",
   "tr": "Bunu ben hallederim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kornet-5.m4a"
  },
  {
   "yazi": "Magia della notte!",
   "tr": "Gecenin sihri!",
   "an": "elit",
   "ses": "sfx/nara/kornet-6.m4a"
  },
  {
   "yazi": "Brilla, cristallo!",
   "tr": "Parla, kristal!",
   "an": "elit",
   "ses": "sfx/nara/kornet-7.m4a"
  },
  {
   "yazi": "Avanti tutta!",
   "tr": "Tam gaz ileri!",
   "an": "elit",
   "ses": "sfx/nara/kornet-8.m4a"
  }
 ],
 "mark": [
  {
   "yazi": "On est ensemble!",
   "tr": "Birlikteyiz!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-1.m4a"
  },
  {
   "yazi": "Allons-y!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-2.m4a"
  },
  {
   "yazi": "C'est parti!",
   "tr": "Başlıyoruz!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-3.m4a"
  },
  {
   "yazi": "En avant!",
   "tr": "İleri!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-4.m4a"
  },
  {
   "yazi": "J'ai la piste!",
   "tr": "İzi buldum!",
   "an": "yaklasma",
   "ses": "sfx/nara/mark-5.m4a"
  },
  {
   "yazi": "On gère ça!",
   "tr": "Bunu hallederiz!",
   "an": "elit",
   "ses": "sfx/nara/mark-6.m4a"
  },
  {
   "yazi": "Le grand trésor!",
   "tr": "Büyük hazine!",
   "an": "elit",
   "ses": "sfx/nara/mark-7.m4a"
  },
  {
   "yazi": "C'est chaud, allons-y!",
   "tr": "Ortam kızıştı, haydi!",
   "an": "elit",
   "ses": "sfx/nara/mark-8.m4a"
  }
 ],
 "kent": [
  {
   "yazi": "Bora lá!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-1.m4a"
  },
  {
   "yazi": "Vamos nessa!",
   "tr": "Hadi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-2.m4a"
  },
  {
   "yazi": "Tudo sob controlo!",
   "tr": "Her şey kontrol altında!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-3.m4a"
  },
  {
   "yazi": "Na calma!",
   "tr": "Sakin ol!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-4.m4a"
  },
  {
   "yazi": "Sombra rápida!",
   "tr": "Hızlı gölge!",
   "an": "yaklasma",
   "ses": "sfx/nara/kent-5.m4a"
  },
  {
   "yazi": "Agora é sério!",
   "tr": "Şimdi ciddileşiyoruz!",
   "an": "elit",
   "ses": "sfx/nara/kent-6.m4a"
  },
  {
   "yazi": "Força das sombras!",
   "tr": "Gölgelerin gücü!",
   "an": "elit",
   "ses": "sfx/nara/kent-7.m4a"
  },
  {
   "yazi": "Sem medo!",
   "tr": "Korkusuzca!",
   "an": "elit",
   "ses": "sfx/nara/kent-8.m4a"
  }
 ],
 "ponko": [
  {
   "yazi": "Twende!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-1.m4a"
  },
  {
   "yazi": "Haya sasa!",
   "tr": "Haydi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-2.m4a"
  },
  {
   "yazi": "Haraka sana!",
   "tr": "Çok hızlı!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-3.m4a"
  },
  {
   "yazi": "Mimi niko tayari!",
   "tr": "Ben hazırım!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-4.m4a"
  },
  {
   "yazi": "Niko hapa!",
   "tr": "Buradayım!",
   "an": "yaklasma",
   "ses": "sfx/nara/ponko-5.m4a"
  },
  {
   "yazi": "Kazi imeanza!",
   "tr": "İş başladı!",
   "an": "elit",
   "ses": "sfx/nara/ponko-6.m4a"
  },
  {
   "yazi": "Nguvu zote!",
   "tr": "Tüm güçle!",
   "an": "elit",
   "ses": "sfx/nara/ponko-7.m4a"
  },
  {
   "yazi": "Tunaweza!",
   "tr": "Başarabiliriz!",
   "an": "elit",
   "ses": "sfx/nara/ponko-8.m4a"
  }
 ],
 "gul": [
  {
   "yazi": "يلا بينا!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-1.m4a"
  },
  {
   "yazi": "تمام التمام!",
   "tr": "Harika, tamamdır!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-2.m4a"
  },
  {
   "yazi": "جاهزة!",
   "tr": "Hazırım!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-3.m4a"
  },
  {
   "yazi": "في الهدف!",
   "tr": "Tam hedefte!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-4.m4a"
  },
  {
   "yazi": "يلا بسرعة!",
   "tr": "Hadi çabuk!",
   "an": "yaklasma",
   "ses": "sfx/nara/gul-5.m4a"
  },
  {
   "yazi": "نقدر عليها!",
   "tr": "Bunun üstesinden geliriz!",
   "an": "elit",
   "ses": "sfx/nara/gul-6.m4a"
  },
  {
   "yazi": "رمية واحدة!",
   "tr": "Tek atış!",
   "an": "elit",
   "ses": "sfx/nara/gul-7.m4a"
  },
  {
   "yazi": "ما في خوف!",
   "tr": "Korku yok!",
   "an": "elit",
   "ses": "sfx/nara/gul-8.m4a"
  }
 ],
 "rani": [
  {
   "yazi": "يلا يا حلوين!",
   "tr": "Haydi tatlılar!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-1.m4a"
  },
  {
   "yazi": "ما تخافوا!",
   "tr": "Korkmayın!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-2.m4a"
  },
  {
   "yazi": "أنا معكم!",
   "tr": "Ben yanınızdayım!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-3.m4a"
  },
  {
   "yazi": "شوي شوي!",
   "tr": "Yavaş yavaş, sakin!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-4.m4a"
  },
  {
   "yazi": "النور معنا!",
   "tr": "Işık bizimle!",
   "an": "yaklasma",
   "ses": "sfx/nara/rani-5.m4a"
  },
  {
   "yazi": "مع بعض أقوى!",
   "tr": "Birlikte daha güçlüyüz!",
   "an": "elit",
   "ses": "sfx/nara/rani-6.m4a"
  },
  {
   "yazi": "قدها وقدود!",
   "tr": "Bunun üstesinden geliriz!",
   "an": "elit",
   "ses": "sfx/nara/rani-7.m4a"
  },
  {
   "yazi": "ما في مستحيل!",
   "tr": "İmkânsız diye bir şey yok!",
   "an": "elit",
   "ses": "sfx/nara/rani-8.m4a"
  }
 ],
 "beti": [
  {
   "yazi": "بیا بریم!",
   "tr": "Hadi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-1.m4a"
  },
  {
   "yazi": "زود شو!",
   "tr": "Çabuk ol!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-2.m4a"
  },
  {
   "yazi": "آفرین!",
   "tr": "Aferin!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-3.m4a"
  },
  {
   "yazi": "شیرینی تیار!",
   "tr": "Şekerler hazır!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-4.m4a"
  },
  {
   "yazi": "نوش جان!",
   "tr": "Afiyet olsun!",
   "an": "yaklasma",
   "ses": "sfx/nara/beti-5.m4a"
  },
  {
   "yazi": "بسیار عالی!",
   "tr": "Çok harika!",
   "an": "elit",
   "ses": "sfx/nara/beti-6.m4a"
  },
  {
   "yazi": "ما می‌توانیم!",
   "tr": "Biz yapabiliriz!",
   "an": "elit",
   "ses": "sfx/nara/beti-7.m4a"
  },
  {
   "yazi": "طوفان شیرینی!",
   "tr": "Şeker fırtınası!",
   "an": "elit",
   "ses": "sfx/nara/beti-8.m4a"
  }
 ],
 "fanatik": [
  {
   "yazi": "သွားကြစို့!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-1.m4a"
  },
  {
   "yazi": "အဆင်သင့်ပဲ!",
   "tr": "Hazırım!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-2.m4a"
  },
  {
   "yazi": "လာခဲ့!",
   "tr": "Gel bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-3.m4a"
  },
  {
   "yazi": "မြန်မြန်လေး!",
   "tr": "Hızlıca!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-4.m4a"
  },
  {
   "yazi": "ကြည့်ထား!",
   "tr": "İyi izle!",
   "an": "yaklasma",
   "ses": "sfx/nara/fanatik-5.m4a"
  },
  {
   "yazi": "အစွမ်းကုန်!",
   "tr": "Tüm gücümle!",
   "an": "elit",
   "ses": "sfx/nara/fanatik-6.m4a"
  },
  {
   "yazi": "လွယ်လွယ်လေး!",
   "tr": "Çocuk oyuncağı!",
   "an": "elit",
   "ses": "sfx/nara/fanatik-7.m4a"
  },
  {
   "yazi": "အားလုံးအတူတူ!",
   "tr": "Hep birlikte!",
   "an": "elit",
   "ses": "sfx/nara/fanatik-8.m4a"
  }
 ],
 "silsen": [
  {
   "yazi": "Tara na!",
   "tr": "Haydi gidelim!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-1.m4a"
  },
  {
   "yazi": "Kaya natin 'to!",
   "tr": "Bunu başarabiliriz!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-2.m4a"
  },
  {
   "yazi": "Sige na!",
   "tr": "Haydi bakalım!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-3.m4a"
  },
  {
   "yazi": "Liwanag ng araw!",
   "tr": "Güneşin ışığı!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-4.m4a"
  },
  {
   "yazi": "Ngiti lang!",
   "tr": "Sadece gülümse!",
   "an": "yaklasma",
   "ses": "sfx/nara/silsen-5.m4a"
  },
  {
   "yazi": "Laban lang!",
   "tr": "Pes etme, devam!",
   "an": "elit",
   "ses": "sfx/nara/silsen-6.m4a"
  },
  {
   "yazi": "Sabay-sabay tayo!",
   "tr": "Hep birlikte!",
   "an": "elit",
   "ses": "sfx/nara/silsen-7.m4a"
  },
  {
   "yazi": "Kaya ko 'to!",
   "tr": "Bunu yapabilirim!",
   "an": "elit",
   "ses": "sfx/nara/silsen-8.m4a"
  }
 ],
 "sercin": [
  {
   "yazi": "行くよ！",
   "tr": "Gidiyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-1.m4a"
  },
  {
   "yazi": "よーし！",
   "tr": "Pekâlâ!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-2.m4a"
  },
  {
   "yazi": "風と一緒に！",
   "tr": "Rüzgârla birlikte!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-3.m4a"
  },
  {
   "yazi": "せーの！",
   "tr": "Bir, iki, üç!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-4.m4a"
  },
  {
   "yazi": "飛ぶよ！",
   "tr": "Uçuyorum!",
   "an": "yaklasma",
   "ses": "sfx/nara/sercin-5.m4a"
  },
  {
   "yazi": "全力で行くよ！",
   "tr": "Tüm gücümle gidiyorum!",
   "an": "elit",
   "ses": "sfx/nara/sercin-6.m4a"
  },
  {
   "yazi": "負けないよ！",
   "tr": "Kaybetmeyeceğim!",
   "an": "elit",
   "ses": "sfx/nara/sercin-7.m4a"
  },
  {
   "yazi": "風の力！",
   "tr": "Rüzgârın gücü!",
   "an": "elit",
   "ses": "sfx/nara/sercin-8.m4a"
  }
 ]
};
if (typeof window !== "undefined") window.NARA_VERI = NARA_VERI;
