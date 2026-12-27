import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Store } from '@ngxs/store';
import { ConfirmationService } from '../../../core/services/confirmation-service';
import { PollutionService } from '../../../core/services/pollution-service';
import { ClearFavorites, RemoveFavorite } from '../../../core/states/favorites/favorites.actions';
import { FavoritesState } from '../../../core/states/favorites/favorites.state';
import { messageErreurHttp } from '../../../shared/utilitaires/message-erreur-http';
import { CartePollution } from '../../pollutions/carte-pollution/carte-pollution';

@Component({
  selector: 'app-liste-favoris',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CartePollution],
  templateUrl: './liste-favoris.html',
  styleUrl: './liste-favoris.scss',
})
export class ListeFavoris {
  private store = inject(Store);
  private servicePollution = inject(PollutionService);
  private serviceConfirmation = inject(ConfirmationService);
  private destroyRef = inject(DestroyRef);

  favoris = this.store.selectSignal(FavoritesState.getFavorites);
  erreurSuppression = signal('');

  // Une pollution supprimée ne doit plus rester dans les favoris
  supprimer(id: number): void {
    this.erreurSuppression.set('');
    this.servicePollution
      .supprimer(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.store.dispatch(new RemoveFavorite(id)),
        error: (erreur) => this.erreurSuppression.set(messageErreurHttp(erreur)),
      });
  }

  // Les favoris ne sont vidés que si l'utilisateur confirme
  async viderLesFavoris(): Promise<void> {
    const confirme = await this.serviceConfirmation.demander({
      titre: 'Vider tous mes favoris ?',
      message: 'Tous vos favoris seront retirés de la liste.',
      boutonAnnuler: 'Annuler',
      boutonConfirmer: 'Tout vider',
    });
    if (confirme) {
      this.store.dispatch(new ClearFavorites());
    }
  }
}
