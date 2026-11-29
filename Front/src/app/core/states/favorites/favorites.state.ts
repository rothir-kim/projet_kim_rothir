import { Injectable } from '@angular/core';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { Pollution } from '../../modeles/pollution.modele';
import { AddFavorite, ClearFavorites, RemoveFavorite, ToggleFavorite } from './favorites.actions';

export interface FavoritesStateModel {
  items: Pollution[];
}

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
    return (id: number | string): boolean => state.items.some((p) => p.id === id);
  }

  @Action(AddFavorite)
  add(ctx: StateContext<FavoritesStateModel>, action: AddFavorite): void {
    const state = ctx.getState();
    // Pas de doublon : on n'ajoute que si l'identifiant n'est pas déjà là
    if (!state.items.some((p) => p.id === action.payload.id)) {
      ctx.patchState({ items: [...state.items, action.payload] });
    }
  }

  @Action(RemoveFavorite)
  remove(ctx: StateContext<FavoritesStateModel>, action: RemoveFavorite): void {
    const state = ctx.getState();
    ctx.patchState({ items: state.items.filter((p) => p.id !== action.payloadId) });
  }

  @Action(ClearFavorites)
  clear(ctx: StateContext<FavoritesStateModel>): void {
    ctx.patchState({ items: [] });
  }

  // Retire la pollution si elle est déjà en favori, sinon l'ajoute
  @Action(ToggleFavorite)
  toggle(ctx: StateContext<FavoritesStateModel>, action: ToggleFavorite): void {
    const state = ctx.getState();
    const dejaFavori = state.items.some((p) => p.id === action.payload.id);
    ctx.patchState({
      items: dejaFavori
        ? state.items.filter((p) => p.id !== action.payload.id)
        : [...state.items, action.payload],
    });
  }
}
