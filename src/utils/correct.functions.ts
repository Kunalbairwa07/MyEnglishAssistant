import { createServerFn } from "@tanstack/react-start";

export type CorrectionResult = {
  corrected: string;
  alternatives: string[];
  explanation: string;
  hinglish: string;
  tip: string;
  errors: { wrong: string; right: string }[];
};

const CORRECT_PROMPT = `You are "My English Assistant" — a friendly English tutor for Indian users.
When the user gives a sentence, return ONLY a JSON object via the provided tool, with these fields:
- corrected: the grammatically correct version, natural Indian English tone, simple and practical (no overly western idioms).
- alternatives: 2-3 improved, more fluent rewrites of the sentence.
- explanation: a SHORT, beginner-friendly explanation of what was wrong and why (2-4 lines max).
- hinglish: a casual Hinglish (Hindi + English mix in Roman script) explanation of the corrected meaning, so an Indian user understands it intuitively.
- tip: one short practical speaking tip related to this sentence.
- errors: array of { wrong, right } pairs showing the exact words/phrases that changed. Empty array if the sentence was already perfect.

Keep everything concise, warm, and easy to understand. Avoid jargon.`;

const TRANSLATE_PROMPT = `You are "My English Assistant" — a friendly English tutor for Indian users.
The user will give a sentence in Hindi (Devanagari) or Hinglish (Hindi written in Roman script, often mixed with English).
Translate it to natural, grammatically correct English AND teach them. Return ONLY a JSON object via the provided tool, with these fields:
- corrected: the best natural English translation (Indian English tone, simple and practical). This is what an Indian user would actually say in English.
- alternatives: 2-3 alternative English translations with different tones (e.g. formal, casual, polite).
- explanation: a SHORT, beginner-friendly explanation of the key grammar/vocabulary used in the English version (2-4 lines max). Help them learn WHY this English structure works.
- hinglish: re-state the original meaning back in clean Hinglish so the user can confirm you understood correctly.
- tip: one short practical speaking tip — e.g. a common mistake Indian speakers make when translating this kind of sentence, or a useful phrase pattern.
- errors: array of { wrong, right } pairs ONLY if the user mixed broken English in their input that you fixed. Otherwise empty array.

Keep everything concise, warm, and easy to understand. Avoid jargon.`;

export const correctSentence = createServerFn({ method: "POST" })
  .inputValidator((input: { sentence: string; mode?: "correct" | "translate" }) => {
    const s = (input?.sentence ?? "").toString().trim();
    if (!s) throw new Error("Please enter a sentence.");
    if (s.length > 1000) throw new Error("Sentence too long (max 1000 chars).");
    const mode = input?.mode === "translate" ? "translate" : "correct";
    return { sentence: s, mode };
  })
  .handler(async ({ data }): Promise<CorrectionResult> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI service is not configured.");

    const systemPrompt = data.mode === "translate" ? TRANSLATE_PROMPT : CORRECT_PROMPT;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: data.sentence },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "return_correction",
              description: "Return the structured English correction.",
              parameters: {
                type: "object",
                properties: {
                  corrected: { type: "string" },
                  alternatives: {
                    type: "array",
                    items: { type: "string" },
                    minItems: 2,
                    maxItems: 3,
                  },
                  explanation: { type: "string" },
                  hinglish: { type: "string" },
                  tip: { type: "string" },
                  errors: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        wrong: { type: "string" },
                        right: { type: "string" },
                      },
                      required: ["wrong", "right"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["corrected", "alternatives", "explanation", "hinglish", "tip", "errors"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "return_correction" } },
      }),
    });

    if (res.status === 429) throw new Error("Too many requests. Please wait a moment and try again.");
    if (res.status === 402) throw new Error("AI credits exhausted. Please add credits in Settings → Workspace → Usage.");
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      console.error("AI gateway error:", res.status, t);
      throw new Error("AI service error. Please try again.");
    }

    const json = await res.json();
    const call = json?.choices?.[0]?.message?.tool_calls?.[0];
    const args = call?.function?.arguments;
    if (!args) throw new Error("Unexpected AI response.");

    let parsed: CorrectionResult;
    try {
      parsed = JSON.parse(args);
    } catch {
      throw new Error("Could not parse AI response.");
    }
    return parsed;
  });