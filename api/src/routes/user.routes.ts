import { Router } from "express";
import { create, getAll, remove } from "../controllers/user.controller";
import { authenticateJWT } from "../middlewares/jwt.middleware";
import { verifierId } from "../middlewares/verifier-id";

const router = Router();

router.get("/", authenticateJWT, getAll);
// Public : une personne sans compte doit pouvoir s'inscrire
router.post("/", create);
router.delete("/:id", authenticateJWT, verifierId, remove);

export default router;
