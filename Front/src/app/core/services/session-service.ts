import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Store } from '@ngxs/store';
import { Observable, finalize, map, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ReponseConnexion } from '../modeles/user.modele';
import { UpdateAccessToken } from '../states/auth/auth.actions';

// Renouvelle le jeton d'accès avec le cookie de rafraîchissement, sans redemander le mot de passe
@Injectable({ providedIn: 'root' })
export class SessionService {
  private http = inject(HttpClient);
  private store = inject(Store);

  // Si plusieurs requêtes échouent en même temps, elles partagent un seul renouvellement :
  // l'API révoque le cookie à chaque usage, un deuxième appel serait refusé.
  private renouvellementEnCours: Observable<string> | null = null;

  rafraichir(): Observable<string> {
    this.renouvellementEnCours ??= this.http
      .post<ReponseConnexion>(`${environment.apiUrl}/auth/refresh`, null, { withCredentials: true })
      .pipe(
        tap(({ accessToken }) => this.store.dispatch(new UpdateAccessToken(accessToken))),
        map(({ accessToken }) => accessToken),
        // Une fois terminé, on libère pour pouvoir renouveler la prochaine fois
        finalize(() => (this.renouvellementEnCours = null)),
        // Tous ceux qui attendent reçoivent le même résultat, sans refaire d'appel à l'API
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.renouvellementEnCours;
  }
}
