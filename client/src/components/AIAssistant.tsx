import { useState } from "react";
import { askAssistant } from "../services/api";
import ReactMarkdown from "react-markdown";

import { assistantTranslations } from "../i18n/assistant";

import type {
  AssistantTopic,
  AssistantLanguage,
  AssistantResponse
} from "../types/assistant";

interface AIAssistantProps {
  token: string;
}

const questionTopics: AssistantTopic[] = [
  "getting_started",
  "push_to_talk",
  "availability",
  "microphone",
  "audio",
  "echo",
  "connection",
  "security"
];

export function AIAssistant({ token }: AIAssistantProps) {
  const [open, setOpen] = useState(false);

  const [language, setLanguage] =
    useState<AssistantLanguage>("en");

  const [selectedQuestion, setSelectedQuestion] =
    useState<AssistantTopic | null>(null);

  const [response, setResponse] =
    useState<AssistantResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const t = assistantTranslations[language];

  async function handleQuestion(
    topic: AssistantTopic
  ) {
    if (loading) return;

    setSelectedQuestion(topic);
    setLoading(true);
    setResponse(null);
    setError("");

    try {
      const result = await askAssistant(token, {
        topic,
        language
      });

      setResponse(result);

    } catch (err) {
      const message =
        err instanceof Error ? err.message : "";

      if (message === "Please sign in again.") {
        setError(t.unauthorized);
      } else if (
        message === "Too many requests. Please try again later."
      ) {
        setError(t.rateLimit);
      } else if (
        message === "The assistant is temporarily unavailable."
      ) {
        setError(t.unavailable);
      } else {
        setError(t.error);
      }

    } finally {
      setLoading(false);
    }
  }

  function handleLanguageChange(
    value: AssistantLanguage
  ) {
    setLanguage(value);
    setResponse(null);
    setSelectedQuestion(null);
    setError("");
  }

  return (
    <div className="ai-assistant" lang={language}>
      {open && (
        <section
          className="ai-panel"
          aria-label={t.title}
        >
          <header className="ai-header">
            <div className="ai-header-info">
              <span className="ai-symbol">AI</span>

              <div>
                <h3>{t.title}</h3>
                <p>{t.subtitle}</p>
              </div>
            </div>

            <button
              type="button"
              className="ai-close"
              aria-label={t.closeAssistant}
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </header>

          <div className="ai-language">
            <label htmlFor="assistant-language">
              {t.languageLabel}
            </label>

            <select
              id="assistant-language"
              value={language}
              disabled={loading}
              onChange={(event) => {
                handleLanguageChange(
                  event.target.value as AssistantLanguage
                );
              }}
            >
              <option value="en">English</option>
              <option value="da">Dansk</option>
            </select>
          </div>

          <div className="ai-content">
            <div className="ai-welcome">
              {t.welcome}
            </div>

            <div className="ai-questions">
              {questionTopics.map((topic) => (
                <button
                  type="button"
                  key={topic}
                  className="ai-question"
                  disabled={loading}
                  onClick={() => handleQuestion(topic)}
                >
                  {t.questions[topic]}
                  <span aria-hidden="true">›</span>
                </button>
              ))}
            </div>

            <div aria-live="polite">
              {selectedQuestion && (
                <div className="ai-user-message">
                  {t.questions[selectedQuestion]}
                </div>
              )}

              {loading && (
                <div className="ai-answer">
                  <span
                    className="ai-spinner"
                    aria-hidden="true"
                  />
                  {t.loading}
                </div>
              )}

              {error && (
                <div
                  className="ai-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              {response && (
                <div className="ai-answer">
                  <div className="ai-source">
                    {response.source === "llm"
                      ? t.generatedAnswer
                      : t.staticGuide}
                  </div>

                  {response.source === "user-guide" && (
                    <p className="ai-fallback-note">
                      {t.fallbackNote}
                    </p>
                  )}

                  <div
                    className="ai-answer-text"
                    lang={
                      response.source === "user-guide"
                        ? "en"
                        : language
                    }
                  >
                    <ReactMarkdown skipHtml>
                      {response.answer}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
          </div>

          <footer className="ai-footer">
            {t.privacy}
          </footer>
        </section>
      )}

      <button
        type="button"
        className="ai-launcher"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span aria-hidden="true">✦</span>

        {open
          ? t.closeAssistant
          : t.openAssistant}
      </button>
    </div>
  );
}
