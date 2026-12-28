import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SessionService } from '../services/session-service';
import { Logout } from '../states/auth/auth.actions';
import { AuthState } from '../states/auth/auth.state';

// Routes de l'API qui ne demandent pas de jeton : connexion, rafraîchissement, déconnexion et inscription
const estPublique = (requete: HttpRequest<unknown>): boolean =>
  requete.url.startsWith(`${environment.apiUrl}/auth/`) ||
  (requete.method === 'POST' && requete.url === `${environment.apiUrl}/users`);

const avecJeton = (requete: HttpRequest<unknown>, jeton: string | null): HttpRequest<unknown> =>
  jeton ? requete.clone({ setHeaders: { Authorization: `Bearer ${jeton}` } }) : requete;

// Ajoute « Authorization: Bearer <jeton> » aux requêtes vers notre API.
// Si l'API répond 401 (jeton expiré), on renouvelle la session une fois et on rejoue la requête.
export const authInterceptor: HttpInterceptorFn = (requete, suivant) => {
  // Le jeton ne part jamais vers un autre site (ex : l'API d'adresses) ni sur les routes publiques
  if (!requete.url.startsWith(environment.apiUrl) || estPublique(requete)) {
    return suivant(requete);
  }

  const store = inject(Store);
  const session = inject(SessionService);
  const routeur = inject(Router);

  return suivant(avecJeton(requete, store.selectSnapshot(AuthState.accessToken))).pipe(
    catchError((erreur: unknown) => {
      // Toute erreur autre que 401 est transmise telle quelle au composant
      if (!(erreur instanceof HttpErrorResponse) || erreur.status !== 401) {
        return throwError(() => erreur);
      }
      // 401 : on demande un nouveau jeton, puis switchMap rejoue la requête avec ce jeton
      return session.rafraichir().pipe(
        switchMap((nouveauJeton) => suivant(avecJeton(requete, nouveauJeton))),
        catchError(() => {
          // Session impossible à renouveler : on déconnecte et on renvoie vers la connexion
          store.dispatch(new Logout());
          routeur.navigate(['/connexion'], { queryParams: { retour: routeur.url } });
          return throwError(() => erreur);
        }),
      );
    }),
  );
};
