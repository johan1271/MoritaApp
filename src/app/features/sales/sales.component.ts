import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SalesService } from '../../core/services/sales.service';
import { CustomerService } from '../../core/services/customer.service';
import { InventoryService } from '../../core/services/inventory.service';
import { Product, Sale, Customer } from '../../core/models';

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sales-container">
      <h1>Sales Module</h1>
      <p>Sales management module - Under development</p>
      <p>Total sales: {{ sales().length }}</p>
    </div>
  `,
  styles: [`
    .sales-container {
      padding: 2rem;
    }
  `]
})
export class SalesComponent implements OnInit {
  private salesService = inject(SalesService);
  private customerService = inject(CustomerService);
  private inventoryService = inject(InventoryService);

  sales = signal<Sale[]>([]);
  products = signal<Product[]>([]);
  customers = signal<Customer[]>([]);

  ngOnInit() {
    this.loadSales();
  }

  private loadSales() {
    this.salesService.getSales().subscribe({
      next: (sales) => this.sales.set(sales),
      error: (error) => console.error('Error loading sales:', error)
    });
  }
}
