import { Routes } from '@angular/router';
import { ListeFavoris } from './liste-favoris/liste-favoris';

// Routes de la partie favoris, chargées seulement quand on va sur /favoris.
export const FAVORI_ROUTES: Routes = [
  { path: '', component: ListeFavoris },
];
