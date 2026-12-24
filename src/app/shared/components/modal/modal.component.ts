import { Component, ElementRef, afterNextRender, inject, input, output } from '@angular/core';
import { LucideAngularModule, X } from 'lucide-angular';

let nextId = 0;

/** Ventana con título. Se cierra con la X o con Escape; no al hacer clic afuera, para no perder lo escrito. */
@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <div class="modal-overlay" (keydown.escape)="close($event)">
      <div
        class="modal-content"
        [class.modal-content--narrow]="narrow()"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        [attr.aria-labelledby]="titleId"
      >
        <header class="modal-header">
          <h2 [id]="titleId">{{ title() }}</h2>
          <button type="button" class="icon-button" aria-label="Cerrar" (click)="closed.emit()">
            <i-lucide [img]="X" [size]="20"></i-lucide>
          </button>
        </header>
        <ng-content />
      </div>
    </div>
  `
})
export class ModalComponent {
  readonly X = X;
  readonly titleId = `modal-${++nextId}`;

  title = input.required<string>();
  narrow = input<boolean>(false);
  closed = output<void>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const first = host.querySelector<HTMLElement>('input, select, textarea') ?? host.querySelector<HTMLElement>('[role=dialog]');
      first?.focus();
    });
  }

  close(event: Event) {
    event.stopPropagation();
    this.closed.emit();
  }
}
