import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SaleItem } from '@core/models';
import { ButtonComponent } from '@shared/components/button/button.component';
import { Trash2 } from 'lucide-angular';

@Component({
  selector: 'app-sale-items-table',
  standalone: true,
  imports: [CommonModule, ButtonComponent],
  templateUrl: './sale-items-table.component.html',
  styleUrls: ['./sale-items-table.component.scss']
})
export class SaleItemsTableComponent {
  items = input.required<SaleItem[]>();
  
  quantityChanged = output<{ index: number; quantity: number }>();
  itemRemoved = output<number>();

  readonly Trash2Icon = Trash2;

  onQuantityChange(index: number, event: Event): void {
    const target = event.target as HTMLInputElement;
    const quantity = +target.value;
    this.quantityChanged.emit({ index, quantity });
  }

  onRemoveItem(index: number): void {
    this.itemRemoved.emit(index);
  }
}
