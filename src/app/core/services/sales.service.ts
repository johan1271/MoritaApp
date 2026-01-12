import { Injectable, inject } from '@angular/core';
import { Firestore, collection, collectionData, addDoc, doc, query, orderBy, where, Timestamp } from '@angular/fire/firestore';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Sale } from '../models';
import { InventoryService } from './inventory.service';
import { deleteDoc } from 'firebase/firestore';

@Injectable({
  providedIn: 'root'
})
export class SalesService {
  private firestore = inject(Firestore);
  private inventoryService = inject(InventoryService);
  private salesCollection = collection(this.firestore, 'sales');

  getSales(): Observable<Sale[]> {
    const q = query(this.salesCollection, orderBy('saleDate', 'desc'));
    return collectionData(q, { idField: 'id' }).pipe(
      map(sales => sales.map(s => ({
        ...s,
        saleDate: (s as any).saleDate?.toDate() || new Date()
      } as Sale)))
    );
  }

  getSalesByProduct(productId: string): Observable<Sale[]> {
    const q = query(
      this.salesCollection, 
      where('productId', '==', productId),
      orderBy('saleDate', 'desc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(sales => sales.map(s => ({
        ...s,
        saleDate: (s as any).saleDate?.toDate() || new Date()
      } as Sale)))
    );
  }

  async createSale(sale: Omit<Sale, 'id' | 'saleDate'>): Promise<void> {
    try {
      await addDoc(this.salesCollection, {
        ...sale,
        saleDate: Timestamp.now()
      });
      
      // Update product stock
      // Note: You'll need to get current stock first, then subtract
      // This is simplified - in production you might want to use transactions
    } catch (error) {
      console.error('Error creating sale:', error);
      throw error;
    }
  }

  async deleteSale(saleId: string): Promise<void> {
    try {
      const saleDoc = doc(this.firestore, 'sales', saleId);
      await deleteDoc(saleDoc);
    } catch (error) {
      console.error('Error deleting sale:', error);
      throw error;
    }
  }

  getTotalSales(): Observable<number> {
    return this.getSales().pipe(
      map(sales => sales.reduce((sum, sale) => sum + sale.total, 0))
    );
  }

  getSalesByDateRange(startDate: Date, endDate: Date): Observable<Sale[]> {
    const q = query(
      this.salesCollection,
      where('saleDate', '>=', Timestamp.fromDate(startDate)),
      where('saleDate', '<=', Timestamp.fromDate(endDate)),
      orderBy('saleDate', 'desc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(sales => sales.map(s => ({
        ...s,
        saleDate: (s as any).saleDate?.toDate() || new Date()
      } as Sale)))
    );
  }
}
