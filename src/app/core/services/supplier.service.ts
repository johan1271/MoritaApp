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
import { Supplier } from '../models';
import { SupplierMapper } from '../mappers/supplier.mapper';

@Injectable({
  providedIn: 'root'
})
export class SupplierService {
  private firestore = inject(Firestore);
  private suppliersCollection = collection(this.firestore, 'suppliers');
  private privateSuppliers = signal<Supplier[]>([]);
  suppliers$ = this.privateSuppliers.asReadonly();

  constructor() {
    this.fetchAllSuppliers();
  }

  /**
   * Get all suppliers
   */

  async fetchAllSuppliers() {
    const q = query(
      this.suppliersCollection,
      orderBy('name', 'asc')
    );
    collectionData(q, { idField: 'id' }).pipe(
      map((data: any) => new SupplierMapper().fromExternalList(data))
    ).subscribe({
      next: (suppliers) => {
        this.privateSuppliers.set(suppliers);
      },
      error: (error) => {
        console.error('Error loading suppliers:', error);
        this.privateSuppliers.set([]);
      }
    });
  }

  /**
   * Get only active suppliers
   */
  getActiveSuppliers(): Observable<Supplier[]> {
    const q = query(
      this.suppliersCollection,
      where('active', '==', true),
      orderBy('name', 'asc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map((data: any) => new SupplierMapper().fromExternalList(data))
    );
  }

  /**
   * Add a new supplier
   */
  async addSupplier(supplier: Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    const now = Timestamp.now();
    await addDoc(this.suppliersCollection, {
      ...supplier,
      createdAt: now,
      updatedAt: now
    });
  }

  /**
   * Update an existing supplier
   */
  async updateSupplier(id: string, supplier: Partial<Supplier>): Promise<void> {
    const supplierDoc = doc(this.firestore, 'suppliers', id);
    const data = new SupplierMapper().toExternal(supplier);
    await updateDoc(supplierDoc, {
      ...data,
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Delete a supplier (soft delete by marking as inactive)
   */
  async deleteSupplier(id: string): Promise<void> {
    const supplierDoc = doc(this.firestore, 'suppliers', id);
    await updateDoc(supplierDoc, {
      active: false,
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Permanently delete a supplier
   */
  async permanentlyDeleteSupplier(id: string): Promise<void> {
    const supplierDoc = doc(this.firestore, 'suppliers', id);
    await deleteDoc(supplierDoc);
  }
}
