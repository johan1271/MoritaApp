// import { Component, inject, signal, OnInit } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { FormsModule } from '@angular/forms';
// import { RouterModule } from '@angular/router';
// import { SalesService } from '../../core/services/sales.service';
// import { InventoryService } from '../../core/services/inventory.service';
// import { AuthService } from '../../core/services/auth.service';
// import { Product, Sale } from '../../core/models';


// @Component({
//   selector: 'app-sales',
//   standalone: true,
//   imports: [CommonModule, FormsModule, RouterModule],
//   template: `
//     <div class="sales-container">
//       <div class="header">
//         <h1>Sales Management</h1>
//         <button class="btn btn-primary" (click)="toggleForm()">
//           {{ showForm() ? 'Cancel' : 'New Sale' }}
//         </button>
//       </div>

//       @if (showForm()) {
//         <div class="sale-form">
//           <h3>Create New Sale</h3>
//           <form (ngSubmit)="onSubmit()" #saleForm="ngForm">
//             <div class="form-group">
//               <label for="product">Product *</label>
//               <select
//                 id="product"
//                 name="product"
//                 [(ngModel)]="selectedProductId"
//                 (change)="onProductSelect()"
//                 required
//                 class="form-control"
//               >
//                 <option value="">Select a product</option>
//                 @for (product of products(); track product.id) {
//                   <option [value]="product.id">
//                     {{ product.name }} - Stock: {{ product.stock }} - \${{ product.price.toFixed(2) }}
//                   </option>
//                 }
//               </select>
//             </div>

//             <div class="form-row">
//               <div class="form-group">
//                 <label for="quantity">Quantity *</label>
//                 <input
//                   type="number"
//                   id="quantity"
//                   name="quantity"
//                   [(ngModel)]="formData.quantity"
//                   (input)="calculateTotal()"
//                   required
//                   min="1"
//                   [max]="maxQuantity()"
//                   class="form-control"
//                 />
//                 @if (maxQuantity() > 0) {
//                   <small>Available: {{ maxQuantity() }}</small>
//                 }
//               </div>
//               <div class="form-group">
//                 <label for="customerName">Customer Name</label>
//                 <input
//                   type="text"
//                   id="customerName"
//                   name="customerName"
//                   [(ngModel)]="formData.customerName"
//                   class="form-control"
//                 />
//               </div>
//             </div>

//             <div class="total-display">
//               <span class="total-label">Total:</span>
//               <span class="total-amount">\${{ totalPrice().toFixed(2) }}</span>
//             </div>

//             @if (errorMessage()) {
//               <div class="error-message">{{ errorMessage() }}</div>
//             }

//             <div class="form-actions">
//               <button type="submit" class="btn btn-primary" [disabled]="!saleForm.valid || loading()">
//                 {{ loading() ? 'Processing...' : 'Complete Sale' }}
//               </button>
//             </div>
//           </form>
//         </div>
//       }

//       <div class="sales-stats">
//         <div class="stat-card">
//           <h4>Total Sales</h4>
//           <p class="stat-value">\${{ totalSales().toFixed(2) }}</p>
//         </div>
//         <div class="stat-card">
//           <h4>Number of Sales</h4>
//           <p class="stat-value">{{ sales().length }}</p>
//         </div>
//       </div>

//       <div class="sales-table">
//         <h3>Sales History</h3>
//         <table>
//           <thead>
//             <tr>
//               <th>Date</th>
//               <th>Product</th>
//               <th>Customer</th>
//               <th>Quantity</th>
//               <th>Unit Price</th>
//               <th>Total</th>
//             </tr>
//           </thead>
//           <tbody>
//             @for (sale of sales(); track sale.id) {
//               <tr>
//                 <td>{{ sale.saleDate | date:'short' }}</td>
//                 <td>{{ sale.items }}</td>
//                 <td>{{ sale.customerName || 'N/A' }}</td>
//                 <td>{{ sale.quantity }}</td>
//                 <td>\${{ sale.unitPrice.toFixed(2) }}</td>
//                 <td>\${{ sale.totalPrice.toFixed(2) }}</td>
//               </tr>
//             } @empty {
//               <tr>
//                 <td colspan="6" class="empty-message">No sales recorded yet</td>
//               </tr>
//             }
//           </tbody>
//         </table>
//       </div>
//     </div>
//   `,
//   styles: [`
//     .sales-container {
//       padding: 2rem;
//       max-width: 1200px;
//       margin: 0 auto;
//     }

