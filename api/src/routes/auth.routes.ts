import { Router } from "express";
import { login, logout, rafraichir } from "../controllers/auth.controller";

const router = Router();

// Routes publiques : c'est ici qu'on obtient, renouvelle et révoque les jetons
router.post("/login", login);
router.post("/refresh", rafraichir);
router.post("/logout", logout);

export default router;
