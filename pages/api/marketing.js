export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { userPrompt, system } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY not set in environment variables" });

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: { maxOutputTokens: 800, temperature: 0.9 },
        }),
      }
    );

    const data = await response.json();

    if (data.error) {
      console.error("Gemini error:", data.error);
      const code = data.error.code;
      if (code === 429) return res.status(429).json({ error: "rate_limit", message: "Too many requests — please wait a few seconds and try again." });
      if (code === 401 || code === 403) return res.status(401).json({ error: "auth", message: "API key invalid." });
      return res.status(500).json({ error: data.error.message });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return res.json({ text });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}
