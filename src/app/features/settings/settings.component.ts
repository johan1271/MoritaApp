import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReceiptFormat } from '@core/models/settings';
import { apiErrorMessage } from '@core/services/api-error';
import { toBody } from '@core/services/form-values';
import { SettingsService } from '@core/services/settings.service';
import { UI } from '@ui';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ReactiveFormsModule, UI],
  template: `
    <ui-page heading="Ajustes">
      @if (error()) {<ui-notice>{{ error() }}</ui-notice>}
      @if (saved()) {<ui-notice tone="ok">Cambios guardados.</ui-notice>}
      <form class="stack" [formGroup]="form" (ngSubmit)="save()" (input)="saved.set(false)">
        <ui-panel heading="La tienda" hint="Sale en los recibos.">
          <div class="form-grid">
            <ui-field label="Nombre" [required]="true" [control]="form.controls.businessName"><ui-input formControlName="businessName" /></ui-field>
            <ui-field label="NIT o cédula" [control]="form.controls.taxId"><ui-input formControlName="taxId" /></ui-field>
            <ui-field label="Teléfono" [control]="form.controls.phone"><ui-input formControlName="phone" /></ui-field>
            <ui-field class="wide" label="Dirección" [control]="form.controls.address"><ui-input formControlName="address" /></ui-field>
          </div>
        </ui-panel>
        <ui-panel heading="Recibo">
          <div class="form-grid">
            <ui-field label="Formato de siempre" hint="Se puede cambiar al imprimir cada recibo">
              <ui-select formControlName="receiptFormat" [options]="formats" />
            </ui-field>
            <ui-field class="wide" label="Mensaje al final" [control]="form.controls.receiptFooter">
              <ui-input [rows]="2" placeholder="¡Gracias por su compra!" formControlName="receiptFooter" />
            </ui-field>
          </div>
        </ui-panel>
        <ui-panel heading="Precios" hint="Para sugerir el precio al escribir el costo de un producto. Siempre se puede cambiar.">
          <div class="form-grid">
            <ui-field label="Ganancia sobre el costo (%)" hint="100 es vender al doble. Vacío: no sugerir. Cada categoría puede tener la suya" [control]="form.controls.markupPercent">
              <ui-number [max]="1000" placeholder="Sin sugerencia" formControlName="markupPercent" />
            </ui-field>
            <ui-field label="Redondear hacia arriba">
              <ui-select formControlName="priceRounding" [options]="roundings" />
            </ui-field>
          </div>
        </ui-panel>
        <ui-panel heading="Devoluciones y cambios">
          <div class="form-grid">
            <ui-field label="Plazo en días" hint="Desde la venta. Vacío: sin límite" [control]="form.controls.returnWindowDays">
              <ui-number [min]="1" [max]="3650" [step]="1" placeholder="Sin límite" formControlName="returnWindowDays" />
            </ui-field>
          </div>
        </ui-panel>
        <div><ui-button type="submit" label="Guardar cambios" [loading]="saving()" [disabled]="!loaded()" /></div>
      </form>
    </ui-page>
  `
})
export class SettingsComponent {
  private service = inject(SettingsService);
  private fb = inject(NonNullableFormBuilder);

  readonly formats = [
    { value: 'ticket', label: 'Tirilla (80 mm)' },
    { value: 'letter', label: 'Hoja carta' },
  ];

  readonly roundings = [
    { value: 1, label: 'Al peso' },
    { value: 100, label: 'A la centena: $ 23.800' },
    { value: 500, label: 'De 500 en 500: $ 24.000' },
    { value: 1000, label: 'Al millar: $ 24.000' },
  ];

  loaded = signal(false);
  saving = signal(false);
  saved = signal(false);
  error = signal('');
  form = this.fb.group({
    businessName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    taxId: this.fb.control<string | null>(null, Validators.maxLength(30)),
    phone: this.fb.control<string | null>(null, Validators.maxLength(40)),
    address: this.fb.control<string | null>(null, Validators.maxLength(200)),
    receiptFooter: this.fb.control<string | null>(null, Validators.maxLength(500)),
    receiptFormat: this.fb.control<ReceiptFormat>('ticket'),
    markupPercent: this.fb.control<number | null>(null, Validators.max(1000)),
    priceRounding: this.fb.control(100),
    returnWindowDays: this.fb.control<number | null>(null, [Validators.min(1), Validators.max(3650), Validators.pattern(/^\d+$/)]),
  });

  constructor() {
    this.service
      .load()
      .then((settings) => {
        this.form.reset({ ...settings, markupPercent: settings.markupPercent === null ? null : Number(settings.markupPercent) });
        this.loaded.set(true);
      })
      .catch((error) => this.error.set(apiErrorMessage(error, 'No se pudieron cargar los ajustes')));
  }

  async save() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.saved.set(false);
    try {
      await this.service.update(toBody(this.form.getRawValue()));
      this.saved.set(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudieron guardar los ajustes'));
    } finally {
      this.saving.set(false);
    }
  }
}
