const lireDatabaseUrl = (): string => {
  const valeur = process.env.DATABASE_URL;
  if (!valeur) {
    throw new Error("DATABASE_URL manquante : ajoute-la dans api/.env (voir le README)");
  }
  return valeur;
};

// Un secret trop court se devine facilement : on exige 32 caractères au minimum
const lireSecret = (nom: string): string => {
  const valeur = process.env[nom];
  if (!valeur || valeur.length < 32) {
    throw new Error(`${nom} manquante ou trop courte (32 caractères minimum) : ajoute-la dans api/.env (voir le README)`);
  }
  return valeur;
};

export const PORT = Number(process.env.PORT) || 3000;
export const DATABASE_URL = lireDatabaseUrl();
export const EN_PRODUCTION = process.env.NODE_ENV === "production";

// Deux secrets différents : un jeton d'accès ne peut pas servir de jeton de rafraîchissement
export const JWT_SECRET = lireSecret("JWT_SECRET");
export const JWT_REFRESH_SECRET = lireSecret("JWT_REFRESH_SECRET");
// Durées de vie : courte pour l'accès, longue pour le rafraîchissement (ex : 5s, 15m, 7d)
export const DUREE_ACCES = process.env.JWT_DUREE_ACCES ?? "15m";
export const DUREE_RAFRAICHISSEMENT = process.env.JWT_DUREE_RAFRAICHISSEMENT ?? "7d";
export const ORIGINES = (process.env.ORIGINES_AUTORISEES ?? "http://localhost:4200")
  .split(",")
  .map((origine) => origine.trim());
