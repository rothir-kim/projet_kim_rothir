import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideStore, Store } from '@ngxs/store';
import { beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { User } from '../modeles/user.modele';
import { Login } from '../states/auth/auth.actions';
import { AuthState } from '../states/auth/auth.state';
import { SessionService } from './session-service';

const utilisateur = { id: 1, nom: 'Dupont', prenom: 'Jean' } as User;
const url = `${environment.apiUrl}/auth/refresh`;

describe('SessionService', () => {
  let service: SessionService;
  let http: HttpTestingController;
  let store: Store;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideStore([AuthState])],
    });
    service = TestBed.inject(SessionService);
    http = TestBed.inject(HttpTestingController);
    store = TestBed.inject(Store);
    store.dispatch(new Login({ user: utilisateur, accessToken: 'ancien' }));
  });

  it('rafraichir appelle l’API avec les cookies et range le nouveau jeton dans le store', () => {
    let recu = '';
    service.rafraichir().subscribe((jeton) => (recu = jeton));

    const requete = http.expectOne(url);
    expect(requete.request.method).toBe('POST');
    expect(requete.request.withCredentials).toBe(true);
    requete.flush({ accessToken: 'nouveau', user: utilisateur });

    expect(recu).toBe('nouveau');
    expect(store.selectSnapshot(AuthState.accessToken)).toBe('nouveau');
    expect(store.selectSnapshot(AuthState.user)).toEqual(utilisateur);
  });

  it('plusieurs demandes en même temps partagent un seul appel à l’API', () => {
    const recus: string[] = [];
    service.rafraichir().subscribe((jeton) => recus.push(jeton));
    service.rafraichir().subscribe((jeton) => recus.push(jeton));

    http.expectOne(url).flush({ accessToken: 'nouveau', user: utilisateur });

    expect(recus).toEqual(['nouveau', 'nouveau']);
  });

  it('après un renouvellement terminé, une nouvelle demande refait un appel', () => {
    service.rafraichir().subscribe();
    http.expectOne(url).flush({ accessToken: 'un', user: utilisateur });

    service.rafraichir().subscribe();
    http.expectOne(url).flush({ accessToken: 'deux', user: utilisateur });

    expect(store.selectSnapshot(AuthState.accessToken)).toBe('deux');
  });

  it('un refus de l’API est transmis et ne change pas le jeton', () => {
    let echec = false;
    service.rafraichir().subscribe({ error: () => (echec = true) });

    http
      .expectOne(url)
      .flush({ message: 'Session expirée' }, { status: 401, statusText: 'Unauthorized' });

    expect(echec).toBe(true);
    expect(store.selectSnapshot(AuthState.accessToken)).toBe('ancien');
  });
});
