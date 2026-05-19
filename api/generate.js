export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { system, user } = req.body || {};
  if (!system || !user) {
    return res.status(400).json({ error: "Missing system or user" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY not configured" });
  }

  const geminiRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0.7 },
      }),
    }
  );

  const data = await geminiRes.json();
  if (!geminiRes.ok) {
    return res.status(geminiRes.status).json({ error: data.error?.message || "Gemini API error" });
  }

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return res.status(200).json({ text });
}
