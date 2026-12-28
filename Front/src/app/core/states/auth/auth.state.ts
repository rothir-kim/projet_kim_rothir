import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { User } from '../../modeles/user.modele';
import { Login, Logout, UpdateAccessToken } from './auth.actions';

// On réutilise User comme profil
export type UserProfile = User;

export interface AuthStateModel {
  user: UserProfile | null;
  isAuthenticated: boolean;
  // Jeton d'accès JWT envoyé à l'API (le jeton de rafraîchissement reste dans un cookie HttpOnly)
  accessToken: string | null;
}

const ETAT_INITIAL: AuthStateModel = { user: null, isAuthenticated: false, accessToken: null };

@State<AuthStateModel>({
  name: 'auth',
  defaults: ETAT_INITIAL,
})
@Injectable()
export class AuthState {
  @Selector()
  static user(state: AuthStateModel): UserProfile | null {
    return state.user;
  }

  @Selector()
  static isAuthenticated(state: AuthStateModel): boolean {
    return state.isAuthenticated;
  }

  @Selector()
  static accessToken(state: AuthStateModel): string | null {
    return state.accessToken;
  }

  @Selector()
  static username(state: AuthStateModel): string {
    return state.user ? `${state.user.prenom} ${state.user.nom}` : '';
  }

  @Action(Login)
  login(ctx: StateContext<AuthStateModel>, action: Login): void {
    ctx.patchState({
      user: action.payload.user,
      accessToken: action.payload.accessToken,
      isAuthenticated: true,
    });
  }

  @Action(UpdateAccessToken)
  updateAccessToken(ctx: StateContext<AuthStateModel>, action: UpdateAccessToken): void {
    ctx.patchState({ accessToken: action.accessToken });
  }

  @Action(Logout)
  logout(ctx: StateContext<AuthStateModel>): void {
    ctx.setState(ETAT_INITIAL);
  }
}
