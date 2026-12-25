import { Component, ElementRef, OnDestroy, afterNextRender, input, output, viewChild } from '@angular/core';
import { X } from 'lucide-angular';
import { ButtonComponent } from '../atoms/button.component';

let nextId = 0;

/** Ventana con título. Se cierra con la X o con Escape; no al hacer clic afuera, para no perder lo escrito. */
@Component({
  selector: 'ui-modal',
  standalone: true,
  imports: [ButtonComponent],
  styleUrl: './modal.component.scss',
  template: `
    <dialog #dialog [class]="size()" [attr.aria-labelledby]="headingId" (cancel)="onCancel($event)" (close)="closed.emit()">
      <header>
        <h2 [id]="headingId">{{ heading() }}</h2>
        <ui-button variant="ghost" ariaLabel="Cerrar" [icon]="X" (clicked)="closed.emit()" />
      </header>
      <div class="body"><ng-content /></div>
    </dialog>
  `
})
export class ModalComponent implements OnDestroy {
  readonly X = X;
  readonly headingId = `modal-${++nextId}`;

  heading = input.required<string>();
  size = input<'sm' | 'lg'>('lg');
  closed = output<void>();
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => {
      const dialog = this.dialog().nativeElement;
      dialog.showModal();
      dialog.querySelector<HTMLElement>('.body :is(input:not([type=file]), [role=combobox], textarea)')?.focus();
    });
  }

  onCancel(event: Event) {
    // El selector de archivos también avisa con «cancel» cuando no se elige nada.
    if (event.target !== this.dialog().nativeElement) return;
    event.preventDefault();
    this.closed.emit();
  }

  /** Al cerrarla así, el foco vuelve a donde estaba. */
  ngOnDestroy() {
    this.dialog().nativeElement.close();
  }
}
