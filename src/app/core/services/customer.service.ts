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
import { Customer } from '../models';
import { CustomerMapper, ExternalCustomer } from '../mappers/customer.mapper';

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private firestore = inject(Firestore);
  private customersCollection = collection(this.firestore, 'customers');
  private privateCustomers= signal<Customer[]>([]);

  customers$ = this.privateCustomers.asReadonly();

  constructor() {
    this.fetchCustomers();
  }

  async fetchCustomers() {
    const q = query(
      this.customersCollection,
      orderBy('name', 'asc')
    );

    collectionData(q, { idField: 'id' }).pipe(
      map(data => new CustomerMapper().fromExternalList(data as ExternalCustomer[]))
    ).subscribe({
      next: (customers) => {
        this.privateCustomers.set(customers);
      },
      error: (error) => {
        console.error('Error loading customers:', error);
      }
    });
  }

  /**
   * Get all customers
   */
  getCustomers(): Observable<Customer[]> {
    const q = query(
      this.customersCollection,
      orderBy('name', 'asc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(data => new CustomerMapper().fromExternalList(data as ExternalCustomer[]))
    );
  }

  /**
   * Get only active customers
   */
  getActiveCustomers(): Observable<Customer[]> {
    const q = query(
      this.customersCollection,
      where('active', '==', true),
      orderBy('name', 'asc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(data => new CustomerMapper().fromExternalList(data as ExternalCustomer[]))
    );
  }

  /**
   * Get customers by type
   */
  getCustomersByType(type: 'individual' | 'business'): Observable<Customer[]> {
    const q = query(
      this.customersCollection,
      where('type', '==', type),
      where('active', '==', true),
      orderBy('name', 'asc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(data => new CustomerMapper().fromExternalList(data as ExternalCustomer[]))
    );
  }

  /**
   * Add a new customer
   */
  async addCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
    const now = Timestamp.now();
    await addDoc(this.customersCollection, {
      ...customer,
      createdAt: now,
      updatedAt: now
    });
  }

  /**
   * Update an existing customer
   */
  async updateCustomer(id: string, customer: Partial<Customer>): Promise<void> {
    const customerDoc = doc(this.firestore, 'customers', id);
    const data = new CustomerMapper().toExternal(customer);
    await updateDoc(customerDoc, {
      ...data,
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Update customer's total purchases
   */
  async updateCustomerPurchases(id: string, amount: number): Promise<void> {
    const customerDoc = doc(this.firestore, 'customers', id);
    await updateDoc(customerDoc, {
      totalPurchases: amount,
      lastPurchaseDate: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Delete a customer (soft delete by marking as inactive)
   */
  async deleteCustomer(id: string): Promise<void> {
    const customerDoc = doc(this.firestore, 'customers', id);
    await updateDoc(customerDoc, {
      active: false,
      updatedAt: Timestamp.now()
    });
  }

  /**
   * Permanently delete a customer
   */
  async permanentlyDeleteCustomer(id: string): Promise<void> {
    const customerDoc = doc(this.firestore, 'customers', id);
    await deleteDoc(customerDoc);
  }
}
