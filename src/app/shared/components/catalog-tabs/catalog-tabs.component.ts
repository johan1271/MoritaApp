import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-catalog-tabs',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="tabs" aria-label="Catálogo">
      <a routerLink="/inventory" routerLinkActive="active">Productos</a>
      <a routerLink="/categories" routerLinkActive="active">Categorías</a>
      <a routerLink="/attributes" routerLinkActive="active">Color, talla y otros</a>
    </nav>
  `
})
export class CatalogTabsComponent {}
