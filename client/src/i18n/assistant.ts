import type {
  AssistantLanguage,
  AssistantTopic
} from "../types/assistant";

interface AssistantTranslation {
  title: string;
  subtitle: string;
  languageLabel: string;
  welcome: string;
  loading: string;
  generatedAnswer: string;
  staticGuide: string;
  fallbackNote: string;
  privacy: string;
  openAssistant: string;
  closeAssistant: string;
  error: string;
  unauthorized: string;
  rateLimit: string;
  unavailable: string;
  questions: Record<AssistantTopic, string>;
}

export const assistantTranslations: Record<
  AssistantLanguage,
  AssistantTranslation
> = {
  en: {
    title: "CareTalk AI Assistant",
    subtitle: "Product guidance & support",
    languageLabel: "Language",
    welcome: "Hi! How can I help you use CareTalk today?",
    loading: "Preparing your answer...",
    generatedAnswer: "AI-generated answer",
    staticGuide: "Static User Guide · English",
    fallbackNote:
      "AI is currently unavailable. Here is the product guide instead.",
    privacy:
      "Product support only. No patient data or voice recordings are sent to AI.",
    openAssistant: "AI Assistant",
    closeAssistant: "Close Assistant",
    error: "Something went wrong. Please try again.",
    unauthorized: "Please sign in again.",
    rateLimit: "Too many requests. Please try again later.",
    unavailable: "The assistant is temporarily unavailable.",

    questions: {
      getting_started: "Getting started",
      push_to_talk: "How do I use Push-to-Talk?",
      availability: "What do the availability statuses mean?",
      microphone: "Microphone troubleshooting",
      audio: "Audio troubleshooting",
      echo: "Echo and audio quality",
      connection: "Connection problems",
      security: "Privacy and security"
    }
  },

  da: {
    title: "CareTalk AI-assistent",
    subtitle: "Produktvejledning og support",
    languageLabel: "Sprog",
    welcome: "Hej! Hvordan kan jeg hjælpe dig med CareTalk i dag?",
    loading: "Forbereder dit svar...",
    generatedAnswer: "AI-genereret svar",
    staticGuide: "Statisk brugervejledning · Engelsk",
    fallbackNote:
      "AI er midlertidigt utilgængelig. Her er brugervejledningen på engelsk i stedet.",
    privacy:
      "Kun produktsupport. Ingen patientdata eller lydoptagelser sendes til AI.",
    openAssistant: "AI-assistent",
    closeAssistant: "Luk assistent",
    error: "Der opstod en fejl. Prøv igen.",
    unauthorized: "Log venligst ind igen.",
    rateLimit: "For mange forespørgsler. Prøv igen senere.",
    unavailable: "Assistenten er midlertidigt utilgængelig.",

    questions: {
      getting_started: "Kom godt i gang",
      push_to_talk: "Hvordan bruger jeg Push-to-Talk?",
      availability: "Hvad betyder tilgængelighedsstatusserne?",
      microphone: "Fejlfinding af mikrofon",
      audio: "Fejlfinding af lyd",
      echo: "Ekko og lydkvalitet",
      connection: "Forbindelsesproblemer",
      security: "Privatliv og sikkerhed"
    }
  }
};
