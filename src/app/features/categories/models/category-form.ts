export interface CategoryFormData {
  name: string;
  description: string;
  active: boolean;
  skuPrefix: string;
  markupPercent: number | null;
  photo?: File | null;
}
