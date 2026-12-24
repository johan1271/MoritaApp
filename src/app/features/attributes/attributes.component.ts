import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Attribute } from '@core/models/attribute';
import { apiErrorMessage } from '@core/services/api-error';
import { ApiService } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { ButtonComponent } from '@shared/components/button/button.component';
import { CatalogTabsComponent } from '@shared/components/catalog-tabs/catalog-tabs.component';
import { FieldComponent } from '@shared/components/field/field.component';

@Component({
  selector: 'app-attributes',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CatalogTabsComponent, FieldComponent],
  templateUrl: './attributes.component.html',
  styles: `
    .values { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
    .value { max-width: 220px; }
    .panel .filters, .panel .page-header { margin-bottom: 12px; }
  `
})
export class AttributesComponent {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  canManage = computed(() => this.auth.can('catalog.manage'));
  attributes = signal<Attribute[]>([]);
  loaded = signal(false);
  saving = signal(false);
  error = signal('');
  name = '';
  values = '';

  constructor() {
    void this.load();
  }

  private async load() {
    try {
      this.attributes.set(await this.api.get<Attribute[]>('/attributes'));
      this.loaded.set(true);
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudieron cargar los atributos'));
    }
  }

  async create() {
    const values = this.values.split(',').map((v) => v.trim()).filter(Boolean);
    if (await this.run('post', '/attributes', { name: this.name.trim(), values })) {
      this.name = '';
      this.values = '';
    }
  }

  async addValue(attribute: Attribute, field: HTMLInputElement) {
    const value = field.value.trim();
    if (value && (await this.run('post', `/attributes/${attribute.id}/values`, { value }))) field.value = '';
  }

  /** Hace el cambio y recarga. Borrar algo que un producto usa lo rechaza la API, y dice cuál. */
  async run(method: 'post' | 'delete', path: string, body?: object): Promise<boolean> {
    if (this.saving()) return false;
    this.saving.set(true);
    this.error.set('');
    try {
      await this.api[method](path, body);
      await this.load();
      return true;
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo guardar'));
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}
