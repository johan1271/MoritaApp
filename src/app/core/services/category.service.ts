import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environments/environment';
import { ApiCategory, fromCategory, toCategory } from '../mappers/category.mapper';
import { Category } from '../models';

const URL = `${environment.apiUrl}/categories`;

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private http = inject(HttpClient);
  private privateCategories = signal<Category[]>([]);

  categories$ = this.privateCategories.asReadonly();

  /** Trae todas las categorías, también las inactivas. */
  async load(): Promise<void> {
    const rows = await firstValueFrom(
      this.http.get<ApiCategory[]>(URL, { params: { includeInactive: true } }),
    );
    this.privateCategories.set(rows.map(toCategory));
  }

  async addCategory(category: Partial<Category>): Promise<void> {
    await firstValueFrom(this.http.post(URL, fromCategory(category)));
    await this.load();
  }

  async updateCategory(id: string, category: Partial<Category>): Promise<void> {
    await firstValueFrom(
      this.http.patch(`${URL}/${id}`, fromCategory(category)),
    );
    await this.load();
  }

  /** La oculta sin borrarla: sus productos la conservan y se puede reactivar. */
  async deactivateCategory(id: string): Promise<void> {
    await firstValueFrom(this.http.patch(`${URL}/${id}`, { isActive: false }));
    await this.load();
  }
}
