import { createServerFn } from "@tanstack/react-start";

export type CorrectionResult = {
  corrected: string;
  alternatives: string[];
  explanation: string;
  hinglish: string;
  tip: string;
  errors: { wrong: string; right: string }[];
};

export const correctSentence = createServerFn({ method: "POST" })
  .inputValidator((input: { sentence: string }) => {
    const s = (input?.sentence ?? "").toString().trim();
    if (!s) throw new Error("Please enter a sentence.");
    return { sentence: s };
  })
  .handler(async ({ data }): Promise<CorrectionResult> => {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("AI service is not configured.");
    }

    const prompt = `
Correct this sentence and return ONLY JSON:

Sentence: "${data.sentence}"

Format:
{
  "corrected": "...",
  "alternatives": ["...", "..."],
  "explanation": "...",
  "hinglish": "...",
  "tip": "...",
  "errors": [{"wrong": "...", "right": "..."}]
}
`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        }),
      }
    );

    if (!res.ok) {
      const t = await res.text().catch(() => "");
      console.error("Gemini error:", res.status, t);
      throw new Error("AI service error.");
    }

    const json = await res.json();

    const text =
      json?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error("No response from AI.");
    }

    let parsed: CorrectionResult;

    try {
      parsed = JSON.parse(text);
    } catch (e) {
      console.error("Raw Gemini:", text);

      return {
        corrected: text,
        alternatives: [],
        explanation: "Basic correction generated.",
        hinglish: "AI ne simple response diya hai.",
        tip: "Practice regularly.",
        errors: [],
      };
    }

    return parsed;
  });