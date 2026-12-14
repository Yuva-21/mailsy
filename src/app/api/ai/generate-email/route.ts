const GEMINI_API_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";

type GenerateEmailRequest = {
  prompt?: string;
  language?: "auto" | "english" | "hindi";
  tone?: "warm" | "professional" | "concise";
  availableTags?: string[];
  currentSubject?: string;
  currentBody?: string;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
  };
};

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return Response.json(
      {
        error:
          "Gemini API key is not configured. Add GEMINI_API_KEY to .env.local.",
      },
      { status: 503 },
    );
  }

  let input: GenerateEmailRequest;
  try {
    input = (await request.json()) as GenerateEmailRequest;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const prompt = input.prompt?.trim();
  if (!prompt) {
    return Response.json(
      { error: "Enter a prompt in English or Hindi first." },
      { status: 400 },
    );
  }

  const language = input.language ?? "auto";
  const tone = input.tone ?? "warm";
  const tags =
    Array.isArray(input.availableTags) && input.availableTags.length > 0
      ? input.availableTags
      : ["firstName", "name", "company", "role", "researchArea"];

  const languageInstruction =
    language === "hindi"
      ? "Write both the subject and email body in natural Hindi (Romanized/Hinglish unless the user explicitly asks for Devanagari)."
      : language === "english"
        ? "Write both the subject and email body in natural English."
        : "Detect the user's prompt language (English or Hindi/Hinglish) and write the email in that same language and script.";

  const toneInstruction =
    tone === "professional"
      ? "Use a polite, clear, professional tone."
      : tone === "concise"
        ? "Keep it short, direct, and easy to skim in 3-4 short lines."
        : "Use a warm, personal, one-to-one tone.";

  const systemInstruction = [
    "You are an expert email copywriter for Mailsy, an outreach email studio.",
    "The user may write instructions in English, Hindi, or Hinglish.",
    languageInstruction,
    toneInstruction,
    `You may use these merge tags verbatim where natural: ${tags.map((t) => `{{${t}}}`).join(", ")}.`,
    "Return plain text only (no markdown, no HTML, no bold/asterisks).",
    'Respond strictly with a JSON object containing two string keys: "subject" and "body".',
  ].join(" ");

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  try {
    const response = await fetch(
      `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: [
                    `User prompt: ${prompt}`,
                    input.currentSubject
                      ? `Current subject (for context, replace or improve): ${input.currentSubject}`
                      : "",
                    input.currentBody
                      ? `Current body (for context, replace or improve): ${input.currentBody}`
                      : "",
                  ]
                    .filter(Boolean)
                    .join("\n\n"),
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
          },
        }),
        signal: AbortSignal.timeout(25_000),
        cache: "no-store",
      },
    );

    const data = (await response.json()) as GeminiResponse;

    if (!response.ok) {
      return Response.json(
        {
          error:
            data.error?.message ||
            "Gemini could not generate the email. Check your GEMINI_API_KEY.",
        },
        { status: response.status >= 400 && response.status < 500 ? response.status : 502 },
      );
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const parsed = JSON.parse(cleaned) as {
      subject?: string;
      body?: string;
    };

    if (!parsed.subject?.trim() || !parsed.body?.trim()) {
      throw new Error("Empty email returned by Gemini.");
    }

    return Response.json(
      {
        subject: parsed.subject.trim(),
        body: parsed.body.trim(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "Gemini took too long to respond. Try again."
        : "Could not generate an email right now. Try again.";
    return Response.json({ error: message }, { status: 502 });
  }
}
