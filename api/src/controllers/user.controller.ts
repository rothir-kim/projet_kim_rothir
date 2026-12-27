import { Request, Response } from "express";
import { User } from "../models/user.model";
import { erreursUtilisateur, refuserSiErreurs } from "../models/erreurs-saisie";

export const getAll = async (_req: Request, res: Response) => {
  const utilisateurs = await User.findAll({ order: [["nom", "ASC"], ["prenom", "ASC"]] });
  res.json(utilisateurs);
};

export const create = async (req: Request, res: Response) => {
  const { login, motDePasse, nom, prenom, adresse, email, telephone, dateNaissance } = req.body ?? {};

  if (refuserSiErreurs(res, erreursUtilisateur({ login, motDePasse, nom, prenom, adresse, email, telephone, dateNaissance }))) {
    return;
  }

  const utilisateur = await User.create({
    login,
    motDePasse,
    nom,
    prenom,
    adresse,
    email,
    telephone,
    dateNaissance,
  });
  // On relit l'utilisateur pour le renvoyer sans le mot de passe
  res.status(201).json(await User.findByPk(utilisateur.id));
};

export const remove = async (req: Request, res: Response) => {
  const nombreSupprimes = await User.destroy({ where: { id: Number(req.params.id) } });
  if (nombreSupprimes === 0) {
    res.status(404).json({ message: "Utilisateur introuvable" });
    return;
  }
  res.status(204).end();
};
