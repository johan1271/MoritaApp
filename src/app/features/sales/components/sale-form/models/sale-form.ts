import { FormControl } from "@angular/forms";

export interface SaleFormData {
  customerId: string;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'credit';
  paymentStatus: 'paid' | 'pending' | 'partial';
  status: 'completed' | 'pending' | 'cancelled';
  discount: number;
  notes: string;
  taxRate: number;
}

export interface SaleFormGroup {
  customerId: FormControl<string>;
  paymentMethod: FormControl<string>;
  paymentStatus: FormControl<string>;
  status: FormControl<string>;
  discount: FormControl<number>;
  notes: FormControl<string>;
  taxRate: FormControl<number>;
}