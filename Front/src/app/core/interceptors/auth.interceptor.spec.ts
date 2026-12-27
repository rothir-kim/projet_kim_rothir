import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideStore, Store } from '@ngxs/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { User } from '../modeles/user.modele';
import { Login } from '../states/auth/auth.actions';
import { AuthState } from '../states/auth/auth.state';
import { authInterceptor } from './auth.interceptor';

const utilisateur = { id: 1, nom: 'Dupont', prenom: 'Jean' } as User;
const api = environment.apiUrl;
const refus = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
  let http: HttpClient;
  let controleur: HttpTestingController;
  let store: Store;
  let routeur: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideStore([AuthState]),
      ],
    });
    http = TestBed.inject(HttpClient);
    controleur = TestBed.inject(HttpTestingController);
    store = TestBed.inject(Store);
    routeur = TestBed.inject(Router);
  });

  const connecter = (jeton = 'jeton-acces') =>
    store.dispatch(new Login({ user: utilisateur, accessToken: jeton }));

  it('ajoute Authorization: Bearer sur les requêtes vers l’API', () => {
    connecter();
    http.get(`${api}/pollutions`).subscribe();

    expect(controleur.expectOne(`${api}/pollutions`).request.headers.get('Authorization')).toBe(
      'Bearer jeton-acces',
    );
  });

  it('n’ajoute rien quand personne n’est connecté', () => {
    http.get(`${api}/pollutions`).subscribe({ error: () => undefined });

    expect(controleur.expectOne(`${api}/pollutions`).request.headers.has('Authorization')).toBe(
      false,
    );
  });

  it('n’envoie jamais le jeton à un autre site', () => {
    connecter();
    http.get('https://data.geopf.fr/geocodage/search').subscribe();

    expect(
      controleur
        .expectOne('https://data.geopf.fr/geocodage/search')
        .request.headers.has('Authorization'),
    ).toBe(false);
  });

  it('n’ajoute pas le jeton sur les routes publiques (connexion et inscription)', () => {
    connecter();
    http.post(`${api}/auth/login`, {}).subscribe();
    http.post(`${api}/users`, {}).subscribe();

    expect(controleur.expectOne(`${api}/auth/login`).request.headers.has('Authorization')).toBe(
      false,
    );
    expect(controleur.expectOne(`${api}/users`).request.headers.has('Authorization')).toBe(false);
  });

  it('ajoute le jeton sur GET /users, qui est privé', () => {
    connecter();
    http.get(`${api}/users`).subscribe();

    expect(controleur.expectOne(`${api}/users`).request.headers.get('Authorization')).toBe(
      'Bearer jeton-acces',
    );
  });

  it('sur une erreur 401, renouvelle la session puis rejoue la requête avec le nouveau jeton', () => {
    connecter('expire');
    let reponse: unknown;
    http.get(`${api}/pollutions`).subscribe((donnees) => (reponse = donnees));

    controleur.expectOne(`${api}/pollutions`).flush({ message: 'Jeton expiré' }, refus);
    controleur.expectOne(`${api}/auth/refresh`).flush({ accessToken: 'frais', user: utilisateur });

    const rejeu = controleur.expectOne(`${api}/pollutions`);
    expect(rejeu.request.headers.get('Authorization')).toBe('Bearer frais');
    rejeu.flush(['ok']);

    expect(reponse).toEqual(['ok']);
    expect(store.selectSnapshot(AuthState.accessToken)).toBe('frais');
  });

  it('plusieurs 401 en même temps ne provoquent qu’un seul renouvellement', () => {
    connecter('expire');
    http.get(`${api}/pollutions`).subscribe();
    http.get(`${api}/users`).subscribe();

    controleur.expectOne(`${api}/pollutions`).flush({}, refus);
    controleur.expectOne(`${api}/users`).flush({}, refus);
    controleur.expectOne(`${api}/auth/refresh`).flush({ accessToken: 'frais', user: utilisateur });

    expect(controleur.expectOne(`${api}/pollutions`).request.headers.get('Authorization')).toBe(
      'Bearer frais',
    );
    expect(controleur.expectOne(`${api}/users`).request.headers.get('Authorization')).toBe(
      'Bearer frais',
    );
  });

  it('si le renouvellement échoue, déconnecte et renvoie vers /connexion', () => {
    connecter('expire');
    const navigation = vi.spyOn(routeur, 'navigate').mockResolvedValue(true);
    let erreurRecue = false;
    http.get(`${api}/pollutions`).subscribe({ error: () => (erreurRecue = true) });

    controleur.expectOne(`${api}/pollutions`).flush({}, refus);
    controleur.expectOne(`${api}/auth/refresh`).flush({ message: 'Session expirée' }, refus);

    expect(erreurRecue).toBe(true);
    expect(store.selectSnapshot(AuthState.isAuthenticated)).toBe(false);
    expect(store.selectSnapshot(AuthState.accessToken)).toBeNull();
    expect(navigation).toHaveBeenCalledWith(['/connexion'], {
      queryParams: { retour: routeur.url },
    });
  });

  it('une erreur autre que 401 est transmise sans renouvellement', () => {
    connecter();
    let statut = 0;
    http.get(`${api}/pollutions`).subscribe({ error: (e) => (statut = e.status) });

    controleur
      .expectOne(`${api}/pollutions`)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(statut).toBe(500);
    controleur.expectNone(`${api}/auth/refresh`);
  });
});
