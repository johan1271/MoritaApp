import { Injectable, inject, signal } from '@angular/core';
import { Firestore, collection, collectionData, addDoc, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from '@angular/fire/firestore';
import { Product } from '../models';
import { FileUploadService } from './file-upload.service';

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private firestore = inject(Firestore);
  private productsCollection = collection(this.firestore, 'products');
  private fileUploadService = inject(FileUploadService);

  private privateProducts = signal<Product[]>([]);
  products$ = this.privateProducts.asReadonly();

  constructor() {
    this.fetchAllProducts()
  }

  async fetchAllProducts() {
    const q = query(this.productsCollection, orderBy('name', 'asc'));
    collectionData(q, { idField: 'id' }).subscribe({
      next: (products) => {
        this.privateProducts.set(products as Product[]);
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

  async deleteProduct(productId: string): Promise<void> {
    try {
      const productDoc = doc(this.firestore, 'products', productId);
      await deleteDoc(productDoc);
    } catch (error) {
      console.error('Error deleting product:', error);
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

  

  