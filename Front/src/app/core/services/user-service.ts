import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Store } from '@ngxs/store';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ReponseConnexion, User, UserSaisie } from '../modeles/user.modele';
import { Login, Logout } from '../states/auth/auth.actions';
import { AuthState } from '../states/auth/auth.state';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private store = inject(Store);
  private urlBase = `${environment.apiUrl}/users`;
  private urlAuth = `${environment.apiUrl}/auth`;

  // L'utilisateur connecté est gardé dans le store
  readonly utilisateurConnecte = this.store.selectSignal(AuthState.user);

  lister(): Observable<User[]> {
    return this.http.get<User[]>(this.urlBase);
  }

  ajouter(utilisateur: UserSaisie): Observable<User> {
    return this.http.post<User>(this.urlBase, utilisateur);
  }

  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.urlBase}/${id}`);
  }

  // withCredentials : le navigateur garde le cookie du jeton de rafraîchissement renvoyé par l'API
  connecter(email: string, password: string): Observable<User> {
    return this.http
      .post<ReponseConnexion>(
        `${this.urlAuth}/login`,
        { email, password },
        { withCredentials: true },
      )
      .pipe(
        // tap range l'utilisateur et le jeton dans le store, map ne renvoie au composant que l'utilisateur
        tap(({ user, accessToken }) => this.store.dispatch(new Login({ user, accessToken }))),
        map(({ user }) => user),
      );
  }

  deconnecter(): void {
    this.store.dispatch(new Logout());
    // L'API révoque le jeton de rafraîchissement. Si elle ne répond pas, on est déconnecté quand même.
    this.http.post<void>(`${this.urlAuth}/logout`, null, { withCredentials: true }).subscribe({
      error: () => undefined,
    });
  }
}
