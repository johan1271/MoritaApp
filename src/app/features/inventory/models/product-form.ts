import { FormControl } from "@angular/forms";

export interface ProductFormData {
  code: string;
  name: string;
  description: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  categoryId: string;
  imageUrl: string;
  supplierId: string;
  active: boolean;
}

export interface ProductFormGroup {
  code: FormControl<string>;
  name: FormControl<string>;
  description: FormControl<string>;
  price: FormControl<number>;
  cost: FormControl<number>;
  stock: FormControl<number>;
  minStock: FormControl<number>;
  categoryId: FormControl<string>;
  imageUrl: FormControl<string>;
  supplierId: FormControl<string>;
  active: FormControl<boolean>;
}