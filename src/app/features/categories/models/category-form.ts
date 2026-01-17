import { FormControl } from "@angular/forms";

export interface CategoryFormData {
  name: string;
  description: string;
  imageUrl: string;
  active: boolean;
}

export interface CategoryFormGroup {
  name: FormControl<string>;
  description: FormControl<string>;
  imageUrl: FormControl<string>;
  active: FormControl<boolean>;
}