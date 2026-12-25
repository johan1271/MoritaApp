import { Component, ViewEncapsulation } from '@angular/core';

/**
 * Tabla de datos: adentro van `thead`, `tbody` y `tfoot`. Se desliza de lado si no cabe.
 * Clases de celda: `num` para cifras, `actions` para botones; `small` es la segunda línea.
 */
@Component({
  selector: 'ui-table',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './table.component.scss',
  template: '<table><ng-content /></table>'
})
export class TableComponent {}
