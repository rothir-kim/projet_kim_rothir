import express, { Application, Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { ORIGINES, PORT } from "./config";
import { gestionErreurs } from "./middlewares/gestion-erreurs";
import { authenticateJWT } from "./middlewares/jwt.middleware";
import { migrations } from "./migrations";
import { sequelize } from "./models";
import authRoutes from "./routes/auth.routes";
import pollutionRoutes from "./routes/pollution.routes";
import userRoutes from "./routes/user.routes";

const app: Application = express();

// credentials : le navigateur peut envoyer le cookie du jeton de rafraîchissement
// exposedHeaders : le navigateur laisse le front lire le header Authorization de la réponse
app.use(cors({ origin: ORIGINES, credentials: true, exposedHeaders: ["Authorization"] }));
app.use(express.json());
app.use(cookieParser());

app.get("/health", (_req: Request, res: Response) => {
  res.json({ statut: "ok" });
});

// Public : se connecter, rafraîchir la session, se déconnecter
app.use("/api/auth", authRoutes);
// Privé : il faut un jeton d'accès valide pour toutes les routes des pollutions
app.use("/api/pollutions", authenticateJWT, pollutionRoutes);
// Les utilisateurs protègent eux-mêmes leurs routes (la création de compte reste publique)
app.use("/api/users", userRoutes);

// Toujours en dernier : reçoit les erreurs de toutes les routes au-dessus
app.use(gestionErreurs);

const demarrer = async () => {
  await sequelize.authenticate();
  console.log("Connectée à la base de données");
  // Crée ou met à jour les tables, et ajoute les pollutions de départ si la base est vide
  await migrations.up();
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`API disponible sur le port ${PORT}`);
  });
};

demarrer().catch((erreur: Error) => {
  console.error("Démarrage impossible :", erreur.message);
  process.exit(1);
});
