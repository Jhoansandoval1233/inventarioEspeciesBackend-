import express from "express";
import { getHomeStats } from "../controllers/homeController.js";

const router = express.Router();

// ✅ Ruta: http://localhost:4000/api/home?periodo=semanal|mensual|anual
router.get("/", getHomeStats);

export default router;