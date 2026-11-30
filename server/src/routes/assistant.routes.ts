import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  assistantService,
  assistantQuestions,
  assistantLanguages
} from "../services/assistant.service.js";

import type {
  AssistantTopic,
  AssistantLanguage
} from "../services/assistant.service.js";

const router = Router();

const assistantLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (_req, res) => {
    return res.locals.staff.id;
  },
  message: {
    message: "Too many assistant requests. Please try again later."
  }
});

router.post("/", assistantLimiter, async (req, res) => {
  const { topic, language } = req.body ?? {};

  if (
    typeof topic !== "string" ||
    !Object.hasOwn(assistantQuestions, topic)
  ) {
    res.status(400).json({
      message: "Invalid assistant topic."
    });
    return;
  }

  if (
    typeof language !== "string" ||
    !Object.hasOwn(assistantLanguages, language)
  ) {
    res.status(400).json({
      message: "Unsupported language."
    });
    return;
  }

  try {
    const result = await assistantService.ask(
      topic as AssistantTopic,
      language as AssistantLanguage
    );

    res.setHeader("Cache-Control", "no-store");
    res.json(result);

  } catch (error) {
    console.error("Assistant service failed");

    res.status(500).json({
      message: "The assistant is temporarily unavailable."
    });
  }
});

export default router;
