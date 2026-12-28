import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { withNgxsStoragePlugin } from '@ngxs/storage-plugin';
import { provideStore } from '@ngxs/store';
import { beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { User } from '../modeles/user.modele';
import { AuthState } from '../states/auth/auth.state';
import { UserService } from './user-service';

const utilisateur: User = {
  id: 1,
  login: 'jdupont',
  nom: 'Dupont',
  prenom: 'Jean',
  adresse: '1 rue de Paris',
  email: 'jean@exemple.fr',
  telephone: '0102030405',
  dateNaissance: '1990-01-01',
};

describe('UserService', () => {
  let service: UserService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideStore([AuthState], withNgxsStoragePlugin({ keys: ['auth'] })),
      ],
    });
    service = TestBed.inject(UserService);
    http = TestBed.inject(HttpTestingController);
  });

  it('personne n’est connecté au départ', () => {
    expect(service.utilisateurConnecte()).toBeNull();
  });

  it('connecter envoie l’email et le mot de passe, avec les cookies', () => {
    service.connecter('jean@exemple.fr', 'secret').subscribe();
    const requete = http.expectOne(`${environment.apiUrl}/auth/login`);

    expect(requete.request.method).toBe('POST');
    expect(requete.request.body).toEqual({ email: 'jean@exemple.fr', password: 'secret' });
    expect(requete.request.withCredentials).toBe(true);
    requete.flush({ accessToken: 'jeton-acces', user: utilisateur });
  });

  it('connecter garde l’utilisateur et le jeton, et les persiste dans le localStorage', () => {
    service.connecter('jean@exemple.fr', 'secret').subscribe();
    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ accessToken: 'jeton-acces', user: utilisateur });

    expect(service.utilisateurConnecte()).toEqual(utilisateur);
    const stocke = JSON.parse(localStorage.getItem('auth')!);
    expect(stocke.user).toEqual(utilisateur);
    expect(stocke.accessToken).toBe('jeton-acces');
  });

  it('une connexion refusée ne connecte personne', () => {
    service.connecter('jean@exemple.fr', 'faux').subscribe({ error: () => undefined });
    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ message: 'Identifiants invalides' }, { status: 401, statusText: 'Unauthorized' });

    expect(service.utilisateurConnecte()).toBeNull();
  });

  it('deconnecter vide l’utilisateur et le localStorage', () => {
    service.connecter('jean@exemple.fr', 'secret').subscribe();
    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ accessToken: 'jeton-acces', user: utilisateur });

    service.deconnecter();

    expect(service.utilisateurConnecte()).toBeNull();
    const stocke = JSON.parse(localStorage.getItem('auth')!);
    expect(stocke.user).toBeNull();
    expect(stocke.isAuthenticated).toBe(false);
    expect(stocke.accessToken).toBeNull();
  });

  it('deconnecter prévient l’API pour révoquer la session', () => {
    service.deconnecter();

    const requete = http.expectOne(`${environment.apiUrl}/auth/logout`);
    expect(requete.request.method).toBe('POST');
    expect(requete.request.withCredentials).toBe(true);
    requete.flush(null, { status: 204, statusText: 'No Content' });
  });

  it('deconnecter déconnecte même si l’API ne répond pas', () => {
    service.connecter('jean@exemple.fr', 'secret').subscribe();
    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ accessToken: 'jeton-acces', user: utilisateur });

    service.deconnecter();
    http.expectOne(`${environment.apiUrl}/auth/logout`).error(new ProgressEvent('error'));

    expect(service.utilisateurConnecte()).toBeNull();
  });
});
