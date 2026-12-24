import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { ButtonComponent } from './button/button.component';
import { LucideAngularModule, Package, ChartColumn, LogOut, Sparkles, Truck, Users, ShoppingCart, Receipt, Settings, Wallet } from 'lucide-angular';

/** Pantallas del menú y los permisos que dejan verla (basta uno). */
const LINKS = [
  { path: '/sales/new', label: 'Vender', icon: ShoppingCart, permissions: ['sales.create'], exact: true },
  { path: '/sales', label: 'Ventas', icon: Receipt, permissions: ['sales.create', 'reports.view'], exact: true },
  { path: '/cash', label: 'Caja', icon: Wallet, permissions: ['cash.operate', 'reports.view'] },
  { path: '/inventory', label: 'Productos', icon: Package, permissions: ['catalog.view'] },
  { path: '/customers', label: 'Clientes', icon: Users, permissions: ['customers.view'] },
  { path: '/suppliers', label: 'Proveedores', icon: Truck, permissions: ['suppliers.manage'] },
  { path: '/reports', label: 'Reportes', icon: ChartColumn, permissions: ['reports.view'] },
  { path: '/settings', label: 'Ajustes', icon: Settings, permissions: ['settings.manage'] },
];

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent, LucideAngularModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  // Icons
  readonly LogOut = LogOut;
  readonly Sparkles = Sparkles;

  authService = inject(AuthService);
  links = computed(() => LINKS.filter((l) => l.permissions.some((p) => this.authService.can(p))));
  private router = inject(Router);

  async logout() {
    try {
      await this.authService.logout();
      this.router.navigate(['/auth/login']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
