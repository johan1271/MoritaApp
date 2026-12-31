import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { permissionGuard } from './core/guards/permission.guard';
import { environment } from '@environments/environment';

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
    path: 'inventory/bulk',
    loadComponent: () => import('./features/inventory/bulk/bulk-products.component').then(m => m.BulkProductsComponent),
    canActivate: [permissionGuard('catalog.manage')],
    canDeactivate: [(page: { canLeave(): boolean | Promise<boolean> }) => page.canLeave()]
  },
  {
    path: 'categories',
    loadComponent: () => import('./features/categories/categories.component').then(m => m.CategoriesComponent),
    canActivate: [authGuard]
  },
  {
    path: 'suppliers',
    loadComponent: () => import('./features/suppliers/suppliers.component').then(m => m.SuppliersComponent),
    canActivate: [permissionGuard('suppliers.manage')]
  },
  {
    path: 'customers',
    loadComponent: () => import('./features/customers/customers.component').then(m => m.CustomersComponent),
    canActivate: [permissionGuard('customers.view')]
  },
  {
    path: 'customers/:id',
    loadComponent: () => import('./features/customers/customer-detail.component').then(m => m.CustomerDetailComponent),
    canActivate: [permissionGuard('customers.view')]
  },
  {
    path: 'sales',
    loadComponent: () => import('./features/sales/sales.component').then(m => m.SalesComponent),
    canActivate: [permissionGuard('sales.create', 'reports.view')]
  },
  {
    path: 'sales/new',
    loadComponent: () => import('./features/sales/new-sale.component').then(m => m.NewSaleComponent),
    canActivate: [permissionGuard('sales.create')]
  },
  {
    path: 'sales/:id',
    loadComponent: () => import('./features/sales/sale-detail.component').then(m => m.SaleDetailComponent),
    canActivate: [permissionGuard('sales.create', 'reports.view')]
  },
  {
    path: 'sales/:id/return',
    loadComponent: () => import('./features/sales/return-sale.component').then(m => m.ReturnSaleComponent),
    canActivate: [permissionGuard('returns.create')]
  },
  {
    path: 'cash',
    loadComponent: () => import('./features/cash/cash.component').then(m => m.CashComponent),
    canActivate: [permissionGuard('cash.operate', 'reports.view')]
  },
  {
    path: 'attributes',
    loadComponent: () => import('./features/attributes/attributes.component').then(m => m.AttributesComponent),
    canActivate: [authGuard]
  },
  {
    path: 'reports',
    loadComponent: () => import('./features/reports/reports.component').then(m => m.ReportsComponent),
    canActivate: [permissionGuard('reports.view')]
  },
  {
    path: 'settings',
    loadComponent: () => import('./features/settings/settings.component').then(m => m.SettingsComponent),
    canActivate: [permissionGuard('settings.manage')]
  },
  // Catálogo de componentes, solo mientras se desarrolla.
  ...(environment.production
    ? []
    : [{ path: 'design-system', loadComponent: () => import('./features/design-system/design-system.component').then(m => m.DesignSystemComponent) }]),
  { path: '**', redirectTo: '/auth/login' }
];
