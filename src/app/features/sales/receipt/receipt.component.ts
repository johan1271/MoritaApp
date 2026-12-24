import { Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { ReceiptFormat } from '@core/models/settings';
import { apiErrorMessage } from '@core/services/api-error';
import { SettingsService } from '@core/services/settings.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { ModalComponent } from '@shared/components/modal/modal.component';
import { ReceiptSale, receiptHtml } from './receipt-html';

const MM_PER_PX = 25.4 / 96;

/** Muestra el recibo tal como sale y lo imprime en tirilla o en hoja. */
@Component({
  selector: 'app-receipt',
  standalone: true,
  imports: [ButtonComponent, ModalComponent],
  styles: `
    iframe { display: block; width: 100%; height: 52vh; border: 1px solid var(--border-light); border-radius: 6px; background: #fff; }
    iframe.ticket { width: calc(80mm + 22px); /* deja sitio a la barra de desplazamiento */ max-width: 100%; margin: 0 auto; }
  `,
  template: `
    <app-modal [title]="'Recibo ' + sale().number" (closed)="closed.emit()">
      <div class="modal-body">
        @if (error()) {<p class="notice" role="alert">{{ error() }}</p>}
        <div class="tabs" role="group" aria-label="Formato">
          @for (f of formats; track f.value) {
            <button type="button" [class.active]="format() === f.value" [attr.aria-pressed]="format() === f.value" (click)="chosen.set(f.value)">{{ f.label }}</button>
          }
        </div>
        <iframe #frame title="Vista previa del recibo" [class.ticket]="format() === 'ticket'"></iframe>
        <div class="modal-footer">
          <app-button variant="outline" label="Cerrar" (clicked)="closed.emit()" />
          <app-button label="Imprimir" [disabled]="!html()" (clicked)="print()" />
        </div>
      </div>
    </app-modal>
  `
})
export class ReceiptComponent {
  private service = inject(SettingsService);
  readonly formats: { value: ReceiptFormat; label: string }[] = [
    { value: 'ticket', label: 'Tirilla' },
    { value: 'letter', label: 'Hoja' },
  ];

  sale = input.required<ReceiptSale>();
  closed = output<void>();

  error = signal('');
  /** Lo que se eligió aquí; si no, el formato de los ajustes. */
  chosen = signal<ReceiptFormat | null>(null);
  format = computed<ReceiptFormat>(() => this.chosen() ?? this.service.settings()?.receiptFormat ?? 'ticket');
  html = computed(() => {
    const settings = this.service.settings();
    return settings ? receiptHtml(this.sale(), settings, this.format()) : '';
  });
  private frame = viewChild.required<ElementRef<HTMLIFrameElement>>('frame');

  constructor() {
    effect(() => {
      this.frame().nativeElement.srcdoc = this.html();
    });
    this.service.load().catch((error) => this.error.set(apiErrorMessage(error, 'No se pudo preparar el recibo')));
  }

  print() {
    const { contentWindow: win, contentDocument: doc } = this.frame().nativeElement;
    if (!win || !doc) return;
    // La tirilla se corta donde termina el texto; el margen lo pone el propio recibo.
    const height = Math.ceil(doc.body.offsetHeight * MM_PER_PX) + 2;
    const page = doc.getElementById('page') ?? doc.head.appendChild(Object.assign(doc.createElement('style'), { id: 'page' }));
    page.textContent = `@page { size: ${this.format() === 'ticket' ? `80mm ${height}mm` : 'letter'}; margin: 0; }`;
    win.focus();
    win.print();
  }
}
