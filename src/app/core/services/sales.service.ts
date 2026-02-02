import { Injectable, inject, signal } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  addDoc,
  doc,
  query,
  orderBy,
  where,
  Timestamp,
  deleteDoc,
  updateDoc,
  getDoc,
  getDocs,
  writeBatch,
  runTransaction,
  limit
} from '@angular/fire/firestore';
import { Observable, from } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Sale, Product } from '../models';
import { InventoryService } from './inventory.service';
import { AuthService } from './auth.service';
import { SaleMapper } from '../mappers/sale.mapper';

/**
 * Sales Service
 * Manages all sales operations with:
 * - Automatic sale number generation
 * - Stock validation and updates using transactions
 * - Integration with AuthService for user tracking
 * - Data mapping between Firestore and internal models
 */
@Injectable({
  providedIn: 'root'
})
export class SalesService {
  private firestore = inject(Firestore);
  private inventoryService = inject(InventoryService);
  private authService = inject(AuthService);
  private salesCollection = collection(this.firestore, 'sales');
  private productsCollection = collection(this.firestore, 'products');
  private mapper = new SaleMapper();

  private _sales = signal<Sale[]>([]);
  sales$ = this._sales.asReadonly();

  constructor() {
    this.fetchAllSales()
  }

  async fetchAllSales() {
    const q = query(this.salesCollection, orderBy('saleDate', 'desc'));
    collectionData(q, { idField: 'id' })

      .pipe(map(data => new SaleMapper().fromExternalList(data as any[])))
      .subscribe({
        next: (sales) => {
          const allSales = sales as Sale[];
          console.log('Fetched sales:', allSales);
          this._sales.set(allSales);
        },
        error: (error) => {
          console.error('Error loading sales:', error);
          this._sales.set([]);
        }
      })
  }

  /**
   * Gets all sales ordered by date (most recent first)
   * @returns Observable of sales array
   */
  getSales(): Observable<Sale[]> {
    const q = query(this.salesCollection, orderBy('saleDate', 'desc'));
    return collectionData(q, { idField: 'id' }).pipe(
      map(sales => this.mapper.fromExternalList(sales as any[])),
      catchError(error => {
        console.error('Error loading sales:', error);
        throw new Error('Error al cargar las ventas');
      })
    );
  }

  /**
   * Gets a single sale by ID
   * @param saleId - Sale ID
   * @returns Promise with the sale or null if not found
   */
  async getSaleById(saleId: string): Promise<Sale | null> {
    try {
      const saleDoc = doc(this.firestore, 'sales', saleId);
      const snapshot = await getDoc(saleDoc);
      console.log('Sale snapshot data:', snapshot.data());
      if (!snapshot.exists()) {
        return null;
      }

      return this.mapper.fromExternal({
        id: snapshot.id,
        ...snapshot.data()
      } as any);
    } catch (error) {
      console.error('Error getting sale:', error);
      throw new Error('Error al obtener la venta');
    }
  }

  /**
   * Gets sales that contain a specific product
   * @param productId - Product ID
   * @returns Observable of sales containing the product
   */
  getSalesByProduct(productId: string): Observable<Sale[]> {
    // Note: Firestore doesn't support querying array elements directly
    // This will need to be filtered on the client side
    return this.getSales().pipe(
      map(sales => sales.filter(sale =>
        sale.items.some(item => item.productId === productId)
      ))
    );
  }

