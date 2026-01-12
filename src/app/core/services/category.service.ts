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
import { Observable } from 'rxjs';
import { Category } from '../models';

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

    // Subscribe to real-time updates and update signal
    collectionData(q, { idField: 'id' }).subscribe({
      next: (categories) => {
        this.privateCategories.set(categories as Category[]);
      },
      error: (error) => {
        console.error('Error cargando categorías:', error);
      }
    });
  }

  /**
   * Get all categories (returns Observable from signal)
   */
  getCategories(): Observable<Category[]> {
    const q = query(
      this.categoriesCollection,
      orderBy('name', 'asc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Category[]>;
  }

  /**
   * Get categories from signal (synchronous)
   */
  getCategoriesFromCache(): Category[] {
    return this.privateCategories();
  }

  /**
   * Get only active categories
   */
  getActiveCategories(): Observable<Category[]> {
    const q = query(
      this.categoriesCollection,
      where('active', '==', true),
      orderBy('name', 'asc')
    );
    return collectionData(q, { idField: 'id' }) as Observable<Category[]>;
  }

  /**
   * Add a new category
   */
  async addCategory(category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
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
    await updateDoc(categoryDoc, {
      ...category,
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
