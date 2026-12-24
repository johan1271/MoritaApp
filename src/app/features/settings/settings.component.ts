import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReceiptFormat } from '@core/models/settings';
import { apiErrorMessage } from '@core/services/api-error';
import { toBody } from '@core/services/form-values';
import { SettingsService } from '@core/services/settings.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { FieldComponent } from '@shared/components/field/field.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ReactiveFormsModule, ButtonComponent, FieldComponent],
  template: `
    <div class="page">
      <header class="page-header"><h1>Ajustes</h1></header>
      @if (error()) {<p class="notice" role="alert">{{ error() }}</p>}
      @if (saved()) {<p class="notice notice--ok" role="status">Cambios guardados.</p>}
      <form [formGroup]="form" (ngSubmit)="save()" (input)="saved.set(false)">
        <section class="panel">
          <h2>La tienda</h2>
          <p class="muted">Sale en los recibos.</p>
          <br />
          <div class="form-grid">
            <app-field label="Nombre" [required]="true" [control]="form.controls.businessName"><input class="control" formControlName="businessName" /></app-field>
            <app-field label="NIT o cédula" [control]="form.controls.taxId"><input class="control" formControlName="taxId" /></app-field>
            <app-field label="Teléfono" [control]="form.controls.phone"><input class="control" formControlName="phone" /></app-field>
            <app-field class="wide" label="Dirección" [control]="form.controls.address"><input class="control" formControlName="address" /></app-field>
          </div>
        </section>
        <section class="panel">
          <h2>Recibo</h2>
          <div class="form-grid">
            <app-field label="Formato de siempre" hint="Se puede cambiar al imprimir cada recibo">
              <select class="control" formControlName="receiptFormat">
                <option value="ticket">Tirilla (80 mm)</option>
                <option value="letter">Hoja carta</option>
              </select>
            </app-field>
            <app-field class="wide" label="Mensaje al final" [control]="form.controls.receiptFooter">
              <textarea class="control" rows="2" placeholder="¡Gracias por su compra!" formControlName="receiptFooter"></textarea>
            </app-field>
          </div>
        </section>
        <section class="panel">
          <h2>Devoluciones y cambios</h2>
          <div class="form-grid">
            <app-field label="Plazo en días" hint="Desde la venta. Vacío: sin límite" [control]="form.controls.returnWindowDays">
              <input class="control" type="number" min="1" max="3650" step="1" placeholder="Sin límite" formControlName="returnWindowDays" />
            </app-field>
          </div>
        </section>
        <app-button type="submit" label="Guardar cambios" [loading]="saving()" [disabled]="!loaded()" />
      </form>
    </div>
  `
})
export class SettingsComponent {
  private service = inject(SettingsService);
  private fb = inject(NonNullableFormBuilder);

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
    returnWindowDays: this.fb.control<number | null>(null, [Validators.min(1), Validators.max(3650), Validators.pattern(/^\d+$/)]),
  });

  constructor() {
    this.service
      .load()
      .then((settings) => {
        this.form.reset(settings);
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
