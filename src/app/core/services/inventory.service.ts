import { Injectable, inject, signal } from '@angular/core';
import { Firestore, collection, collectionData, addDoc, updateDoc, deleteDoc, doc, query, orderBy, Timestamp } from '@angular/fire/firestore';
import { Storage, ref, uploadBytes, getDownloadURL, deleteObject } from '@angular/fire/storage';
import { Observable } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Product } from '../models';

@Injectable({
  providedIn: 'root'
})
export class InventoryService {
  private firestore = inject(Firestore);
  private storage = inject(Storage);
  private productsCollection = collection(this.firestore, 'products');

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

  async uploadImage(file: File): Promise<string> {
    try {
      const timestamp = Date.now();
      const fileName = `/uploads/iVGuS5bXG0OzJ7elJcdZQ7zsYgh1/products/${timestamp}_${file.name}`;
      const storageRef = ref(this.storage, fileName);
      
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      throw error;
    }
  }

  async deleteImage(imageUrl: string): Promise<void> {
    try {
      if (!imageUrl) return;
      
      const imageRef = ref(this.storage, imageUrl);
      await deleteObject(imageRef);
    } catch (error) {
      console.error('Error deleting image:', error);
      // No throw error here as the image might already be deleted
    }
  }
}
