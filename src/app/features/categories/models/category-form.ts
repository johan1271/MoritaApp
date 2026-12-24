import { FormControl } from "@angular/forms";

export interface CategoryFormData {
  name: string;
  description: string;
  active: boolean;
  photo?: File | null;
}

export interface CategoryFormGroup {
  name: FormControl<string>;
  description: FormControl<string>;
  active: FormControl<boolean>;
}