//     .header {
//       display: flex;
//       justify-content: space-between;
//       align-items: center;
//       margin-bottom: 2rem;
//     }

//     h1 {
//       color: #333;
//       margin: 0;
//     }

//     .sale-form {
//       background: white;
//       padding: 2rem;
//       border-radius: 8px;
//       box-shadow: 0 2px 10px rgba(0,0,0,0.1);
//       margin-bottom: 2rem;
//     }

//     h3 {
//       margin-top: 0;
//       color: #333;
//     }

//     .form-row {
//       display: grid;
//       grid-template-columns: 1fr 1fr;
//       gap: 1rem;
//     }

//     .form-group {
//       margin-bottom: 1rem;
//     }

//     label {
//       display: block;
//       margin-bottom: 0.5rem;
//       color: #555;
//       font-weight: 500;
//     }

//     small {
//       color: #6c757d;
//       font-size: 0.875rem;
//     }

//     .form-control {
//       width: 100%;
//       padding: 0.75rem;
//       border: 1px solid #ddd;
//       border-radius: 4px;
//       font-size: 1rem;
//       box-sizing: border-box;
//     }

//     select.form-control {
//       cursor: pointer;
//     }

//     .form-control:focus {
//       outline: none;
//       border-color: #007bff;
//     }

//     .total-display {
//       display: flex;
//       justify-content: space-between;
//       align-items: center;
//       padding: 1rem;
//       background: #f8f9fa;
//       border-radius: 4px;
//       margin-bottom: 1rem;
//     }

//     .total-label {
//       font-size: 1.25rem;
//       font-weight: 600;
//       color: #495057;
//     }

//     .total-amount {
//       font-size: 1.5rem;
//       font-weight: 700;
//       color: #28a745;
//     }

//     .sales-stats {
//       display: grid;
//       grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
//       gap: 1rem;
//       margin-bottom: 2rem;
//     }

//     .stat-card {
//       background: white;
//       padding: 1.5rem;
//       border-radius: 8px;
//       box-shadow: 0 2px 10px rgba(0,0,0,0.1);
//     }

//     .stat-card h4 {
//       margin: 0 0 0.5rem 0;
//       color: #6c757d;
//       font-size: 0.875rem;
//       text-transform: uppercase;
//     }

//     .stat-value {
//       margin: 0;
//       font-size: 2rem;
//       font-weight: 700;
//       color: #333;
//     }

//     .sales-table {
//       background: white;
//       padding: 1.5rem;
//       border-radius: 8px;
//       box-shadow: 0 2px 10px rgba(0,0,0,0.1);
//     }

//     table {
//       width: 100%;
//       border-collapse: collapse;
//       margin-top: 1rem;
//     }

//     thead {
//       background: #f8f9fa;
//     }

//     th, td {
//       padding: 0.75rem;
//       text-align: left;
//       border-bottom: 1px solid #dee2e6;
//     }

//     th {
//       font-weight: 600;
//       color: #495057;
//     }

//     .btn {
//       padding: 0.5rem 1rem;
//       border: none;
//       border-radius: 4px;
//       font-size: 1rem;
//       cursor: pointer;
//       transition: background 0.3s;
//     }

//     .btn-primary {
//       background: #007bff;
//       color: white;
//     }

//     .btn-primary:hover:not(:disabled) {
//       background: #0056b3;
//     }

//     .btn:disabled {
//       opacity: 0.6;
//       cursor: not-allowed;
//     }

//     .error-message {
//       color: #dc3545;
//       margin-bottom: 1rem;
//       padding: 0.5rem;
//       background: #f8d7da;
//       border-radius: 4px;
//       font-size: 0.9rem;
//     }

