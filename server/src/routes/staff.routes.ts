
import { Router } from "express";
import { presenceService } from "../services/presence.service.js";

const router = Router();

router.get("/", (_req, res) => {
  res.json(presenceService.getAllStaff());
});

export default router;
