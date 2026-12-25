import { Component } from '@angular/core';

/** Botones al final de un formulario o una ventana: el principal va de último. */
@Component({
  selector: 'ui-actions',
  standalone: true,
  styles: ':host { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: var(--space-2) var(--space-3); padding-top: var(--space-2); }',
  template: '<ng-content />'
})
export class ActionsComponent {}
