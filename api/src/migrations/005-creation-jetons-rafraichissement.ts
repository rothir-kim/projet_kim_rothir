import { DataTypes, QueryInterface } from "sequelize";
import type { MigrationFn } from "umzug";

// Un jeton de rafraîchissement n'est valable que s'il est dans cette table : le supprimer le révoque.
// Si le compte est supprimé, ses jetons le sont aussi (CASCADE).
export const up: MigrationFn<QueryInterface> = async ({ context: requetes }) => {
  const tables = (await requetes.showAllTables()).map(String);
  if (tables.includes("jeton_rafraichissement")) {
    return;
  }
  await requetes.createTable("jeton_rafraichissement", {
    jti: { type: DataTypes.UUID, primaryKey: true },
    utilisateurId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "utilisateur", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
    },
    expireLe: { type: DataTypes.DATE, allowNull: false },
  });
};

export const down: MigrationFn<QueryInterface> = async ({ context: requetes }) => {
  await requetes.dropTable("jeton_rafraichissement");
};
