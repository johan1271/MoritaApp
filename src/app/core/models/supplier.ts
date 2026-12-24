export const DOC_TYPES = ['CC', 'NIT', 'CE', 'PP', 'TI', 'PPT'] as const;

export interface Supplier {
  id: string;
  docType: string | null;
  docNumber: string | null;
  name: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  notes: string | null;
  paymentTermsDays: number;
  isActive: boolean;
}
