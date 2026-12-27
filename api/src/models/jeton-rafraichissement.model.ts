import { DataTypes, Model } from "sequelize";
import { sequelize } from "./index";

interface JetonRafraichissementAttributs {
  jti: string;
  utilisateurId: number;
  expireLe: Date;
}

// Un jeton de rafraîchissement actif : tant que sa ligne existe, il peut servir
export class JetonRafraichissement extends Model<JetonRafraichissementAttributs> implements JetonRafraichissementAttributs {
  declare jti: string;
  declare utilisateurId: number;
  declare expireLe: Date;
}

JetonRafraichissement.init(
  {
    jti: { type: DataTypes.UUID, primaryKey: true },
    utilisateurId: { type: DataTypes.INTEGER, allowNull: false },
    expireLe: { type: DataTypes.DATE, allowNull: false },
  },
  { sequelize, tableName: "jeton_rafraichissement", timestamps: false }
);
