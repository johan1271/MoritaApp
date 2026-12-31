import { Injectable, inject } from '@angular/core';
import { Category } from '../models';
import { ApiService } from './api.service';
import { SettingsService } from './settings.service';

/** Con qué empiezan los códigos de la categoría: el suyo o las tres primeras letras del nombre. */
export function codePrefix(category: Pick<Category, 'name' | 'skuPrefix'> | undefined): string {
  if (!category) return '';
  if (category.skuPrefix) return category.skuPrefix;
  const letters = category.name.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return letters.length < 2 ? '' : letters.slice(0, 3);
}

export const formatCode = (prefix: string, number: number) => `${prefix}-${String(number).padStart(3, '0')}`;

/** Costo más la ganancia, subido al siguiente múltiplo de `rounding`. Null si falta algún dato. */
export function suggestPrice(cost: number | null, markup: number | null, rounding = 1): number | null {
  if (!cost || cost < 0 || markup === null) return null;
  // Primero a centavos: 11.000,000000000002 no debe subir a 11.100.
  const price = Math.round(cost * (100 + markup)) / 100;
  return Math.ceil(price / rounding) * rounding;
}

/** Propone código y precio al crear productos. Nada se guarda sin que lo vean. */
@Injectable({
  providedIn: 'root'
})
export class ProductSuggestionsService {
  private api = inject(ApiService);
  private settings = inject(SettingsService);

  /** Las reglas de la tienda. Sin ellas se puede crear igual, solo que sin precio sugerido. */
  async load(): Promise<void> {
    await this.settings.load().catch(() => {});
  }

  /** Número que sigue para un prefijo; null si no se pudo consultar. */
  async nextNumber(prefix: string): Promise<number | null> {
    try {
      return (await this.api.get<{ next: number }>('/products/next-code', { prefix })).next;
    } catch {
      return null;
    }
  }

  markup(category: Category | undefined): number | null {
    const markup = category?.markupPercent ?? this.settings.settings()?.markupPercent ?? null;
    return markup === null ? null : Number(markup);
  }

  price(cost: number | null, category: Category | undefined): number | null {
    return suggestPrice(cost, this.markup(category), this.settings.settings()?.priceRounding);
  }
}
