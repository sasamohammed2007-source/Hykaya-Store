export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message, product } = req.body || {};
    if (!message) {
      return res.status(400).json({ error: "Missing message" });
    }

    const prompt = [
      "أنت مساعد مبيعات لمتجر hykaya store في مصر. أجب بالعربية بوضوح واختصار.",
      product ? `بيانات المنتج الحالي: ${JSON.stringify(product)}` : "",
      `سؤال العميل: ${message}`
    ].filter(Boolean).join("\n");

    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }]
        })
      }
    );

    if (!r.ok) {
      const errText = await r.text();
      return res.status(r.status).json({ error: "Gemini API error", details: errText });
    }

    const data = await r.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.map(p => p.text).join("") ||
      "تعذر الحصول على رد الآن.";

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: "Server error", details: err.message });
  }
}
