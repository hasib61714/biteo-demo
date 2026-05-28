export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { messages, system } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) return res.status(500).json({ error: "GEMINI_API_KEY not set in environment variables" });

  try {
    // Convert history to Gemini format (user/model alternating)
    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { maxOutputTokens: 1000, temperature: 0.75 },
        }),
      }
    );

    const data = await response.json();

    if (data.error) {
      console.error("Gemini error:", data.error);
      const code = data.error.code;
      if (code === 429) return res.status(429).json({ error: "rate_limit", message: "Too many requests — please wait a few seconds and try again." });
      if (code === 401 || code === 403) return res.status(401).json({ error: "auth", message: "API key invalid. Check GEMINI_API_KEY in Vercel settings." });
      return res.status(500).json({ error: data.error.message });
    }

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, could not process that. Try again.";
    return res.json({ text });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
}
