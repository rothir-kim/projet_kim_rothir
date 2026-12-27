import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Store } from '@ngxs/store';
import { UserService } from '../services/user-service';
import { FavoritesState } from '../states/favorites/favorites.state';

@Component({
  selector: 'app-entete',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './entete.html',
  styleUrl: './entete.scss',
})
export class Entete {
  private serviceUser = inject(UserService);
  private routeur = inject(Router);

  utilisateurConnecte = this.serviceUser.utilisateurConnecte;
  nombreFavoris = inject(Store).selectSignal(FavoritesState.countFavorites);

  // On quitte d'abord la page (elle peut demander confirmation), puis on déconnecte
  seDeconnecter(): void {
    // Sur la liste, la navigation est ignorée (même adresse) et renvoie false : il n'y a rien à quitter
    const dejaSurLaListe = this.routeur.url === '/pollutions';
    this.routeur.navigate(['/pollutions']).then((pageQuittee) => {
      if (pageQuittee || dejaSurLaListe) {
        this.serviceUser.deconnecter();
        // Les pages sont réservées aux personnes connectées : on renvoie vers la connexion
        this.routeur.navigate(['/connexion']);
      }
    });
  }
}
