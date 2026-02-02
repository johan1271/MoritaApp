import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/auth/login', pathMatch: 'full' },
  {
    path: 'auth/login',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent),
    canActivate: [guestGuard]
  },
  {
    path: 'inventory',
    loadComponent: () => import('./features/inventory/inventory.component').then(m => m.InventoryComponent),
    canActivate: [authGuard]
  },
  {
    path: 'categories',
    loadComponent: () => import('./features/categories/categories.component').then(m => m.CategoriesComponent),
    canActivate: [authGuard]
  },
  {
    path: 'customers',
    loadComponent: () => import('./features/customers/customers.component').then(m => m.CustomersComponent),
    canActivate: [authGuard]
  },
  {
    path: 'suppliers',
    loadComponent: () => import('./features/suppliers/suppliers.component').then(m => m.SuppliersComponent),
    canActivate: [authGuard]
  },
  {
    path: 'sales',
    loadComponent: () => import('./features/sales/sales.component').then(m => m.SalesComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/sales/pages/sales-list/sales-list-page.component').then(m => m.SalesListPageComponent)
      },
      {
        path: 'new',
        loadComponent: () => import('./features/sales/pages/sale-form/sale-form-page.component').then(m => m.SaleFormPageComponent)
      },
      {
        path: ':id',
        loadComponent: () => import('./features/sales/pages/sale-form/sale-form-page.component').then(m => m.SaleFormPageComponent)
      }
    ]
  },
  { path: '**', redirectTo: '/auth/login' }
];
