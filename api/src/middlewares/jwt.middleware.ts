import { NextFunction, Request, Response } from "express";
import { TokenExpiredError } from "jsonwebtoken";
import { verifierJetonAcces } from "../services/jetons";

const refuser = (res: Response, message: string) => {
  res.set("WWW-Authenticate", "Bearer");
  res.status(401).json({ message });
};

// Laisse passer seulement les requêtes avec « Authorization: Bearer <jeton d'accès valide> »
export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const entete = req.headers.authorization;
  if (!entete) {
    refuser(res, "Authentification requise");
    return;
  }
  if (!entete.startsWith("Bearer ")) {
    refuser(res, "Schéma d'authentification invalide : utiliser Bearer");
    return;
  }

  try {
    const { sub } = verifierJetonAcces(entete.slice("Bearer ".length).trim());
    // Les contrôleurs peuvent lire l'utilisateur connecté dans res.locals
    res.locals.utilisateurId = Number(sub);
    next();
  } catch (erreur) {
    refuser(res, erreur instanceof TokenExpiredError ? "Jeton expiré" : "Jeton invalide");
  }
};