//     .empty-message {
//       text-align: center;
//       color: #6c757d;
//       font-style: italic;
//     }

//     .form-actions {
//       display: flex;
//       gap: 1rem;
//     }
//   `]
// })
// export class SalesComponent implements OnInit {
//   private salesService = inject(SalesService);
//   private inventoryService = inject(InventoryService);
//   private authService = inject(AuthService);

//   sales = signal<Sale[]>([]);
//   products = signal<Product[]>([]);
//   showForm = signal(false);
//   loading = signal(false);
//   errorMessage = signal('');
//   totalPrice = signal(0);
//   maxQuantity = signal(0);
//   selectedProductId = '';

//   formData = {
//     quantity: 1,
//     customerName: ''
//   };

//   totalSales = signal(0);

//   ngOnInit() {
//     this.loadSales();
//     this.loadProducts();
//     this.loadTotalSales();
//   }

//   loadSales() {
//     this.salesService.getSales().subscribe({
//       next: (sales) => this.sales.set(sales),
//       error: (error) => console.error('Error loading sales:', error)
//     });
//   }

//   loadProducts() {
//     this.inventoryService.getProducts().subscribe({
//       next: (products) => this.products.set(products),
//       error: (error) => console.error('Error loading products:', error)
//     });
//   }

//   loadTotalSales() {
//     this.salesService.getTotalSales().subscribe({
//       next: (total) => this.totalSales.set(total),
//       error: (error) => console.error('Error loading total sales:', error)
//     });
//   }

//   toggleForm() {
//     this.showForm.update(show => !show);
//     if (!this.showForm()) {
//       this.resetForm();
//     }
//   }

//   onProductSelect() {
//     const product = this.products().find(p => p.id === this.selectedProductId);
//     if (product) {
//       this.maxQuantity.set(product.stock);
//       this.calculateTotal();
//     }
//   }

//   calculateTotal() {
//     const product = this.products().find(p => p.id === this.selectedProductId);
//     if (product) {
//       this.totalPrice.set(product.price * this.formData.quantity);
//     }
//   }

//   async onSubmit() {
//     const product = this.products().find(p => p.id === this.selectedProductId);
//     if (!product || !product.id) {
//       this.errorMessage.set('Please select a valid product');
//       return;
//     }

//     if (this.formData.quantity > product.stock) {
//       this.errorMessage.set('Insufficient stock');
//       return;
//     }

//     this.loading.set(true);
//     this.errorMessage.set('');

//     try {
//       const user = this.authService.currentUserSig();
//       const sale: Omit<Sale, 'id' | 'saleDate'> = {
//         // productName: product.name,
//         // quantity: this.formData.quantity,
//         // unitPrice: product.price,
//         // totalPrice: this.totalPrice(),
//         // customerName: this.formData.customerName || undefined,
//         // userId: user?.uid || 'anonymous'
        
//         saleNumber: `VTA-${Date.now()}`, // Simple unique sale number
//         productId: product.id,
//         productName: product.name,
//         quantity: this.formData.quantity,
//         unitPrice: product.price,
//         totalPrice: this.totalPrice(),
//         customerName: this.formData.customerName || undefined,
//         paymentMethod: 'cash',
//         paymentStatus: 'paid',
//         saleDate: new Date(),
//         userId: user?.uid || 'anonymous',
//         userName: user?.displayName || 'Anonymous'

//       };

//       await this.salesService.createSale(sale);
      
//       // Update product stock
//       await this.inventoryService.updateStock(product.id, product.stock - this.formData.quantity);
      
//       this.resetForm();
//       this.showForm.set(false);
//       this.loadTotalSales();
//     } catch (error: any) {
//       this.errorMessage.set(error.message || 'Error creating sale');
//     } finally {
//       this.loading.set(false);
//     }
//   }

//   resetForm() {
//     this.formData = {
//       quantity: 1,
//       customerName: ''
//     };
//     this.selectedProductId = '';
//     this.totalPrice.set(0);
//     this.maxQuantity.set(0);
//   }
// }
