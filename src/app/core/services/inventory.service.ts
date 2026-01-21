import { Injectable, inject, signal } from '@angular/core';
import { Firestore, collection, collectionData, addDoc, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from '@angular/fire/firestore';
import { Product } from '../models';
import { FileUploadService } from './file-upload.service';
import { map } from 'rxjs';
import { ExternalProduct, ProductMapper } from '../mappers/product.mapper';

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private firestore = inject(Firestore);
  private productsCollection = collection(this.firestore, 'products');

  private privateProducts = signal<Product[]>([]);
  products$ = this.privateProducts.asReadonly();

  constructor() {
    this.fetchAllProducts()
  }

  /**
   * Fetches all active products by default
   * @param includeInactive - Set to true to include soft-deleted products
   */
  async fetchAllProducts() {
    const q = query(this.productsCollection, orderBy('name', 'asc'));
    collectionData(q, { idField: 'id' })
    
    .pipe(map(data => new ProductMapper().fromExternalList(data as ExternalProduct[])))
    .subscribe({
      next: (products) => {
        const allProducts = products as Product[];
        
        this.privateProducts.set(allProducts);
      },
      error: (error) => {
        console.error('Error loading products:', error);
        this.privateProducts.set([]);
      }
    })
  }

  async addProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    try {
      const now = Timestamp.now();
      await addDoc(this.productsCollection, {
        ...product,
        createdAt: now,
        updatedAt: now
      });
    } catch (error) {
      console.error('Error adding product:', error);
      throw error;
    }
  }

  async updateProduct(productId: string, product: Partial<Product>): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await updateDoc(productDoc, {
        ...product,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating product:', error);
      throw error;
    }
  }

  /**
   * Soft delete: Marks product as inactive instead of physical deletion
   * This preserves data integrity for existing sales
   */
  async deleteProduct(productId: string): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await updateDoc(productDoc, {
        active: false,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error deleting product:', error);
      throw error;
    }
  }

  /**
   * Permanently deletes a product (use with caution)
   * Only use if you're sure the product has no sales history
   */
  async permanentDeleteProduct(productId: string): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await deleteDoc(productDoc);
    } catch (error) {
      console.error('Error permanently deleting product:', error);
      throw error;
    }
  }

  /**
   * Restores a soft-deleted product
   */
  async restoreProduct(productId: string): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await updateDoc(productDoc, {
        active: true,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error restoring product:', error);
      throw error;
    }
  }

  async updateStock(productId: string, quantity: number): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await updateDoc(productDoc, {
        stock: quantity,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating stock:', error);
      throw error;
    }
  }
}

  

  