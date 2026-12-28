import { describe, expect, it } from 'vitest';
import { routes } from './app.routes';
import { connexionMatchGuard } from './core/guards/connexion.guard';

const route = (chemin: string) => routes.find((r) => r.path === chemin);

describe('routes de l’application', () => {
  it.each(['pollutions', 'favoris', 'utilisateurs'])('/%s demande d’être connecté', (chemin) => {
    expect(route(chemin)?.canMatch).toContain(connexionMatchGuard);
  });

  it('connexion et inscription restent ouvertes aux visiteurs', () => {
    const racine = routes.find((r) => r.path === '' && r.loadChildren);

    expect(racine?.canMatch).toBeUndefined();
  });
});
