import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { Pollution } from '../../modeles/pollution.modele';
import {
  AddFavorite,
  ClearFavorites,
  RemoveFavorite,
  ToggleFavorite,
  UpdateFavorite,
} from './favorites.actions';

export interface FavoritesStateModel {
  items: Pollution[];
}

// Compare en texte pour que 3 et "3" désignent la même pollution
const memeId = (a: number | string, b: number | string): boolean => String(a) === String(b);

@State<FavoritesStateModel>({
  name: 'favorites',
  defaults: { items: [] },
})
@Injectable()
export class FavoritesState {
  @Selector()
  static getFavorites(state: FavoritesStateModel): Pollution[] {
    return state.items;
  }

  @Selector()
  static countFavorites(state: FavoritesStateModel): number {
    return state.items.length;
  }

  // Donne une fonction qui dit si la pollution d'un identifiant est en favori
  @Selector()
  static isFavorite(state: FavoritesStateModel) {
    return (id: number | string): boolean => state.items.some((p) => memeId(p.id, id));
  }

  @Action(AddFavorite)
  add(ctx: StateContext<FavoritesStateModel>, action: AddFavorite): void {
    const state = ctx.getState();
    // Pas de doublon : on n'ajoute que si l'identifiant n'est pas déjà là
    if (!state.items.some((p) => memeId(p.id, action.payload.id))) {
      ctx.patchState({ items: [...state.items, action.payload] });
    }
  }

  @Action(RemoveFavorite)
  remove(ctx: StateContext<FavoritesStateModel>, action: RemoveFavorite): void {
    const state = ctx.getState();
    ctx.patchState({ items: state.items.filter((p) => !memeId(p.id, action.payloadId)) });
  }

  // Remplace la copie gardée en favori ; sans effet si la pollution n'est pas en favori
  @Action(UpdateFavorite)
  update(ctx: StateContext<FavoritesStateModel>, action: UpdateFavorite): void {
    const state = ctx.getState();
    ctx.patchState({
      items: state.items.map((p) => (memeId(p.id, action.payload.id) ? action.payload : p)),
    });
  }

  @Action(ClearFavorites)
  clear(ctx: StateContext<FavoritesStateModel>): void {
    ctx.patchState({ items: [] });
  }

  // Retire la pollution si elle est déjà en favori, sinon l'ajoute
  @Action(ToggleFavorite)
  toggle(ctx: StateContext<FavoritesStateModel>, action: ToggleFavorite) {
    const dejaFavori = ctx.getState().items.some((p) => memeId(p.id, action.payload.id));
    return ctx.dispatch(
      dejaFavori ? new RemoveFavorite(action.payload.id) : new AddFavorite(action.payload),
    );
  }
}
