import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ChartColumn, Gem, LogOut, LucideAngularModule, Package, Receipt, Settings, ShoppingCart, Truck, Users, Wallet } from 'lucide-angular';
import { AuthService } from '@core/services/auth.service';
import { UI } from '@ui';

/** Pantallas del menú y los permisos que dejan verla (basta uno). */
const LINKS = [
  { path: '/sales/new', label: 'Vender', icon: ShoppingCart, permissions: ['sales.create'], exact: true },
  { path: '/sales', label: 'Ventas', icon: Receipt, permissions: ['sales.create', 'reports.view'], exact: true },
  { path: '/cash', label: 'Caja', icon: Wallet, permissions: ['cash.operate', 'reports.view'] },
  { path: '/inventory', label: 'Productos', icon: Package, permissions: ['catalog.view'], also: ['/categories', '/attributes'] },
  { path: '/customers', label: 'Clientes', icon: Users, permissions: ['customers.view'] },
  { path: '/suppliers', label: 'Proveedores', icon: Truck, permissions: ['suppliers.manage'] },
  { path: '/reports', label: 'Reportes', icon: ChartColumn, permissions: ['reports.view'] },
  { path: '/settings', label: 'Ajustes', icon: Settings, permissions: ['settings.manage'] },
];

/** Menú: a la izquierda en el computador, arriba en el teléfono. */
@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, LucideAngularModule, UI],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  readonly LogOut = LogOut;
  readonly Gem = Gem;
  private auth = inject(AuthService);
  private router = inject(Router);

  user = this.auth.currentUserSig;
  links = computed(() => LINKS.filter((l) => l.permissions.some((p) => this.auth.can(p))));

  /** Categorías y atributos son parte de Productos, aunque tengan su propia ruta. */
  inside = (paths?: string[]) => !!paths?.some((p) => this.router.url.startsWith(p));

  async logout() {
    await this.auth.logout();
    void this.router.navigate(['/auth/login']);
  }
}
