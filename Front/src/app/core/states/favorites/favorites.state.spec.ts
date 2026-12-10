import { TestBed } from '@angular/core/testing';
import { provideStore, Store } from '@ngxs/store';
import { describe, expect, it, beforeEach } from 'vitest';
import { Pollution } from '../../modeles/pollution.modele';
import {
  AddFavorite,
  ClearFavorites,
  RemoveFavorite,
  ToggleFavorite,
  UpdateFavorite,
} from './favorites.actions';
import { FavoritesState } from './favorites.state';

const pollution: Pollution = {
  id: 1,
  titre: 'Décharge sauvage',
  type: 'Dépôt sauvage',
  description: 'Des déchets au bord du chemin',
  date: '2026-01-15',
  lieu: 'Lyon',
  latitude: 45.75,
  longitude: 4.85,
  urlPhoto: null,
  indiceDangerosite: 50,
  auteurId: null,
  auteur: null,
};

describe('FavoritesState', () => {
  let store: Store;

  const favoris = () => store.selectSnapshot(FavoritesState.getFavorites);

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideStore([FavoritesState])] });
    store = TestBed.inject(Store);
  });

  it('démarre sans favori', () => {
    expect(favoris()).toEqual([]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(0);
  });

  it('AddFavorite ajoute la pollution', () => {
    store.dispatch(new AddFavorite(pollution));

    expect(favoris()).toEqual([pollution]);
    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
    expect(store.selectSnapshot(FavoritesState.isFavorite)(pollution.id)).toBe(true);
  });

  it('AddFavorite n’ajoute pas deux fois la même pollution', () => {
    store.dispatch(new AddFavorite(pollution));
    store.dispatch(new AddFavorite(pollution));

    expect(store.selectSnapshot(FavoritesState.countFavorites)).toBe(1);
  });

  it('RemoveFavorite retire la pollution, même avec un identifiant en texte', () => {
    store.dispatch(new AddFavorite(pollution));
    store.dispatch(new RemoveFavorite('1'));

    expect(favoris()).toEqual([]);
  });

  it('UpdateFavorite remplace la copie gardée en favori', () => {
    store.dispatch(new AddFavorite(pollution));
    store.dispatch(new UpdateFavorite({ ...pollution, titre: 'Nouveau titre' }));

    expect(favoris()[0].titre).toBe('Nouveau titre');
  });

  it('UpdateFavorite n’ajoute pas une pollution qui n’est pas en favori', () => {
    store.dispatch(new UpdateFavorite(pollution));

    expect(favoris()).toEqual([]);
  });

  it('ToggleFavorite ajoute puis retire la pollution', () => {
    store.dispatch(new ToggleFavorite(pollution));
    expect(favoris()).toEqual([pollution]);

    store.dispatch(new ToggleFavorite(pollution));
    expect(favoris()).toEqual([]);
  });

  it('ClearFavorites vide la liste', () => {
    store.dispatch(new AddFavorite(pollution));
    store.dispatch(new AddFavorite({ ...pollution, id: 2 }));
    store.dispatch(new ClearFavorites());

    expect(favoris()).toEqual([]);
  });
});
