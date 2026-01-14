import { Injectable, inject, signal } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  Timestamp,
  query,
  where,
  orderBy
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { Category } from '../models';
import { CategoryMapper, ExternalCategory } from '../mappers/category.mapper';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private firestore = inject(Firestore);
  private categoriesCollection = collection(this.firestore, 'categories');
  private privateCategories = signal<Category[]>([]);

  categories$ = this.privateCategories.asReadonly();

  constructor() {
    this.fetchCategories();
  }

  /**
   * Get all categories and store in signal
   */
  async fetchCategories() {
    const q = query(
      this.categoriesCollection,
      orderBy('name', 'asc')
    );

    collectionData(q, { idField: 'id' }).pipe(
      map(data => new CategoryMapper().fromExternalList(data as ExternalCategory[]))
    ).subscribe({
      next: (categories) => {
        this.privateCategories.set(categories);
      },
      error: (error) => {
        console.error('Error cargando categorías:', error);
      }
    });
  }


  /**
   * Get categories from signal (synchronous)
   */
  getCategoriesFromCache(): Category[] {
    return this.privateCategories();
  }

  /**
   * Add a new category
   */
  async addCategory(category: Partial<Category>): Promise<void> {
    const now = Timestamp.now();
    await addDoc(this.categoriesCollection, {
      ...category,
      createdAt: now,
      updatedAt: now
    });
  }

  /**
   * Update an existing category
   */
  async updateCategory(id: string, category: Partial<Category>): Promise<void> {
    const categoryDoc = doc(this.firestore, 'categories', id);
    const data = new CategoryMapper().toExternal(category);
    await updateDoc(categoryDoc, {
      ...data,
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Delete a category (soft delete by marking as inactive)
   */
  async deleteCategory(id: string): Promise<void> {
    const categoryDoc = doc(this.firestore, 'categories', id);
    await updateDoc(categoryDoc, {
      active: false,
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Permanently delete a category
   */
  async permanentlyDeleteCategory(id: string): Promise<void> {
    const categoryDoc = doc(this.firestore, 'categories', id);
    await deleteDoc(categoryDoc);
  }
}
