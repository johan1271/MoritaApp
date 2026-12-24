import { Injectable, inject, signal } from '@angular/core';
import { ApiCategory, fromCategory, toCategory } from '../mappers/category.mapper';
import { Category } from '../models';
import { apiErrorMessage } from './api-error';
import { ApiService } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private api = inject(ApiService);
  private privateCategories = signal<Category[]>([]);

  categories$ = this.privateCategories.asReadonly();

  /** Trae todas las categorías, también las inactivas. */
  async load(): Promise<void> {
    const rows = await this.api.get<ApiCategory[]>('/categories', { includeInactive: true });
    this.privateCategories.set(rows.map(toCategory));
  }

  async addCategory(category: Partial<Category>, photo?: File | null): Promise<void> {
    const created = await this.api.post<ApiCategory>('/categories', fromCategory(category));
    await this.savePhoto(created.id, photo);
    await this.load();
  }

  async updateCategory(id: string, category: Partial<Category>, photo?: File | null): Promise<void> {
    await this.api.patch(`/categories/${id}`, fromCategory(category));
    await this.savePhoto(id, photo);
    await this.load();
  }

  /** La oculta sin borrarla: sus productos la conservan y se puede reactivar. */
  async deactivateCategory(id: string): Promise<void> {
    await this.api.patch(`/categories/${id}`, { isActive: false });
    await this.load();
  }

  /** Foto nueva; null la quita; sin definir, queda la que tenga. */
  private async savePhoto(id: string, photo?: File | null) {
    if (photo === undefined) return;
    try {
      if (photo) await this.api.uploadPhoto(`/categories/${id}/image`, photo);
      else await this.api.delete(`/categories/${id}/image`);
    } catch (error) {
      await this.load();
      throw new Error(`La categoría se guardó, pero la foto no (${apiErrorMessage(error, 'no se pudo subir')}). Ciérrala y edítala desde la lista para intentarlo de nuevo.`);
    }
  }
}
