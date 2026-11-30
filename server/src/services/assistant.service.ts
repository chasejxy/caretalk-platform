import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const userGuide = readFileSync(
  resolve(process.cwd(), "../docs/user-guide.md"),
  "utf-8"
);

export const assistantQuestions = {
  getting_started: "How do I get started with CareTalk?",
  push_to_talk: "How do I use Push-to-Talk?",
  availability: "What do the availability statuses mean?",
  microphone: "Why is my microphone not working?",
  audio: "Why can't I hear my colleague?",
  echo: "How can I reduce echo and improve audio quality?",
  connection: "What should I do if my connection is lost?",
  security: "How does CareTalk protect my privacy?"
} as const;

export const assistantLanguages = {
  en: "English",
  da: "Danish (Dansk)"
} as const;

export type AssistantTopic = keyof typeof assistantQuestions;
export type AssistantLanguage = keyof typeof assistantLanguages;

export interface AssistantResponse {
  answer: string;
  source: "llm" | "user-guide";
}

class AssistantService {
  async ask(
    topic: AssistantTopic,
    language: AssistantLanguage
  ): Promise<AssistantResponse> {
    const apiKey = process.env.GROQ_API_KEY;
    const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

    console.log("[AI Assistant]", {
      topic,
      language,
      responseLanguage: assistantLanguages[language]
    });

    if (!apiKey) {
      return this.fallback();
    }

    const languageInstruction =
      language === "da"
        ? "Besvar hele spørgsmålet på dansk. Skriv alle forklaringer, overskrifter og instruktioner på dansk."
        : "Answer the entire question in English.";

    const systemPrompt = `
You are the CareTalk product assistant.

Your responsibilities:
- Explain CareTalk features.
- Help users get started.
- Provide product troubleshooting instructions.

Language requirements:
- The required response language is ${assistantLanguages[language]}.
- ${languageInstruction}
- Translate relevant information from the User Guide.
- Do not default to English when Danish is requested.
- Keep product names and UI button labels unchanged.

Rules:
- Use only the provided CareTalk User Guide.
- Do not invent features or capabilities.
- Do not provide medical advice.
- Do not request personal or patient information.
- Do not claim to control communication sessions.
- If the guide does not contain the answer, say so.
- Keep answers concise, practical and easy to understand.
- Use Markdown formatting for readability.
- Prefer short paragraphs, numbered steps and bullet points.

CareTalk User Guide:
${userGuide}
`;

    const userPrompt =
      language === "da"
        ? `Besvar følgende spørgsmål udelukkende på dansk:

${assistantQuestions[topic]}

Hele svaret skal være på dansk, bortset fra produktnavne og knapnavne.`
        : `Answer the following question in English:

${assistantQuestions[topic]}`;

    try {
      const response = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model,
            messages: [
              {
                role: "system",
                content: systemPrompt
              },
              {
                role: "user",
                content: userPrompt
              }
            ],
            temperature: 0.3,
            max_completion_tokens: 1024
          }),
          signal: AbortSignal.timeout(15000)
        }
      );

      if (!response.ok) {
        console.warn(
          "Assistant API failed:",
          response.status
        );

        return this.fallback();
      }

      const data = await response.json() as {
        choices?: {
          message?: {
            content?: string;
          };
        }[];
      };

      const answer =
        data.choices?.[0]?.message?.content?.trim();

      if (!answer) {
        return this.fallback();
      }

      return {
        answer,
        source: "llm"
      };

    } catch (error) {
      console.warn(
        "Assistant request failed:",
        error instanceof Error
          ? error.name
          : "Unknown error"
      );

      return this.fallback();
    }
  }

  private fallback(): AssistantResponse {
    return {
      answer: userGuide,
      source: "user-guide"
    };
  }
}

export const assistantService = new AssistantService();
