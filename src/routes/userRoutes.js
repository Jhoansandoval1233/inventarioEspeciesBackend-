import { Router } from "express";
import UserController from "../controllers/userController.js";
import { verifyToken, verificarRol } from "../middleware/authMiddleware.js";

const router = Router();

// Rutas públicas
router.post("/login", UserController.login);
router.post("/register", UserController.create);
router.post("/reset-password", UserController.resetPassword);

// Rutas protegidas con token
router.get("/", verifyToken, verificarRol(["Administrador"]), UserController.getAll); // solo admin
router.get("/:id", verifyToken, UserController.getById);
router.put("/:id", verifyToken, UserController.update);
router.delete("/:id", verifyToken, UserController.remove);

// Perfil del usuario autenticado
router.get("/perfil", verifyToken, (req, res) => {
  res.json(req.user);
});

export default router;
