import { User } from '../../modeles/user.modele';

export class Login {
  static readonly type = '[Auth] Login';
  constructor(public payload: { user: User; accessToken: string }) {}
}

// Après un rafraîchissement de session : seul le jeton d'accès change
export class UpdateAccessToken {
  static readonly type = '[Auth] UpdateAccessToken';
  constructor(public accessToken: string) {}
}

export class Logout {
  static readonly type = '[Auth] Logout';
}
