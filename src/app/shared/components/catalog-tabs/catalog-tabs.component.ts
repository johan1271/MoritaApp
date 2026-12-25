import { Component } from '@angular/core';
import { UI } from '@ui';

@Component({
  selector: 'app-catalog-tabs',
  standalone: true,
  imports: [UI],
  template: '<ui-nav-tabs ariaLabel="Catálogo" [options]="options" />'
})
export class CatalogTabsComponent {
  readonly options = [
    { value: '/inventory', label: 'Productos' },
    { value: '/categories', label: 'Categorías' },
    { value: '/attributes', label: 'Color, talla y otros' },
  ];
}