  /**
   * Gets sales by customer
   * @param customerId - Customer ID
   * @returns Observable of sales for the customer
   */
  getSalesByCustomer(customerId: string): Observable<Sale[]> {
    const q = query(
      this.salesCollection,
      where('customerId', '==', customerId),
      orderBy('saleDate', 'desc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(sales => this.mapper.fromExternalList(sales as any[]))
    );
  }

  /**
   * Gets sales within a date range
   * @param startDate - Start date
   * @param endDate - End date
   * @returns Observable of sales in the range
   */
  getSalesByDateRange(startDate: Date, endDate: Date): Observable<Sale[]> {
    const q = query(
      this.salesCollection,
      where('saleDate', '>=', Timestamp.fromDate(startDate)),
      where('saleDate', '<=', Timestamp.fromDate(endDate)),
      orderBy('saleDate', 'desc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map(sales => this.mapper.fromExternalList(sales as any[]))
    );
  }

  /**
   * Creates a new sale with automatic sale number generation
   * Uses Firestore transaction to ensure:
   * - Unique sale number
   * - Stock validation
   * - Atomic stock updates
   * 
   * @param saleData - Sale data without id and generated fields
   * @returns Promise with the created sale ID
   * @throws Error if stock is insufficient or validation fails
   */
  async createSale(saleData: Omit<Sale, 'id' | 'saleNumber' | 'saleDate' | 'date' | 'createdAt'>): Promise<string> {
    try {
      // Get current user
      const currentUser = this.authService.currentUserSig();
      if (!currentUser) {
        throw new Error('Usuario no autenticado');
      }

      // Generate sale number
      const saleNumber = await this.generateSaleNumber();

      // Prepare sale data
      const now = new Date();
      const sale: Omit<Sale, 'id' | 'createdAt'> = {
        ...saleData,
        saleNumber,
        saleDate: now,
        date: now,
        userId: currentUser.uid,
        userName: currentUser.displayName || currentUser.email || 'Usuario'
      };

      // Validate sale data
      this.mapper.validateForCreate(sale);

      // Use transaction to ensure atomicity
      const saleId = await runTransaction(this.firestore, async (transaction) => {
        // 1. Read all products first (TODAS LAS LECTURAS PRIMERO)
        const productsData: { ref: any; product: Product; item: any }[] = [];

        for (const item of sale.items) {
          const productRef = doc(this.firestore, 'products', item.productId);
          const productDoc = await transaction.get(productRef);

          if (!productDoc.exists()) {
            throw new Error(`Producto "${item.productName}" no encontrado`);
          }

          const product = productDoc.data() as Product;

          if (!product.active) {
            throw new Error(`Producto "${item.productName}" no está activo`);
          }

          if (product.stock < item.quantity) {
            throw new Error(
              `Stock insuficiente para "${item.productName}". ` +
              `Disponible: ${product.stock}, Requerido: ${item.quantity}`
            );
          }

          // Guardar datos para usarlos después
          productsData.push({ ref: productRef, product, item });
        }

        // 2. Create sale (AHORA SÍ ESCRIBIMOS)
        const saleRef = doc(this.salesCollection);
        const externalSale = this.mapper.toExternalForCreate(sale);
        transaction.set(saleRef, externalSale);

        // 3. Update stock for each product (solo escrituras, sin lecturas)
        if (sale.status === 'completed') {
          for (const { ref, product, item } of productsData) {
            transaction.update(ref, {
              stock: product.stock - item.quantity,
              updatedAt: Timestamp.now()
            });
          }
        }

        return saleRef.id;
      });

      console.log('Sale created successfully:', saleId);
      return saleId;

    } catch (error: any) {
      console.error('Error creating sale:', error);
      throw new Error(error.message || 'Error al crear la venta');
    }
  }

  /**
   * Updates an existing sale
   * Note: Updating sales that affect stock requires special handling
   * Currently only allows updating non-critical fields
   * 
   * @param saleId - Sale ID
   * @param updates - Partial sale data to update
   * @throws Error if trying to update items or status that affects stock
   */
  async updateSale(saleId: string, updates: Partial<Sale>): Promise<void> {
    try {
      // Don't allow updating items or status that affects stock
      // This would require complex stock reconciliation
      if (updates.items || updates.status) {
        throw new Error(
          'No se pueden actualizar los items o estado de una venta. ' +
          'Por favor, cancele la venta y cree una nueva.'
        );
      }

      const saleDoc = doc(this.firestore, 'sales', saleId);
      const externalUpdates = this.mapper.toExternalForUpdate(updates);

      await updateDoc(saleDoc, externalUpdates);
      console.log('Sale updated successfully:', saleId);

    } catch (error: any) {
      console.error('Error updating sale:', error);
      throw new Error(error.message || 'Error al actualizar la venta');
    }
  }

  /**
   * Updates the payment status of a sale
   * This is a safe operation that doesn't affect stock
   * 
   * @param saleId - Sale ID
   * @param paymentStatus - New payment status
   * @param paymentMethod - Optional: update payment method
   */
  async updatePaymentStatus(
    saleId: string,
    paymentStatus: 'paid' | 'pending' | 'partial',
    paymentMethod?: 'cash' | 'card' | 'transfer' | 'credit'
  ): Promise<void> {
    try {
      const saleDoc = doc(this.firestore, 'sales', saleId);
      const updates: any = {
        paymentStatus,
        updatedAt: Timestamp.now()
      };

      if (paymentMethod) {
        updates.paymentMethod = paymentMethod;
      }

      await updateDoc(saleDoc, updates);
      console.log('Payment status updated successfully:', saleId);

    } catch (error: any) {
      console.error('Error updating payment status:', error);
      throw new Error(error.message || 'Error al actualizar el estado de pago');
    }
  }

  /**
   * Cancels a sale and restores stock
   * Uses transaction to ensure atomicity
   * 
   * @param saleId - Sale ID
   * @throws Error if sale not found or already cancelled
   */
  async cancelSale(saleId: string): Promise<void> {
    try {
      await runTransaction(this.firestore, async (transaction) => {
        const saleRef = doc(this.firestore, 'sales', saleId);
        const saleDoc = await transaction.get(saleRef);

        if (!saleDoc.exists()) {
          throw new Error('Venta no encontrada');
        }

        const sale = this.mapper.fromExternal({
          id: saleDoc.id,
          ...saleDoc.data()
        } as any);

        if (sale.status === 'cancelled') {
          throw new Error('La venta ya está cancelada');
        }

        // Update sale status
        transaction.update(saleRef, {
          status: 'cancelled',
          paymentStatus: 'cancelled'
        });

        // Restore stock if sale was completed
        if (sale.status === 'completed') {
          for (const item of sale.items) {
            const productRef = doc(this.firestore, 'products', item.productId);
            const productDoc = await transaction.get(productRef);

            if (productDoc.exists()) {
              const product = productDoc.data() as Product;
              transaction.update(productRef, {
                stock: product.stock + item.quantity,
                updatedAt: Timestamp.now()
              });
            }
          }
        }
      });

      console.log('Sale cancelled successfully:', saleId);

    } catch (error: any) {
      console.error('Error cancelling sale:', error);
      throw new Error(error.message || 'Error al cancelar la venta');
    }
  }

  /**
   * Deletes a sale permanently
   * WARNING: This should rarely be used. Consider using cancelSale instead.
   * Does not restore stock - use cancelSale for that.
   * 
   * @param saleId - Sale ID
   */
  async deleteSale(saleId: string): Promise<void> {
    try {
      const saleDoc = doc(this.firestore, 'sales', saleId);
      await deleteDoc(saleDoc);
      console.log('Sale deleted successfully:', saleId);
    } catch (error) {
      console.error('Error deleting sale:', error);
      throw new Error('Error al eliminar la venta');
    }
  }

  /**
   * Gets total sales amount
   * @returns Observable with the total amount
   */
  getTotalSales(): Observable<number> {
    return this.getSales().pipe(
      map(sales => sales
        .filter(s => s.status === 'completed')
        .reduce((sum, sale) => sum + sale.total, 0)
      )
    );
  }

  /**
   * Generates a unique sale number in format: VTA-YYYY-####
   * Example: VTA-2026-0001
   * 
   * @returns Promise with the generated sale number
   */
  private async generateSaleNumber(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear();
    const prefix = `VTA-${year}-`;

    try {
      // Get the last sale number for the current year
      const q = query(
        this.salesCollection,
        where('saleNumber', '>=', prefix),
        where('saleNumber', '<', `VTA-${year + 1}-`),
        orderBy('saleNumber', 'desc'),
        limit(1)
      );

      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        // First sale of the year
        return `${prefix}0001`;
      }

      // Extract number from last sale and increment
      const lastSaleNumber = snapshot.docs[0].data()['saleNumber'] as string;
      const lastNumber = parseInt(lastSaleNumber.split('-')[2]);
      const nextNumber = lastNumber + 1;

      // Format with leading zeros (4 digits)
      return `${prefix}${nextNumber.toString().padStart(4, '0')}`;

    } catch (error) {
      console.error('Error generating sale number:', error);
      // Fallback: use timestamp-based number
      const timestamp = now.getTime().toString().slice(-4);
      return `${prefix}${timestamp}`;
    }
  }
}
