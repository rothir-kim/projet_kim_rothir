import { randomUUID } from "node:crypto";
import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";
import { DUREE_ACCES, DUREE_RAFRAICHISSEMENT, JWT_REFRESH_SECRET, JWT_SECRET } from "../config";

// On impose l'algorithme à la signature et à la vérification (jamais celui lu dans le jeton)
const ALGORITHME = "HS256";

export interface JetonRafraichissement {
  jeton: string;
  jti: string;
  expireLe: Date;
}

// Une fois vérifié, le payload est toujours un objet avec un « sub » (l'id de l'utilisateur)
const lirePayload = (valeur: string | JwtPayload): JwtPayload & { sub: string } => {
  if (typeof valeur === "string" || typeof valeur.sub !== "string") {
    throw new jwt.JsonWebTokenError("Contenu du jeton invalide");
  }
  return { ...valeur, sub: valeur.sub };
};

// Jeton d'accès : court, envoyé dans Authorization: Bearer <jeton> à chaque requête
export const creerJetonAcces = (utilisateurId: number): string =>
  jwt.sign({}, JWT_SECRET, {
    algorithm: ALGORITHME,
    subject: String(utilisateurId),
    expiresIn: DUREE_ACCES as SignOptions["expiresIn"],
  });

export const verifierJetonAcces = (jeton: string) =>
  lirePayload(jwt.verify(jeton, JWT_SECRET, { algorithms: [ALGORITHME] }));

// Jeton de rafraîchissement : long, avec un identifiant unique (jti) gardé en base pour pouvoir le révoquer
export const creerJetonRafraichissement = (utilisateurId: number): JetonRafraichissement => {
  const jti = randomUUID();
  const jeton = jwt.sign({}, JWT_REFRESH_SECRET, {
    algorithm: ALGORITHME,
    subject: String(utilisateurId),
    jwtid: jti,
    expiresIn: DUREE_RAFRAICHISSEMENT as SignOptions["expiresIn"],
  });
  const { exp } = jwt.decode(jeton) as JwtPayload;
  return { jeton, jti, expireLe: new Date((exp as number) * 1000) };
};

export const verifierJetonRafraichissement = (jeton: string) => {
  const payload = lirePayload(jwt.verify(jeton, JWT_REFRESH_SECRET, { algorithms: [ALGORITHME] }));
  if (typeof payload.jti !== "string") {
    throw new jwt.JsonWebTokenError("Identifiant du jeton manquant");
  }
  return { ...payload, jti: payload.jti };
};
