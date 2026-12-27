/* ============================================================
   images.js — ملف الصور المستقل
   ------------------------------------------------------------
   حط هنا صورك كـ Base64 أو روابط، واستدعيها بالاسم في app.js
   بدل ما ترفعها من الجهاز كل مرة (اللي كان بيسبب مشكلة
   امتلاء localStorage).
   ============================================================ */

const IMAGE_ASSETS = {
  /* ---------- صور المنتجات ---------- */
  // مثال: صور شاحن
  "charger_1": "https://placehold.co/900x520/efecec/16161a?text=Charger+1",
  "charger_2": "https://placehold.co/900x520/e5e0e1/16161a?text=Charger+2",

  // مثال: صور كابل
  "cable_1": "https://placehold.co/900x520/efecec/16161a?text=Cable",

  // مثال: صور صب
  "speaker_1": "https://placehold.co/900x520/efecec/16161a?text=Speaker",
  "speaker_2": "https://placehold.co/900x520/e5e0e1/16161a?text=Speaker+2",

  // مثال: صور بلايستيشن
  "ps_1": "https://placehold.co/900x520/efecec/16161a?text=PS",

  // مثال: صور شنطة
  "bag_1": "https://placehold.co/900x520/efecec/16161a?text=Bag",

  // مثال: باور بانك
  "powerbank_1": "https://placehold.co/900x520/efecec/16161a?text=PowerBank",

  // مثال: سماعة
  "headset_1": "https://placehold.co/900x520/efecec/16161a?text=Headset",

  /* ---------- صور البانرات (Hero) ---------- */
  "hero_audio": "https://placehold.co/900x400/2a1619/f8fafc?text=HM+Official+Audio",
  "hero_gear": "https://placehold.co/900x400/18181c/f3e8e9?text=HM+Pro+Gear",
  "hero_power": "https://placehold.co/900x400/331c20/f8fafc?text=HM+Power+Series",

  /* ---------- صور المصنفات ---------- */
  "cat_chargers": "https://placehold.co/900x420/2a1619/f8fafc?text=Chargers",
  "cat_speakers": "https://placehold.co/900x420/2a1619/f8fafc?text=Speakers",
  "cat_ps": "https://placehold.co/900x420/2a1619/f8fafc?text=PlayStation"
};

/* ------------------------------------------------------------
   طريقة الاستخدام:
   1) حط الصورة كـ Base64 في القيمة:
      "my_product": "data:image/jpeg;base64,/9j/4AAQ..."
   2) أو رابط مباشر:
      "my_product": "https://example.com/image.jpg"
   3) في app.js استخدم:
      images: [IMAGE_ASSETS.charger_1, IMAGE_ASSETS.charger_2]
   ------------------------------------------------------------ */

window.IMAGE_ASSETS = IMAGE_ASSETS;
