import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngxs/store';
import { HighlightPollutionDirective } from '../../../shared/directives/highlight-pollution.directive';
import { Pollution } from '../../../core/modeles/pollution.modele';
import { PollutionLevelPipe } from '../../../shared/pipes/pollution-level.pipe';
import { UserService } from '../../../core/services/user-service';
import { ToggleFavorite } from '../../../core/states/favorites/favorites.actions';
import { FavoritesState } from '../../../core/states/favorites/favorites.state';

@Component({
  selector: 'app-carte-pollution',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, PollutionLevelPipe, HighlightPollutionDirective],
  templateUrl: './carte-pollution.html',
  styleUrl: './carte-pollution.scss',
})
export class CartePollution {
  pollution = input.required<Pollution>();
  suppressionConfirmee = output<number>();
  confirmationEnCours = signal(false);
  utilisateurConnecte = inject(UserService).utilisateurConnecte;

  private store = inject(Store);
  private lireFavori = this.store.selectSignal(FavoritesState.isFavorite);
  estFavori = computed(() => this.lireFavori()(this.pollution().id));

  basculerFavori(): void {
    this.store.dispatch(new ToggleFavorite(this.pollution()));
  }

  demanderConfirmation(): void {
    this.confirmationEnCours.set(true);
  }

  annuler(): void {
    this.confirmationEnCours.set(false);
  }

  confirmer(): void {
    this.confirmationEnCours.set(false);
    this.suppressionConfirmee.emit(this.pollution().id);
  }
}
