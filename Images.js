/* ============================================================
   images.js — ملف الصور المستقل
   ------------------------------------------------------------
   حط هنا كل صورك (روابط أو Base64) واستدعيها في app.js
   بالشكل ده: IMG("اسم_الصورة", "رابط_احتياطي")
   ============================================================ */

const IMAGE_ASSETS = {
  /* ---------- البانرات (Hero) ---------- */
  "hero_my_banner": "https://res.cloudinary.com/qictcqzs/image/upload/f_auto,q_auto/r07qxo_-_R_Download",
  "hero_audio": "https://placehold.co/900x400/2a1619/f8fafc?text=HM+Official+Audio",
  "hero_gear": "https://placehold.co/900x400/18181c/f3e8e9?text=HM+Pro+Gear",
  "hero_power": "https://placehold.co/900x400/331c20/f8fafc?text=HM+Power+Series",

  /* ---------- صور المنتجات ---------- */
  "charger_1": "https://placehold.co/900x520/efecec/16161a?text=Charger+1",
  "charger_2": "https://placehold.co/900x520/e5e0e1/16161a?text=Charger+2",
  "cable_1": "https://placehold.co/900x520/efecec/16161a?text=Cable",
  "speaker_1": "https://placehold.co/900x520/efecec/16161a?text=Speaker",
  "speaker_2": "https://placehold.co/900x520/efecec/16161a?text=Portable",
  "ps_1": "https://placehold.co/900x520/efecec/16161a?text=PS",
  "bag_1": "https://placehold.co/900x520/efecec/16161a?text=Bag",
  "powerbank_1": "https://placehold.co/900x520/efecec/16161a?text=PowerBank",
  "headset_1": "https://placehold.co/900x520/efecec/16161a?text=Headset",

  /* ---------- صور المصنفات ---------- */
  "cat_شواحن وكابلات": "https://placehold.co/900x420/2a1619/f8fafc?text=Chargers",
  "cat_صبات كهرباء": "https://placehold.co/900x420/2a1619/f8fafc?text=Speakers",
  "cat_بلايستيشن": "https://placehold.co/900x420/2a1619/f8fafc?text=PlayStation"
};

window.IMAGE_ASSETS = IMAGE_ASSETS;
