import { Component, input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sale-summary',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sale-summary.component.html',
  styleUrls: ['./sale-summary.component.scss']
})
export class SaleSummaryComponent {
  subtotal = input.required<number>();
  taxRate = input<number>(0);
  discount = input<number>(0);
  
  taxAmount = computed(() => this.subtotal() * (this.taxRate() / 100));
  total = computed(() => this.subtotal() + this.taxAmount() - this.discount());
}
