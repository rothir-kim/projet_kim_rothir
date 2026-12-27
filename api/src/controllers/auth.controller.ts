import { CookieOptions, Request, Response } from "express";
import { compare, hashSync } from "bcryptjs";
import { EN_PRODUCTION } from "../config";
import { JetonRafraichissement } from "../models/jeton-rafraichissement.model";
import { User } from "../models/user.model";
import {
  creerJetonAcces,
  creerJetonRafraichissement,
  verifierJetonRafraichissement,
} from "../services/jetons";

const NOM_COOKIE = "jetonRafraichissement";

// Comparé quand l'email n'existe pas, pour que la réponse prenne le même temps dans les deux cas
const HASH_FACTICE = hashSync("mot-de-passe-factice", 10);

// Le jeton de rafraîchissement n'est jamais lisible par le JavaScript de la page (HttpOnly)
// et n'est envoyé qu'aux routes /api/auth. Sur Render, le front et l'API sont sur deux domaines :
// il faut alors SameSite=None, qui exige Secure.
const optionsCookie = (): CookieOptions => ({
  httpOnly: true,
  secure: EN_PRODUCTION,
  sameSite: EN_PRODUCTION ? "none" : "lax",
  path: "/api/auth",
});

// Crée les deux jetons, garde le jeton de rafraîchissement en base et le dépose dans le cookie
const ouvrirSession = async (res: Response, utilisateurId: number): Promise<string> => {
  const rafraichissement = creerJetonRafraichissement(utilisateurId);
  await JetonRafraichissement.create({
    jti: rafraichissement.jti,
    utilisateurId,
    expireLe: rafraichissement.expireLe,
  });
  res.cookie(NOM_COOKIE, rafraichissement.jeton, {
    ...optionsCookie(),
    maxAge: rafraichissement.expireLe.getTime() - Date.now(),
  });

  const jetonAcces = creerJetonAcces(utilisateurId);
  res.set("Authorization", `Bearer ${jetonAcces}`);
  return jetonAcces;
};

const refuserSession = (res: Response, message: string) => {
  res.clearCookie(NOM_COOKIE, optionsCookie());
  res.status(401).json({ message });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    res.status(400).json({ message: "Email et mot de passe obligatoires" });
    return;
  }

  const utilisateur = await User.unscoped().findOne({ where: { email } });
  const motDePasseValide = await compare(password, utilisateur?.motDePasse ?? HASH_FACTICE);
  if (!utilisateur || !motDePasseValide) {
    res.status(401).json({ message: "Email ou mot de passe incorrect" });
    return;
  }

  const accessToken = await ouvrirSession(res, utilisateur.id);
  // On relit l'utilisateur pour le renvoyer sans le mot de passe
  res.json({ accessToken, user: await User.findByPk(utilisateur.id) });
};

// Échange un jeton de rafraîchissement valide contre de nouveaux jetons (l'ancien est révoqué)
export const rafraichir = async (req: Request, res: Response) => {
  const jeton: unknown = req.cookies?.[NOM_COOKIE];
  if (typeof jeton !== "string") {
    refuserSession(res, "Session absente");
    return;
  }

  let utilisateurId: number;
  let jti: string;
  try {
    const payload = verifierJetonRafraichissement(jeton);
    utilisateurId = Number(payload.sub);
    jti = payload.jti;
  } catch {
    refuserSession(res, "Session expirée ou invalide");
    return;
  }

  // Un jeton déjà utilisé ou révoqué n'est plus en base : on refuse
  const revoques = await JetonRafraichissement.destroy({ where: { jti, utilisateurId } });
  const utilisateur = await User.findByPk(utilisateurId);
  if (revoques === 0 || !utilisateur) {
    refuserSession(res, "Session révoquée");
    return;
  }

  const accessToken = await ouvrirSession(res, utilisateur.id);
  res.json({ accessToken, user: utilisateur });
};

// Révoque le jeton de rafraîchissement : même volé, il ne servira plus
export const logout = async (req: Request, res: Response) => {
  const jeton: unknown = req.cookies?.[NOM_COOKIE];
  if (typeof jeton === "string") {
    try {
      const { jti } = verifierJetonRafraichissement(jeton);
      await JetonRafraichissement.destroy({ where: { jti } });
    } catch {
      // Jeton déjà expiré ou invalide : rien à révoquer
    }
  }
  res.clearCookie(NOM_COOKIE, optionsCookie());
  res.status(204).end();
};
