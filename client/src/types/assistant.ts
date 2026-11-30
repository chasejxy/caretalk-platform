export type AssistantTopic =
  | "getting_started"
  | "push_to_talk"
  | "availability"
  | "microphone"
  | "audio"
  | "echo"
  | "connection"
  | "security";

export type AssistantLanguage = "en" | "da";

export interface AssistantRequest {
  topic: AssistantTopic;
  language: AssistantLanguage;
}

export interface AssistantResponse {
  answer: string;
  source: "llm" | "user-guide";
}
